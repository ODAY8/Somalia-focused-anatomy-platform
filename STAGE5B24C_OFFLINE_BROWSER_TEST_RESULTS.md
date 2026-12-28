# Stage 5B-24C — Offline Browser Test Results

**Date:** 2026-12-28  
**Test Harness:** `asset_evaluation/stage5b24c/scripts/stage5b24c_qa.mjs`  
**Raw QA Output:** `STAGE5B24C_QA_RESULTS.json`  
**Browser:** Headless Chrome (`--headless=new`, SwiftShader WebGL) via Chrome DevTools Protocol  
**Server Under Test:** Production build (`dist/`) served via `npx vite preview --host 127.0.0.1 --port 4173 --strictPort`  
**Offline Verification Method:** **Physical server disconnection** (`vite preview` process tree terminated completely via `taskkill /F /T /PID` before executing all offline tests, ensuring zero network fallback).

---

## 1. Summary of Verified Browser Checks

| # | Verification Scenario | Result | Evidence / Measured Output |
|---|---|---|---|
| 1 | Production SW registration & activation | **PASS** | `hasController: true`, `controllerScript: "http://127.0.0.1:4173/sw.js"` |
| 2 | Essential app shell cached without precaching all 13 GLBs | **PASS** | `val-app-shell-v1` has 8 entries; `val-anatomy-assets-v1` has 4 on-demand models (not 13) |
| 3 | Online on-demand GLB caching (`/models/male/skeleton.glb`) | **PASS** | `1,965,168` bytes stored in `val-anatomy-assets-v1` |
| 4 | Online on-demand JSON caching (`/data/anatomy_data.json`) | **PASS** | `2,426` structures stored in `val-anatomy-data-v1` |
| 5 | Online on-demand Draco caching (`/draco/draco_decoder.wasm`) | **PASS** | `192,420` bytes stored in `val-anatomy-draco-v1` |
| 6 | UI Online SW & Cache Diagnostics display | **PASS** | `SW: Active (v1)`, `26 files (App shell: 8, 3D models: 4, Data JSON: 12, Draco: 2)`, `hasCanvas: true` |
| 7 | **Physical Offline:** Cached GLB served (`200`) | **PASS** | `status: 200`, `bytes: 1965168`, `contentType: "model/gltf-binary"` |
| 8 | **Physical Offline:** Cached JSON served (`200`) | **PASS** | `status: 200`, `structureCount: 2426`, `contentType: "application/json"` |
| 9 | **Physical Offline:** Cached Draco WASM served (`200`) | **PASS** | `status: 200`, `bytes: 192420`, `contentType: "application/wasm"` |
| 10 | **Physical Offline:** Uncached GLB (`/models/female/vessels.glb`) | **PASS** | `status: 503`, `contentType: "application/json; charset=utf-8"`, `X-VAL-Offline-Miss: 1`, `isHtml: false` |
| 11 | **Physical Offline:** Uncached JSON (`/data/nonexistent_offline_test.json`) | **PASS** | `status: 503`, `contentType: "application/json; charset=utf-8"`, `isHtml: false` |
| 12 | **Physical Offline:** Cached app shell (`/index.html`) | **PASS** | `status: 200`, `contentType: "text/html"`, `hasTitle: true` |
| 13 | **Physical Offline:** SPA Navigation (`/anatomy-lab`) + 3D Canvas | **PASS** | `pathname: "/anatomy-lab"`, `title: "Virtual Anatomy Lab"`, `hasRootContent: true`, `hasCanvas: true` |
| 14 | Clear Cached Assets button isolation | **PASS** | Cleared `val-anatomy-assets-v1`, `val-anatomy-data-v1`, `val-anatomy-draco-v1`; preserved `val-app-shell-v1` & `unrelated-browser-cache-v1` |
| 15 | IndexedDB `virtual_anatomy_lab_db` preservation | **PASS** | All 4 stores (`learning_progress`, `progress_metadata`, `assessment_records`, `sync_outbox`) intact after offline navigation & cache clear |
| 16 | Zero unhandled runtime exceptions | **PASS** | `runtimeExceptions: []` |

---

## 2. Build, Unit Test & Checksum Verification

- `npm test`: **34 / 34 passed** (including Test 34 for Phase 5B-24C).
- `npx tsc -b --noEmit`: **0 errors**.
- `npm run build`: **Passed** (`dist/sw.js` emitted cleanly).
- `python asset_evaluation/stage4/scripts/stage4_checksum_verify.py`: **Verified identical: 16 | Mismatched: 0**.
