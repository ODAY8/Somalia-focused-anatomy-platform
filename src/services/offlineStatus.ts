import { useCallback, useEffect, useState } from 'react';
import type { ActiveStorageBackend } from './storageAdapter';
import type { SyncStatus } from '../types/platform';

export type NetworkReachabilityState = 'online' | 'offline' | 'server_unreachable';
export type LocalStorageHealthState = 'available' | 'degraded_fallback' | 'unavailable';
export type LocalSaveState = 'idle' | 'saved_local' | 'save_failed';

export interface OfflineStatusSnapshot {
  networkState: NetworkReachabilityState;
  navigatorOnline: boolean;
  localStorageState: LocalStorageHealthState;
  lastSaveState: LocalSaveState;
  lastSaveError: string | null;
  lastSavedAt: string | null;
  unavailableOfflineModels: string[];
  hasCachedAssets: boolean;
  cloudSyncMessage: string | null;
}

export function deriveCloudSyncMessage(
  isAuthenticated: boolean,
  syncStatus: SyncStatus,
  networkState: NetworkReachabilityState
): string | null {
  if (!isAuthenticated) return null;
  if (networkState !== 'online' || syncStatus === 'offline') {
    return 'Your cloud synchronisation is waiting for an internet connection.';
  }
  if (syncStatus === 'auth_required') {
    return 'Authentication required. Please sign in again to synchronize your saved progress.';
  }
  if (syncStatus === 'sync_pending') {
    return 'Changes saved locally on this device. Synchronization pending.';
  }
  if (syncStatus === 'sync_failed') {
    return 'Synchronization failed. Your progress remains safely saved on this device.';
  }
  return null;
}

export function useOfflineStatusManager(options: {
  activeBackend: ActiveStorageBackend;
  indexedDbAvailable: boolean;
  isAuthenticated: boolean;
  syncStatus: SyncStatus;
  totalCachedEntries: number;
}) {
  const { activeBackend, indexedDbAvailable, isAuthenticated, syncStatus, totalCachedEntries } =
    options;

  const [navigatorOnline, setNavigatorOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [serverUnreachable, setServerUnreachable] = useState<boolean>(false);
  const [lastSaveState, setLastSaveState] = useState<LocalSaveState>('idle');
  const [lastSaveError, setLastSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [unavailableOfflineModels, setUnavailableOfflineModels] = useState<string[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => {
      setNavigatorOnline(true);
      setServerUnreachable(false);
      // Clear previous offline-miss model alerts when connectivity returns
      setUnavailableOfflineModels([]);
    };
    const onOffline = () => {
      setNavigatorOnline(false);
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const reportServerUnreachable = useCallback((unreachable: boolean) => {
    setServerUnreachable(unreachable);
  }, []);

  const reportLocalSaveResult = useCallback(
    (result: { ok: boolean; error?: string; quotaExceeded?: boolean }) => {
      if (result.ok) {
        setLastSaveState('saved_local');
        setLastSaveError(null);
        setLastSavedAt(new Date().toISOString());
      } else {
        setLastSaveState('save_failed');
        setLastSaveError(
          result.quotaExceeded
            ? 'Browser storage quota reached. Your previous progress is preserved; clear cached 3D assets to free space.'
            : result.error || 'Local storage is unavailable. Your progress may not be saved.'
        );
      }
    },
    []
  );

  const reportUnavailableModel = useCallback((label: string) => {
    setUnavailableOfflineModels((prev) => (prev.includes(label) ? prev : [...prev, label]));
  }, []);

  const clearUnavailableModels = useCallback(() => {
    setUnavailableOfflineModels([]);
  }, []);

  const networkState: NetworkReachabilityState = !navigatorOnline
    ? 'offline'
    : serverUnreachable
      ? 'server_unreachable'
      : 'online';

  const localStorageState: LocalStorageHealthState =
    activeBackend === 'indexeddb'
      ? 'available'
      : activeBackend === 'localstorage_fallback'
        ? indexedDbAvailable
          ? 'degraded_fallback'
          : 'degraded_fallback'
        : 'unavailable';

  const snapshot: OfflineStatusSnapshot = {
    networkState,
    navigatorOnline,
    localStorageState,
    lastSaveState,
    lastSaveError,
    lastSavedAt,
    unavailableOfflineModels,
    hasCachedAssets: totalCachedEntries > 0,
    cloudSyncMessage: deriveCloudSyncMessage(isAuthenticated, syncStatus, networkState),
  };

  return {
    snapshot,
    reportServerUnreachable,
    reportLocalSaveResult,
    reportUnavailableModel,
    clearUnavailableModels,
  };
}
