# Phase 5B-24G-B3 — Progress Schema Version Consistency Report (F-13)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b3` (at `77bbaeb`)  
**Modified File:** `src/utils/anatomyLearningProgress.ts`

---

## 1. Before vs. After

- **Before (5B-24G-A Finding F-13):** `createEmptyLearningProgress()` stamped `version: '1.3.0-stage5b14'` while `parseLearningProgressSafe()` stamped `version: '1.7.0-stage5b20'`.
- **After (5B-24G-B3):** Exported `CURRENT_PROGRESS_SCHEMA_VERSION = '1.7.0-stage5b20'` and aligned both `createEmptyLearningProgress()` and `parseLearningProgressSafe()` to this single constant.
- **Preservation:** IndexedDB remains `v1`, zero database migrations were added, and legacy backups (`v1.0` through `1.6.0`) continue parsing cleanly and upgrading deterministically to `'1.7.0-stage5b20'`.

---

## 2. Verification Evidence

- **Executable Unit Tests (`B3-U6`, `B3-U7` — 2 / 2 PASS):** Confirmed `createEmptyLearningProgress().version === '1.7.0-stage5b20'` and legacy `1.3.0-stage5b14` backup imports cleanly with `schemaVersion: '1.7.0-stage5b20'`.
- **Real Chrome CDP (`B3-CD1` — PASS):** Confirmed persisted IndexedDB `v1` record carries `schemaVersion: "1.7.0-stage5b20"`.
