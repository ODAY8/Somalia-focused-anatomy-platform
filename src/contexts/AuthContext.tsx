import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import type { UserProfileRecord } from '../types/platform';
import {
  formatAuthErrorMessage,
  getAuthRedirectUrl,
  parseAuthCallbackError,
  scrubAuthParamsFromUrl,
  validateNewPassword,
  type AuthCallbackError,
} from '../utils/authFlowHelpers';

interface AuthContextValue {
  isConfigured: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfileRecord | null;
  loading: boolean;
  error: string | null;
  isPasswordRecovery: boolean;
  callbackError: AuthCallbackError | null;
  clearError: () => void;
  clearCallbackError: () => void;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ ok: boolean; needsEmailVerification?: boolean; error?: string }>;
  resendVerificationEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
  updatePassword: (
    newPassword: string,
    confirmPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateOwnProfile: (updates: {
    display_name?: string;
    preferred_language?: 'en' | 'en+so' | 'so';
  }) => Promise<{ ok: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);
  const [callbackError, setCallbackError] = useState<AuthCallbackError | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseAuthCallbackError(window.location.search, window.location.hash);
  });

  const scrubBrowserAuthUrl = useCallback(() => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const cleaned = scrubAuthParamsFromUrl({
      pathname: window.location.pathname,
      search: window.location.search,
      hash: window.location.hash,
    });
    if (cleaned !== null) {
      window.history.replaceState(window.history.state, '', cleaned);
    }
  }, []);

  const loadProfileForUser = useCallback(async (userId: string) => {
    if (!supabase) return;
    const { data, error: profErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (profErr) {
      setError(profErr.message);
      setProfile(null);
    } else {
      setProfile((data as UserProfileRecord | null) ?? null);
    }
  }, []);

  useEffect(() => {
    // Scrub callback error fragments immediately if present (no valid session token to consume)
    if (callbackError) {
      scrubBrowserAuthUrl();
    }
  }, [callbackError, scrubBrowserAuthUrl]);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data, error: sessErr }) => {
        if (!active) return;
        if (sessErr) {
          setError(sessErr.message);
        }
        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
        if (currentSession?.user) {
          void loadProfileForUser(currentSession.user.id);
        }
        scrubBrowserAuthUrl();
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    // Single authoritative session listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(Boolean(nextSession?.user));
        setCallbackError(null);
      } else if (event === 'SIGNED_OUT') {
        setIsPasswordRecovery(false);
      }
      if (nextSession?.user) {
        void loadProfileForUser(nextSession.user.id);
      } else {
        setProfile(null);
      }
      scrubBrowserAuthUrl();
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForUser, scrubBrowserAuthUrl]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    setError(null);
    setCallbackError(null);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (err) {
      const friendly = formatAuthErrorMessage(err.message, 'sign_in');
      setError(friendly);
      return { ok: false, error: friendly };
    }
    setIsPasswordRecovery(false);
    return { ok: true };
  }, []);

  // Public registration NEVER passes role or institution_id — DB trigger hardcodes role='student'
  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    setError(null);
    setCallbackError(null);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getAuthRedirectUrl('/account'),
        data: {
          display_name: displayName.trim() || 'Student',
        },
      },
    });
    if (err) {
      const friendly = formatAuthErrorMessage(err.message, 'sign_up');
      setError(friendly);
      return { ok: false, error: friendly };
    }
    // Supabase returns an empty identities array when email confirmation is enabled and the email already exists
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      const duplicateMsg =
        'An account with this email address already exists. Please sign in or reset your password.';
      setError(duplicateMsg);
      return { ok: false, error: duplicateMsg };
    }
    const needsVerification = Boolean(data.user && !data.session);
    return { ok: true, needsEmailVerification: needsVerification };
  }, []);

  const resendVerificationEmail = useCallback(async (email: string) => {
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    const trimmed = email.trim();
    if (!trimmed) {
      return { ok: false, error: 'Please enter your email address first.' };
    }
    setError(null);
    const { error: err } = await supabase.auth.resend({
      type: 'signup',
      email: trimmed,
      options: {
        emailRedirectTo: getAuthRedirectUrl('/account'),
      },
    });
    if (err) {
      const friendly = formatAuthErrorMessage(err.message, 'resend');
      setError(friendly);
      return { ok: false, error: friendly };
    }
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    setError(null);
    setIsPasswordRecovery(false);
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    setError(null);
    setCallbackError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getAuthRedirectUrl('/account'),
    });
    if (err) {
      const friendly = formatAuthErrorMessage(err.message, 'reset');
      setError(friendly);
      return { ok: false, error: friendly };
    }
    return { ok: true };
  }, []);

  const updatePassword = useCallback(
    async (newPassword: string, confirmPassword: string) => {
      if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
      if (!session || !user) {
        const unauthErr =
          'Your recovery session is missing or expired. Please request a new password reset email.';
        setError(unauthErr);
        return { ok: false, error: unauthErr };
      }
      const validation = validateNewPassword(newPassword, confirmPassword);
      if (!validation.valid) {
        setError(validation.error ?? 'Invalid password.');
        return { ok: false, error: validation.error };
      }
      setError(null);
      const { error: err } = await supabase.auth.updateUser({ password: newPassword });
      if (err) {
        const friendly = formatAuthErrorMessage(err.message, 'update_password');
        setError(friendly);
        return { ok: false, error: friendly };
      }
      setIsPasswordRecovery(false);
      return { ok: true };
    },
    [session, user]
  );

  const updateOwnProfile = useCallback(
    async (updates: { display_name?: string; preferred_language?: 'en' | 'en+so' | 'so' }) => {
      if (!supabase || !user) return { ok: false, error: 'Not signed in.' };
      setError(null);
      const { data, error: err } = await supabase
        .from('profiles')
        .update({ ...updates, updated_at: new Date().toISOString() })
        .eq('user_id', user.id)
        .select('*')
        .single();
      if (err) {
        setError(err.message);
        return { ok: false, error: err.message };
      }
      setProfile(data as UserProfileRecord);
      return { ok: true };
    },
    [user]
  );

  const refreshProfile = useCallback(async () => {
    if (user) {
      await loadProfileForUser(user.id);
    }
  }, [user, loadProfileForUser]);

  return (
    <AuthContext.Provider
      value={{
        isConfigured: isSupabaseConfigured,
        session,
        user,
        profile,
        loading,
        error,
        isPasswordRecovery,
        callbackError,
        clearError: () => setError(null),
        clearCallbackError: () => setCallbackError(null),
        signIn,
        signUp,
        resendVerificationEmail,
        signOut,
        requestPasswordReset,
        updatePassword,
        updateOwnProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
