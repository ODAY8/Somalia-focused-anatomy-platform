# Stage 5B-24F — Cross-Device Learning Continuity Architecture

**Date:** 2026-12-29  
**Phase:** Stage 5B-24, Subphase 5B-24F — Cross-Device Learning Continuity & Deterministic Reconciliation  
**Rollback Tag:** `pre-stage-5b24f` (at `12b59c9`, descending from 5B-24E `f2947f0` & 5B-24D `d8e5fea`)  
**Scope:** User-scoped cloud download (`learning_progress` + `assessment_attempts`), lossless field-level deterministic reconciliation, atomic IndexedDB commit, and dual-profile live Supabase verification (conflict UI & recovery deferred to next subphase).

---

## 1. End-to-End Cross-Device Flow

```text
Device A (Student 1 signed in)
  ├── Saves locally in IndexedDB (`user:<id>`) & enqueues `sync_outbox` (5B-24D/24E)
  └── Uploads to Supabase (`learning_progress` upsert + `assessment_attempts` ignoreDuplicates insert)
        │
        ▼ (Live PostgreSQL + RLS: user_id = auth.uid())
Device B (Same Student 1 signs in / starts app / clicks Sync)
  ├── 1. Validates active session (`supabase.auth.getSession()` === activeUserId)
  ├── 2. Downloads `fetchCloudLearningBundle(verifiedUserId)` (`learning_progress` + `assessment_attempts`)
  ├── 3. Re-verifies `getCurrentUserId() === activeUserId` (aborts on mid-flight account switch)
  ├── 4. Reads Device B local scope (`storageAdapter.readProgress("user:" + id)`) — never `anonymous`
  ├── 5. Runs deterministic `reconcileLearningProgress(local, cloud, cloudAttempts)`
  └── 6. Commits atomically via `storageAdapter.writeProgress(reconciled, "user:" + id)`
         (sets `suppressNextOutboxEnqueueRef` so cloud pull does not trigger redundant re-upload)
```

---

## 2. Key Files Created / Updated

- `src/services/crossDeviceSyncService.ts` — `mergeRevisionRecord()`, `reconcileLearningProgress()`, `hasProgressChanged()`, and `reconcileAccountFromCloud()`.
- `src/services/platformService.ts` — Added `fetchCloudAssessmentAttempts()` and `fetchCloudLearningBundle()`; updated `assessment_attempts` upserts to `{ onConflict: 'user_id,client_attempt_id', ignoreDuplicates: true }` to honor append-only student RLS cleanly (`201` instead of `403`).
- `src/App.tsx` — Runs `reconcileAccountFromCloud()` on authenticated startup/sign-in and after manual `Sync`, guarding against infinite enqueue loops.
- `tests/verify.mjs` — Added Test 39 (39/39 passing).
- `asset_evaluation/stage5b24f/scripts/stage5b24f_qa.mjs` — Real dual-profile Chrome CDP + live local Supabase QA harness (`5 / 5 PASS`).
