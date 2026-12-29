# Phase 5B-24G-B3 — Memory Fallback Sign-Out Hygiene Report (F-15)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b3` (at `77bbaeb`)  
**Modified Files:** `src/services/storageAdapter.ts`, `src/App.tsx`

---

## 1. Scoped Memory Hygiene with In-Flight Write Protection

- Added per-scope active write reference counting (`inFlightWritesByScope`) and deferred cleanup tracking (`pendingMemoryClearScopes`) to `LocalFirstStorageAdapter`.
- Added `clearMemoryScope(userScopeId)`:
  - **Never** clears `ANONYMOUS_USER_SCOPE` (`'anonymous'`) or any other account's scope.
  - If a valid `writeProgress()` call is still completing for `userScopeId`, defers deletion (`{ cleared: false, deferred: true }`) and clears automatically in `finally` as soon as the active write settles.
  - Otherwise deletes `memoryFallback[userScopeId]` immediately (`{ cleared: true, deferred: false }`).
- Wired `App.tsx` (`prevAuthScopeRef`) to call `storageAdapter.clearMemoryScope(prevScope)` whenever transitioning away from an authenticated `user:<id>` scope on sign-out or account switch.

---

## 2. Verification Evidence

- **Executable Unit Test (`B3-U10` — PASS):** Verified `anonymous` cannot be cleared, clearing `user:stu-a` leaves `user:stu-b` and `anonymous` intact, and an in-flight write on `user:stu-b` defers clearing until the write settles.
- **Real Chrome CDP + Live Local Supabase (`B3-CD2` — PASS):** Student 1 sign-out followed by Student 2 sign-in kept both accounts and anonymous storage strictly isolated with live RLS blocking cross-student reads (`0` rows).
