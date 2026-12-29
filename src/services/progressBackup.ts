import {
  parseLearningProgressSafe,
  type AnatomyLearningProgress,
} from '../utils/anatomyLearningProgress';
import { mergeRevisionRecord } from '../utils/anatomyRevisionEngine';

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

  return {
    ...current,
    exploredConceptIds: unionArr(current.exploredConceptIds, imported.exploredConceptIds),
    startedPathwayIds: unionArr(current.startedPathwayIds, imported.startedPathwayIds),
    startedCourseIds: unionArr(current.startedCourseIds, imported.startedCourseIds),
    completedLessonIds: unionArr(current.completedLessonIds, imported.completedLessonIds),
    lessonCompletedAt: { ...(imported.lessonCompletedAt ?? {}), ...(current.lessonCompletedAt ?? {}) },
    exploredRegionIds: unionArr(current.exploredRegionIds ?? [], imported.exploredRegionIds ?? []),
    dissectionProgressByLesson: {
      ...(imported.dissectionProgressByLesson ?? {}),
      ...(current.dissectionProgressByLesson ?? {}),
    },
    simulationProgressById: {
      ...(imported.simulationProgressById ?? {}),
      ...(current.simulationProgressById ?? {}),
    },
    caseProgressById: {
      ...(imported.caseProgressById ?? {}),
      ...(current.caseProgressById ?? {}),
    },
    structuredAssessmentAttempts: mergedStructuredAttempts,
    examHistory: mergedExamHistory,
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
