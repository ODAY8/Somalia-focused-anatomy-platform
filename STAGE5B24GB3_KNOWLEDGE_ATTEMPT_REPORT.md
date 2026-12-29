# Phase 5B-24G-B3 — Knowledge-Check Attempt Counting Report (F-16)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b3` (at `77bbaeb`)  
**Modified Files:** `src/utils/anatomyLearningProgress.ts`, `src/services/progressBackup.ts`, `src/services/crossDeviceSyncService.ts`

---

## 1. Distinct Offline Attempt Preservation & Idempotent Deduplication

- **Semantics:** `attemptsByQuestionId[qid]` tracks distinct student attempts (`attempts`), successful attempts (`correctCount`), and latest outcome (`lastCorrect`, `lastAnsweredAt`).
- **Backward-Compatible Event Tracking:** Added optional `attemptEvents?: KnowledgeCheckAttemptEvent[]` (`{ answeredAt, correct }`) on `KnowledgeCheckAttemptRecord`, populated automatically by `recordKnowledgeCheckAttempt()`.
- **Canonical Merger (`mergeKnowledgeCheckAttemptRecord`):** Shared across `reconcileLearningProgress()` and `mergeProgressBackup()`:
  - Unions and deduplicates `attemptEvents` by `${answeredAt}|${correct ? '1' : '0'}` sorted chronologically ascending.
  - Computes `attempts = Math.max(a.attempts, b.attempts, mergedEvents.length)` and `correctCount = Math.max(a.correctCount, b.correctCount, eventCorrect)`.
  - Preserves independent offline retries on Device A and Device B without double-counting synchronized or repeatedly imported events, while gracefully supporting legacy records that predate `attemptEvents`.

---

## 2. Verification Evidence

- **Executable Unit Test (`B3-U11` — PASS):** Two distinct offline attempts (`10:00 false`, `10:05 true`) merged to `attempts: 2, correctCount: 1, lastCorrect: true`, and stayed `2` across duplicate reconciliation and repeated backup imports (`0` double-counting).
- **Real Chrome CDP + Live Local Supabase (`B3-CD1` — PASS):** Live cross-device merge produced `kcAttempts: 2, kcCorrect: 1, kcLastCorrect: true`.
