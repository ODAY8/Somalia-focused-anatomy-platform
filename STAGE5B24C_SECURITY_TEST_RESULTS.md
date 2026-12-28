# Stage 5B-24C — Security & Privacy Test Results

**Date:** 2026-12-28  
**Raw Evidence:** `STAGE5B24C_QA_RESULTS.json` (`securityTests`, `clearCacheTest`)  
**Automated Static & Policy Assertions:** `tests/verify.mjs` (Test 34)

---

## 1. Private & Authenticated Request Exclusion Tests

Executed live in headless Chrome with the active `v1` Service Worker controlling `http://127.0.0.1:4173`:

| Security Probe | Request Target | HTTP Status | Found in Any Cache Storage Bucket? | Result |
|---|---|---:|---|---|
| Local Supabase Auth Health (cross-origin) | `http://127.0.0.1:55321/auth/v1/health` | `200` | **No (0 matches)** | **PASS** |
| Same-origin Auth route | `/auth/v1/user` | `200` | **No (0 matches)** | **PASS** |
| Same-origin PostgREST route | `/rest/v1/profiles` | `200` | **No (0 matches)** | **PASS** |
| Authenticated header request | `/data/somali_terminology_pilot.json` with `Authorization: Bearer synthetic-private-token` | `200` | **No (0 matches)** | **PASS** |

- `leakedPrivateUrls`: `[]`
- `privateRequestsZeroCacheLeak`: **`true`**

---

## 2. Cache Isolation & Data Safety Invariants

| Invariant | Verification Method | Result |
|---|---|---|
| Unrelated browser caches never deleted on SW activate or Clear Cached Assets | Seeded `unrelated-browser-cache-v1` before running `clearAnatomyAssetCaches()` | **PASS** (`unrelatedPreserved: true`) |
| App shell preserved when user clears anatomy caches | Verified `val-app-shell-v1` remains present after `Clear Cached Assets` | **PASS** (`appShellPreserved: true`) |
| IndexedDB student progress never touched by SW or cache clear | Verified `virtual_anatomy_lab_db` retains all 4 object stores after cache clear | **PASS** (`idbStillIntact: true`) |
| Missing static assets never return HTML `index.html` | Tested uncached `/models/female/vessels.glb` & `/data/nonexistent_offline_test.json` offline | **PASS** (both return `503 application/json`, `isHtml: false`) |
| No blind `self.skipWaiting()` during install | Verified via `tests/verify.mjs` Test 34 AST/regex check | **PASS** (activates only on `VAL_APPLY_UPDATE`) |
| HIRGAL Supabase stack untouched | Zero Docker/Supabase commands executed; local `medical_system` only | **PASS** |
