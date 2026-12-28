import { useCallback, useEffect, useRef, useState } from 'react';

export type ServiceWorkerStatus =
  | 'unavailable'
  | 'dev_skipped'
  | 'registering'
  | 'active'
  | 'update_available'
  | 'error';

export interface CacheStorageDiagnostics {
  supported: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  persisted: boolean | null;
  appShellCount: number;
  anatomyModelsCount: number;
  anatomyDataCount: number;
  dracoCount: number;
  totalCachedEntries: number;
}

export const VAL_CACHE_NAMES = {
  appShell: 'val-app-shell-v1',
  anatomyAssets: 'val-anatomy-assets-v1',
  anatomyData: 'val-anatomy-data-v1',
  draco: 'val-anatomy-draco-v1',
} as const;

const CLEARABLE_ANATOMY_CACHE_PATTERN = /^val-(anatomy-assets|anatomy-data|anatomy-draco)-v\d+$/;

const EMPTY_DIAGNOSTICS: CacheStorageDiagnostics = {
  supported: false,
  usageBytes: null,
  quotaBytes: null,
  persisted: null,
  appShellCount: 0,
  anatomyModelsCount: 0,
  anatomyDataCount: 0,
  dracoCount: 0,
  totalCachedEntries: 0,
};

let singletonRegistrationPromise: Promise<ServiceWorkerRegistration> | null = null;

async function countCacheEntries(cacheName: string): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  try {
    const exists = await caches.has(cacheName);
    if (!exists) return 0;
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    return keys.length;
  } catch {
    return 0;
  }
}

export async function getCacheStorageDiagnostics(): Promise<CacheStorageDiagnostics> {
  if (typeof window === 'undefined') return EMPTY_DIAGNOSTICS;

  const supported = typeof caches !== 'undefined';
  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;
  let persisted: boolean | null = null;

  try {
    if (navigator.storage?.estimate) {
      const est = await navigator.storage.estimate();
      usageBytes = typeof est.usage === 'number' ? est.usage : null;
      quotaBytes = typeof est.quota === 'number' ? est.quota : null;
    }
    if (navigator.storage?.persisted) {
      persisted = await navigator.storage.persisted();
    }
  } catch {
    // Non-fatal in restricted browser contexts
  }

  if (!supported) {
    return {
      ...EMPTY_DIAGNOSTICS,
      supported: false,
      usageBytes,
      quotaBytes,
      persisted,
    };
  }

  const [appShellCount, anatomyModelsCount, anatomyDataCount, dracoCount] = await Promise.all([
    countCacheEntries(VAL_CACHE_NAMES.appShell),
    countCacheEntries(VAL_CACHE_NAMES.anatomyAssets),
    countCacheEntries(VAL_CACHE_NAMES.anatomyData),
    countCacheEntries(VAL_CACHE_NAMES.draco),
  ]);

  return {
    supported: true,
    usageBytes,
    quotaBytes,
    persisted,
    appShellCount,
    anatomyModelsCount,
    anatomyDataCount,
    dracoCount,
    totalCachedEntries: appShellCount + anatomyModelsCount + anatomyDataCount + dracoCount,
  };
}

/**
 * Clears ONLY Virtual Anatomy Lab's on-demand anatomical asset/data/draco caches.
 * Strictly NEVER modifies IndexedDB (virtual_anatomy_lab_db) or localStorage student progress.
 */
export async function clearAnatomyAssetCaches(): Promise<number> {
  if (typeof caches === 'undefined') return 0;
  const names = await caches.keys();
  const targets = names.filter((name) => CLEARABLE_ANATOMY_CACHE_PATTERN.test(name));
  const results = await Promise.all(targets.map((name) => caches.delete(name)));
  return results.filter(Boolean).length;
}

async function warmCurrentAppShellBundles(): Promise<void> {
  if (typeof document === 'undefined' || typeof caches === 'undefined') return;
  try {
    const assetUrls = new Set<string>();
    document
      .querySelectorAll<HTMLScriptElement>('script[src^="/assets/"]')
      .forEach((el) => {
        const src = el.getAttribute('src');
        if (src) assetUrls.add(src);
      });
    document
      .querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][href^="/assets/"]')
      .forEach((el) => {
        const href = el.getAttribute('href');
        if (href) assetUrls.add(href);
      });
    if (assetUrls.size === 0) return;
    const cache = await caches.open(VAL_CACHE_NAMES.appShell);
    await Promise.all(
      Array.from(assetUrls).map(async (url) => {
        const existing = await cache.match(url);
        if (existing) return;
        const res = await fetch(url);
        if (res.ok && res.status === 200) {
          await cache.put(url, res.clone());
        }
      })
    );
  } catch {
    // Non-fatal; normal SW fetch handler also caches /assets/* on demand
  }
}

export function registerProductionServiceWorker(): Promise<ServiceWorkerRegistration> | null {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return null;
  }
  if (!import.meta.env.PROD) {
    return null;
  }
  if (!singletonRegistrationPromise) {
    singletonRegistrationPromise = navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });
  }
  return singletonRegistrationPromise;
}

export function useServiceWorkerManager() {
  const [status, setStatus] = useState<ServiceWorkerStatus>(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return 'unavailable';
    if (!import.meta.env.PROD) return 'dev_skipped';
    return 'registering';
  });
  const [error, setError] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<CacheStorageDiagnostics>(EMPTY_DIAGNOSTICS);
  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const userRequestedReloadRef = useRef(false);

  const refreshDiagnostics = useCallback(async () => {
    const diag = await getCacheStorageDiagnostics();
    setDiagnostics(diag);
  }, []);

  useEffect(() => {
    void refreshDiagnostics();

    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      setStatus('unavailable');
      return;
    }

    if (!import.meta.env.PROD) {
      setStatus('dev_skipped');
      return;
    }

    let cancelled = false;
    let cleanupUpdateFound: (() => void) | null = null;

    const onControllerChange = () => {
      if (userRequestedReloadRef.current) {
        userRequestedReloadRef.current = false;
        window.location.reload();
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const regPromise = registerProductionServiceWorker();
    if (regPromise) {
      regPromise
        .then((reg) => {
          if (cancelled) return;
          registrationRef.current = reg;

          if (reg.waiting && navigator.serviceWorker.controller) {
            setStatus('update_available');
          } else if (reg.active || navigator.serviceWorker.controller) {
            setStatus('active');
          }

          const handleUpdateFound = () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener('statechange', () => {
              if (cancelled) return;
              if (installing.state === 'installed') {
                if (navigator.serviceWorker.controller) {
                  setStatus('update_available');
                } else {
                  setStatus('active');
                  void refreshDiagnostics();
                }
              } else if (installing.state === 'activated') {
                setStatus('active');
                void refreshDiagnostics();
              }
            });
          };

          reg.addEventListener('updatefound', handleUpdateFound);
          cleanupUpdateFound = () => reg.removeEventListener('updatefound', handleUpdateFound);

          void navigator.serviceWorker.ready
            .then(() => warmCurrentAppShellBundles())
            .then(() => refreshDiagnostics());
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          setStatus('error');
          setError(err instanceof Error ? err.message : 'Service Worker registration failed');
        });
    }

    return () => {
      cancelled = true;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      cleanupUpdateFound?.();
    };
  }, [refreshDiagnostics]);

  const applyWaitingUpdate = useCallback(() => {
    const waiting = registrationRef.current?.waiting;
    if (!waiting) return;
    userRequestedReloadRef.current = true;
    waiting.postMessage({ type: 'VAL_APPLY_UPDATE' });
  }, []);

  const handleClearAnatomyCaches = useCallback(async () => {
    await clearAnatomyAssetCaches();
    await refreshDiagnostics();
  }, [refreshDiagnostics]);

  return {
    status,
    error,
    diagnostics,
    applyWaitingUpdate,
    refreshDiagnostics,
    clearAnatomyAssetCaches: handleClearAnatomyCaches,
  };
}
