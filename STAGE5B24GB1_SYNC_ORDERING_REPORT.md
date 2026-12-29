# Phase 5B-24G-B1 — Synchronization Ordering Report (F-01)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b1` (at `43bf0fd`)  
**Modified Files:** `src/services/crossDeviceSyncService.ts`, `src/App.tsx`

---

## 1. Before vs. After Behaviour

- **Before (5B-24F / 5B-24G-A Finding F-01):** On sign-in, startup, and reconnect, `App.tsx` launched `runDurableOutboxSync(false)` concurrently with `reconcileAccountFromCloud()`. If Device B had a pending offline `learning_progress` outbox entry, Device B's older snapshot could be pushed to `public.learning_progress` before cloud reconciliation ran, temporarily overwriting Device A's newer cloud row.
- **After (5B-24G-B1):** Introduced `synchronizeAccountCycle()` in `src/services/crossDeviceSyncService.ts` with a strict **per-account single-flight lock** (`activeSyncCyclesByScope = new Map<string, Promise<AccountSyncCycleResult>>()` keyed strictly by `user:<uid>`):
  1. Validates active authenticated Supabase session (`verifiedUserId === activeUserId`).
  2. Downloads and reconciles cloud progress locally FIRST via `reconcileAccountFromCloud()`.
  3. Aborts immediately (never pushes!) if reconciliation fails (`offline`, `auth_required`, `server_unavailable`, `local_write_failed`, `aborted_account_switch`).
  4. Revalidates `getCurrentUserId() === activeUserId`.
  5. When pending outbox work exists (or manual `Sync` was triggered), refreshes the queued `primary` outbox record with the **reconciled** progress before calling `processPendingOutbox()`.
  6. Preserves `suppressNextOutboxEnqueueRef` in `App.tsx` so cloud-pulled progress written to React state never triggers an infinite re-enqueue loop.

---

## 2. Verification Evidence

- **Executable Unit Tests (`stage5b24gb1_unit.mjs`):**
  - **Case A (PASS):** Confirmed exact call sequence `["pull_reconcile", "refresh_outbox_with_reconciled", "push_outbox"]` pushing `["lesson_device_b", "lesson_device_a"]`.
  - **Case B (PASS):** Confirmed concurrent calls for `user-lock-a` execute `1` cycle (`r2Joined: true`) while `user-lock-b` executes independently (`userBRuns: 1`) with zero cross-account lock sharing.
- **Real Dual-Profile Chrome CDP + Live Local Supabase (`B1-CD1`, `B1-CD2` — PASS):**
  - Device A uploaded `lesson_b1_dev_a_newer` + `att_b1_a_01` to live Supabase (`201`).
  - Device B seeded older `lesson_b1_dev_b_older` + pending `sync_outbox` record, signed in via real Sign In UI, pulled & reconciled FIRST, and uploaded the reconciled snapshot — live Supabase `learning_progress` retained **both** `lesson_b1_dev_b_older` and `lesson_b1_dev_a_newer`, and `outboxRemainingCount === 0`.

---

## 3. Remaining Findings Deferred to Phase 5B-24G-B2

- `F-07` through `F-16` from the 5B-24G-A audit remain intentionally untouched in B1 and are scheduled for Phase 5B-24G-B2.
