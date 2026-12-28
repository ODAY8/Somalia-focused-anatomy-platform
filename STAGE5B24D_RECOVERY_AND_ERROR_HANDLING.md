# Stage 5B-24D — Offline Recovery & Error Handling Report

**Date:** 2026-12-28

---

## 1. Non-Disruptive User Feedback Messages

Implemented via `useOfflineStatusManager()` (`src/services/offlineStatus.ts`) and rendered inside a single calm `role="status" aria-live="polite"` strip (`data-testid="offline-status-banner"`) in `src/App.tsx` **only when relevant** (zero banners when online and healthy):

| Condition | User-Visible Message | Behaviour |
|---|---|---|
| Browser offline (anonymous) | `"You are offline. Your saved learning content is still available. Your progress is saved on this device."` | Auto-clears when connectivity returns |
| Browser offline (signed-in) | `"You are offline. Your saved learning content is still available. Your cloud synchronisation is waiting for an internet connection."` | Never displays `"Synced"` while offline |
| Uncached 3D model toggled offline | `"This anatomy model has not been downloaded yet: <Model Label>."` | Caught by `LayerErrorBoundary`; dismissible; auto-clears on `online` |
| `QuotaExceededError` on local write | `"Browser storage quota reached. Your previous progress is preserved; clear cached 3D assets to free space."` | Preserves existing IndexedDB records; never deletes student data |
| Local storage unavailable | `"Local storage is unavailable. Your progress may not be saved."` | Falls back safely to in-memory session state without crashing |

---

## 2. Recovery When Internet Returns

1. Window `online` event resets `networkState` to `'online'`, clears `serverUnreachable`, and dismisses stale `unavailableOfflineModels` alerts.
2. Previously uncached models (verified in QA Case 23 with `/models/female/vessels.glb`, `5,410,824` bytes) immediately fetch `200` from network and populate `val-anatomy-assets-v1` on demand.
3. Full background sync queue draining and conflict resolution remain cleanly scoped for **Subphase 5B-24E**.
