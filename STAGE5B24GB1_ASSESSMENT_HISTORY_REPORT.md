# Phase 5B-24G-B1 — Assessment & Exam History Retention Report (F-04)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b1` (at `43bf0fd`)  
**Modified Files:** `src/utils/anatomyLearningProgress.ts`, `src/services/progressBackup.ts`, `src/services/crossDeviceSyncService.ts`

---

## 1. Before vs. After Behaviour

- **Before (5B-24G-A Finding F-04):**
  - `recordStructuredAssessmentAttempt()`, `mergeProgressBackup()`, and `reconcileLearningProgress()` sliced `structuredAssessmentAttempts` to `.slice(0, 50)`.
  - `recordExamAttempt()` and `mergeProgressBackup()` sliced `examHistory` to `.slice(0, 25)` without chronological sorting before slicing.
- **After (5B-24G-B1):**
  - Removed all destructive `.slice(0, 50)` and `.slice(0, 25)` caps from `anatomyLearningProgress.ts`, `progressBackup.ts`, and `crossDeviceSyncService.ts`.
  - Enforced append-only deduplication by `attemptId` (`structuredAssessmentAttempts`) and `examId` (`examHistory`) so submitted scores are never overwritten.
  - Added deterministic chronological newest-first sorting (`completedAt` descending, tie-breaking by `attemptId` / `examId`) across both `mergeProgressBackup()` and `reconcileLearningProgress()`.
  - Preserved `public.assessment_attempts` append-only RLS (`ignoreDuplicates: true`) and existing `user_id, client_attempt_id` uniqueness untouched.

---

## 2. Verification Evidence

- **Executable Unit Tests (`stage5b24gb1_unit.mjs`):**
  - **Case N (PASS):** Merged `35` local + `30` cloud structured assessment attempts → `65` retained (`> 50`, zero truncation, zero duplicates).
  - **Case O (PASS):** Merged `18` local + `15` cloud exam history entries → `33` retained (`> 25`, sorted newest-first with `exam_cloud_15` at index 0).
- **Real Dual-Profile Chrome CDP + Live Local Supabase (`B1-CD2`, `B1-CD3` — PASS):**
  - Verified both `att_b1_a_01` and `att_b1_b_02` and both `exam_b1_a_1` and `exam_b1_b_2` persisted locally, in live Supabase, and across full Chrome restart.
