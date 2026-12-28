# Stage 5B-24A — PWA Architecture Audit & Implementation Plan

**Date:** 2026-12-28  
**Subphase:** **5B-24A — Architecture Audit & PWA Plan**  
**Approved Baseline:** `8257ccf` (`master`, tag `pre-stage-5b24`)  
**Target Environment:** Local `medical_system` Supabase stack (`127.0.0.1:55321` / `55322`); `hirgal_app` untouched (`54322`).

---

## 1. Current Repository Audit

### A. PWA Readiness (Pre-5B-24B)
- `index.html` currently has no `<link rel="manifest">`, no `theme-color` meta tag, and no PWA icons.
- `public/sw.js` does not exist yet (verified by `tests/verify.mjs` Test 31; Test 31 will be updated in Subphase 5B-24C when the Service Worker is intentionally introduced).

### B. Static & 3D Asset Footprint (Measured)
| Asset Directory | File Count | Total Size | Planned Cache Strategy |
| :--- | :---: | :---: | :--- |
| `public/models/` (12 prod GLBs + 1 candidate) | 13 | **41.24 MB** | Dedicated runtime cache (`val-anatomy-assets-v1`) — **on-demand Cache-First** (never bulk-precached on install; validates `response.ok` & full body before caching to prevent partial/corrupted entries). |
| `public/data/` (static anatomy JSONs) | 17 | **7.90 MB** | Dedicated runtime cache (`val-anatomy-data-v1`) — Cache-First / Stale-While-Revalidate for read-only static educational datasets. |
| `public/draco/` (Draco WASM/JS decoder) | 4 | **1.64 MB** | Cached in `val-anatomy-assets-v1` so cached GLBs decode 100% offline. |
| App Shell (`index.html`, Vite JS/CSS, manifest, icons) | Build output | ~1.9 MB | Dedicated versioned cache (`val-app-shell-v1`) with Network-First for navigation + Cache-First for hashed `/assets/*`. |
| **Private Supabase API (`/rest/v1/*`, `/auth/v1/*`)** | Dynamic | — | **NEVER cached in Service Worker Cache Storage.** Strictly Network-Only; offline user progress lives exclusively in user-scoped IndexedDB (`virtual_anatomy_lab_db`). |

### C. Existing Local-First & Sync Audit
- `src/services/indexedDbStore.ts`: `virtual_anatomy_lab_db` (v1) already defines `learning_progress`, `progress_metadata`, `assessment_records`, and `sync_outbox` (with `by_status` and unique `by_clientRecordId` indexes).
- `src/services/storageAdapter.ts`: `LocalFirstStorageAdapter` handles lossless migration from `virtual_anatomy_lab_study_progress_v1` with read-back equivalence verification and graceful fallback.
- `src/services/accountSyncService.ts`: Handles anonymous-to-account migration and manual `Sync`, but does **not yet** enqueue mutations into `sync_outbox`, run exponential-backoff retries, pull remote deltas on login for cross-device continuity, or clear in-memory private state across user switches.
- **Browser Test Tooling:** `playwright` is not installed (`node_modules/playwright` absent). Real headless Chrome CDP scripts (`Network.emulateNetworkConditions({ offline: true })`, separate `userDataDir` profiles for Device A / Device B and User A / User B) are available and proven across Phases 5B-9 through 5B-22.

---

## 2. Controlled Subphase Execution Plan (5B-24B through 5B-24H)

| Subphase | Scope | Key Deliverables |
| :---: | :--- | :--- |
| **5B-24A** | Architecture audit & PWA plan *(current)* | `STAGE5B24_PWA_ARCHITECTURE_REPORT.md`, tag `pre-stage-5b24` |
| **5B-24B** | PWA foundation, `manifest.webmanifest`, icons, `index.html` meta, install prompt helper | Manifest, SVG/PNG icons, `src/utils/pwaInstall.ts` |
| **5B-24C** | Versioned Service Worker (`public/sw.js`), separated caches, safe update detection | `public/sw.js`, `src/services/swRegistration.ts`, `STAGE5B24_SERVICE_WORKER_REPORT.md` |
| **5B-24D** | Offline learning verification & asset availability checker | `src/services/offlineAssetsService.ts`, `STAGE5B24_OFFLINE_LEARNING_REPORT.md` |
| **5B-24E** | `sync_outbox` background sync engine, exponential backoff, online/visibility/manual triggers | `src/services/outboxSyncEngine.ts`, `STAGE5B24_BACKGROUND_SYNC_REPORT.md` |
| **5B-24F** | Cross-device pull + deterministic merge + conflict detection & recovery | `src/services/crossDeviceSync.ts`, `STAGE5B24_CROSS_DEVICE_SYNC_REPORT.md` |
| **5B-24G** | Strict account isolation (User A → logout → User B), outbox user scoping & security tests | Multi-account isolation tests, `STAGE5B24_ACCOUNT_ISOLATION_REPORT.md` |
| **5B-24H** | Storage diagnostics UI, quota handling, disposable cache clearing, final Chrome offline QA | `StorageOfflinePanel.tsx`, `STAGE5B24_STORAGE_MANAGEMENT_REPORT.md`, `STAGE5B24_QA_RESULTS.json` |

---

## 3. Architectural Non-Negotiables
- Zero modifications to production GLB geometry, canonical anatomy IDs, `localization_so.json`, or migrations `0001`–`0005`.
- Zero private user data or auth tokens stored in shared Service Worker caches.
- Never display `"Synced"` before the server confirms HTTP 2xx writes.
- Never delete local learning progress on sign-out or cache clearing.
- `hirgal_app` Supabase stack remains untouched; no Git push, no deployment, no cloud Supabase link.
