# Phase 5B-24G-B3 — Progress Merge Report (`missedCountBySystem` & `lastVisited*` — F-07)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b3` (at `77bbaeb`)  
**Modified Files:** `src/utils/anatomyLearningProgress.ts`, `src/services/progressBackup.ts`, `src/services/crossDeviceSyncService.ts`

---

## 1. `missedCountBySystem` Deterministic Merge

- **Semantics Verified:** `recordExamAttempt()` increments `missedCountBySystem[sys]` by `1` for each missed system in an exam summary.
- **Merge Rule (`mergeMissedCountBySystem`):** Recomputes exact per-system counts from the deduplicated `mergedExamHistory` (where every exam has a unique `examId`) and takes `Math.max(localCount, cloudCount, fromExamsCount)`:
  - Independent offline exams on Device A and Device B accumulate accurately (`cardiovascular: 1 + 1 = 2`).
  - Synchronized duplicate exams never double-count (`cardiovascular: 1` remains `1` across repeated reconciliations).
  - Pre-B1 legacy counts exceeding retained exam history are preserved monotonically without loss.

---

## 2. `lastVisited*` Chronological Resolution

- Added optional `visitedAt?: string` on `LastVisitedLessonRef` (stamped by `recordLessonVisited()`, backward-compatible with legacy records).
- Implemented `pickLatestVisit()` and `resolveLastVisitedLesson()` shared across both `reconcileLearningProgress()` and `mergeProgressBackup()`:
  - Compares actual valid ISO timestamps (`visitedAt`, `simulationProgressById[id].lastVisitedAt`, `caseProgressById[id].lastVisitedAt`, falling back to `lastUpdated` only when missing/invalid).
  - Safely handles `null`, missing, and invalid timestamps (never lets an invalid/null local value overwrite a valid cloud visit).
  - Resolves equal timestamps with a strictly commutative tie-break (`tieBreakKey(cloud).localeCompare(tieBreakKey(local)) > 0`).

---

## 3. Verification Evidence

- **Executable Unit Tests (`B3-U1` through `B3-U5` — 5 / 5 PASS):** Verified independent Device A/B missed counts (`{ cardiovascular: 2, respiratory: 1, nervous: 1 }`), strict idempotency on repeated merge, newer cloud `lastVisited*` winning, newer local `lastVisited*` winning, and invalid/missing/equal timestamp tie-breaking.
- **Real Chrome CDP + Live Local Supabase (`B3-CD1` — PASS):** Live reconciliation produced `missedCountBySystem: { cardiovascular: 2, nervous: 1 }` and `lastVisitedLessonId: "les_b3_cloud_newer"`.
