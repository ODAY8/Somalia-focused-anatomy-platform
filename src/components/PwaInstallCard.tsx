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
  }) => {
    const [clearing, setClearing] = useState(false);

    const handleClear = async () => {
      setClearing(true);
      try {
        await onClearAnatomyCaches();
      } finally {
        setClearing(false);
      }
    };

    return (
      <div
        data-testid="pwa-foundation-card"
        className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Smartphone className="h-3.5 w-3.5 text-cyan-400" />
            App Installation &amp; Offline Cache
          </span>
          <span
            data-testid="pwa-network-badge"
            className={`inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] ${
              capabilities.isOnline
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
            }`}
          >
            {capabilities.isOnline ? <Wifi className="h-2.5 w-2.5" /> : <WifiOff className="h-2.5 w-2.5" />}
            {capabilities.isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        {/* Safe Service Worker Update Banner (never reloads automatically) */}
        {swStatus === 'update_available' && (
          <div
            data-testid="sw-update-banner"
            className="rounded border border-cyan-500/40 bg-cyan-500/15 p-2 text-[10px] text-cyan-100 flex items-center justify-between gap-2"
          >
            <span>A new version of Virtual Anatomy Lab is ready.</span>
            <button
              type="button"
              data-testid="sw-apply-update-btn"
              onClick={onApplySwUpdate}
              className="rounded border border-cyan-400/60 bg-cyan-500/30 px-2 py-1 font-semibold text-white hover:bg-cyan-500/40 shrink-0"
            >
              Apply Update
            </button>
          </div>
        )}

        {/* Install State */}
        {installStatus === 'installed' || capabilities.isStandaloneInstalled ? (
          <div
            data-testid="pwa-installed-badge"
            className="rounded border border-emerald-500/40 bg-emerald-500/15 p-2 text-[10px] text-emerald-100 flex items-center gap-1.5"
          >
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            Virtual Anatomy Lab is installed in standalone app mode.
          </div>
        ) : canPromptInstall ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="pwa-install-btn"
              onClick={() => void onTriggerInstall()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
            >
              <Download className="h-3.5 w-3.5" />
              Install Virtual Anatomy Lab
            </button>
            <button
              type="button"
              data-testid="pwa-install-dismiss-btn"
              onClick={onDismissInstall}
              className="rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-[10px] text-slate-400 hover:text-slate-200"
            >
              Not now
            </button>
          </div>
        ) : (
          <details
            data-testid="pwa-manual-install-help"
            className="rounded border border-slate-800 bg-slate-950/70 p-2 text-[10px] text-slate-300"
          >
            <summary className="cursor-pointer font-medium text-slate-200">
              Manual installation instructions (automatic prompt unavailable)
            </summary>
            <ul className="mt-1.5 list-disc pl-4 space-y-1 text-slate-400">
              <li>
                <strong>Desktop Chrome / Edge:</strong> Open the browser menu or address bar install
                icon and select <em>Install Virtual Anatomy Lab</em>.
              </li>
              <li>
                <strong>Android Chrome:</strong> Tap the ⋮ menu and choose <em>Add to Home screen</em>{' '}
                or <em>Install app</em>.
              </li>
            </ul>
          </details>
        )}

        {/* Feature-Detected Capabilities & Service Worker Status */}
        <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-300">
          <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
            Manifest: <strong>{capabilities.manifestLinkPresent ? 'Detected' : 'Missing'}</strong>
          </div>
          <div
            data-testid="sw-status-badge"
            className="rounded border border-slate-800 bg-slate-950 px-2 py-1"
          >
            SW:{' '}
            <strong
              className={
                swStatus === 'active'
                  ? 'text-emerald-300'
                  : swStatus === 'update_available'
                    ? 'text-cyan-300'
                    : swStatus === 'error'
                      ? 'text-rose-300'
                      : 'text-slate-300'
              }
            >
              {SW_STATUS_LABELS[swStatus]}
            </strong>
          </div>
          <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
            Bg Sync: <strong>{capabilities.backgroundSyncSupported ? 'Supported' : 'Fallback'}</strong>
          </div>
          <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
            Storage:{' '}
            <strong data-testid="sw-storage-usage">
              {formatBytes(cacheDiagnostics.usageBytes)}
            </strong>
          </div>
        </div>

        {swError && (
          <div className="rounded border border-rose-500/40 bg-rose-500/10 p-1.5 text-[10px] text-rose-200">
            {swError}
          </div>
        )}

        {/* On-Demand Offline Cache Diagnostics */}
        <div
          data-testid="sw-cache-diagnostics"
          className="rounded border border-slate-800 bg-slate-950/80 p-2 space-y-1.5 text-[10px]"
        >
          <div className="flex items-center justify-between text-slate-200 font-medium">
            <span className="inline-flex items-center gap-1">
              <HardDrive className="h-3 w-3 text-cyan-400" />
              On-Demand Offline Cache
            </span>
            <span className="text-slate-400">
              {cacheDiagnostics.totalCachedEntries} files
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-slate-400">
            <div>App shell: {cacheDiagnostics.appShellCount}</div>
            <div>3D models: {cacheDiagnostics.anatomyModelsCount}</div>
            <div>Data JSON: {cacheDiagnostics.anatomyDataCount}</div>
            <div>Draco: {cacheDiagnostics.dracoCount}</div>
          </div>
          <div className="flex items-center gap-1.5 pt-1">
            <button
              type="button"
              data-testid="sw-refresh-cache-btn"
              onClick={() => void onRefreshCacheDiagnostics()}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-slate-200 hover:border-cyan-500/40"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              Refresh
            </button>
            <button
              type="button"
              data-testid="sw-clear-caches-btn"
              disabled={clearing}
              onClick={() => void handleClear()}
              className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
            >
              <Trash2 className="h-2.5 w-2.5" />
              {clearing ? 'Clearing…' : 'Clear Cached Assets'}
            </button>
          </div>
          <p className="text-[9px] text-slate-500 leading-snug">
            Clearing cached 3D models &amp; datasets frees browser storage without deleting your
            IndexedDB learning progress. Private auth and database APIs are never cached.
          </p>
        </div>
      </div>
    );
  }
);

PwaInstallCard.displayName = 'PwaInstallCard';
