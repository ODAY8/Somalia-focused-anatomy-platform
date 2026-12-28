# Stage 5B-24C — Cache Policy & Asset Inventory Report

**Date:** 2026-12-28  
**Service Worker Version:** `v1` (`public/sw.js`)

---

## 1. Exact Pre-Implementation Asset Inventory

Audited from `public/` prior to implementation:

| Asset Group | Location | File Count | Total Size | Caching Mode |
|---|---|---:|---:|---|
| 3D Anatomy Models | `public/models/{male,female}/*.glb` | 13 | 41.24 MB | On-demand Cache-First (`val-anatomy-assets-v1`) |
| Anatomy JSON Datasets | `public/data/*.json` | 17 | 7.90 MB | On-demand Stale-While-Revalidate (`val-anatomy-data-v1`) |
| Draco Decoders | `public/draco/*` | 4 | 1.64 MB | On-demand Cache-First (`val-anatomy-draco-v1`) |
| App Shell & Icons | `public/manifest.webmanifest`, `public/icons/*.png`, `dist/assets/*` | 6 precached + hashed bundles | ~1.9 MB | Precache essential shell + on-demand `/assets/*` (`val-app-shell-v1`) |

> **Why On-Demand Caching for Models & Data:** Precaching all 13 GLB models (~41.24 MB) and all 17 JSON datasets (~7.90 MB) during `install` would stall first-time installation on slow or metered mobile connections. On-demand caching caches only the layers and datasets a student actually loads (e.g., 4 active Male GLBs on initial load, not all 13 GLBs).

---

## 2. Four Strictly Separated Versioned Caches

| Cache Name | Matched Routes | Strategy | Validation Rules | Offline Miss Behavior |
|---|---|---|---|---|
| `val-app-shell-v1` | `/`, `/index.html`, `/manifest.webmanifest`, `/icons/*`, `/assets/*` | Essential shell precached on `install`; navigation Network-First with `/index.html` fallback; `/assets/*` & `/icons/*` Cache-First | `status === 200`, `type === 'basic'`; non-HTML for `/assets/*`, `/icons/*`, manifest | Navigation falls back to cached `/index.html`; missing `/assets/*` returns `503` JSON (never HTML) |
| `val-anatomy-assets-v1` | `/models/*.glb` | On-demand Cache-First | `status === 200`, `type === 'basic'`, `!contentType.includes('text/html')` | Returns `503` JSON with `X-VAL-Offline-Miss: 1` (never HTML) |
| `val-anatomy-data-v1` | `/data/*.json` | On-demand Stale-While-Revalidate | `status === 200`, `type === 'basic'`, `contentType.includes('application/json')` | Returns `503` JSON with `X-VAL-Offline-Miss: 1` (never HTML) |
| `val-anatomy-draco-v1` | `/draco/*` | On-demand Cache-First | `status === 200`, `type === 'basic'`, `!contentType.includes('text/html')` | Returns `503` JSON with `X-VAL-Offline-Miss: 1` (never HTML) |

### Additional Safeguards
- **No Empty Zombie Caches on Offline Miss:** `matchIfCacheExists()` checks `caches.has(cacheName)` before opening a cache on reads so offline misses never create empty cache buckets.
- **SPA Fallback Contamination Guard:** If a server returns `text/html` (e.g. SPA fallback) for a missing `/models/*`, `/data/*.json`, `/draco/*`, or `/assets/*` URL, the Service Worker rejects caching it and returns a clean `404` JSON response instead of forwarding HTML to a GLTF/JSON parser.
- **Quota Error Safety:** `safeCachePut()` catches `QuotaExceededError` gracefully without breaking the network response or touching IndexedDB.
- **User-Controlled Cache Clearing:** `clearAnatomyAssetCaches()` deletes only `val-anatomy-assets-*`, `val-anatomy-data-*`, and `val-anatomy-draco-*`, leaving `val-app-shell-v1`, unrelated browser caches, and IndexedDB (`virtual_anatomy_lab_db`) completely intact.

---

## 3. Strictly Excluded Requests (Network-Only — Never Cached)

1. Any non-`GET` request (`POST`, `PUT`, `PATCH`, `DELETE`, etc.).
2. Any cross-origin request (`url.origin !== self.location.origin`), including local Supabase (`http://127.0.0.1:55321`) and any future cloud Supabase API.
3. Any request carrying an `Authorization` or `apikey` header.
4. Any path matching `/^\/(auth|rest|storage|realtime|functions)\/v1(\/|$)/`.
5. `/sw.js` itself.
