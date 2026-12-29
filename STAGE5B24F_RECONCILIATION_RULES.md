# Stage 5B-24F — Deterministic Field-Level Reconciliation Rules

**Date:** 2026-12-29 | **Implementation:** `src/services/crossDeviceSyncService.ts`

---

## 1. Field-Level Merge Matrix (No Simplistic Whole-Record Last-Write-Wins)

| Field | Deterministic Merge Rule | Idempotency Guarantee |
|---|---|---|
| `exploredConceptIds`, `startedPathwayIds`, `startedCourseIds`, `completedLessonIds`, `exploredRegionIds`, `completedStudyPlanItemIds`, `dismissedRecommendationIds` | Set union (`Array.from(new Set([...local, ...cloud]))`) | Completed items never disappear when an older snapshot arrives |
| `lessonCompletedAt` | Keeps earliest completion timestamp per `lessonId` | Deterministic across repeated runs |
| `completedSectionsByConcept` | Per-concept set union of studied section keys | Device A (`overview`, `function`) + Device B (`location`) = all 3 preserved |
| `attemptsByQuestionId` | Per-question `max(attempts)`, `max(correctCount)`, latest `lastAnsweredAt` & `lastCorrect` | Non-destructive across devices |
| `dissectionProgressByLesson` | Per-lesson union of `completedStepIds` & `identifiedConceptIds`; `completed = a \|\| b`; earliest `startedAt` | Both devices' completed steps preserved |
| `simulationProgressById` | Per-simulation union of `exploredStepIds`; earliest `startedAt`; latest `lastVisitedAt` | Non-destructive |
| `caseProgressById` | Per-case union of `completedSectionIds`, `answeredQuestionIds`, `correctQuestionIds`; `completed = a \|\| b` | Non-destructive |
| `structuredAssessmentAttempts` | Union across local + cloud snapshot + `public.assessment_attempts` rows deduplicated by `attemptId`, sorted newest-first | Zero duplicates; original `attemptId` preserved |
| `revisionRecords` (Spaced Repetition) | Lossless `mergeRevisionRecord()` (see Section 2) | Both devices' `reviewHistory` events preserved |
| `lastUpdated` | `max(local.lastUpdated, cloud.lastUpdated)` (never `Date.now()`) | Repeated reconciliation yields bit-for-bit identical JSON (`idempotent: true`) |

---

## 2. Spaced-Repetition Concurrent Review Strategy & Documented Limitation

- **What Is Preserved:** `mergeRevisionRecord()` unions every `RevisionHistoryEntry` from both devices (deduplicated by `reviewedAt|rating|nextIntervalDays` and sorted chronologically ascending), retains the earliest `firstStudiedAt`, and takes `max()` for `reviewCount`, `correctRecallCount`, and `incorrectRecallCount`.
- **Schedule Selection & Honest Limitation:** For `nextReviewAt`, `currentIntervalDays`, `recallDifficulty`, `revisionStatus`, and `consecutiveCorrectCount`, the engine selects the chronologically latest review's schedule rather than re-running a full SM-2 replay across interleaved offline sessions. If two devices review the exact same concept at the exact same millisecond with identical rating, those two identical events deduplicate as one.
