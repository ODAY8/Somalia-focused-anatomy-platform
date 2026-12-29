# Phase 5B-24G-B2 — Cloud Payload Validation & Error Hardening Report (F-11 & F-12)

**Date:** 2026-12-29 | **Rollback Tag:** `pre-stage-5b24g-b2` (at `389e175`)  
**Modified Files:** `src/services/platformService.ts`, `src/services/crossDeviceSyncService.ts`

---

## 1. F-11 — Assessment Payload Validation & Partial Upsert Reporting

- **Validation & Confirmed SQL Fallbacks (`validateAndNormalizeCloudAssessmentRow`):**
  - Validates `attemptId`, `assessmentId`, valid ISO `completedAt`, finite non-negative `totalQuestions`, `correctCount` (`<= totalQuestions`), `accuracyPercent` (`0..100`), and `timeSpentSeconds` (`>= 0`).
  - Falls back to confirmed SQL columns (`client_attempt_id`, `assessment_id`, `assessment_type`, `total_questions`, `correct_count`, `accuracy_percent`, `time_spent_seconds`, `completed_at`) when `payload` omits them.
  - Safely defaults optional metadata (`responses: {}`, `flaggedQuestionIds: []`, `bySystem: {}`, `byQuestionType: {}`, `anatomicalSystem: 'general'`).
  - Rejects malformed/out-of-bounds rows cleanly (`null`) and reports `invalidRowCount` without crashing or overwriting valid attempts.
- **Partial Cloud Upsert Reporting (`upsertCloudProgress`):**
  - Returns `{ ok: false, partialFailure: true, progressSaved: true, attemptsSaved: false, errorKind, statusCode, error }` if `learning_progress` succeeds while `assessment_attempts` fails — never falsely reporting complete success while keeping subsequent retries idempotent (`ignoreDuplicates: true`).

---

## 2. F-12 — Typed Network & HTTP Error Classification

- Added `CloudErrorKind` (`offline`, `authentication`, `authorization`, `validation`, `conflict`, `server`, `not_configured`, `unknown`) and `classifyCloudError()` in `src/services/platformService.ts`.
- Wrapped `fetchCloudProgressResult()`, `fetchCloudAssessmentAttempts()`, `upsertCloudProgress()`, and `upsertSingleAssessmentAttempt()` in `try/catch` so thrown network exceptions (`TypeError: Failed to fetch`) return actionable typed error results instead of unhandled rejections.
- Added `fetchCloudProgressResult()` so callers (such as `fetchCloudLearningBundle()` and `migrateAnonymousProgressToAccount()`) receive typed errors instead of silent `null`.
- Integrated `bundle.errorKind` into `reconcileAccountFromCloud()` (`offline` → `'offline'`, `authentication`/`authorization` → `'auth_required'`, else `'server_unavailable'`).

---

## 3. Verification Evidence

- **Executable Unit Tests (`B2-U6`, `B2-U7`, `B2-U8` — 3 / 3 PASS):** Verified invalid row rejection, sparse payload normalization via SQL columns (`accuracyPercent: 80`), partial upsert failure (`ok: false, sync_failed`), and exact classification of `401`, `403`, `409`, `422`, `503`, and thrown `TypeError('Failed to fetch')`.
- **Real Chrome CDP + Live Local Supabase (`B2-CD2` — PASS):** Live sparse `assessment_attempts` row normalized to `accuracyPercent: 100` on real sign-in, and live RLS blocked Student 2 (`0` rows).
- **Remaining Findings Deferred to B3:** `F-07` and `F-13` through `F-16` remain intentionally untouched in B2.
