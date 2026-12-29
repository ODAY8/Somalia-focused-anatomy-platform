import type { AnatomyRevisionRecord, RecallRating } from '../types/anatomyRevision';
import type { DissectionLessonProgressRecord } from '../types/anatomyDissection';
import type { SimulationProgressRecord, SimulationSystemId } from '../types/anatomySimulation';
import type { CaseProgressRecord, CaseSystemId } from '../types/anatomyCase';
import type { StructuredAssessmentAttemptRecord } from '../types/anatomyAssessment';
import { scheduleNextRevision } from './anatomyRevisionEngine';

export interface KnowledgeCheckAttemptEvent {
  answeredAt: string;
  correct: boolean;
}

export interface KnowledgeCheckAttemptRecord {
  attempts: number;
  correctCount: number;
  lastCorrect: boolean;
  lastAnsweredAt: string;
  /** Optional chronological attempt events for lossless, idempotent multi-device deduplication */
  attemptEvents?: KnowledgeCheckAttemptEvent[];
}

export interface ExamAttemptSummary {
  examId: string;
  completedAt: string;
  requestedSize: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  scorePercent: number;
  timed: boolean;
  timeTakenSeconds: number;
  missedSystems: string[];
}

export interface LastVisitedLessonRef {
  pathwayId: string;
  courseId: string;
  moduleId: string;
  lessonId: string;
  visitedAt?: string;
}

export interface AnatomyLearningProgress {
  version: string;
  exploredConceptIds: string[];
  completedSectionsByConcept: Record<string, string[]>;
  attemptsByQuestionId: Record<string, KnowledgeCheckAttemptRecord>;
  recentConceptIds: string[];
  studySessionsCount: number;
  examHistory: ExamAttemptSummary[];
  missedCountBySystem: Record<string, number>;
  startedPathwayIds: string[];
  startedCourseIds: string[];
  completedLessonIds: string[];
  lessonCompletedAt: Record<string, string>;
  lastVisitedLesson: LastVisitedLessonRef | null;
  revisionRecords: Record<string, AnatomyRevisionRecord>;
  exploredRegionIds: string[];
  dissectionProgressByLesson: Record<string, DissectionLessonProgressRecord>;
  simulationProgressById: Record<string, SimulationProgressRecord>;
  lastVisitedSimulationId: string | null;
  caseProgressById: Record<string, CaseProgressRecord>;
  lastVisitedCaseId: string | null;
  structuredAssessmentAttempts: StructuredAssessmentAttemptRecord[];
  dismissedRecommendationIds: string[];
  completedStudyPlanItemIds: string[];
  lastUpdated: string;
}

export interface LearningDashboardMetrics {
  structuresExploredCount: number;
  authoredExploredCount: number;
  completionPercent: number;
  questionsAttemptedCount: number;
  questionsCorrectCount: number;
  quizAccuracyPercent: number;
  studySessionsCount: number;
}

const STORAGE_KEY = 'virtual_anatomy_lab_study_progress_v1';
const MAX_RECENT = 10;
export const CURRENT_PROGRESS_SCHEMA_VERSION = '1.7.0-stage5b20';

export function createEmptyLearningProgress(): AnatomyLearningProgress {
  return {
    version: CURRENT_PROGRESS_SCHEMA_VERSION,
    exploredConceptIds: [],
    completedSectionsByConcept: {},
    attemptsByQuestionId: {},
    recentConceptIds: [],
    studySessionsCount: 0,
    examHistory: [],
    missedCountBySystem: {},
    startedPathwayIds: [],
    startedCourseIds: [],
    completedLessonIds: [],
    lessonCompletedAt: {},
    lastVisitedLesson: null,
    revisionRecords: {},
    exploredRegionIds: [],
    dissectionProgressByLesson: {},
    simulationProgressById: {},
    lastVisitedSimulationId: null,
    caseProgressById: {},
    lastVisitedCaseId: null,
    structuredAssessmentAttempts: [],
    dismissedRecommendationIds: [],
    completedStudyPlanItemIds: [],
    lastUpdated: new Date().toISOString(),
  };
}

/**
 * Safely parses and migrates any prior progress schema (v1.0, v1.1, v1.2, 1.3.0-stage5b14, 1.4.0-stage5b17, 1.5.0-stage5b18, 1.6.0-stage5b19, 1.7.0-stage5b20)
 * without overwriting existing explored structures, quiz attempts, exam history,
 * or curriculum progress. Corrupted JSON falls back cleanly to an empty record.
 */
export function parseLearningProgressSafe(raw: string | null | undefined): AnatomyLearningProgress {
  if (!raw) return createEmptyLearningProgress();
  try {
    const parsed = JSON.parse(raw) as Partial<AnatomyLearningProgress>;
    if (!parsed || typeof parsed !== 'object') return createEmptyLearningProgress();
    return {
      version: CURRENT_PROGRESS_SCHEMA_VERSION,
      exploredConceptIds: Array.isArray(parsed.exploredConceptIds) ? parsed.exploredConceptIds : [],
      completedSectionsByConcept:
        parsed.completedSectionsByConcept && typeof parsed.completedSectionsByConcept === 'object'
          ? parsed.completedSectionsByConcept
          : {},
      attemptsByQuestionId:
        parsed.attemptsByQuestionId && typeof parsed.attemptsByQuestionId === 'object'
          ? parsed.attemptsByQuestionId
          : {},
      recentConceptIds: Array.isArray(parsed.recentConceptIds) ? parsed.recentConceptIds : [],
      studySessionsCount:
        typeof parsed.studySessionsCount === 'number' && parsed.studySessionsCount >= 0
          ? parsed.studySessionsCount
          : 0,
      examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
      missedCountBySystem:
        parsed.missedCountBySystem && typeof parsed.missedCountBySystem === 'object'
          ? parsed.missedCountBySystem
          : {},
      startedPathwayIds: Array.isArray(parsed.startedPathwayIds) ? parsed.startedPathwayIds : [],
      startedCourseIds: Array.isArray(parsed.startedCourseIds) ? parsed.startedCourseIds : [],
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
      lessonCompletedAt:
        parsed.lessonCompletedAt && typeof parsed.lessonCompletedAt === 'object'
          ? parsed.lessonCompletedAt
          : {},
      lastVisitedLesson:
        parsed.lastVisitedLesson && typeof parsed.lastVisitedLesson === 'object'
          ? parsed.lastVisitedLesson
          : null,
      revisionRecords:
        parsed.revisionRecords && typeof parsed.revisionRecords === 'object'
          ? parsed.revisionRecords
          : {},
      exploredRegionIds: Array.isArray(parsed.exploredRegionIds) ? parsed.exploredRegionIds : [],
      dissectionProgressByLesson:
        parsed.dissectionProgressByLesson && typeof parsed.dissectionProgressByLesson === 'object'
          ? parsed.dissectionProgressByLesson
          : {},
      simulationProgressById:
        parsed.simulationProgressById && typeof parsed.simulationProgressById === 'object'
          ? parsed.simulationProgressById
          : {},
      lastVisitedSimulationId:
        typeof parsed.lastVisitedSimulationId === 'string' ? parsed.lastVisitedSimulationId : null,
      caseProgressById:
        parsed.caseProgressById && typeof parsed.caseProgressById === 'object'
          ? parsed.caseProgressById
          : {},
      lastVisitedCaseId:
        typeof parsed.lastVisitedCaseId === 'string' ? parsed.lastVisitedCaseId : null,
      structuredAssessmentAttempts: Array.isArray(parsed.structuredAssessmentAttempts)
        ? parsed.structuredAssessmentAttempts
        : [],
      dismissedRecommendationIds: Array.isArray(parsed.dismissedRecommendationIds)
        ? parsed.dismissedRecommendationIds
        : [],
      completedStudyPlanItemIds: Array.isArray(parsed.completedStudyPlanItemIds)
        ? parsed.completedStudyPlanItemIds
        : [],
      lastUpdated: typeof parsed.lastUpdated === 'string' ? parsed.lastUpdated : new Date().toISOString(),
    };
  } catch {
    return createEmptyLearningProgress();
  }
}

export function loadLearningProgress(): AnatomyLearningProgress {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createEmptyLearningProgress();
    }
    return parseLearningProgressSafe(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return createEmptyLearningProgress();
  }
}

export function saveLearningProgress(progress: AnatomyLearningProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Non-fatal in private browsing or restricted storage environments
  }
}

export function recordStudySessionStart(progress: AnatomyLearningProgress): AnatomyLearningProgress {
  return {
    ...progress,
    studySessionsCount: progress.studySessionsCount + 1,
    lastUpdated: new Date().toISOString(),
  };
}

export function recordConceptExplored(
  progress: AnatomyLearningProgress,
  canonicalConceptId: string
): AnatomyLearningProgress {
  if (!canonicalConceptId) return progress;
  const explored = progress.exploredConceptIds.includes(canonicalConceptId)
    ? progress.exploredConceptIds
    : [...progress.exploredConceptIds, canonicalConceptId];
  const recent = [
    canonicalConceptId,
    ...progress.recentConceptIds.filter((id) => id !== canonicalConceptId),
  ].slice(0, MAX_RECENT);

  return {
    ...progress,
    exploredConceptIds: explored,
    recentConceptIds: recent,
    lastUpdated: new Date().toISOString(),
  };
}

export function toggleSectionCompleted(
  progress: AnatomyLearningProgress,
  canonicalConceptId: string,
  sectionKey: string
): AnatomyLearningProgress {
  const prev = progress.completedSectionsByConcept[canonicalConceptId] ?? [];
  const nextSections = prev.includes(sectionKey)
    ? prev.filter((s) => s !== sectionKey)
    : [...prev, sectionKey];

  return {
    ...progress,
    completedSectionsByConcept: {
      ...progress.completedSectionsByConcept,
      [canonicalConceptId]: nextSections,
    },
    lastUpdated: new Date().toISOString(),
  };
}

export function recordKnowledgeCheckAttempt(
  progress: AnatomyLearningProgress,
  questionId: string,
  isCorrect: boolean
): AnatomyLearningProgress {
  const prev = progress.attemptsByQuestionId[questionId];
  const nowIso = new Date().toISOString();
  const prevEvents: KnowledgeCheckAttemptEvent[] = Array.isArray(prev?.attemptEvents)
    ? prev.attemptEvents
    : prev?.lastAnsweredAt
      ? [{ answeredAt: prev.lastAnsweredAt, correct: prev.lastCorrect }]
      : [];
  const nextEvents = [...prevEvents, { answeredAt: nowIso, correct: isCorrect }];
  const nextRecord: KnowledgeCheckAttemptRecord = {
    attempts: Math.max((prev?.attempts ?? 0) + 1, nextEvents.length),
    correctCount: Math.max(
      (prev?.correctCount ?? 0) + (isCorrect ? 1 : 0),
      nextEvents.filter((e) => e.correct).length
    ),
    lastCorrect: isCorrect,
    lastAnsweredAt: nowIso,
    attemptEvents: nextEvents,
  };
  return {
    ...progress,
    attemptsByQuestionId: {
      ...progress.attemptsByQuestionId,
      [questionId]: nextRecord,
    },
    lastUpdated: nowIso,
  };
}

export function recordExamAttempt(
  progress: AnatomyLearningProgress,
  summary: ExamAttemptSummary
): AnatomyLearningProgress {
  const nextMissed: Record<string, number> = { ...(progress.missedCountBySystem ?? {}) };
  for (const sys of summary.missedSystems) {
    nextMissed[sys] = (nextMissed[sys] ?? 0) + 1;
  }
  const existing = progress.examHistory ?? [];
  const nextHistory = existing.some((e) => e.examId === summary.examId)
    ? existing
    : [summary, ...existing];
  return {
    ...progress,
    examHistory: nextHistory,
    missedCountBySystem: nextMissed,
    lastUpdated: new Date().toISOString(),
  };
}

export function recordLessonVisited(
  progress: AnatomyLearningProgress,
  ref: LastVisitedLessonRef
): AnatomyLearningProgress {
  const startedPathways = progress.startedPathwayIds.includes(ref.pathwayId)
    ? progress.startedPathwayIds
    : [...progress.startedPathwayIds, ref.pathwayId];
  const startedCourses = progress.startedCourseIds.includes(ref.courseId)
    ? progress.startedCourseIds
    : [...progress.startedCourseIds, ref.courseId];

  const nowIso = new Date().toISOString();
  return {
    ...progress,
    startedPathwayIds: startedPathways,
    startedCourseIds: startedCourses,
    lastVisitedLesson: { ...ref, visitedAt: ref.visitedAt ?? nowIso },
    lastUpdated: nowIso,
  };
}

export function toggleLessonCompleted(
  progress: AnatomyLearningProgress,
  lessonId: string
): AnatomyLearningProgress {
  const exists = progress.completedLessonIds.includes(lessonId);
  const nextCompleted = exists
    ? progress.completedLessonIds.filter((id) => id !== lessonId)
    : [...progress.completedLessonIds, lessonId];
  const nextTimestamps = { ...(progress.lessonCompletedAt ?? {}) };
  if (exists) {
    delete nextTimestamps[lessonId];
  } else {
    nextTimestamps[lessonId] = new Date().toISOString();
  }

  return {
    ...progress,
    completedLessonIds: nextCompleted,
    lessonCompletedAt: nextTimestamps,
    lastUpdated: new Date().toISOString(),
  };
}

export function computeCourseProgress(
  lessonIds: string[],
  completedLessonIds: string[]
): { completed: number; total: number; percent: number } {
  const doneSet = new Set(completedLessonIds);
  const completed = lessonIds.filter((id) => doneSet.has(id)).length;
  const total = lessonIds.length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return { completed, total, percent };
}

export function recordRevisionReview(
  progress: AnatomyLearningProgress,
  canonicalConceptId: string,
  rating: RecallRating,
  nowIso: string = new Date().toISOString()
): AnatomyLearningProgress {
  const existing = progress.revisionRecords?.[canonicalConceptId] ?? null;
  const updated = scheduleNextRevision(existing, canonicalConceptId, rating, nowIso);
  return {
    ...progress,
    revisionRecords: {
      ...(progress.revisionRecords ?? {}),
      [canonicalConceptId]: updated,
    },
    lastUpdated: nowIso,
  };
}

export function computeLearningMetrics(
  progress: AnatomyLearningProgress,
  authoredConceptIds: Set<string>
): LearningDashboardMetrics {
  const structuresExploredCount = progress.exploredConceptIds.length;
  const authoredExploredCount = progress.exploredConceptIds.filter((id) =>
    authoredConceptIds.has(id)
  ).length;
  const totalAuthored = authoredConceptIds.size;
  const completionPercent =
    totalAuthored > 0 ? Math.round((authoredExploredCount / totalAuthored) * 100) : 0;

  const attemptEntries = Object.values(progress.attemptsByQuestionId);
  const questionsAttemptedCount = attemptEntries.length;
  const questionsCorrectCount = attemptEntries.filter((a) => a.lastCorrect).length;
  const quizAccuracyPercent =
    questionsAttemptedCount > 0
      ? Math.round((questionsCorrectCount / questionsAttemptedCount) * 100)
      : 0;

  return {
    structuresExploredCount,
    authoredExploredCount,
    completionPercent,
    questionsAttemptedCount,
    questionsCorrectCount,
    quizAccuracyPercent,
    studySessionsCount: progress.studySessionsCount,
  };
}

export function recordRegionExplored(
  progress: AnatomyLearningProgress,
  regionId: string
): AnatomyLearningProgress {
  if (!regionId) return progress;
  const prev = progress.exploredRegionIds ?? [];
  if (prev.includes(regionId)) return progress;
  return {
    ...progress,
    exploredRegionIds: [...prev, regionId],
    lastUpdated: new Date().toISOString(),
  };
}

export function recordDissectionLessonStep(
  progress: AnatomyLearningProgress,
  lessonId: string,
  regionId: string,
  stepId: string,
  totalStepsInLesson: number,
  options?: {
    markStepCompleted?: boolean;
    identifiedConceptId?: string;
    additionalSeconds?: number;
  }
): AnatomyLearningProgress {
  const now = new Date().toISOString();
  const prevMap = progress.dissectionProgressByLesson ?? {};
  const existing = prevMap[lessonId];

  const completedStepIds = existing ? [...existing.completedStepIds] : [];
  if (options?.markStepCompleted && !completedStepIds.includes(stepId)) {
    completedStepIds.push(stepId);
  }

  const identifiedConceptIds = existing ? [...existing.identifiedConceptIds] : [];
  if (options?.identifiedConceptId && !identifiedConceptIds.includes(options.identifiedConceptId)) {
    identifiedConceptIds.push(options.identifiedConceptId);
  }

  const isCompleted =
    (existing?.completed ?? false) ||
    (totalStepsInLesson > 0 && completedStepIds.length >= totalStepsInLesson);

  const nextRecord: DissectionLessonProgressRecord = {
    lessonId,
    regionId,
    startedAt: existing?.startedAt ?? now,
    lastVisitedStepId: stepId,
    completedStepIds,
    identifiedConceptIds,
    completed: isCompleted,
    completedAt: isCompleted ? (existing?.completedAt ?? now) : null,
    timeSpentSeconds: (existing?.timeSpentSeconds ?? 0) + Math.max(0, options?.additionalSeconds ?? 0),
  };

  const nextExploredRegions = (progress.exploredRegionIds ?? []).includes(regionId)
    ? progress.exploredRegionIds
    : [...(progress.exploredRegionIds ?? []), regionId];

  return {
    ...progress,
    exploredRegionIds: nextExploredRegions,
    dissectionProgressByLesson: {
      ...prevMap,
      [lessonId]: nextRecord,
    },
    lastUpdated: now,
  };
}

export function recordSimulationStepExplored(
  progress: AnatomyLearningProgress,
  simulationId: string,
  anatomicalSystem: SimulationSystemId,
  stepId: string,
  totalSteps: number
): AnatomyLearningProgress {
  const now = new Date().toISOString();
  const prevMap = progress.simulationProgressById ?? {};
  const existing = prevMap[simulationId];
  const exploredStepIds = existing ? [...existing.exploredStepIds] : [];
  if (stepId && !exploredStepIds.includes(stepId)) {
    exploredStepIds.push(stepId);
  }
  const completed =
    (existing?.completed ?? false) || (totalSteps > 0 && exploredStepIds.length >= totalSteps);

  const nextRecord: SimulationProgressRecord = {
    simulationId,
    anatomicalSystem,
    startedAt: existing?.startedAt ?? now,
    lastVisitedAt: now,
    exploredStepIds,
    completed,
    completedAt: completed ? (existing?.completedAt ?? now) : null,
  };

  return {
    ...progress,
    simulationProgressById: {
      ...prevMap,
      [simulationId]: nextRecord,
    },
    lastVisitedSimulationId: simulationId,
    lastUpdated: now,
  };
}

export function recordCaseSectionProgress(
  progress: AnatomyLearningProgress,
  caseId: string,
  anatomicalSystem: CaseSystemId,
  sectionId: string,
  totalSections: number,
  markCompleted: boolean = false
): AnatomyLearningProgress {
  const now = new Date().toISOString();
  const prevMap = progress.caseProgressById ?? {};
  const existing = prevMap[caseId];
  const completedSectionIds = existing ? [...existing.completedSectionIds] : [];
  if (markCompleted && sectionId && !completedSectionIds.includes(sectionId)) {
    completedSectionIds.push(sectionId);
  }
  const completed =
    (existing?.completed ?? false) || (totalSections > 0 && completedSectionIds.length >= totalSections);

  return {
    ...progress,
    caseProgressById: {
      ...prevMap,
      [caseId]: {
        caseId,
        anatomicalSystem,
        startedAt: existing?.startedAt ?? now,
        lastVisitedAt: now,
        lastVisitedSectionId: sectionId,
        completedSectionIds,
        answeredQuestionIds: existing?.answeredQuestionIds ?? [],
        correctQuestionIds: existing?.correctQuestionIds ?? [],
        completed,
        completedAt: completed ? (existing?.completedAt ?? now) : null,
      },
    },
    lastVisitedCaseId: caseId,
    lastUpdated: now,
  };
}

export function recordCaseQuestionAnswered(
  progress: AnatomyLearningProgress,
  caseId: string,
  anatomicalSystem: CaseSystemId,
  sectionId: string,
  questionId: string,
  isCorrect: boolean
): AnatomyLearningProgress {
  const now = new Date().toISOString();
  const prevMap = progress.caseProgressById ?? {};
  const existing = prevMap[caseId];
  const answered = existing ? [...existing.answeredQuestionIds] : [];
  if (!answered.includes(questionId)) answered.push(questionId);
  const correct = existing ? [...existing.correctQuestionIds] : [];
  if (isCorrect && !correct.includes(questionId)) correct.push(questionId);

  return {
    ...progress,
    caseProgressById: {
      ...prevMap,
      [caseId]: {
        caseId,
        anatomicalSystem,
        startedAt: existing?.startedAt ?? now,
        lastVisitedAt: now,
        lastVisitedSectionId: sectionId,
        completedSectionIds: existing?.completedSectionIds ?? [],
        answeredQuestionIds: answered,
        correctQuestionIds: correct,
        completed: existing?.completed ?? false,
        completedAt: existing?.completedAt ?? null,
      },
    },
    lastVisitedCaseId: caseId,
    lastUpdated: now,
  };
}

export function resetCaseProgress(
  progress: AnatomyLearningProgress,
  caseId: string
): AnatomyLearningProgress {
  const nextMap = { ...(progress.caseProgressById ?? {}) };
  delete nextMap[caseId];
  return {
    ...progress,
    caseProgressById: nextMap,
    lastUpdated: new Date().toISOString(),
  };
}

export function recordStructuredAssessmentAttempt(
  progress: AnatomyLearningProgress,
  attempt: StructuredAssessmentAttemptRecord
): AnatomyLearningProgress {
  const existing = progress.structuredAssessmentAttempts ?? [];
  // Append-only: never overwrite an already submitted attempt with the same attemptId
  const nextAttempts = existing.some((a) => a.attemptId === attempt.attemptId)
    ? existing
    : [attempt, ...existing];
  return {
    ...progress,
    structuredAssessmentAttempts: nextAttempts,
    lastUpdated: new Date().toISOString(),
  };
}

export function dismissAdaptiveRecommendation(
  progress: AnatomyLearningProgress,
  recommendationId: string
): AnatomyLearningProgress {
  const prev = progress.dismissedRecommendationIds ?? [];
  if (prev.includes(recommendationId)) return progress;
  return {
    ...progress,
    dismissedRecommendationIds: [...prev, recommendationId],
    lastUpdated: new Date().toISOString(),
  };
}

export function toggleStudyPlanItemCompleted(
  progress: AnatomyLearningProgress,
  itemId: string
): AnatomyLearningProgress {
  const prev = progress.completedStudyPlanItemIds ?? [];
  const next = prev.includes(itemId) ? prev.filter((i) => i !== itemId) : [...prev, itemId];
  return {
    ...progress,
    completedStudyPlanItemIds: next,
    lastUpdated: new Date().toISOString(),
  };
}
