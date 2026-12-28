import React from 'react';
import { CheckCircle2, Download, Smartphone, Wifi, WifiOff } from 'lucide-react';
import type { PwaCapabilities, PwaInstallStatus } from '../services/pwaCapabilities';

interface PwaInstallCardProps {
  capabilities: PwaCapabilities;
  installStatus: PwaInstallStatus;
  canPromptInstall: boolean;
  onTriggerInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onDismissInstall: () => void;
}

export const PwaInstallCard: React.FC<PwaInstallCardProps> = React.memo(
  ({ capabilities, installStatus, canPromptInstall, onTriggerInstall, onDismissInstall }) => {
    return (
      <div
        data-testid="pwa-foundation-card"
        className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <Smartphone className="h-3.5 w-3.5 text-cyan-400" />
            App Installation &amp; PWA Readiness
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
                icon and select <em>Install Virtual Anatomy Lab</em> (available once Service Worker
                caching is enabled in Subphase 5B-24C).
              </li>
              <li>
                <strong>Android Chrome:</strong> Tap the ⋮ menu and choose <em>Add to Home screen</em>{' '}
                or <em>Install app</em>.
              </li>
            </ul>
          </details>
        )}

        {/* Feature-Detected Capabilities */}
        <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-300">
          <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
            Manifest: <strong>{capabilities.manifestLinkPresent ? 'Detected' : 'Missing'}</strong>
          </div>
          <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
            SW API: <strong>{capabilities.serviceWorkerSupported ? 'Supported' : 'Unsupported'}</strong>
          </div>
          <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
            Bg Sync: <strong>{capabilities.backgroundSyncSupported ? 'Supported' : 'Fallback'}</strong>
          </div>
          <div className="rounded border border-slate-800 bg-slate-950 px-2 py-1">
            Quota API: <strong>{capabilities.storageEstimateSupported ? 'Supported' : 'Unavailable'}</strong>
          </div>
        </div>

        <p className="text-[10px] text-slate-500">
          PWA Foundation active (Subphase 5B-24B). Full Service Worker offline caching is scheduled
          for Subphase 5B-24C.
        </p>
      </div>
    );
  }
);

PwaInstallCard.displayName = 'PwaInstallCard';
