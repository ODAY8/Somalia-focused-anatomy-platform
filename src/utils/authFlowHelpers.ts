/**
 * Pure Supabase Authentication workflow helpers (PR-07B).
 *
 * - Centralizes dynamic redirect URL generation (no hardcoded production domains).
 * - Validates new passwords and confirmations for password recovery.
 * - Parses and sanitizes Supabase Auth callback error parameters without exposing tokens.
 * - Scrubs authentication token/error fragments from browser URLs after processing.
 */

export const MIN_PASSWORD_LENGTH = 8;

export type AuthRedirectTargetPath = '/account' | '/sign-in';

export interface AuthCallbackError {
  code: string;
  userMessage: string;
  isExpired: boolean;
}

export interface PasswordValidationResult {
  valid: boolean;
  error?: string;
}

const SENSITIVE_HASH_KEYS = [
  'access_token',
  'refresh_token',
  'provider_token',
  'provider_refresh_token',
  'token_type',
  'expires_in',
  'expires_at',
  'error',
  'error_code',
  'error_description',
];

const SENSITIVE_QUERY_KEYS = ['error', 'error_code', 'error_description'];

/**
 * Builds an auth redirect URL from the active browser origin (or an explicit origin in tests).
 * Never hardcodes a production domain.
 */
export function getAuthRedirectUrl(
  targetPath: AuthRedirectTargetPath = '/account',
  originOverride?: string
): string {
  const baseOrigin =
    originOverride ??
    (typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : '');
  if (!baseOrigin) return targetPath;
  const normalizedOrigin = baseOrigin.replace(/\/+$/, '');
  const normalizedPath = targetPath.startsWith('/') ? targetPath : `/${targetPath}`;
  return `${normalizedOrigin}${normalizedPath}`;
}

/**
 * Validates a new password and confirmation before calling supabase.auth.updateUser().
 */
export function validateNewPassword(
  password: string,
  confirmPassword: string
): PasswordValidationResult {
  if (!password || password.length === 0) {
    return { valid: false, error: 'Please enter a new password.' };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    };
  }
  if (password !== confirmPassword) {
    return { valid: false, error: 'Passwords do not match.' };
  }
  return { valid: true };
}

/**
 * Detects Supabase Auth callback errors in query parameters or hash fragments
 * and returns a sanitized, user-friendly message without leaking tokens or internals.
 */
export function parseAuthCallbackError(
  search: string,
  hash: string
): AuthCallbackError | null {
  const queryParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashParams = new URLSearchParams(hashClean);

  const rawError = hashParams.get('error') ?? queryParams.get('error');
  const rawCode = hashParams.get('error_code') ?? queryParams.get('error_code');
  const rawDesc =
    hashParams.get('error_description') ?? queryParams.get('error_description') ?? '';

  if (!rawError && !rawCode && !rawDesc) {
    return null;
  }

  const combined = `${rawError ?? ''} ${rawCode ?? ''} ${rawDesc}`.toLowerCase();
  const isExpired =
    rawCode === 'otp_expired' ||
    combined.includes('expired') ||
    combined.includes('otp_expired');

  if (isExpired) {
    return {
      code: rawCode ?? rawError ?? 'expired_link',
      isExpired: true,
      userMessage:
        'This authentication link has expired. Please request a new verification or password reset email.',
    };
  }

  if (
    rawError === 'access_denied' ||
    combined.includes('invalid') ||
    combined.includes('already') ||
    combined.includes('not_found')
  ) {
    return {
      code: rawCode ?? rawError ?? 'invalid_link',
      isExpired: false,
      userMessage:
        'This authentication link is invalid or has already been used. Please sign in or request a new link.',
    };
  }

  return {
    code: rawCode ?? rawError ?? 'auth_callback_error',
    isExpired: false,
    userMessage:
      'We could not complete your authentication request. Please sign in or request a new link.',
  };
}

/**
 * Returns true if the URL search or hash contains Supabase Auth tokens or callback errors
 * that should be scrubbed from the browser address bar after processing.
 */
export function hasAuthUrlFragmentOrError(search: string, hash: string): boolean {
  const queryParams = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search);
  for (const k of SENSITIVE_QUERY_KEYS) {
    if (queryParams.has(k)) return true;
  }

  const hashClean = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!hashClean) return false;
  const hashParams = new URLSearchParams(hashClean);
  for (const k of SENSITIVE_HASH_KEYS) {
    if (hashParams.has(k)) return true;
  }
  const hashType = hashParams.get('type');
  if (hashType === 'recovery' || hashType === 'signup' || hashType === 'email') {
    return true;
  }
  return false;
}

/**
 * Computes a scrubbed relative URL with auth tokens and callback error parameters removed.
 * Returns null if the URL does not contain any auth fragments or error params.
 */
export function scrubAuthParamsFromUrl(locationLike: {
  pathname: string;
  search: string;
  hash: string;
}): string | null {
  if (!hasAuthUrlFragmentOrError(locationLike.search, locationLike.hash)) {
    return null;
  }

  const queryParams = new URLSearchParams(
    locationLike.search.startsWith('?') ? locationLike.search.slice(1) : locationLike.search
  );
  for (const k of SENSITIVE_QUERY_KEYS) {
    queryParams.delete(k);
  }
  const remainingSearch = queryParams.toString();
  const basePath = locationLike.pathname || '/';
  return remainingSearch ? `${basePath}?${remainingSearch}` : basePath;
}

/**
 * Converts raw Supabase Auth SDK error messages into clear, safe student-facing text.
 */
export function formatAuthErrorMessage(
  rawMessage: string | null | undefined,
  context: 'sign_in' | 'sign_up' | 'reset' | 'update_password' | 'resend'
): string {
  const msg = (rawMessage ?? '').trim();
  const low = msg.toLowerCase();

  if (
    low.includes('rate limit') ||
    low.includes('too many requests') ||
    low.includes('429') ||
    low.includes('for security purposes, you can only request this after')
  ) {
    return 'Too many requests. Please wait a minute before trying again.';
  }

  if (context === 'sign_in') {
    if (low.includes('email not confirmed')) {
      return 'Your email address has not been verified yet. Please check your inbox or resend the verification email.';
    }
    if (low.includes('invalid login credentials')) {
      return 'Incorrect email address or password. Please try again.';
    }
  }

  if (context === 'sign_up') {
    if (low.includes('already registered') || low.includes('already exists')) {
      return 'An account with this email address already exists. Please sign in or reset your password.';
    }
  }

  if (context === 'update_password') {
    if (low.includes('same password') || low.includes('different from the old')) {
      return 'Your new password must be different from your previous password.';
    }
    if (low.includes('session') || low.includes('expired') || low.includes('jwt')) {
      return 'Your password reset session has expired. Please request a new password reset email.';
    }
  }

  if (msg.length > 0) return msg;

  switch (context) {
    case 'sign_in':
      return 'Sign in failed. Please try again.';
    case 'sign_up':
      return 'Registration failed. Please try again.';
    case 'reset':
      return 'Password reset request failed. Please try again.';
    case 'update_password':
      return 'Could not update your password. Please try again.';
    case 'resend':
      return 'Could not resend verification email. Please try again.';
  }
}
