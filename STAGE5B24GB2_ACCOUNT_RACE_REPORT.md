# Phase 5B-24G-B2 — App Write Closure Race Report (F-08)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b2` (at `389e175`)  
**Modified File:** `src/App.tsx`

---

## 1. Before vs. After Behaviour

- **Before (5B-24G-A Finding F-08):** The persistence `useEffect` in `src/App.tsx` invoked `storageAdapter.writeProgress(learningProgress, scopeId).then(async (res) => ...)` without capturing `cancelled` or revalidating `activeUserIdRef.current`. If Account A logged out or rapidly switched to Account B while `writeProgress()` was in flight, the resolved `.then()` could still call `enqueueLearningOutboxOperations()` and mutate React sync UI state (`setPendingOutboxCount`, `setSyncStatus`) for the newly active account.
- **After (5B-24G-B2):**
  - Captures `capturedUserId`, `capturedInstitutionId`, and `scopeId` at effect invocation time, plus a `let cancelled = false` cleanup flag.
  - Defines `isScopeStillActive()` checking `!cancelled && activeUserIdRef.current === capturedUserId && getUserScopeId(activeUserIdRef.current) === scopeId`.
  - Guards BOTH after `storageAdapter.writeProgress()` resolves AND again after `await enqueueLearningOutboxOperations()` resolves before updating any React diagnostics or sync UI state.
  - Preserves `suppressNextOutboxEnqueueRef` and the Phase 5B-24G-B1 single-flight `synchronizeAccountCycle()` untouched.

---

## 2. Verification Evidence

- **Executable Unit Tests (`stage5b24gb2_unit.mjs`):**
  - **`B2-U1` (PASS):** Account A logout while `writeProgress()` is pending blocks stale enqueue and UI updates (`enqueued: false, uiUpdated: false`).
  - **`B2-U2` (PASS):** Account B login before Account A's pending write resolves prevents cross-account UI/outbox bleed (`enqueued: false, syncStatusForB: 'synced'`).
- **Real Chrome CDP (`B2-CD3` — PASS):** Student 1 sign-out followed immediately by Student 2 sign-in on the same Chrome profile keeps scopes strictly isolated (`s1Accuracy: 100, s2Accuracy: 60`).
