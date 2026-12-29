# Phase 5B-24G-B2 — IndexedDB v1 Assessment Ownership Report (F-10)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b2` (at `389e175`)  
**Modified File:** `src/services/indexedDbStore.ts`

---

## 1. Compatible Version-1 Ownership Strategy (No Schema Version Bump)

- **Constraint:** `IDB_DATABASE_VERSION` must remain `1` and existing `assessment_records` rows (`keyPath: 'attemptId'`, index `by_userScopeId`) must never be reset or cleared.
- **Implemented Strategy (`resolveScopedAssessmentRecordForPut`):**
  - Inside the atomic `readwrite` transaction of `idbWriteProgressBundle()`, each incoming `StoredAssessmentRecord` checks `asmtStore.get(canonicalId)` before writing.
  - If an existing record is owned by a **different** `userScopeId`, the incoming record is NEVER written over it; instead it is stored under the deterministic scoped key `${incoming.userScopeId}::${canonicalId}` with `originalAttemptId: canonicalId` preserved.
  - Same-scope writes continue updating their own canonical key idempotently.
  - `idbGetAssessmentsByScope(userScopeId)` normalizes `attemptId: rec.originalAttemptId ?? rec.attemptId` on read, so all consumers transparently receive canonical `attemptId` values.

---

## 2. Verification Evidence & Documented Limitations

- **Executable Unit Test (`B2-U5` — PASS):** Verified `user:stu-b` colliding on `att_shared_001` receives scoped key `user:stu-b::att_shared_001` with `originalAttemptId: 'att_shared_001'`, while same-scope `user:stu-a` retains canonical key `att_shared_001`.
- **Real Chrome CDP + Live Local Supabase (`B2-CD1` — PASS):** Seeded both Student 1 (`100%`) and Student 2 (`60%`) with identical `att_b2_shared_001`. After signing into both accounts sequentially on the same browser profile, real IndexedDB `v1` (`dbVersion: 1`) retained **both** rows (`s1AsmtAccuracy: 100`, `s2AsmtAccuracy: 60`, `s2ScopedKey: "user:<s2>::att_b2_shared_001"`, `s2OriginalAttemptId: "att_b2_shared_001"`).
- **Documented Limitation:** Because IndexedDB remains at `v1` with `keyPath: 'attemptId'`, direct raw `idbGet('assessment_records', attemptId)` lookups (unused by production code, which queries via `idbGetAssessmentsByScope`) would only see the first scope's row; a future v2 migration could adopt a native composite keyPath `[userScopeId, attemptId]` if ever authorized.
