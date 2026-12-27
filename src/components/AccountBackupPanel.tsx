import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  Lock,
  Shield,
  Upload,
  User,
  X,
} from 'lucide-react';
import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import type { StorageDiagnostics } from '../services/storageAdapter';
import {
  createProgressBackupEnvelope,
  mergeProgressBackup,
  parseAndPreviewBackup,
  type BackupImportPreview,
} from '../services/progressBackup';
import type { AppRouteKey } from '../utils/appRouter';

interface AccountBackupPanelProps {
  route: AppRouteKey;
  progress: AnatomyLearningProgress;
  diagnostics: StorageDiagnostics;
  onNavigateRoute: (route: 'anatomy_lab' | 'account' | 'sign_in' | 'register') => void;
  onApplyImportedProgress: (merged: AnatomyLearningProgress) => void;
  onClose: () => void;
}

export const AccountBackupPanel: React.FC<AccountBackupPanelProps> = React.memo(
  ({
    route,
    progress,
    diagnostics,
    onNavigateRoute,
    onApplyImportedProgress,
    onClose,
  }) => {
    const [rawInput, setRawInput] = useState<string>('');
    const [preview, setPreview] = useState<BackupImportPreview | null>(null);
    const [importSuccess, setImportSuccess] = useState<boolean>(false);

    const handleExportJson = () => {
      const envelope = createProgressBackupEnvelope(progress);
      const blob = new Blob([JSON.stringify(envelope, null, 2)], {
        type: 'application/json',
      });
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

    const handlePreviewPaste = () => {
      setPreview(parseAndPreviewBackup(rawInput, progress));
      setImportSuccess(false);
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
        aria-label="Account, Local Storage & Progress Backup"
        className="w-full md:w-[420px] max-w-full bg-slate-950/95 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-100 shrink-0 z-20"
      >
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80">
          <div className="flex items-center gap-2 min-w-0">
            <User className="h-4 w-4 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-xs font-bold tracking-tight text-white truncate">
                Account &amp; Local Storage
              </h2>
              <p className="text-[10px] text-slate-400 truncate">
                Anonymous offline mode · Cloud auth not active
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
            { id: 'account' as const, label: 'Backup & Storage' },
            { id: 'sign_in' as const, label: 'Sign In (UI)' },
            { id: 'register' as const, label: 'Register (Closed)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              data-testid={`account-route-tab-${t.id}`}
              onClick={() => onNavigateRoute(t.id)}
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
          {route === 'sign_in' ? (
            <div
              data-testid="auth-signin-placeholder"
              className="rounded-lg border border-amber-500/30 bg-slate-900/80 p-3 space-y-2.5"
            >
              <div className="flex items-center gap-1.5 text-amber-200 font-semibold">
                <Lock className="h-4 w-4 text-amber-400" />
                Sign-In UI Foundation (Placeholder)
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Live cloud authentication is <strong>not active</strong> in Phase 5B-22. You can
                continue using the full 3D Anatomy Lab, assessments, cases, simulations, and local
                backups anonymously offline.
              </p>
              <div className="space-y-1.5 opacity-60">
                <input
                  type="email"
                  disabled
                  placeholder="institutional-email@university.edu (disabled)"
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px]"
                />
                <input
                  type="password"
                  disabled
                  placeholder="Password (authentication not enabled)"
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px]"
                />
                <button
                  type="button"
                  disabled
                  className="w-full rounded border border-slate-700 bg-slate-800 py-1.5 text-[11px] text-slate-400 cursor-not-allowed"
                >
                  Sign In Unavailable (Placeholder)
                </button>
              </div>
            </div>
          ) : route === 'register' ? (
            <div
              data-testid="auth-register-placeholder"
              className="rounded-lg border border-amber-500/30 bg-slate-900/80 p-3 space-y-2"
            >
              <div className="flex items-center gap-1.5 text-amber-200 font-semibold">
                <Shield className="h-4 w-4 text-amber-400" />
                Registration Placeholder (Public Registration Disabled)
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                Public account registration is <strong>intentionally disabled</strong>. Future
                institutional onboarding will use verified invite-only role assignment backed by
                PostgreSQL Row-Level Security.
              </p>
            </div>
          ) : (
            <>
              {/* Storage Diagnostics */}
              <div
                data-testid="storage-diagnostics-card"
                className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 font-semibold text-white">
                  <Database className="h-3.5 w-3.5 text-cyan-400" />
                  Local-First Storage Status
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px] text-slate-300 pt-1">
                  <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
                    Backend: <strong className="text-cyan-300">{diagnostics.activeBackend}</strong>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
                    Migration: <strong className="text-emerald-300">{diagnostics.migrationState}</strong>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
                    User Scope: <strong>{diagnostics.userScopeId}</strong>
                  </div>
                  <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
                    Cloud Sync: <strong className="text-amber-300">Not Active</strong>
                  </div>
                </div>
              </div>

              {/* Export Backup */}
              <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2">
                <div className="font-semibold text-white">Export Study Progress Backup</div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Downloads a portable JSON backup of your explored structures, assessments,
                  spaced repetition, dissection, cases, simulations, and study plan. Contains zero
                  secrets or auth tokens.
                </p>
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
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Validates schema compatibility and previews incoming records before performing a
                  non-destructive merge that preserves your existing local progress.
                </p>

                <label className="inline-flex items-center gap-1.5 rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[10px] text-slate-200 cursor-pointer hover:border-cyan-500/40">
                  <Upload className="h-3 w-3 text-cyan-400" />
                  Choose Backup JSON File
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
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
                  onClick={handlePreviewPaste}
                  className="rounded border border-slate-700 bg-slate-950 px-2.5 py-1 text-[10px] text-slate-200 disabled:opacity-40 hover:border-cyan-500/40"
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
                    <div className="font-semibold">
                      Valid Backup (Schema {preview.schemaVersion}) — Ready to Merge:
                    </div>
                    <ul className="list-disc pl-4 space-y-0.5 text-slate-200">
                      <li>New explored concepts: {preview.counts.newExploredConcepts}</li>
                      <li>New completed lessons: {preview.counts.newCompletedLessons}</li>
                      <li>New assessment attempts: {preview.counts.newAssessmentAttempts}</li>
                      <li>New cases / simulations: {preview.counts.newCases} / {preview.counts.newSimulations}</li>
                    </ul>
                    <button
                      type="button"
                      data-testid="confirm-import-merge-btn"
                      onClick={handleConfirmMerge}
                      className="w-full rounded border border-emerald-500/50 bg-emerald-500/20 py-1.5 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30"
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
