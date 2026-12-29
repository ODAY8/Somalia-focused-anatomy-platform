import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Cloud,
  Download,
  KeyRound,
  Laptop,
  LogIn,
  LogOut,
  Mail,
  RefreshCw,
  Shield,
  Upload,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import type { StorageDiagnostics } from '../services/storageAdapter';
import type { SyncStatus } from '../types/platform';
import {
  createProgressBackupEnvelope,
  mergeProgressBackup,
  parseAndPreviewBackup,
  type BackupImportPreview,
} from '../services/progressBackup';
import type { AnonymousMigrationPreview } from '../services/accountSyncService';
import type { AppRouteKey } from '../utils/appRouter';
import { useAuth } from '../contexts/AuthContext';
import { MIN_PASSWORD_LENGTH, validateNewPassword } from '../utils/authFlowHelpers';
import type { PwaCapabilities, PwaInstallStatus } from '../services/pwaCapabilities';
import type {
  CacheStorageDiagnostics,
  ServiceWorkerStatus,
} from '../services/swRegistration';
import { PwaInstallCard } from './PwaInstallCard';

interface AccountBackupPanelProps {
  route: AppRouteKey;
  progress: AnatomyLearningProgress;
  diagnostics: StorageDiagnostics;
  syncStatus: SyncStatus;
  lastSyncedAt?: string | null;
  pendingOutboxCount?: number;
  pendingMigrationPreview: AnonymousMigrationPreview | null;
  onConfirmAnonymousMigration: () => Promise<void>;
  onDismissAnonymousMigration: () => void;
  onSyncNow: () => Promise<void>;
  onNavigateRoute: (route: 'anatomy_lab' | 'account' | 'sign_in' | 'register') => void;
  onOpenRoleDashboard: () => void;
  onApplyImportedProgress: (merged: AnatomyLearningProgress) => void;
  pwaCapabilities: PwaCapabilities;
  pwaInstallStatus: PwaInstallStatus;
  canPromptInstall: boolean;
  onTriggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onDismissInstall: () => void;
  swStatus: ServiceWorkerStatus;
  swError: string | null;
  cacheDiagnostics: CacheStorageDiagnostics;
  onApplySwUpdate: () => void;
  onRefreshCacheDiagnostics: () => Promise<void>;
  onClearAnatomyCaches: () => Promise<void>;
  onClose: () => void;
}

const SYNC_STATUS_LABELS: Record<SyncStatus, string> = {
  local_only: 'Saved locally',
  sync_pending: 'Synchronization pending',
  syncing: 'Synchronizing…',
  synced: 'Synchronized',
  sync_failed: 'Synchronization failed',
  auth_required: 'Authentication required',
  offline: 'Offline',
};

function getSyncStatusTextClass(status: SyncStatus): string {
  switch (status) {
    case 'synced':
      return 'text-[var(--status-success-text)]';
    case 'sync_failed':
      return 'text-[var(--status-danger-text)]';
    case 'syncing':
      return 'text-[var(--accent-text)]';
    case 'sync_pending':
    case 'auth_required':
    case 'offline':
      return 'text-[var(--status-warning-text)]';
    case 'local_only':
    default:
      return 'text-[var(--text-primary)]';
  }
}

function formatRoleLabel(role: string | null | undefined): string {
  if (role === 'institution_admin') return 'Institution Admin';
  if (role === 'teacher') return 'Teacher';
  return 'Student';
}

function formatLastSynced(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function isDeveloperDiagnosticsEnabled(): boolean {
  if (!import.meta.env.DEV) return false;
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('devDiagnostics') === '1') return true;
    return window.localStorage.getItem('val_dev_diagnostics') === '1';
  } catch {
    return false;
  }
}

export const AccountBackupPanel: React.FC<AccountBackupPanelProps> = React.memo(
  ({
    route,
    progress,
    diagnostics,
    syncStatus,
    lastSyncedAt = null,
    pendingOutboxCount = 0,
    pendingMigrationPreview,
    onConfirmAnonymousMigration,
    onDismissAnonymousMigration,
    onSyncNow,
    onNavigateRoute,
    onOpenRoleDashboard,
    onApplyImportedProgress,
    pwaCapabilities,
    pwaInstallStatus,
    canPromptInstall,
    onTriggerInstall,
    onDismissInstall,
    swStatus,
    swError,
    cacheDiagnostics,
    onApplySwUpdate,
    onRefreshCacheDiagnostics,
    onClearAnatomyCaches,
    onClose,
  }) => {
    const auth = useAuth();
    const showDeveloperDiagnostics = isDeveloperDiagnosticsEnabled();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [authMessage, setAuthMessage] = useState<string | null>(null);
    const [authSubmitting, setAuthSubmitting] = useState(false);

    const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
    const [resendingVerification, setResendingVerification] = useState(false);
    const [resendMessage, setResendMessage] = useState<string | null>(null);

    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [recoverySubmitting, setRecoverySubmitting] = useState(false);
    const [recoveryError, setRecoveryError] = useState<string | null>(null);
    const [recoverySuccess, setRecoverySuccess] = useState<string | null>(null);

    const [editName, setEditName] = useState(auth.profile?.display_name ?? '');
    const [profileSaved, setProfileSaved] = useState(false);

    const [rawInput, setRawInput] = useState<string>('');
    const [preview, setPreview] = useState<BackupImportPreview | null>(null);
    const [importSuccess, setImportSuccess] = useState<boolean>(false);

    useEffect(() => {
      const onKeyDown = (ev: KeyboardEvent) => {
        if (ev.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    const handleSignIn = async (e: React.FormEvent) => {
      e.preventDefault();
      setAuthSubmitting(true);
      setAuthMessage(null);
      const res = await auth.signIn(email, password);
      setAuthSubmitting(false);
      if (res.ok) {
        setEmail('');
        setPassword('');
        onNavigateRoute('account');
      } else {
        setAuthMessage(res.error ?? 'Sign in failed.');
      }
    };

    const handleSignUp = async (e: React.FormEvent) => {
      e.preventDefault();
      if (authSubmitting) return;
      if (password.length < MIN_PASSWORD_LENGTH) {
        setAuthMessage(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
        return;
      }
      setAuthSubmitting(true);
      setAuthMessage(null);
      setResendMessage(null);
      const submittedEmail = email.trim();
      const res = await auth.signUp(submittedEmail, password, displayName);
      setAuthSubmitting(false);
      if (res.ok) {
        setEmail('');
        setPassword('');
        setDisplayName('');
        if (res.needsEmailVerification) {
          setPendingVerificationEmail(submittedEmail);
          setAuthMessage(
            'Account created. Please check your email and click the verification link to activate your account.'
          );
        } else {
          setPendingVerificationEmail(null);
          setAuthMessage('Account created and signed in.');
          onNavigateRoute('account');
        }
      } else {
        setAuthMessage(res.error ?? 'Registration failed.');
      }
    };

    const handleResendVerification = async (targetEmail: string) => {
      if (resendingVerification) return;
      const trimmed = targetEmail.trim();
      if (!trimmed) {
        setResendMessage('Please enter your email address first.');
        return;
      }
      setResendingVerification(true);
      setResendMessage(null);
      const res = await auth.resendVerificationEmail(trimmed);
      setResendingVerification(false);
      setResendMessage(
        res.ok
          ? 'Verification email sent. Please check your inbox and spam folder.'
          : res.error ?? 'Could not resend verification email.'
      );
    };

    const handleUpdateRecoveredPassword = async (e: React.FormEvent) => {
      e.preventDefault();
      if (recoverySubmitting) return;
      const validation = validateNewPassword(newPassword, confirmPassword);
      if (!validation.valid) {
        setRecoveryError(validation.error ?? 'Invalid password.');
        return;
      }
      setRecoverySubmitting(true);
      setRecoveryError(null);
      setRecoverySuccess(null);
      const res = await auth.updatePassword(newPassword, confirmPassword);
      setRecoverySubmitting(false);
      setNewPassword('');
      setConfirmPassword('');
      if (res.ok) {
        setRecoverySuccess('Your password has been updated. You are signed in with your new password.');
      } else {
        setRecoveryError(res.error ?? 'Could not update your password.');
      }
    };

    const handlePasswordReset = async () => {
      if (!email.trim()) {
        setAuthMessage('Enter your email address above first to request a password reset.');
        return;
      }
      setAuthSubmitting(true);
      const res = await auth.requestPasswordReset(email);
      setAuthSubmitting(false);
      setAuthMessage(
        res.ok
          ? 'Password reset email requested. Please check your inbox for the reset link.'
          : res.error ?? 'Password reset failed.'
      );
    };

    const handleSaveProfile = async () => {
      if (!editName.trim()) return;
      const res = await auth.updateOwnProfile({ display_name: editName.trim() });
      if (res.ok) {
        setProfileSaved(true);
        setTimeout(() => setProfileSaved(false), 2500);
      }
    };

    const handleExportJson = () => {
      const envelope = createProgressBackupEnvelope(progress);
      const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `virtual-anatomy-lab-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const handleFileUpload = (ev: React.ChangeEvent<HTMLInputElement>) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setRawInput(text);
        setPreview(parseAndPreviewBackup(text, progress));
        setImportSuccess(false);
      };
      reader.readAsText(file);
    };

    const handleConfirmMerge = () => {
      if (!preview?.valid || !preview.importedProgress) return;
      const merged = mergeProgressBackup(progress, preview.importedProgress);
      onApplyImportedProgress(merged);
      setImportSuccess(true);
      setPreview(null);
      setRawInput('');
    };

    const formattedLastSync = formatLastSynced(lastSyncedAt);

    const inputClass =
      'w-full min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-[var(--accent-primary)]';

    return (
      <aside
        data-testid="account-backup-panel"
        aria-label="Account and Study Data"
        className="w-full md:w-[420px] max-w-full bg-[var(--bg-app)] border-l border-[var(--border-default)] flex flex-col h-full overflow-hidden text-[var(--text-primary)] shrink-0 z-20 shadow-xl"
      >
        <div className="px-4 py-3 border-b border-[var(--border-default)] flex items-center justify-between gap-2 bg-[var(--bg-surface)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
              <User className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold tracking-tight text-[var(--text-primary)] truncate">
                {auth.user ? auth.profile?.display_name ?? auth.user.email : 'Account & Study Data'}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)] truncate">
                {auth.user
                  ? `${formatRoleLabel(auth.profile?.role)} · ${SYNC_STATUS_LABELS[syncStatus]}`
                  : 'Progress saved on this device'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-account-panel-btn"
            aria-label="Close Account Panel"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] transition hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sub-route Navigation */}
        <div
          role="tablist"
          aria-label="Account sections"
          className="grid grid-cols-3 border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs"
        >
          {[
            { id: 'account' as const, label: auth.user ? 'Profile & Sync' : 'Study Data' },
            { id: 'sign_in' as const, label: 'Sign In' },
            { id: 'register' as const, label: 'Register' },
          ].map((t) => {
            const active = route === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`account-route-tab-${t.id}`}
                onClick={() => {
                  setAuthMessage(null);
                  auth.clearError();
                  onNavigateRoute(t.id);
                }}
                className={`min-h-[44px] px-2 py-2.5 font-medium transition ${
                  active
                    ? 'border-b-2 border-[var(--accent-primary)] bg-[var(--bg-surface)] text-[var(--accent-text)] font-semibold'
                    : 'border-b-2 border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 pb-20 lg:pb-4 space-y-3.5 text-xs">
          {/* Auth Callback Error Banner (expired/invalid verification or recovery links) */}
          {auth.callbackError && (
            <div
              role="alert"
              data-testid="auth-callback-error-banner"
              className="rounded-xl border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3.5 space-y-2.5 text-[var(--status-danger-text)] shadow-sm"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 min-w-0">
                  <div className="text-xs font-semibold">
                    {auth.callbackError.isExpired
                      ? 'Authentication Link Expired'
                      : 'Authentication Link Invalid'}
                  </div>
                  <p className="text-[11px] leading-relaxed break-words">
                    {auth.callbackError.userMessage}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="callback-error-return-signin-btn"
                  onClick={() => {
                    auth.clearCallbackError();
                    setAuthMessage(null);
                    onNavigateRoute('sign_in');
                  }}
                  className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)]"
                >
                  Return to Sign In
                </button>
                <button
                  type="button"
                  data-testid="callback-error-dismiss-btn"
                  onClick={() => auth.clearCallbackError()}
                  className="min-h-[38px] rounded-lg px-2.5 py-1.5 text-[11px] font-medium underline hover:opacity-80"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Recovery Password Updated Confirmation */}
          {recoverySuccess && (
            <div
              role="status"
              data-testid="recovery-success-banner"
              className="rounded-xl border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3.5 flex items-start gap-2 text-[var(--status-success-text)] shadow-sm"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex-1 text-[11px] leading-relaxed">{recoverySuccess}</div>
              <button
                type="button"
                aria-label="Dismiss password update confirmation"
                onClick={() => setRecoverySuccess(null)}
                className="text-[11px] underline shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Set New Password Form — strictly gated to active authenticated PASSWORD_RECOVERY session */}
          {auth.isPasswordRecovery && auth.session && auth.user && (
            <form
              data-testid="password-recovery-form"
              onSubmit={handleUpdateRecoveredPassword}
              className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <KeyRound className="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                Set New Password
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Choose a new password for your account ({auth.user.email}). Your password must be at
                least {MIN_PASSWORD_LENGTH} characters long.
              </p>
              <div className="space-y-1">
                <label
                  htmlFor="val-recovery-new-password"
                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  New password
                </label>
                <input
                  id="val-recovery-new-password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  data-testid="recovery-new-password-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder={`New password (min ${MIN_PASSWORD_LENGTH} characters)`}
                  className={inputClass}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="val-recovery-confirm-password"
                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Confirm new password
                </label>
                <input
                  id="val-recovery-confirm-password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  data-testid="recovery-confirm-password-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                disabled={recoverySubmitting}
                data-testid="recovery-submit-btn"
                className="w-full min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {recoverySubmitting ? 'Updating password…' : 'Update Password'}
              </button>
              {recoveryError && (
                <div
                  role="alert"
                  data-testid="recovery-error-msg"
                  className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-2.5 text-[11px] text-[var(--status-danger-text)] break-words"
                >
                  {recoveryError}
                </div>
              )}
            </form>
          )}

          {/* Sign In View */}
          {route === 'sign_in' ? (
            <form
              data-testid="auth-signin-form"
              onSubmit={handleSignIn}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <LogIn className="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                Sign In to Sync Your Progress
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Sign in to access your study progress, lessons, and quiz history across devices.
              </p>
              {!auth.isConfigured && (
                <div
                  role="status"
                  className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-2.5 text-[11px] text-[var(--status-warning-text)]"
                >
                  Cloud sign-in is currently unavailable in this environment. You can continue
                  studying freely with all progress saved on this device.
                </div>
              )}
              <div className="space-y-1">
                <label
                  htmlFor="val-signin-email"
                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Email address
                </label>
                <input
                  id="val-signin-email"
                  type="email"
                  required
                  autoComplete="email"
                  data-testid="signin-email-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="val-signin-password"
                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Password
                </label>
                <input
                  id="val-signin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  data-testid="signin-password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting || !auth.isConfigured}
                data-testid="signin-submit-btn"
                className="w-full min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {authSubmitting ? 'Signing in…' : 'Sign In'}
              </button>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid="password-reset-btn"
                  onClick={handlePasswordReset}
                  disabled={authSubmitting || !auth.isConfigured}
                  className="inline-flex min-h-[44px] items-center text-[11px] font-medium text-[var(--accent-text)] hover:underline disabled:opacity-45"
                >
                  Forgot password? Send reset email
                </button>
                <button
                  type="button"
                  data-testid="signin-resend-verification-btn"
                  onClick={() => void handleResendVerification(email)}
                  disabled={resendingVerification || !auth.isConfigured}
                  className="inline-flex min-h-[44px] items-center text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline disabled:opacity-45"
                >
                  {resendingVerification ? 'Sending…' : 'Resend verification email'}
                </button>
              </div>
              {resendMessage && (
                <div
                  role="status"
                  data-testid="resend-feedback-msg"
                  className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-2.5 text-[11px] text-[var(--accent-text)] break-words"
                >
                  {resendMessage}
                </div>
              )}
              {(authMessage || auth.error) && (
                <div
                  role="alert"
                  data-testid="auth-feedback-msg"
                  className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-2.5 text-[11px] text-[var(--status-warning-text)] break-words"
                >
                  {authMessage || auth.error}
                </div>
              )}
            </form>
          ) : route === 'register' ? (
            /* Register View — Student role only (enforced by auth.users DB trigger) */
            <form
              data-testid="auth-register-form"
              onSubmit={handleSignUp}
              className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm"
            >
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <UserPlus className="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                Create Student Account
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
                Create a free student account to save and sync your anatomy progress across devices.
                Institutional teacher and admin access is assigned by your university administrator.
              </p>
              <div className="space-y-1">
                <label
                  htmlFor="val-register-name"
                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Full name
                </label>
                <input
                  id="val-register-name"
                  type="text"
                  required
                  autoComplete="name"
                  data-testid="register-name-input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="val-register-email"
                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Email address
                </label>
                <input
                  id="val-register-email"
                  type="email"
                  required
                  autoComplete="email"
                  data-testid="register-email-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className={inputClass}
                />
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="val-register-password"
                  className="block text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  Password (min {MIN_PASSWORD_LENGTH} characters)
                </label>
                <input
                  id="val-register-password"
                  type="password"
                  required
                  minLength={MIN_PASSWORD_LENGTH}
                  autoComplete="new-password"
                  data-testid="register-password-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={`Password (min ${MIN_PASSWORD_LENGTH} characters)`}
                  className={inputClass}
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting || !auth.isConfigured}
                data-testid="register-submit-btn"
                className="w-full min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {authSubmitting ? 'Creating account…' : 'Create Student Account'}
              </button>
              {pendingVerificationEmail && (
                <div
                  role="status"
                  data-testid="verification-pending-box"
                  className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 space-y-2 text-[11px] text-[var(--accent-text)]"
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Verification Email Sent
                  </div>
                  <p className="leading-relaxed">
                    We sent a verification link to <strong>{pendingVerificationEmail}</strong>.
                    Didn&apos;t receive it?
                  </p>
                  <button
                    type="button"
                    data-testid="resend-verification-btn"
                    disabled={resendingVerification || !auth.isConfigured}
                    onClick={() => void handleResendVerification(pendingVerificationEmail)}
                    className="min-h-[38px] rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-text)] transition hover:brightness-105 disabled:opacity-45"
                  >
                    {resendingVerification ? 'Resending…' : 'Resend verification email'}
                  </button>
                  {resendMessage && (
                    <div data-testid="resend-feedback-msg" className="text-[11px] break-words">
                      {resendMessage}
                    </div>
                  )}
                </div>
              )}
              {(authMessage || auth.error) && (
                <div
                  role="alert"
                  data-testid="auth-feedback-msg"
                  className="rounded-lg border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-2.5 text-[11px] text-[var(--status-warning-text)] break-words"
                >
                  {authMessage || auth.error}
                </div>
              )}
            </form>
          ) : (
            <>
              {/* Authenticated Profile Card */}
              {auth.user && (
                <div
                  data-testid="authenticated-profile-card"
                  className="rounded-xl border border-[var(--accent-border)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                      <Shield className="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                      Your Account
                    </div>
                    <span
                      data-testid="profile-role-badge"
                      className="rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--accent-text)]"
                    >
                      {auth.profile?.role ?? 'student'}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-muted)] break-all">{auth.user.email}</div>

                  <div className="space-y-1">
                    <label
                      htmlFor="val-profile-display-name"
                      className="block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      Display name
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="val-profile-display-name"
                        type="text"
                        data-testid="profile-display-name-input"
                        value={editName || auth.profile?.display_name || ''}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 min-w-0 min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] px-3 py-2 text-xs text-[var(--text-primary)]"
                      />
                      <button
                        type="button"
                        data-testid="profile-save-btn"
                        onClick={handleSaveProfile}
                        className="min-h-[44px] shrink-0 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                  {profileSaved && (
                    <div
                      role="status"
                      className="text-[11px] font-medium text-[var(--status-success-text)]"
                    >
                      Display name saved.
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      data-testid="open-role-dashboard-btn"
                      onClick={onOpenRoleDashboard}
                      className="flex-1 min-w-[160px] min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
                    >
                      Open{' '}
                      {auth.profile?.role === 'institution_admin'
                        ? 'Institution Dashboard'
                        : auth.profile?.role === 'teacher'
                          ? 'Teacher Dashboard'
                          : 'Student Dashboard'}
                    </button>
                    <button
                      type="button"
                      data-testid="sync-now-btn"
                      onClick={() => void onSyncNow()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-border)]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Sync Now
                    </button>
                    <button
                      type="button"
                      data-testid="signout-btn"
                      onClick={() => void auth.signOut()}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3 py-2 text-xs font-medium text-[var(--status-danger-text)] transition hover:brightness-105"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign Out
                    </button>
                  </div>
                </div>
              )}

              {/* Previous Device Study Progress Migration Prompt */}
              {auth.user && pendingMigrationPreview?.hasData && (
                <div
                  role="region"
                  aria-label="Merge Progress Saved on This Device"
                  data-testid="anonymous-migration-prompt"
                  className="rounded-xl border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 space-y-2.5 text-xs text-[var(--status-warning-text)]"
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <Cloud className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Earlier Progress Found on This Device
                  </div>
                  <p className="text-[11px] leading-relaxed">
                    Would you like to add your earlier study progress from this device to your
                    account? Your existing account progress will never be overwritten.
                  </p>
                  <ul className="list-disc pl-4 text-[11px] space-y-0.5">
                    <li>Explored structures: {pendingMigrationPreview.exploredConcepts}</li>
                    <li>Completed lessons: {pendingMigrationPreview.completedLessons}</li>
                    <li>Completed quizzes &amp; exams: {pendingMigrationPreview.assessmentAttempts}</li>
                    <li>
                      Cases / Simulations: {pendingMigrationPreview.casesStarted} /{' '}
                      {pendingMigrationPreview.simulationsStarted}
                    </li>
                  </ul>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      data-testid="confirm-anon-migration-btn"
                      onClick={() => void onConfirmAnonymousMigration()}
                      className="flex-1 min-h-[44px] rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] px-3 py-2 text-xs font-semibold text-[var(--status-success-text)] transition hover:brightness-105"
                    >
                      Add to My Account
                    </button>
                    <button
                      type="button"
                      data-testid="dismiss-anon-migration-btn"
                      onClick={onDismissAnonymousMigration}
                      className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-subtle)]"
                    >
                      Keep Separate
                    </button>
                  </div>
                </div>
              )}

              {/* Student-Friendly Learning Progress & Sync Card */}
              <div
                data-testid="storage-diagnostics-card"
                className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm"
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                  <Laptop className="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                  Learning Progress &amp; Sync
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 mt-0.5 text-[var(--status-success-text)]"
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <div className="font-medium text-[var(--text-primary)]">
                        Saved automatically on this device
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Your explored structures, completed lessons, and quiz results are stored
                        locally as you study.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-2.5">
                    <Cloud
                      className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-primary)]"
                      aria-hidden="true"
                    />
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-medium text-[var(--text-primary)]">
                          Cloud synchronization
                        </span>
                        <strong
                          data-testid="sync-status-badge"
                          className={`text-[11px] ${getSyncStatusTextClass(syncStatus)}`}
                        >
                          {SYNC_STATUS_LABELS[syncStatus]}
                          {pendingOutboxCount > 0 ? ` (${pendingOutboxCount})` : ''}
                        </strong>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {auth.user
                          ? auth.isConfigured
                            ? 'Signed in — your progress syncs automatically when you are online.'
                            : 'Cloud sync is unavailable in this environment; progress remains saved on this device.'
                          : auth.isConfigured
                            ? 'Not signed in — sign in or create a free account to sync progress across devices.'
                            : 'Studying on this device without cloud sync.'}
                      </p>
                      {auth.user && formattedLastSync && (
                        <div
                          data-testid="last-synced-at"
                          className="inline-flex items-center gap-1 pt-0.5 text-[11px] text-[var(--text-muted)]"
                        >
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          Last synced at {formattedLastSync}
                        </div>
                      )}
                    </div>
                  </div>

                  {!auth.user && auth.isConfigured && (
                    <button
                      type="button"
                      onClick={() => onNavigateRoute('sign_in')}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      Sign In to Enable Cloud Sync
                    </button>
                  )}
                </div>

                {/* Explicit Developer-Only Storage Diagnostics (Dead-code eliminated in production builds) */}
                {import.meta.env.DEV && showDeveloperDiagnostics && (
                  <details
                    data-testid="developer-storage-diagnostics"
                    className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-app)] p-2.5 text-[11px]"
                  >
                    <summary className="cursor-pointer font-semibold text-[var(--text-secondary)]">
                      Developer Diagnostics (Local Storage)
                    </summary>
                    <div className="grid grid-cols-2 gap-1.5 pt-2 text-[var(--text-secondary)]">
                      <div>Backend: {diagnostics.activeBackend}</div>
                      <div>Migration: {diagnostics.migrationState}</div>
                      <div className="col-span-2 truncate">Scope: {diagnostics.userScopeId}</div>
                    </div>
                  </details>
                )}
              </div>

              {/* Offline Access & App Installation */}
              <PwaInstallCard
                capabilities={pwaCapabilities}
                installStatus={pwaInstallStatus}
                canPromptInstall={canPromptInstall}
                onTriggerInstall={onTriggerInstall}
                onDismissInstall={onDismissInstall}
                swStatus={swStatus}
                swError={swError}
                cacheDiagnostics={cacheDiagnostics}
                onApplySwUpdate={onApplySwUpdate}
                onRefreshCacheDiagnostics={onRefreshCacheDiagnostics}
                onClearAnatomyCaches={onClearAnatomyCaches}
                showDeveloperDiagnostics={showDeveloperDiagnostics}
              />

              {/* Backup & Restore Progress */}
              <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-sm">
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    Backup &amp; Restore Progress
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Download a personal copy of your study history or restore from a previous
                    backup without losing existing progress.
                  </p>
                </div>

                <button
                  type="button"
                  data-testid="export-backup-btn"
                  onClick={handleExportJson}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Download Progress Backup
                </button>

                <div className="border-t border-[var(--border-default)] pt-3 space-y-2.5">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">
                    Restore from Backup
                  </div>
                  <label className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] cursor-pointer transition hover:border-[var(--accent-border)] focus-within:outline-2 focus-within:outline-[var(--focus-ring)]">
                    <Upload className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                    Choose Backup File
                    <input
                      type="file"
                      accept="application/json,.json"
                      onChange={handleFileUpload}
                      className="sr-only"
                    />
                  </label>
                  <div className="space-y-1">
                    <label
                      htmlFor="val-import-backup-json"
                      className="block text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      Or paste backup file contents
                    </label>
                    <textarea
                      id="val-import-backup-json"
                      data-testid="import-backup-textarea"
                      aria-label="Paste backup JSON to preview"
                      rows={3}
                      value={rawInput}
                      onChange={(e) => setRawInput(e.target.value)}
                      placeholder="Paste your saved backup file contents here…"
                      className="w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg-app)] p-2.5 text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    data-testid="preview-import-btn"
                    disabled={!rawInput.trim()}
                    onClick={() => {
                      setPreview(parseAndPreviewBackup(rawInput, progress));
                      setImportSuccess(false);
                    }}
                    className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent-border)] disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    Preview Restore
                  </button>
                  {preview && !preview.valid && (
                    <div
                      role="alert"
                      data-testid="import-preview-error"
                      className="rounded-lg border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-2.5 text-[11px] text-[var(--status-danger-text)] flex items-start gap-2"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="break-words">{preview.error}</span>
                    </div>
                  )}
                  {preview?.valid && preview.counts && (
                    <div
                      data-testid="import-preview-valid"
                      className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 space-y-2 text-[11px] text-[var(--accent-text)]"
                    >
                      <div className="font-semibold">Ready to Add to Your Progress:</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[var(--text-primary)]">
                        <li>New explored structures: {preview.counts.newExploredConcepts}</li>
                        <li>New completed lessons: {preview.counts.newCompletedLessons}</li>
                        <li>New quiz &amp; exam results: {preview.counts.newAssessmentAttempts}</li>
                      </ul>
                      <button
                        type="button"
                        data-testid="confirm-import-merge-btn"
                        onClick={handleConfirmMerge}
                        className="w-full min-h-[44px] rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] py-2 text-xs font-semibold text-[var(--status-success-text)] transition hover:brightness-105"
                      >
                        Restore &amp; Keep Existing Progress
                      </button>
                    </div>
                  )}
                  {importSuccess && (
                    <div
                      role="status"
                      data-testid="import-merge-success"
                      className="rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-2.5 text-[11px] text-[var(--status-success-text)] flex items-center gap-2"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Backup restored safely without removing your existing progress.</span>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </aside>
    );
  }
);

AccountBackupPanel.displayName = 'AccountBackupPanel';
