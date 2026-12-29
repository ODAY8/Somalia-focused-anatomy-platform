import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  HardDrive,
  RefreshCw,
  Smartphone,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import type { PwaCapabilities, PwaInstallStatus } from '../services/pwaCapabilities';
import type {
  CacheStorageDiagnostics,
  ServiceWorkerStatus,
} from '../services/swRegistration';

interface PwaInstallCardProps {
  capabilities: PwaCapabilities;
  installStatus: PwaInstallStatus;
  canPromptInstall: boolean;
  onTriggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onDismissInstall: () => void;
  swStatus: ServiceWorkerStatus;
  swError: string | null;
  cacheDiagnostics: CacheStorageDiagnostics;
  onApplySwUpdate: () => void;
  onRefreshCacheDiagnostics: () => Promise<void>;
  onClearAnatomyCaches: () => Promise<void>;
  showDeveloperDiagnostics?: boolean;
}

const SW_STATUS_LABELS: Record<ServiceWorkerStatus, string> = {
  unavailable: 'Unavailable',
  dev_skipped: 'Dev mode (skipped)',
  registering: 'Registering…',
  active: 'Active (v1)',
  update_available: 'Update ready',
  error: 'Registration error',
};

function formatBytes(bytes: number | null): string {
  if (bytes === null || !Number.isFinite(bytes)) return 'N/A';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(2)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

export const PwaInstallCard: React.FC<PwaInstallCardProps> = React.memo(
  ({
    capabilities,
    installStatus,
    canPromptInstall,
    onTriggerInstall,
    onDismissInstall,
    swStatus,
    swError,
    cacheDiagnostics,
    onApplySwUpdate,
    onRefreshCacheDiagnostics,
    onClearAnatomyCaches,
    showDeveloperDiagnostics = false,
  }) => {
    const [clearing, setClearing] = useState(false);
    const [clearedNotice, setClearedNotice] = useState(false);

    const handleClear = async () => {
      setClearing(true);
      setClearedNotice(false);
      try {
        await onClearAnatomyCaches();
        setClearedNotice(true);
        setTimeout(() => setClearedNotice(false), 3000);
      } finally {
        setClearing(false);
      }
    };

    return (
      <div
        data-testid="pwa-foundation-card"
        className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 space-y-3 text-xs shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
            <Smartphone className="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
            Offline Access &amp; App
          </span>
          <span
            data-testid="pwa-network-badge"
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium shrink-0 ${
              capabilities.isOnline
                ? 'border-[var(--status-success-border)] bg-[var(--status-success-bg)] text-[var(--status-success-text)]'
                : 'border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning-text)]'
            }`}
          >
            {capabilities.isOnline ? (
              <Wifi className="h-3 w-3" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3 w-3" aria-hidden="true" />
            )}
            {capabilities.isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          {capabilities.isOnline
            ? 'Models and lessons you open are saved automatically for offline study, so you can keep reviewing even without an internet connection.'
            : 'You are currently offline. Previously opened anatomy models and lessons remain available, and any new progress is saved safely on this device.'}
        </p>

        {/* Safe App Update Banner (never reloads automatically) */}
        {swStatus === 'update_available' && (
          <div
            role="status"
            data-testid="sw-update-banner"
            className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] p-3 text-xs text-[var(--accent-text)] flex flex-wrap items-center justify-between gap-2"
          >
            <span>A new version of Virtual Anatomy Lab is ready.</span>
            <button
              type="button"
              data-testid="sw-apply-update-btn"
              onClick={onApplySwUpdate}
              className="min-h-[44px] rounded-lg border border-[var(--accent-border)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:bg-[var(--bg-subtle)] shrink-0"
            >
              Apply Update
            </button>
          </div>
        )}

        {/* Install State */}
        {installStatus === 'installed' || capabilities.isStandaloneInstalled ? (
          <div
            data-testid="pwa-installed-badge"
            className="rounded-lg border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-2.5 text-xs text-[var(--status-success-text)] flex items-center gap-2"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Installed on this device for quick offline access.</span>
          </div>
        ) : canPromptInstall ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="pwa-install-btn"
              onClick={() => void onTriggerInstall()}
              className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-text)] transition hover:brightness-105"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Install Virtual Anatomy Lab
            </button>
            <button
              type="button"
              data-testid="pwa-install-dismiss-btn"
              onClick={onDismissInstall}
              className="min-h-[44px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              Not now
            </button>
          </div>
        ) : (
          <details
            data-testid="pwa-manual-install-help"
            className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]"
          >
            <summary className="cursor-pointer py-1 font-medium text-[var(--text-primary)]">
              How to install on your device
            </summary>
            <ul className="mt-2 list-disc pl-4 space-y-1.5 text-[11px] text-[var(--text-secondary)]">
              <li>
                <strong className="text-[var(--text-primary)]">Desktop Chrome / Edge:</strong> Open
                the browser menu or address bar install icon and select{' '}
                <em>Install Virtual Anatomy Lab</em>.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">Mobile browser:</strong> Tap the
                browser menu and choose <em>Add to Home screen</em> or <em>Install app</em>.
              </li>
            </ul>
          </details>
        )}

        {/* Student-Friendly Offline Storage Action */}
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
              <HardDrive className="h-3.5 w-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              Downloaded 3D Models
            </span>
            <button
              type="button"
              data-testid="sw-clear-caches-btn"
              disabled={clearing}
              onClick={() => void handleClear()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--status-warning-border)] hover:text-[var(--status-warning-text)] disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              {clearing ? 'Clearing…' : 'Clear Downloaded Models'}
            </button>
          </div>
          <p className="text-[11px] text-[var(--text-muted)] leading-snug">
            Frees device storage by removing downloaded 3D files. Your saved study progress and
            assessment history are never deleted.
          </p>
          {clearedNotice && (
            <div
              role="status"
              className="text-[11px] font-medium text-[var(--status-success-text)]"
            >
              Downloaded 3D models cleared. Your learning progress remains safe.
            </div>
          )}
        </div>

        {/* Explicit Developer-Only Diagnostics (Never exposed in production builds or normal student UI) */}
        {import.meta.env.DEV && showDeveloperDiagnostics && (
          <details
            data-testid="sw-cache-diagnostics"
            className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-app)] p-3 space-y-2 text-[11px]"
          >
            <summary className="cursor-pointer font-semibold text-[var(--text-secondary)]">
              Developer Diagnostics (Offline Cache &amp; SW)
            </summary>
            <div className="grid grid-cols-2 gap-1.5 pt-2 text-[var(--text-secondary)]">
              <div className="rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1.5">
                Manifest:{' '}
                <strong className="text-[var(--text-primary)]">
                  {capabilities.manifestLinkPresent ? 'Detected' : 'Missing'}
                </strong>
              </div>
              <div
                data-testid="sw-status-badge"
                className="rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1.5"
              >
                SW:{' '}
                <strong className="text-[var(--text-primary)]">
                  {SW_STATUS_LABELS[swStatus]}
                </strong>
              </div>
              <div className="rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1.5">
                Bg Sync:{' '}
                <strong className="text-[var(--text-primary)]">
                  {capabilities.backgroundSyncSupported ? 'Supported' : 'Fallback'}
                </strong>
              </div>
              <div className="rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] px-2 py-1.5">
                Storage:{' '}
                <strong data-testid="sw-storage-usage" className="text-[var(--text-primary)]">
                  {formatBytes(cacheDiagnostics.usageBytes)}
                </strong>
              </div>
            </div>
            {swError && (
              <div
                role="alert"
                className="rounded border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-2 text-[11px] text-[var(--status-danger-text)]"
              >
                {swError}
              </div>
            )}
            <div className="grid grid-cols-2 gap-1 text-[var(--text-muted)]">
              <div>App shell: {cacheDiagnostics.appShellCount}</div>
              <div>3D models: {cacheDiagnostics.anatomyModelsCount}</div>
              <div>Data JSON: {cacheDiagnostics.anatomyDataCount}</div>
              <div>Draco: {cacheDiagnostics.dracoCount}</div>
            </div>
            <button
              type="button"
              data-testid="sw-refresh-cache-btn"
              onClick={() => void onRefreshCacheDiagnostics()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh Diagnostics
            </button>
          </details>
        )}
      </div>
    );
  }
);

PwaInstallCard.displayName = 'PwaInstallCard';
