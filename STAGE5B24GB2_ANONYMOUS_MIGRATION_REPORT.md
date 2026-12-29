# Phase 5B-24G-B2 — Anonymous Migration Security Guards Report (F-09)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b2` (at `389e175`)  
**Modified Files:** `src/services/accountSyncService.ts`, `src/App.tsx`

---

## 1. Before vs. After Behaviour

- **Before (5B-24G-A Finding F-09):** `migrateAnonymousProgressToAccount()` did not validate the active Supabase session via `supabase.auth.getSession()`, did not check `getCurrentUserId()` between async steps, and called `fetchCloudProgress()` (which silently converted network/auth errors into `null`).
- **After (5B-24G-B2):**
  - Validates active Supabase session (`supabase.auth.getSession()`) and confirms `verifiedUserId === userId` before proceeding.
  - Uses `fetchCloudProgressResult(userId)` so authentication, authorization, offline, and server errors propagate cleanly as typed failures rather than being treated as an empty cloud account.
  - Revalidates `getCurrentUserId() === userId` at entry, **before** `storage.writeProgress()`, and **before** `upsertCloudProgress()` — aborting safely with `{ ok: false, aborted: true }` on logout or account switch.
  - Preserves anonymous local progress untouched on every error or abort; never transfers one authenticated user's progress into another user's scope.
  - Wired `{ getCurrentUserId: () => activeUserIdRef.current }` in `App.tsx`'s `onConfirmAnonymousMigration` handler.

---

## 2. Verification Evidence

- **Executable Unit Tests (`stage5b24gb2_unit.mjs`):**
  - **`B2-U3` (PASS):** Expired authentication returns `{ ok: false, syncStatus: 'auth_required' }`, skips local and cloud writes (`localWriteCalled: false, cloudUpsertCalled: false`), and preserves anonymous & account progress intact.
  - **`B2-U4` (PASS):** Account switch mid-flight during cloud fetch aborts safely (`aborted: true`) with zero local or cloud writes.
  - **`B2-U7` (PASS):** Partial cloud upsert failure returns `{ ok: false, syncStatus: 'sync_failed' }` (never falsely `'synced'`).
