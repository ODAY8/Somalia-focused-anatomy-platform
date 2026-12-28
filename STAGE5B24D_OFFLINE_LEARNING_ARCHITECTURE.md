# Stage 5B-24D — Offline Learning Architecture Report

**Date:** 2026-12-28  
**Phase:** Stage 5B-24, Subphase 5B-24D — Offline Learning Reliability  
**Rollback Tag:** `pre-stage-5b24d` (at `3e91c01`, descendant of 5B-24C `5e6b376`)  
**Scope:** Offline learning reliability, transactional IndexedDB persistence, strict multi-account isolation, and graceful offline error recovery (full cloud sync engine deferred to 5B-24E).

---

## 1. Architecture Summary

Subphase 5B-24D builds directly on the 5B-24C Service Worker (`public/sw.js`) and 5B-22 IndexedDB store (`virtual_anatomy_lab_db`) without adding a second Service Worker, overlapping caches, or breaking schema migrations:

- **Central Offline Status Manager (`src/services/offlineStatus.ts`):**
  - Distinguishes `networkState` (`online | offline | server_unreachable` — never equating `navigator.onLine` alone with verified server reachability), `localStorageState` (`available | degraded_fallback | unavailable`), `lastSaveState` (`idle | saved_local | save_failed`), `unavailableOfflineModels`, `hasCachedAssets`, and honest `cloudSyncMessage` (never displaying `"Synced"` unless server-confirmed).
  - Generates zero unnecessary background network polling requests.
- **First-Visit App Shell Reliability (`src/services/swRegistration.ts` + `public/sw.js`):**
  - Added `warmCurrentAppShellBundles()` after `navigator.serviceWorker.ready` so even a single online visit caches the active `/assets/*.js` and `/assets/*.css` bundles in `val-app-shell-v1`.
  - Fixed a real offline boot defect caught during physical-offline Chrome testing: Vite's `<script type="module" crossorigin>` and `<link rel="stylesheet" crossorigin>` failed `cache.match()` due to `Vary` header mismatch (`503`). Passing `{ ignoreVary: true }` in `matchIfCacheExists()` resolved offline cold-start hydration across full browser restarts.
- **Per-Layer 3D Offline Resilience (`src/components/AnatomyCanvas.tsx`):**
  - Wrapped each `<LayerModel>` inside a lightweight `LayerErrorBoundary` calling `onLayerLoadError`, keeping the rest of the 3D scene alive and surfacing `"This anatomy model has not been downloaded yet"` when an uncached model is toggled offline.

---

## 2. Offline-Capable vs. Online-Dependent Matrix

| Feature | Offline Status | Verified Behaviour |
|---|---|---|
| App shell startup & routing | **Offline-Capable** | Cached in `val-app-shell-v1`; boots after full Chrome restart with server stopped |
| Previously loaded 3D GLB models & Draco decoders | **Offline-Capable** | Served `200` from `val-anatomy-assets-v1` / `val-anatomy-draco-v1` |
| Uncached 3D GLB models | **Graceful Offline Error** | Returns `503` JSON (`X-VAL-Offline-Miss: 1`); caught by `LayerErrorBoundary` with non-disruptive notice |
| Previously loaded Anatomy JSON, Explanations, Lessons, Assessments, Cases, Simulations | **Offline-Capable** | Served `200` from `val-anatomy-data-v1`; progress saved transactionally in IndexedDB |
| Spaced Repetition scheduling | **Offline-Capable** | Deterministic local date math; saved in IndexedDB; survives refresh & restart |
| Backup Export / Non-Destructive Import | **Offline-Capable** | Pure local JSON envelope + `mergeProgressBackup` |
| Sign In, Registration, Password Reset, Cloud Sync, Teacher/Admin Class Mutations | **Online-Dependent** | Requires live Supabase (`http://127.0.0.1:55321`); private `/auth/v1/*` and `/rest/v1/*` remain strictly Network-Only |
