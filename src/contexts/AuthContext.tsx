import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import type { UserProfileRecord } from '../types/platform';

interface AuthContextValue {
  isConfigured: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfileRecord | null;
  loading: boolean;
  error: string | null;
  clearError: () => void;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ ok: boolean; needsEmailVerification?: boolean; error?: string }>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<{ ok: boolean; error?: string }>;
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
        setLoading(false);
      })
      .catch(() => {
        if (active) setLoading(false);
      });

    // Single authoritative session listener
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        void loadProfileForUser(nextSession.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadProfileForUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (err) {
      setError(err.message);
      return { ok: false, error: err.message };
    }
    return { ok: true };
  }, []);

  // Public registration NEVER passes role or institution_id — DB trigger hardcodes role='student'
  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    setError(null);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          display_name: displayName.trim() || 'Student',
        },
      },
    });
    if (err) {
      setError(err.message);
      return { ok: false, error: err.message };
    }
    const needsVerification = Boolean(data.user && !data.session);
    return { ok: true, needsEmailVerification: needsVerification };
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    setError(null);
    await supabase.auth.signOut();
    setSession(null);
    setUser(null);
    setProfile(null);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return { ok: false, error: 'Authentication service is not configured.' };
    setError(null);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/account`,
    });
    if (err) {
      setError(err.message);
      return { ok: false, error: err.message };
    }
    return { ok: true };
  }, []);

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
        clearError: () => setError(null),
        signIn,
        signUp,
        signOut,
        requestPasswordReset,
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
