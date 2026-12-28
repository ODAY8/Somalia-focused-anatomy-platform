import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  LogIn,
  LogOut,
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

export const AccountBackupPanel: React.FC<AccountBackupPanelProps> = React.memo(
  ({
    route,
    progress,
    diagnostics,
    syncStatus,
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
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [authMessage, setAuthMessage] = useState<string | null>(null);
    const [authSubmitting, setAuthSubmitting] = useState(false);

    const [editName, setEditName] = useState(auth.profile?.display_name ?? '');
    const [profileSaved, setProfileSaved] = useState(false);

    const [rawInput, setRawInput] = useState<string>('');
    const [preview, setPreview] = useState<BackupImportPreview | null>(null);
    const [importSuccess, setImportSuccess] = useState<boolean>(false);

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
      setAuthSubmitting(true);
      setAuthMessage(null);
      const res = await auth.signUp(email, password, displayName);
      setAuthSubmitting(false);
      if (res.ok) {
        setEmail('');
        setPassword('');
        setDisplayName('');
        if (res.needsEmailVerification) {
          setAuthMessage('Account created (Student role). Please check your email to verify.');
        } else {
          setAuthMessage('Account created and signed in with Student role.');
          onNavigateRoute('account');
        }
      } else {
        setAuthMessage(res.error ?? 'Registration failed.');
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
          ? 'Password reset email requested (check local Mailpit at port 55324 in dev).'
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

    return (
      <aside
        data-testid="account-backup-panel"
        aria-label="Account, Authentication & Local Storage"
        className="w-full md:w-[420px] max-w-full bg-slate-950/95 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-100 shrink-0 z-20"
      >
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80">
          <div className="flex items-center gap-2 min-w-0">
            <User className="h-4 w-4 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xs font-bold tracking-tight text-white truncate">
                {auth.user ? auth.profile?.display_name ?? auth.user.email : 'Account & Local Storage'}
              </h2>
              <p className="text-[10px] text-slate-400 truncate">
                {auth.user
                  ? `Role: ${auth.profile?.role ?? 'student'} · ${SYNC_STATUS_LABELS[syncStatus]}`
                  : 'Anonymous offline mode · Local Supabase Auth ready'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-account-panel-btn"
            aria-label="Close Account Panel"
            onClick={onClose}
            className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Sub-route Navigation */}
        <div className="grid grid-cols-3 border-b border-slate-800 bg-slate-900/50 text-[10px]">
          {[
            { id: 'account' as const, label: auth.user ? 'Profile & Sync' : 'Backup & Storage' },
            { id: 'sign_in' as const, label: 'Sign In' },
            { id: 'register' as const, label: 'Register' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`account-route-tab-${t.id}`}
              onClick={() => {
                setAuthMessage(null);
                auth.clearError();
                onNavigateRoute(t.id);
              }}
              className={`py-2 font-medium transition ${
                route === t.id
                  ? 'text-cyan-300 border-b-2 border-cyan-400 bg-slate-900/70'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
          {/* Sign In View */}
          {route === 'sign_in' ? (
            <form
              data-testid="auth-signin-form"
              onSubmit={handleSignIn}
              className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-cyan-200 font-semibold">
                <LogIn className="h-4 w-4 text-cyan-400" />
                Sign In to Virtual Anatomy Lab
              </div>
              {!auth.isConfigured && (
                <div className="rounded border border-amber-500/40 bg-amber-500/10 p-2 text-[10px] text-amber-200">
                  Supabase environment variables are not configured. Anonymous offline study remains
                  fully available.
                </div>
              )}
              <input
                type="email"
                required
                data-testid="signin-email-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-100"
              />
              <input
                type="password"
                required
                data-testid="signin-password-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-100"
              />
              <button
                type="submit"
                disabled={authSubmitting || !auth.isConfigured}
                data-testid="signin-submit-btn"
                className="w-full rounded border border-cyan-500/50 bg-cyan-500/20 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-40"
              >
                {authSubmitting ? 'Signing in…' : 'Sign In'}
              </button>
              <button
                type="button"
                data-testid="password-reset-btn"
                onClick={handlePasswordReset}
                disabled={authSubmitting || !auth.isConfigured}
                className="text-[10px] text-cyan-300 hover:underline"
              >
                Forgot password? Send reset email
              </button>
              {(authMessage || auth.error) && (
                <div
                  data-testid="auth-feedback-msg"
                  className="rounded border border-slate-700 bg-slate-950 p-2 text-[10px] text-amber-200"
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
              className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-cyan-200 font-semibold">
                <UserPlus className="h-4 w-4 text-cyan-400" />
                Create Student Account
              </div>
              <p className="text-[10px] text-slate-400 leading-relaxed">
                Public registration always creates an active <strong>Student</strong> account via
                trusted server-side provisioning. Teacher and Institution Admin roles are granted
                only by authorized institutional administrators.
              </p>
              <input
                type="text"
                required
                data-testid="register-name-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Display name"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-100"
              />
              <input
                type="email"
                required
                data-testid="register-email-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-100"
              />
              <input
                type="password"
                required
                minLength={6}
                data-testid="register-password-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 characters)"
                className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] text-slate-100"
              />
              <button
                type="submit"
                disabled={authSubmitting || !auth.isConfigured}
                data-testid="register-submit-btn"
                className="w-full rounded border border-cyan-500/50 bg-cyan-500/20 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30 disabled:opacity-40"
              >
                {authSubmitting ? 'Creating account…' : 'Create Student Account'}
              </button>
              {(authMessage || auth.error) && (
                <div
                  data-testid="auth-feedback-msg"
                  className="rounded border border-slate-700 bg-slate-950 p-2 text-[10px] text-amber-200"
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
                  className="rounded-lg border border-cyan-500/40 bg-slate-900/90 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold text-white">
                      <Shield className="h-4 w-4 text-cyan-400" />
                      Signed-In Profile
                    </div>
                    <span
                      data-testid="profile-role-badge"
                      className="rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[9px] uppercase text-cyan-200"
                    >
                      {auth.profile?.role ?? 'student'}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">{auth.user.email}</div>

                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      data-testid="profile-display-name-input"
                      value={editName || auth.profile?.display_name || ''}
                      onChange={(e) => setEditName(e.target.value)}
                      className="flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100"
                    />
                    <button
                      type="button"
                      data-testid="profile-save-btn"
                      onClick={handleSaveProfile}
                      className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[10px] text-cyan-100"
                    >
                      Save
                    </button>
                  </div>
                  {profileSaved && (
                    <div className="text-[10px] text-emerald-300">Profile display name saved.</div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      type="button"
                      data-testid="open-role-dashboard-btn"
                      onClick={onOpenRoleDashboard}
                      className="flex-1 rounded border border-cyan-500/50 bg-cyan-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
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
                      className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[10px] text-slate-200 hover:border-cyan-500/40"
                    >
                      <RefreshCw className="h-3 w-3" /> Sync
                    </button>
                    <button
                      type="button"
                      data-testid="signout-btn"
                      onClick={() => void auth.signOut()}
                      className="inline-flex items-center gap-1 rounded border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-[10px] text-rose-200 hover:bg-rose-500/25"
                    >
                      <LogOut className="h-3 w-3" /> Sign Out
                    </button>
                  </div>
                </div>
              )}

              {/* Anonymous-to-Account Migration Prompt (Preview Before Merge!) */}
              {auth.user && pendingMigrationPreview?.hasData && (
                <div
                  data-testid="anonymous-migration-prompt"
                  className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-2 text-[11px] text-amber-100"
                >
                  <div className="font-semibold flex items-center gap-1.5">
                    <Cloud className="h-4 w-4 text-amber-400" />
                    Local Anonymous Progress Detected
                  </div>
                  <p className="text-[10px] text-amber-100/90">
                    Would you like to merge your local anonymous study progress into your account?
                    Existing account data will never be overwritten, and your local backup is
                    retained.
                  </p>
                  <ul className="list-disc pl-4 text-[10px] space-y-0.5">
                    <li>Explored concepts: {pendingMigrationPreview.exploredConcepts}</li>
                    <li>Completed lessons: {pendingMigrationPreview.completedLessons}</li>
                    <li>Assessment attempts: {pendingMigrationPreview.assessmentAttempts}</li>
                    <li>Cases / Simulations: {pendingMigrationPreview.casesStarted} / {pendingMigrationPreview.simulationsStarted}</li>
                  </ul>
                  <div className="flex gap-2 pt-1">
                    <button
                      type="button"
                      data-testid="confirm-anon-migration-btn"
                      onClick={() => void onConfirmAnonymousMigration()}
                      className="flex-1 rounded border border-emerald-500/50 bg-emerald-500/20 py-1 text-[10px] font-semibold text-emerald-100"
                    >
                      Merge &amp; Sync to Account
                    </button>
                    <button
                      type="button"
                      data-testid="dismiss-anon-migration-btn"
                      onClick={onDismissAnonymousMigration}
                      className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10px] text-slate-300"
                    >
                      Keep Separate
                    </button>
                  </div>
                </div>
              )}

              {/* Storage & Sync Diagnostics */}
              <div
                data-testid="storage-diagnostics-card"
                className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  <Database className="h-3.5 w-3.5 text-cyan-400" />
                  Local-First Storage &amp; Sync Status
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-300 pt-1">
                  <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
                    Backend: <strong className="text-cyan-300">{diagnostics.activeBackend}</strong>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
                    Migration: <strong className="text-emerald-300">{diagnostics.migrationState}</strong>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1 truncate">
                    Scope: <strong>{diagnostics.userScopeId}</strong>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
                    Sync:{' '}
                    <strong data-testid="sync-status-badge" className="text-amber-300">
                      {SYNC_STATUS_LABELS[syncStatus]}
                      {pendingOutboxCount > 0 ? ` (${pendingOutboxCount})` : ''}
                    </strong>
                  </div>
                </div>
              </div>

              {/* PWA Foundation, Service Worker & Offline Cache */}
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
              />

              {/* Export Backup */}
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2">
                <div className="font-semibold text-white">Export Study Progress Backup</div>
                <button
                  type="button"
                  data-testid="export-backup-btn"
                  onClick={handleExportJson}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Progress JSON
                </button>
              </div>

              {/* Import & Non-Destructive Merge */}
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2">
                <div className="font-semibold text-white">Import &amp; Merge Backup</div>
                <label className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[10px] text-slate-200 cursor-pointer hover:border-cyan-500/40">
                  <Upload className="h-3 w-3 text-cyan-400" />
                  Choose Backup JSON File
                  <input type="file" accept="application/json,.json" onChange={handleFileUpload} className="hidden" />
                </label>
                <textarea
                  data-testid="import-backup-textarea"
                  aria-label="Paste backup JSON to preview"
                  rows={3}
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  placeholder="Or paste Virtual Anatomy Lab backup JSON here…"
                  className="w-full rounded border border-slate-800 bg-slate-950 p-2 text-[10px] text-slate-200 font-mono"
                />
                <button
                  type="button"
                  data-testid="preview-import-btn"
                  disabled={!rawInput.trim()}
                  onClick={() => {
                    setPreview(parseAndPreviewBackup(rawInput, progress));
                    setImportSuccess(false);
                  }}
                  className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[10px] text-slate-200 disabled:opacity-40"
                >
                  Validate &amp; Preview Import
                </button>
                {preview && !preview.valid && (
                  <div
                    data-testid="import-preview-error"
                    className="rounded border border-rose-500/40 bg-rose-500/15 p-2 text-[10px] text-rose-100 flex items-start gap-1.5"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-rose-400" />
                    <span>{preview.error}</span>
                  </div>
                )}
                {preview?.valid && preview.counts && (
                  <div
                    data-testid="import-preview-valid"
                    className="rounded border border-cyan-500/40 bg-cyan-500/10 p-2.5 space-y-2 text-[10px] text-cyan-100"
                  >
                    <div className="font-semibold">Valid Backup — Ready to Merge:</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-200">
                      <li>New explored concepts: {preview.counts.newExploredConcepts}</li>
                      <li>New completed lessons: {preview.counts.newCompletedLessons}</li>
                      <li>New assessment attempts: {preview.counts.newAssessmentAttempts}</li>
                    </ul>
                    <button
                      type="button"
                      data-testid="confirm-import-merge-btn"
                      onClick={handleConfirmMerge}
                      className="w-full rounded border border-emerald-500/50 bg-emerald-500/20 py-1.5 text-[11px] font-semibold text-emerald-100"
                    >
                      Confirm Non-Destructive Merge
                    </button>
                  </div>
                )}
                {importSuccess && (
                  <div
                    data-testid="import-merge-success"
                    className="rounded border border-emerald-500/40 bg-emerald-500/15 p-2 text-[10px] text-emerald-100 flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    Backup merged safely without deleting existing local progress.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    );
  }
);

AccountBackupPanel.displayName = 'AccountBackupPanel';
