# Stage 5B-24D — Multi-Account Local Data Isolation Test Results

**Date:** 2026-12-28  
**Raw Evidence:** `STAGE5B24D_QA_RESULTS.json` (Cases 18, 19, 20, 21)

---

## 1. Real Isolation Defects Discovered & Fixed During 5B-24D Audit

Before implementing fixes, the Phase 2 audit uncovered three concrete cross-account leakage risks:
1. `LocalFirstStorageAdapter.readProgress(userScopeId)` fell back to anonymous `localStorage` (`loadLearningProgress()`) whenever an authenticated `user:<id>` scope had no IndexedDB record yet.
2. `App.tsx` ran `writeProgress(learningProgress, scopeId)` immediately when `auth.user` changed, before loading the new account's own IndexedDB record — risking writing previous-user in-memory state into the newly signed-in account.
3. Direct `saveLearningProgress(next)` calls inside `App.tsx` wrote authenticated user progress into the global anonymous `localStorage` key (`virtual_anatomy_lab_study_progress_v1`).

### Fixes Implemented
- `storageAdapter.ts`: Authenticated `user:<id>` scopes **never** read from or write to anonymous `localStorage`; an authenticated account with no IndexedDB record initializes cleanly with `createEmptyLearningProgress()`.
- `App.tsx`: Introduced `activeProgressScope` state gating. On every login, logout, or account switch (`auth.user?.id`), `activeProgressScope` resets to `null` until the target scope's IndexedDB record finishes loading; writes are strictly blocked while `activeProgressScope !== scopeId`, and all anonymous `localStorage` writes are gated by `!auth.user`.

---

## 2. Verified Multi-Account Isolation Results (Across Offline Refresh & Full Chrome Restart)

| Scope (`userScopeId`) | Stored Lessons | Stored Assessments (`by_userScopeId`) | Cross-Scope Contamination | Result |
|---|---|---|---|---|
| `anonymous` | `['lesson_offline_anon_1']` | `1` (`att_anon_offline_1`) | `0` items from Student A or B | **PASS** |
| `user:student-a-qa` | `['lesson_student_a_only']` | `1` (`att_student_a_1`) | `0` items from Anonymous or Student B | **PASS** |
| `user:student-b-qa` | `['lesson_student_b_only']` | `1` (`att_student_b_1`) | `0` items from Anonymous or Student A | **PASS** |

- Clearing Service Worker anatomy caches (`Clear Cached Assets`) preserved all **3** isolated `learning_progress` records in IndexedDB intact (`idbProgressRecordsRemaining: 3`).
