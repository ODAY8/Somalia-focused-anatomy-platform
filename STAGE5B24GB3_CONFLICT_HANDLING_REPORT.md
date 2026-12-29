# Phase 5B-24G-B3 — HTTP 409 Conflict Classification & Bounded Recovery Report (F-14)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b3` (at `77bbaeb`)  
**Modified Files:** `src/services/indexedDbStore.ts`, `src/services/backgroundSyncService.ts`, `src/services/crossDeviceSyncService.ts`

---

## 1. Conflict Classification & Loop-Free Recovery

- Extended `SyncFailureKind` with `'conflict'` (`'transient' | 'auth_required' | 'conflict' | 'permanent'`).
- Updated `classifySyncError()` to explicitly classify HTTP `409` / conflict responses as `'conflict'` (never as an ordinary transient network retry).
- Added `isRecoverableConflict(entityType, errorMessage)`:
  - **Recoverable (`true`):** `learning_progress` conflicts without foreign-key/check/immutable violations → halts the current push loop and triggers **at most ONE** bounded pull-reconcile + outbox refresh + retry inside `synchronizeAccountCycle()` (`conflictRecoveryAttempted: true`).
  - **Non-Recoverable (`false`):** `assessment_attempt` conflicts or constraint/immutable conflicts → marks the outbox record `status: 'needs_attention'` (`failureKind: 'conflict'`) immediately with **zero** infinite retry loops.
- Preserves idempotent outbox acknowledgement (records are deleted only after server confirms success) and full authentication/ownership revalidation.

---

## 2. Verification Evidence

- **Executable Unit Tests (`B3-U8`, `B3-U9` — 2 / 2 PASS):**
  - `B3-U8`: Recoverable HTTP 409 triggered exactly 1 bounded pull-reconcile retry (`reconcileCalls: 2, pushCalls: 2`) and converged to `syncStatus: 'synced'`.
  - `B3-U9`: Non-recoverable HTTP 409 stopped cleanly after 1 attempt (`pushCalls: 1, conflictRecoveryAttempted: false, ok: false`) with zero infinite loop.
