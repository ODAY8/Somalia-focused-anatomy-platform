# Stage 5B-24B — PWA Foundation Report

**Date:** 2026-12-28  
**Subphase:** **5B-24B — PWA Foundation, Web App Manifest & Installation Experience**  
**Baseline Checkpoint:** `768c9f8` (tag `pre-stage-5b24b`)  
**Scope Note:** PWA Foundation ONLY — no Service Worker caching (`public/sw.js`) was introduced in this subphase (scheduled for 5B-24C).

---

## 1. Web App Manifest (`public/manifest.webmanifest`)

- **Name / Short Name:** `Virtual Anatomy Lab` / `Anatomy Lab`
- **Display / Orientation:** `standalone` / `any`
- **Start URL / Scope:** `/` / `/`
- **Theme / Background Colour:** `#020617` / `#020617` (matching dark slate clinical UI)
- **Categories:** `["education", "medical"]`
- **HTML Integration (`index.html`):** Linked `/manifest.webmanifest`, `theme-color`, `192×192` favicon, and `apple-touch-icon`.

## 2. Application Icons (`public/icons/`)

Original layered-anatomy clinical emblem icons generated with zero copyrighted third-party logos and verified by PNG magic bytes (`89 50 4E 47 0D 0A 1A 0A`) and IHDR dimensions:
- `public/icons/icon-192.png` — `192×192` RGBA PNG (`4,982` bytes, `purpose: "any"`)
- `public/icons/icon-512.png` — `512×512` RGBA PNG (`15,410` bytes, `purpose: "any"`)
- `public/icons/icon-512-maskable.png` — `512×512` RGBA PNG (`12,688` bytes, `purpose: "maskable"`, key emblem strictly inside central 66% safe area)

## 3. Capability Detection & Installation Service (`src/services/pwaCapabilities.ts`, `src/components/PwaInstallCard.tsx`)

- Pure feature-based detection (zero browser-name sniffing): `serviceWorkerSupported`, `manifestLinkPresent`, `isOnline`, `isStandaloneInstalled`, `backgroundSyncSupported`, `storageEstimateSupported`.
- Single-listener React hook `usePwaFoundation()` with clean `removeEventListener` teardown for `online`, `offline`, `beforeinstallprompt`, `appinstalled`, and `(display-mode: standalone)` media query.
- Respects user dismissal via `sessionStorage` so install prompts never repeatedly interrupt the user, and falls back to manual Desktop Chrome/Edge and Android Chrome instructions when no automatic prompt is available.
