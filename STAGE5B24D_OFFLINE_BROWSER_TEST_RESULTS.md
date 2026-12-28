# Stage 5B-24D — Physical-Offline Browser Test Results (23 Cases)

**Date:** 2026-12-28  
**Test Harness:** `asset_evaluation/stage5b24d/scripts/stage5b24d_qa.mjs`  
**Raw Evidence:** `STAGE5B24D_QA_RESULTS.json`  
**Browser:** Headless Chrome (`--headless=new`) with isolated user-data-dir profile  
**Offline Method:** Physical preview server termination (`taskkill /F /T /PID`) + offline reload + full Chrome process kill & cold-start relaunch while server remained stopped.

---

## Complete 23-Case Test Matrix (`23 / 23 PASS`, `0` Runtime Exceptions)

| # | Test Scenario | Result | Verified Browser Evidence |
|---:|---|---|---|
| 1 | Online application startup & SW caching | **PASS** | `controller: true`, `hasCanvas: true` |
| 2 | Offline application startup after shell caching | **PASS** | `title: "Virtual Anatomy Lab"`, `hasRoot: true`, `hasCanvas: true` with server stopped |
| 3 | Cached skeletal model loading offline | **PASS** | `/models/male/skeleton.glb` → `200`, `1,965,168` bytes |
| 4 | Cached muscular model loading offline | **PASS** | `/models/male/muscles.glb` → `200`, `4,772,660` bytes |
| 5 | Cached anatomy JSON access offline | **PASS** | `/data/anatomy_data.json` → `200`, `2,426` structures |
| 6 | Cached Draco decoder access offline | **PASS** | `/draco/draco_decoder.wasm` → `200`, `192,420` bytes |
| 7 | Uncached model failure handling offline | **PASS** | `/models/female/vessels.glb` → `503 application/json`, `X-VAL-Offline-Miss: 1`, `isHtml: false` |
| 8 | Lesson completion while offline (deduplicated) | **PASS** | `anonLessons: ["lesson_offline_anon_1"]` |
| 9 | Lesson progress persistence after offline refresh | **PASS** | Survived `Page.reload()` while server stopped |
| 10 | Lesson progress persistence after full browser restart (offline) | **PASS** | Survived full Chrome kill & relaunch while server stopped |
| 11 | Offline examination datasets accessible | **PASS** | `/data/anatomy_assessments.json` → `200`, `8` assessments |
| 12 | Assessment answer/attempt persistence (deduplicated) | **PASS** | Duplicate write of `att_student_a_1` yielded `1` record |
| 13 | Assessment result recovery after offline refresh | **PASS** | `anonAsmtCount: 1` after reload |
| 14 | Case progress persistence offline | **PASS** | `12` cases accessible; `case_chest_pain_edu.completed === true` |
| 15 | Spaced repetition persistence offline | **PASS** | `reviewCount: 1`, `nextReviewAt: "2026-12-29T16:00:00.000Z"` |
| 16 | Simulation progress persistence offline | **PASS** | `7` simulations accessible; `sim_cardiac_cycle` progress persisted |
| 17 | IndexedDB error/quota safety (no progress deletion) | **PASS** | All `3` user scopes preserved intact |
| 18 | Anonymous progress isolation | **PASS** | `anonymous` contains zero Student A/B records |
| 19 | Student A and Student B strict IndexedDB isolation | **PASS** | Zero cross-visibility between `user:student-a-qa` and `user:student-b-qa` |
| 20 | Logout & account switching across restart | **PASS** | Isolated scopes & `by_userScopeId` assessments preserved after restart |
| 21 | Service Worker cache cleanup preserves IndexedDB progress | **PASS** | `val-anatomy-*` cleared; `val-app-shell-v1` + all `3` IDB scopes intact |
| 22 | Existing backup export/import functionality intact | **PASS** | `export-backup-btn` & `import-backup-textarea` rendered & available offline |
| 23 | Recovery when internet returns | **PASS** | Server restarted; previously unavailable `/models/female/vessels.glb` loaded `200` (`5,410,824` bytes) |
