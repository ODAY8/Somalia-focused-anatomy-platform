import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

export interface PwaCapabilities {
  serviceWorkerSupported: boolean;
  manifestLinkPresent: boolean;
  isOnline: boolean;
  isStandaloneInstalled: boolean;
  backgroundSyncSupported: boolean;
  storageEstimateSupported: boolean;
}

export type PwaInstallStatus = 'idle' | 'prompt_available' | 'accepted' | 'dismissed' | 'installed';

const DISMISS_SESSION_KEY = 'val_pwa_install_dismissed_session';

export function detectPwaCapabilities(): PwaCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      serviceWorkerSupported: false,
      manifestLinkPresent: false,
      isOnline: true,
      isStandaloneInstalled: false,
      backgroundSyncSupported: false,
      storageEstimateSupported: false,
    };
  }

  const serviceWorkerSupported = 'serviceWorker' in navigator;
  const manifestLinkPresent = Boolean(document.querySelector('link[rel="manifest"]'));
  const isOnline = navigator.onLine !== false;
  const standaloneMedia =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(display-mode: standalone)').matches;
  const iosStandalone = Boolean((navigator as { standalone?: boolean }).standalone);
  const isStandaloneInstalled = standaloneMedia || iosStandalone;
  const backgroundSyncSupported = serviceWorkerSupported && 'SyncManager' in window;
  const storageEstimateSupported = Boolean(
    navigator.storage && typeof navigator.storage.estimate === 'function'
  );

  return {
    serviceWorkerSupported,
    manifestLinkPresent,
    isOnline,
    isStandaloneInstalled,
    backgroundSyncSupported,
    storageEstimateSupported,
  };
}

export function usePwaFoundation() {
  const [capabilities, setCapabilities] = useState<PwaCapabilities>(() => detectPwaCapabilities());
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installStatus, setInstallStatus] = useState<PwaInstallStatus>(() => {
    const caps = detectPwaCapabilities();
    if (caps.isStandaloneInstalled) return 'installed';
    try {
      if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DISMISS_SESSION_KEY)) {
        return 'dismissed';
      }
    } catch {
      // ignore
    }
    return 'idle';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const refresh = () => setCapabilities(detectPwaCapabilities());

    const onBeforeInstallPrompt = (ev: Event) => {
      ev.preventDefault();
      setDeferredPrompt(ev as BeforeInstallPromptEvent);
      setInstallStatus((prev) => (prev === 'installed' || prev === 'dismissed' ? prev : 'prompt_available'));
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
      setInstallStatus('installed');
      refresh();
    };

    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(display-mode: standalone)')
        : null;

    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    mql?.addEventListener?.('change', refresh);

    return () => {
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      mql?.removeEventListener?.('change', refresh);
    };
  }, []);

  const triggerInstallPrompt = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!deferredPrompt) return 'unavailable';
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (choice.outcome === 'accepted') {
      setInstallStatus('accepted');
      return 'accepted';
    }
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // ignore
    }
    setInstallStatus('dismissed');
    return 'dismissed';
  }, [deferredPrompt]);

  const dismissInstallBanner = useCallback(() => {
    try {
      sessionStorage.setItem(DISMISS_SESSION_KEY, '1');
    } catch {
      // ignore
    }
    setInstallStatus('dismissed');
  }, []);

  return {
    capabilities,
    installStatus,
    canPromptInstall:
      Boolean(deferredPrompt) && installStatus !== 'installed' && installStatus !== 'dismissed',
    triggerInstallPrompt,
    dismissInstallBanner,
  };
}
