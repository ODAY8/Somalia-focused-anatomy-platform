# Stage 5B-24D — IndexedDB Reliability Report

**Date:** 2026-12-28  
**Database:** `virtual_anatomy_lab_db` | **Schema Version:** `1` (No breaking schema migration required)

---

## 1. Existing Schema Preserved (Zero Migration Risk)

All four existing object stores remain unchanged at `IDB_DATABASE_VERSION = 1`, preserving 100% of existing student progress records:
1. `learning_progress` (`keyPath: 'userScopeId'`)
2. `progress_metadata` (`keyPath: 'key'`)
3. `assessment_records` (`keyPath: 'attemptId'`, index `by_userScopeId`)
4. `sync_outbox` (`keyPath: 'outboxId'`, indexes `by_status`, `by_clientRecordId`)

---

## 2. Transactional & Error-Handling Improvements

- **Atomic Multi-Store Writes (`idbWriteProgressBundle` in `src/services/indexedDbStore.ts`):**
  - Previously, `learning_progress` and `assessment_records` were written in two separate transactions (`idbPut` followed by `idbPutBatch`), risking partial persistence on abrupt tab close or quota exhaustion.
  - Now both stores are written atomically inside a single `readwrite` transaction (`tx.oncomplete` / `tx.onerror` / `tx.onabort`).
- **Scoped Indexed Queries (`idbGetAssessmentsByScope`):**
  - Queries `assessment_records` strictly via the `by_userScopeId` index.
- **Explicit Write Results & Quota Safety (`WriteProgressResult` in `src/services/storageAdapter.ts`):**
  - `writeProgress()` now returns `{ ok, backend, error?, quotaExceeded? }` instead of silently swallowing failures.
  - `QuotaExceededError` is detected explicitly and surfaced to the student with guidance to clear cached 3D assets — **never deleting student progress** to recover space.
- **Duplicate Prevention:**
  - `learning_progress` deduplicates `completedLessonIds` and `exploredConceptIds`.
  - `assessment_records` uses `keyPath: 'attemptId'`; verified in QA Case 12 that writing the same `attemptId` twice results in exactly `1` stored record.
