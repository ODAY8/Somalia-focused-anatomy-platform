# UX-C2 — Visual & 5-Viewport QA Results

**Date:** 2026-12-28  
**QA Harness:** `asset_evaluation/ux_c2/scripts/ux_c2_qa.mjs`  
**Raw Telemetry:** `UX_C2_QA_RESULTS.json` (`allChecksPassed: true`, `runtimeExceptions: []`)  
**Genuine Screenshots:** `asset_evaluation/ux_c2/screenshots/` (`01_uxc2_desktop_1440_dark_overview.png` through `04_uxc2_mobile_390_light_peek.png`)

---

## 1. 5-Viewport Layout & Overflow Verification

| Viewport | Horizontal Overflow | Inspector Dimensions | Touch Buttons (`Min`/`Close`) | Result |
|---|---:|---|---:|---|
| Desktop (`1440×900`) | `0 px` | `380 × 900 px` (docked right) | `36 × 36 px` | **PASS** |
| Small Laptop (`1366×768`) | `0 px` | `380 × 768 px` (docked right) | `36 × 36 px` | **PASS** |
| Tablet (`768×1024`) | `0 px` | `768 × 1024 px` | `44 × 44 px` | **PASS** |
| Mobile (`390×844`) | `0 px` | `390 × 464 px` (`55vh` peek) | `44 × 44 px` | **PASS** |
| Small Mobile (`360×800`) | `0 px` | `360 × 440 px` (`55vh`) → `680 px` (`85vh`) | `44 × 44 px` | **PASS** |

---

## 2. Interactive & Regression Verification

- **Real 3D BVH Raycast Selection:** Verified selecting `Greater omentum` / `Sartorius muscle (Left)` and switching to `Medial head of gastrocnemius (Left)` updated title immediately while preserving the active tab.
- **All 4 Tabs + Provenance Disclosure:** `Overview`, `Learn`, `Relationships`, `Clinical`, and expandable `Terminology & Provenance` all verified live.
- **Light Mode & Dark Mode:** Verified `inspBg: "rgb(255, 255, 255)"` in Light Mode and dark clinical surfaces in Dark Mode across `StructureInspector`, `AnatomyCalloutLayer`, `AnatomyViewControls`, `AnatomySectionalControls`, and `AnatomyKnowledgeCheck`.
- **Automated Regression Suite:** `npm test` **38 / 38 passed**, `npx tsc -b --noEmit` **0 errors**, `npm run build` **passed**, `stage4_checksum_verify.py` **16 / 16 identical**.
