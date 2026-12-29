import {
  parseLearningProgressSafe,
  type AnatomyLearningProgress,
  type ExamAttemptSummary,
  type KnowledgeCheckAttemptEvent,
  type KnowledgeCheckAttemptRecord,
  type LastVisitedLessonRef,
} from '../utils/anatomyLearningProgress';
import { mergeRevisionRecord } from '../utils/anatomyRevisionEngine';

function isValidIso(ts: string | null | undefined): ts is string {
  return typeof ts === 'string' && ts.trim().length > 0 && !Number.isNaN(Date.parse(ts));
}

/**
 * Deterministic, idempotent merge for KnowledgeCheckAttemptRecord (F-16).
 * Preserves independent offline retries via deduplicated attemptEvents while
 * preventing double-counting of the same synchronized or re-imported attempt.
 */
export function mergeKnowledgeCheckAttemptRecord(
  a: KnowledgeCheckAttemptRecord,
  b: KnowledgeCheckAttemptRecord
): KnowledgeCheckAttemptRecord {
  const rawEventsA: KnowledgeCheckAttemptEvent[] = Array.isArray(a.attemptEvents)
    ? a.attemptEvents
    : isValidIso(a.lastAnsweredAt)
      ? [{ answeredAt: a.lastAnsweredAt, correct: a.lastCorrect }]
      : [];
  const rawEventsB: KnowledgeCheckAttemptEvent[] = Array.isArray(b.attemptEvents)
    ? b.attemptEvents
    : isValidIso(b.lastAnsweredAt)
      ? [{ answeredAt: b.lastAnsweredAt, correct: b.lastCorrect }]
      : [];

  const evMap = new Map<string, KnowledgeCheckAttemptEvent>();
  for (const ev of [...rawEventsA, ...rawEventsB]) {
    if (!ev || !isValidIso(ev.answeredAt)) continue;
    const key = `${ev.answeredAt}|${ev.correct ? '1' : '0'}`;
    if (!evMap.has(key)) evMap.set(key, { answeredAt: ev.answeredAt, correct: Boolean(ev.correct) });
  }
  const mergedEvents = Array.from(evMap.values()).sort(
    (x, y) =>
      x.answeredAt.localeCompare(y.answeredAt) || (x.correct === y.correct ? 0 : x.correct ? 1 : -1)
  );

  const eventCorrect = mergedEvents.filter((e) => e.correct).length;
  const latestEvent = mergedEvents.length > 0 ? mergedEvents[mergedEvents.length - 1] : null;

  const tsA = isValidIso(a.lastAnsweredAt) ? a.lastAnsweredAt : '';
  const tsB = isValidIso(b.lastAnsweredAt) ? b.lastAnsweredAt : '';
  const pickB = tsB > tsA || (tsB === tsA && b.lastCorrect && !a.lastCorrect);

  return {
    attempts: Math.max(a.attempts ?? 0, b.attempts ?? 0, mergedEvents.length),
    correctCount: Math.max(a.correctCount ?? 0, b.correctCount ?? 0, eventCorrect),
    lastCorrect: latestEvent ? latestEvent.correct : pickB ? b.lastCorrect : a.lastCorrect,
    lastAnsweredAt: latestEvent
      ? latestEvent.answeredAt
      : pickB
        ? b.lastAnsweredAt
        : a.lastAnsweredAt,
    attemptEvents: mergedEvents,
  };
}

/**
 * Deterministic, idempotent merge for missedCountBySystem (F-07).
 * Recomputes exact per-system missed counts from deduplicated mergedExamHistory
 * and takes Math.max with legacy monotonic counters so independent offline exams
 * accumulate accurately while duplicate snapshots never double-count.
 */
export function mergeMissedCountBySystem(
  localCounts: Record<string, number> | undefined,
  cloudCounts: Record<string, number> | undefined,
  mergedExamHistory: readonly ExamAttemptSummary[]
): Record<string, number> {
  const fromExams: Record<string, number> = {};
  for (const ex of mergedExamHistory) {
    for (const sys of ex.missedSystems ?? []) {
      if (typeof sys === 'string' && sys.length > 0) {
        fromExams[sys] = (fromExams[sys] ?? 0) + 1;
      }
    }
  }
  const allSystems = new Set([
    ...Object.keys(localCounts ?? {}),
    ...Object.keys(cloudCounts ?? {}),
    ...Object.keys(fromExams),
  ]);
  const merged: Record<string, number> = {};
  for (const sys of allSystems) {
    const val = Math.max(
      typeof localCounts?.[sys] === 'number' && localCounts[sys] >= 0 ? localCounts[sys] : 0,
      typeof cloudCounts?.[sys] === 'number' && cloudCounts[sys] >= 0 ? cloudCounts[sys] : 0,
      fromExams[sys] ?? 0
    );
    if (val > 0) merged[sys] = val;
  }
  return merged;
}

/**
 * Picks the chronologically latest valid visit value (F-07) with safe null/invalid handling
 * and strictly commutative tie-breaking on equal timestamps.
 */
export function pickLatestVisit<T>(
  localVal: T | null | undefined,
  localTs: string | null | undefined,
  cloudVal: T | null | undefined,
  cloudTs: string | null | undefined,
  tieBreakKey: (v: T) => string
): T | null {
  if (localVal == null && cloudVal == null) return null;
  if (localVal != null && cloudVal == null) return localVal;
  if (localVal == null && cloudVal != null) return cloudVal;

  const validLocalTs = isValidIso(localTs) ? localTs : '';
  const validCloudTs = isValidIso(cloudTs) ? cloudTs : '';
  if (validCloudTs && !validLocalTs) return cloudVal as T;
  if (validLocalTs && !validCloudTs) return localVal as T;
  if (validCloudTs > validLocalTs) return cloudVal as T;
  if (validLocalTs > validCloudTs) return localVal as T;

  // Equal or both-invalid timestamps: deterministic commutative tie-break
  return tieBreakKey(cloudVal as T).localeCompare(tieBreakKey(localVal as T)) > 0
    ? (cloudVal as T)
    : (localVal as T);
}

export function resolveLastVisitedLesson(
  local: AnatomyLearningProgress,
  cloud: AnatomyLearningProgress | null
): LastVisitedLessonRef | null {
  const lRef = local.lastVisitedLesson ?? null;
  const cRef = cloud?.lastVisitedLesson ?? null;
  const lTs =
    lRef?.visitedAt ??
    (lRef?.lessonId ? local.lessonCompletedAt?.[lRef.lessonId] : undefined) ??
    local.lastUpdated;
  const cTs =
    cRef?.visitedAt ??
    (cRef?.lessonId ? cloud?.lessonCompletedAt?.[cRef.lessonId] : undefined) ??
    cloud?.lastUpdated;
  return pickLatestVisit(lRef, lTs, cRef, cTs, (r) => r.lessonId);
}

export const BACKUP_FORMAT_ID = 'virtual_anatomy_lab_progress_backup';
export const BACKUP_FORMAT_VERSION = '1.0.0';

export interface ProgressBackupEnvelope {
  backupFormat: typeof BACKUP_FORMAT_ID;
  backupVersion: typeof BACKUP_FORMAT_VERSION;
  exportedAt: string;
  progressSchemaVersion: string;
  containsSecrets: false;
  summary: {
    exploredConcepts: number;
    completedLessons: number;
    assessmentAttempts: number;
    revisionRecords: number;
    dissectionLessons: number;
    simulationsStarted: number;
    casesStarted: number;
  };
  progress: AnatomyLearningProgress;
}

export interface BackupImportPreview {
  valid: boolean;
  error?: string;
  exportedAt?: string;
  schemaVersion?: string;
  importedProgress?: AnatomyLearningProgress;
  counts?: {
    newExploredConcepts: number;
    newCompletedLessons: number;
    newAssessmentAttempts: number;
    newCases: number;
    newSimulations: number;
    newDissectionLessons: number;
    revisionRecordsInBackup: number;
  };
}

export function createProgressBackupEnvelope(
  progress: AnatomyLearningProgress
): ProgressBackupEnvelope {
  // Re-parse through safe schema parser so no unknown/secret/token fields are ever exported
  const sanitized = parseLearningProgressSafe(JSON.stringify(progress));
  return {
    backupFormat: BACKUP_FORMAT_ID,
    backupVersion: BACKUP_FORMAT_VERSION,
    exportedAt: new Date().toISOString(),
    progressSchemaVersion: sanitized.version,
    containsSecrets: false,
    summary: {
      exploredConcepts: sanitized.exploredConceptIds.length,
      completedLessons: sanitized.completedLessonIds.length,
      assessmentAttempts:
        (sanitized.structuredAssessmentAttempts?.length ?? 0) +
        (sanitized.examHistory?.length ?? 0),
      revisionRecords: Object.keys(sanitized.revisionRecords ?? {}).length,
      dissectionLessons: Object.keys(sanitized.dissectionProgressByLesson ?? {}).length,
      simulationsStarted: Object.keys(sanitized.simulationProgressById ?? {}).length,
      casesStarted: Object.keys(sanitized.caseProgressById ?? {}).length,
    },
    progress: sanitized,
  };
}

export function parseAndPreviewBackup(
  rawJson: string,
  currentProgress: AnatomyLearningProgress
): BackupImportPreview {
  if (!rawJson || typeof rawJson !== 'string' || rawJson.length > 5_000_000) {
    return { valid: false, error: 'Backup file is empty or exceeds the 5 MB safety limit.' };
  }
  try {
    const parsed = JSON.parse(rawJson) as Partial<ProgressBackupEnvelope>;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'Backup file is not a valid JSON object.' };
    }
    if (parsed.backupFormat !== BACKUP_FORMAT_ID) {
      return {
        valid: false,
        error: `Unsupported backup format. Expected "${BACKUP_FORMAT_ID}".`,
      };
    }
    if (!parsed.progress || typeof parsed.progress !== 'object') {
      return { valid: false, error: 'Backup file is missing the required "progress" payload.' };
    }

    const imported = parseLearningProgressSafe(JSON.stringify(parsed.progress));

    const curExplored = new Set(currentProgress.exploredConceptIds);
    const curLessons = new Set(currentProgress.completedLessonIds);
    const curAttempts = new Set(
      (currentProgress.structuredAssessmentAttempts ?? []).map((a) => a.attemptId)
    );
    const curCases = new Set(Object.keys(currentProgress.caseProgressById ?? {}));
    const curSims = new Set(Object.keys(currentProgress.simulationProgressById ?? {}));
    const curDis = new Set(Object.keys(currentProgress.dissectionProgressByLesson ?? {}));

    return {
      valid: true,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : undefined,
      schemaVersion: imported.version,
      importedProgress: imported,
      counts: {
        newExploredConcepts: imported.exploredConceptIds.filter((id) => !curExplored.has(id)).length,
        newCompletedLessons: imported.completedLessonIds.filter((id) => !curLessons.has(id)).length,
        newAssessmentAttempts: (imported.structuredAssessmentAttempts ?? []).filter(
          (a) => !curAttempts.has(a.attemptId)
        ).length,
        newCases: Object.keys(imported.caseProgressById ?? {}).filter((id) => !curCases.has(id))
          .length,
        newSimulations: Object.keys(imported.simulationProgressById ?? {}).filter(
          (id) => !curSims.has(id)
        ).length,
        newDissectionLessons: Object.keys(imported.dissectionProgressByLesson ?? {}).filter(
          (id) => !curDis.has(id)
        ).length,
        revisionRecordsInBackup: Object.keys(imported.revisionRecords ?? {}).length,
      },
    };
  } catch {
    return { valid: false, error: 'Malformed JSON file. Import rejected safely.' };
  }
}

/**
 * Lossless, non-destructive deterministic merge of an imported backup into current progress.
 * Never erases existing explored concepts, completed lessons, assessment attempts, or history.
 */
export function mergeProgressBackup(
  current: AnatomyLearningProgress,
  imported: AnatomyLearningProgress
): AnatomyLearningProgress {
  const unionArr = (a: string[], b: string[]) => Array.from(new Set([...a, ...b]));

  // Deduplicate structured assessment attempts by attemptId (preserve all; sort newest-first)
  const attMap = new Map(
    (current.structuredAssessmentAttempts ?? []).map((a) => [a.attemptId, a])
  );
  for (const a of imported.structuredAssessmentAttempts ?? []) {
    if (a?.attemptId && !attMap.has(a.attemptId)) attMap.set(a.attemptId, a);
  }
  const mergedStructuredAttempts = Array.from(attMap.values()).sort(
    (a, b) =>
      (b.completedAt || '').localeCompare(a.completedAt || '') ||
      (a.attemptId || '').localeCompare(b.attemptId || '')
  );

  // Deduplicate exam history by examId (preserve all; sort newest-first)
  const examMap = new Map((current.examHistory ?? []).map((e) => [e.examId, e]));
  for (const e of imported.examHistory ?? []) {
    if (e?.examId && !examMap.has(e.examId)) examMap.set(e.examId, e);
  }
  const mergedExamHistory = Array.from(examMap.values()).sort(
    (a, b) =>
      (b.completedAt || '').localeCompare(a.completedAt || '') ||
      (a.examId || '').localeCompare(b.examId || '')
  );

  // Merge spaced repetition records via canonical mergeRevisionRecord() (preserves both review histories)
  const revMerged = { ...(current.revisionRecords ?? {}) };
  for (const [cid, rec] of Object.entries(imported.revisionRecords ?? {})) {
    const existing = revMerged[cid];
    revMerged[cid] = existing ? mergeRevisionRecord(existing, rec) : rec;
  }

  // Merge knowledge-check attempts via canonical F-16 merger
  const mergedQAttempts: Record<string, KnowledgeCheckAttemptRecord> = {
    ...(current.attemptsByQuestionId ?? {}),
  };
  for (const [qid, rec] of Object.entries(imported.attemptsByQuestionId ?? {})) {
    const existing = mergedQAttempts[qid];
    mergedQAttempts[qid] = existing ? mergeKnowledgeCheckAttemptRecord(existing, rec) : rec;
  }

  // Merge missedCountBySystem & lastVisited* via canonical F-07 rules
  const mergedMissed = mergeMissedCountBySystem(
    current.missedCountBySystem,
    imported.missedCountBySystem,
    mergedExamHistory
  );
  const mergedSims = {
    ...(imported.simulationProgressById ?? {}),
    ...(current.simulationProgressById ?? {}),
  };
  const mergedCases = {
    ...(imported.caseProgressById ?? {}),
    ...(current.caseProgressById ?? {}),
  };
  const mergedLastLesson = resolveLastVisitedLesson(current, imported);
  const mergedLastSim = pickLatestVisit(
    current.lastVisitedSimulationId,
    (current.lastVisitedSimulationId
      ? mergedSims[current.lastVisitedSimulationId]?.lastVisitedAt
      : undefined) ?? current.lastUpdated,
    imported.lastVisitedSimulationId,
    (imported.lastVisitedSimulationId
      ? mergedSims[imported.lastVisitedSimulationId]?.lastVisitedAt
      : undefined) ?? imported.lastUpdated,
    (s) => s
  );
  const mergedLastCase = pickLatestVisit(
    current.lastVisitedCaseId,
    (current.lastVisitedCaseId
      ? mergedCases[current.lastVisitedCaseId]?.lastVisitedAt
      : undefined) ?? current.lastUpdated,
    imported.lastVisitedCaseId,
    (imported.lastVisitedCaseId
      ? mergedCases[imported.lastVisitedCaseId]?.lastVisitedAt
      : undefined) ?? imported.lastUpdated,
    (s) => s
  );

  return {
    ...current,
    exploredConceptIds: unionArr(current.exploredConceptIds, imported.exploredConceptIds),
    attemptsByQuestionId: mergedQAttempts,
    startedPathwayIds: unionArr(current.startedPathwayIds, imported.startedPathwayIds),
    startedCourseIds: unionArr(current.startedCourseIds, imported.startedCourseIds),
    completedLessonIds: unionArr(current.completedLessonIds, imported.completedLessonIds),
    lessonCompletedAt: { ...(imported.lessonCompletedAt ?? {}), ...(current.lessonCompletedAt ?? {}) },
    lastVisitedLesson: mergedLastLesson,
    exploredRegionIds: unionArr(current.exploredRegionIds ?? [], imported.exploredRegionIds ?? []),
    dissectionProgressByLesson: {
      ...(imported.dissectionProgressByLesson ?? {}),
      ...(current.dissectionProgressByLesson ?? {}),
    },
    simulationProgressById: mergedSims,
    lastVisitedSimulationId: mergedLastSim,
    caseProgressById: mergedCases,
    lastVisitedCaseId: mergedLastCase,
    structuredAssessmentAttempts: mergedStructuredAttempts,
    examHistory: mergedExamHistory,
    missedCountBySystem: mergedMissed,
    revisionRecords: revMerged,
    completedStudyPlanItemIds: unionArr(
      current.completedStudyPlanItemIds ?? [],
      imported.completedStudyPlanItemIds ?? []
    ),
    dismissedRecommendationIds: unionArr(
      current.dismissedRecommendationIds ?? [],
      imported.dismissedRecommendationIds ?? []
    ),
    studySessionsCount: Math.max(current.studySessionsCount, imported.studySessionsCount),
    lastUpdated: new Date().toISOString(),
  };
}
