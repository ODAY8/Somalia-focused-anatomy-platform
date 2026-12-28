# Stage 5B-24C — Service Worker Architecture Report

**Date:** 2026-12-28  
**Phase:** Stage 5B-24, Subphase 5B-24C — Service Worker & Cache Management  
**Previous Approved Baseline:** `1f0c982` (Phase 5B-24B, tag `pre-stage-5b24c`)  
**Scope:** Local production-build Service Worker implementation & verification only (no push, no deploy, no HIRGAL modification, no Background Sync / full cross-device sync yet)

---

## 1. Architecture Summary

Subphase 5B-24C introduces a strictly versioned, security-hardened Service Worker (`public/sw.js`) paired with a production-only registration and diagnostics manager (`src/services/swRegistration.ts`) integrated into the existing Account & PWA card (`src/components/PwaInstallCard.tsx`, `src/components/AccountBackupPanel.tsx`, `src/App.tsx`).

### Key Files Added / Modified
- `public/sw.js` — Versioned Service Worker (`SW_VERSION = 'v1'`) with four strictly isolated caches, explicit private-request Network-Only exclusions, quota-safe writes, and user-confirmed update activation.
- `src/services/swRegistration.ts` — Production-only singleton SW registration (`import.meta.env.PROD`), update lifecycle state machine (`unavailable | dev_skipped | registering | active | update_available | error`), `navigator.storage.estimate()` / `persisted()` diagnostics, and safe `clearAnatomyAssetCaches()`.
- `src/components/PwaInstallCard.tsx` — Displays Service Worker status, on-demand cache entry counts, storage usage, a non-disruptive `Apply Update` banner when a waiting SW is detected, and `Clear Cached Assets` (preserving IndexedDB student progress).
- `src/components/AccountBackupPanel.tsx` & `src/App.tsx` — Connects `useServiceWorkerManager()` cleanly without altering 3D canvas rendering, BVH raycasting, or IndexedDB storage.
- `tests/verify.mjs` — Updated Phase 5B-22/24B assertions and added Test 34 validating Service Worker architecture and security invariants (34/34 passing).
- `asset_evaluation/stage5b24c/scripts/stage5b24c_qa.mjs` — Automated real headless Chrome CDP offline, cache-isolation, and private-API security test harness against `vite preview`.

---

## 2. Lifecycle & Safe Update Flow

1. **Registration (`src/services/swRegistration.ts`):**
   - Registers `/sw.js` with `{ scope: '/' }` **only** when `import.meta.env.PROD && 'serviceWorker' in navigator`.
   - In Vite dev mode (`import.meta.env.DEV`), registration is skipped (`dev_skipped`) so HMR and local development remain undisturbed.
   - A module-level `singletonRegistrationPromise` prevents duplicate registrations across React StrictMode re-mounts.
2. **Install (`public/sw.js`):**
   - Precaches **only** the 6 essential app-shell entries (`/`, `/index.html`, `/manifest.webmanifest`, `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-512-maskable.png`).
   - Does **not** precache the 13 GLB models (41.24 MB) or 17 JSON datasets (7.90 MB) at install time.
   - Does **not** call `self.skipWaiting()` automatically during `install`.
3. **Update Activation (`VAL_APPLY_UPDATE`):**
   - When a new Service Worker installs while an active controller exists, the UI transitions to `update_available` and renders a non-disruptive `Apply Update` banner.
   - Clicking `Apply Update` posts `{ type: 'VAL_APPLY_UPDATE' }` to `registration.waiting`, which invokes `self.skipWaiting()`, triggers `controllerchange`, and reloads the page once cleanly (guarded by `userRequestedReloadRef` to prevent reload loops).
4. **Activate & Obsolete Cache Cleanup:**
   - Iterates `caches.keys()` and deletes **only** obsolete caches matching `/^val-(app-shell|anatomy-assets|anatomy-data|anatomy-draco)-v\d+$/` that are not in `ACTIVE_CACHES`.
   - Unrelated browser or third-party caches are never deleted.
   - Calls `self.clients.claim()` so newly controlled clients benefit immediately after activation.

---

## 3. Preservation of Existing Architecture

- **3D Models & Metadata:** 16/16 protected production GLBs and `anatomy_data.json` verified bit-for-bit identical via `stage4_checksum_verify.py` (0 mismatches).
- **Stage 4 Performance:** BVH raycasting (`three-mesh-bvh`), demand rendering (`frameloop="demand"`), isolated hover store, and mount retention remain completely untouched.
- **IndexedDB Progress:** `virtual_anatomy_lab_db` (`learning_progress`, `progress_metadata`, `assessment_records`, `sync_outbox`) is never modified or deleted by Service Worker cleanup or `clearAnatomyAssetCaches()`.
- **Somali Localization:** `public/data/localization_so.json` remains unchanged (0 reviewed terms, `lateralityLabelsReviewed: false`).
- **HIRGAL & Local Supabase:** Untouched; no migrations or database commands executed.
