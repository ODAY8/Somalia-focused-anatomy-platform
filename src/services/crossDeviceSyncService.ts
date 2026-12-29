import type {
  AnatomyLearningProgress,
  KnowledgeCheckAttemptRecord,
} from '../utils/anatomyLearningProgress';
import type { StructuredAssessmentAttemptRecord } from '../types/anatomyAssessment';
import type {
  AnatomyRevisionRecord,
  RevisionHistoryEntry,
} from '../types/anatomyRevision';
import { mergeProgressBackup } from './progressBackup';
import { ANONYMOUS_USER_SCOPE, storageAdapter } from './storageAdapter';
import { supabase } from './supabaseClient';
import { fetchCloudLearningBundle } from './platformService';
import { classifySyncError } from './backgroundSyncService';

export type ReconciliationStatus =
  | 'reconciled'
  | 'no_cloud_data'
  | 'offline'
  | 'auth_required'
  | 'server_unavailable'
  | 'aborted_account_switch';

export interface ReconciliationResult {
  ok: boolean;
  status: ReconciliationStatus;
  reconciledProgress: AnatomyLearningProgress | null;
  changed: boolean;
  error?: string;
}

function unionStrings(a: readonly string[] = [], b: readonly string[] = []): string[] {
  return Array.from(new Set([...a, ...b]));
}

/**
 * Losslessly merges two spaced-repetition records for the same canonicalConceptId.
 * - Preserves ALL distinct reviewHistory entries (deduped by reviewedAt|rating|nextIntervalDays,
 *   sorted chronologically ascending) so concurrent device reviews are never erased.
 * - Keeps the earliest firstStudiedAt.
 * - Uses the chronologically latest review's schedule (nextReviewAt, currentIntervalDays,
 *   recallDifficulty, revisionStatus, consecutiveCorrectCount).
 * - Recomputes reviewCount / correctRecallCount / incorrectRecallCount non-destructively.
 */
export function mergeRevisionRecord(
  localRec: AnatomyRevisionRecord,
  cloudRec: AnatomyRevisionRecord
): AnatomyRevisionRecord {
  const historyMap = new Map<string, RevisionHistoryEntry>();
  for (const h of [...(localRec.reviewHistory ?? []), ...(cloudRec.reviewHistory ?? [])]) {
    const key = `${h.reviewedAt}|${h.rating}|${h.nextIntervalDays}`;
    if (!historyMap.has(key)) {
      historyMap.set(key, h);
    }
  }
  const mergedHistory = Array.from(historyMap.values()).sort((x, y) =>
    x.reviewedAt.localeCompare(y.reviewedAt)
  );

  const localLast = localRec.lastReviewedAt ?? '';
  const cloudLast = cloudRec.lastReviewedAt ?? '';
  const latestSource = cloudLast > localLast ? cloudRec : localRec;

  const firstStudiedAt =
    localRec.firstStudiedAt && cloudRec.firstStudiedAt
      ? localRec.firstStudiedAt < cloudRec.firstStudiedAt
        ? localRec.firstStudiedAt
        : cloudRec.firstStudiedAt
      : localRec.firstStudiedAt || cloudRec.firstStudiedAt;

  const historyCorrect = mergedHistory.filter((h) => h.rating !== 'again').length;
  const historyIncorrect = mergedHistory.filter((h) => h.rating === 'again').length;

  return {
    canonicalConceptId: localRec.canonicalConceptId,
    firstStudiedAt,
    lastReviewedAt: latestSource.lastReviewedAt,
    nextReviewAt: latestSource.nextReviewAt,
    reviewCount: Math.max(localRec.reviewCount, cloudRec.reviewCount, mergedHistory.length),
    correctRecallCount: Math.max(
      localRec.correctRecallCount,
      cloudRec.correctRecallCount,
      historyCorrect
    ),
    incorrectRecallCount: Math.max(
      localRec.incorrectRecallCount,
      cloudRec.incorrectRecallCount,
      historyIncorrect
    ),
    consecutiveCorrectCount: latestSource.consecutiveCorrectCount,
    currentIntervalDays: latestSource.currentIntervalDays,
    recallDifficulty: latestSource.recallDifficulty,
    revisionStatus: latestSource.revisionStatus,
    reviewHistory: mergedHistory,
  };
}

/**
 * Deterministic, field-level, strictly idempotent reconciliation of local progress,
 * cloud progress snapshot, and individual cloud assessment_attempts rows.
 *
 * Guarantees:
 * - Completed concepts & lessons never disappear when an older snapshot is merged.
 * - Assessment attempts preserve original attemptIds with zero duplicates.
 * - Spaced-repetition reviewHistory events from both devices are preserved.
 * - Repeated reconciliation with the same inputs produces identical output.
 */
export function reconcileLearningProgress(
  local: AnatomyLearningProgress,
  cloud: AnatomyLearningProgress | null,
  cloudAttempts: readonly StructuredAssessmentAttemptRecord[] = []
): AnatomyLearningProgress {
  const base = cloud ? mergeProgressBackup(local, cloud) : { ...local };

  // 1. Field-level union of completedSectionsByConcept
  const mergedSections: Record<string, string[]> = { ...(local.completedSectionsByConcept ?? {}) };
  for (const [cid, secs] of Object.entries(cloud?.completedSectionsByConcept ?? {})) {
    mergedSections[cid] = unionStrings(mergedSections[cid] ?? [], secs ?? []);
  }

  // 2. Field-level merge of attemptsByQuestionId
  const mergedQAttempts: Record<string, KnowledgeCheckAttemptRecord> = {
    ...(local.attemptsByQuestionId ?? {}),
  };
  for (const [qid, rec] of Object.entries(cloud?.attemptsByQuestionId ?? {})) {
    const cur = mergedQAttempts[qid];
    if (!cur) {
      mergedQAttempts[qid] = rec;
    } else {
      mergedQAttempts[qid] = {
        attempts: Math.max(cur.attempts, rec.attempts),
        correctCount: Math.max(cur.correctCount, rec.correctCount),
        lastCorrect: cur.lastAnsweredAt >= rec.lastAnsweredAt ? cur.lastCorrect : rec.lastCorrect,
        lastAnsweredAt:
          cur.lastAnsweredAt >= rec.lastAnsweredAt ? cur.lastAnsweredAt : rec.lastAnsweredAt,
      };
    }
  }

  // 3. Field-level union of dissection, simulation, and case progress records
  const mergedDissection = { ...(local.dissectionProgressByLesson ?? {}) };
  for (const [lid, rec] of Object.entries(cloud?.dissectionProgressByLesson ?? {})) {
    const cur = mergedDissection[lid];
    if (!cur) {
      mergedDissection[lid] = rec;
    } else {
      mergedDissection[lid] = {
        ...cur,
        startedAt: cur.startedAt <= rec.startedAt ? cur.startedAt : rec.startedAt,
        completedStepIds: unionStrings(cur.completedStepIds, rec.completedStepIds),
        identifiedConceptIds: unionStrings(cur.identifiedConceptIds, rec.identifiedConceptIds),
        completed: cur.completed || rec.completed,
        completedAt: cur.completedAt ?? rec.completedAt,
      };
    }
  }

  const mergedSims = { ...(local.simulationProgressById ?? {}) };
  for (const [sid, rec] of Object.entries(cloud?.simulationProgressById ?? {})) {
    const cur = mergedSims[sid];
    if (!cur) {
      mergedSims[sid] = rec;
    } else {
      mergedSims[sid] = {
        ...cur,
        startedAt: cur.startedAt <= rec.startedAt ? cur.startedAt : rec.startedAt,
        exploredStepIds: unionStrings(cur.exploredStepIds, rec.exploredStepIds),
        lastVisitedAt: cur.lastVisitedAt >= rec.lastVisitedAt ? cur.lastVisitedAt : rec.lastVisitedAt,
      };
    }
  }

  const mergedCases = { ...(local.caseProgressById ?? {}) };
  for (const [cid, rec] of Object.entries(cloud?.caseProgressById ?? {})) {
    const cur = mergedCases[cid];
    if (!cur) {
      mergedCases[cid] = rec;
    } else {
      mergedCases[cid] = {
        ...cur,
        startedAt: cur.startedAt <= rec.startedAt ? cur.startedAt : rec.startedAt,
        completedSectionIds: unionStrings(cur.completedSectionIds, rec.completedSectionIds),
        answeredQuestionIds: unionStrings(cur.answeredQuestionIds, rec.answeredQuestionIds),
        correctQuestionIds: unionStrings(cur.correctQuestionIds, rec.correctQuestionIds),
        completed: cur.completed || rec.completed,
        completedAt: cur.completedAt ?? rec.completedAt,
        lastVisitedAt: cur.lastVisitedAt >= rec.lastVisitedAt ? cur.lastVisitedAt : rec.lastVisitedAt,
      };
    }
  }

  // 4. Lossless spaced-repetition merge (preserves reviewHistory from both devices)
  const mergedRevision: Record<string, AnatomyRevisionRecord> = {
    ...(local.revisionRecords ?? {}),
  };
  for (const [cid, cloudRec] of Object.entries(cloud?.revisionRecords ?? {})) {
    const localRec = mergedRevision[cid];
    mergedRevision[cid] = localRec ? mergeRevisionRecord(localRec, cloudRec) : cloudRec;
  }

  // 5. Deduplicated assessment attempts across local + cloud snapshot + cloud assessment_attempts rows
  const attMap = new Map<string, StructuredAssessmentAttemptRecord>();
  for (const att of [
    ...(local.structuredAssessmentAttempts ?? []),
    ...(cloud?.structuredAssessmentAttempts ?? []),
    ...cloudAttempts,
  ]) {
    if (att?.attemptId && !attMap.has(att.attemptId)) {
      attMap.set(att.attemptId, att);
    }
  }
  const mergedAttempts = Array.from(attMap.values())
    .sort((a, b) => (b.completedAt || '').localeCompare(a.completedAt || ''))
    .slice(0, 50);

  // 6. Deterministic lessonCompletedAt (keep earliest completion timestamp for each lesson)
  const mergedLessonCompletedAt: Record<string, string> = { ...(local.lessonCompletedAt ?? {}) };
  for (const [lid, ts] of Object.entries(cloud?.lessonCompletedAt ?? {})) {
    if (!mergedLessonCompletedAt[lid] || ts < mergedLessonCompletedAt[lid]) {
      mergedLessonCompletedAt[lid] = ts;
    }
  }

  // 7. Deterministic lastUpdated (strictly idempotent: max of local & cloud, never wall-clock now())
  const localTs = local.lastUpdated || '';
  const cloudTs = cloud?.lastUpdated || '';
  const deterministicLastUpdated = cloudTs > localTs ? cloudTs : localTs;

  return {
    ...base,
    recentConceptIds: unionStrings(local.recentConceptIds, cloud?.recentConceptIds ?? []).slice(0, 10),
    completedSectionsByConcept: mergedSections,
    attemptsByQuestionId: mergedQAttempts,
    dissectionProgressByLesson: mergedDissection,
    simulationProgressById: mergedSims,
    caseProgressById: mergedCases,
    revisionRecords: mergedRevision,
    structuredAssessmentAttempts: mergedAttempts,
    lessonCompletedAt: mergedLessonCompletedAt,
    lastUpdated: deterministicLastUpdated,
  };
}

export function hasProgressChanged(
  before: AnatomyLearningProgress,
  after: AnatomyLearningProgress
): boolean {
  return JSON.stringify(before) !== JSON.stringify(after);
}

/**
 * Downloads the verified active user's cloud progress & assessment attempts from Supabase,
 * reconciles them deterministically with the user's local IndexedDB scope, and commits
 * atomically via LocalFirstStorageAdapter.
 *
 * Security invariants:
 * - Never runs for anonymous scope.
 * - Verifies active Supabase session matches activeUserId before download AND before local write.
 * - Never reads or modifies anonymous localStorage/IndexedDB or another user's scope.
 * - Preserves pending sync_outbox entries intact.
 */
export async function reconcileAccountFromCloud(options: {
  activeUserId: string | null | undefined;
  getCurrentUserId?: () => string | null | undefined;
}): Promise<ReconciliationResult> {
  const { activeUserId, getCurrentUserId } = options;
  if (!activeUserId) {
    return { ok: false, status: 'auth_required', reconciledProgress: null, changed: false };
  }

  const userScopeId = `user:${activeUserId}`;
  if (userScopeId === ANONYMOUS_USER_SCOPE) {
    return { ok: false, status: 'auth_required', reconciledProgress: null, changed: false };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, status: 'offline', reconciledProgress: null, changed: false };
  }

  if (!supabase) {
    return {
      ok: false,
      status: 'server_unavailable',
      reconciledProgress: null,
      changed: false,
      error: 'Cloud backend not configured.',
    };
  }

  // 1. Validate active Supabase session matches activeUserId
  const { data: sessData, error: sessErr } = await supabase.auth.getSession();
  const verifiedUserId = sessData?.session?.user?.id ?? null;
  if (sessErr || !verifiedUserId || verifiedUserId !== activeUserId) {
    return {
      ok: false,
      status: 'auth_required',
      reconciledProgress: null,
      changed: false,
      error: 'Authentication session expired or identity mismatch.',
    };
  }

  // 2. Fetch user-scoped cloud progress + assessment_attempts (RLS-enforced)
  const bundle = await fetchCloudLearningBundle(verifiedUserId);
  if (!bundle.ok) {
    const kind = classifySyncError(bundle.error, bundle.statusCode);
    return {
      ok: false,
      status: kind === 'auth_required' ? 'auth_required' : 'server_unavailable',
      reconciledProgress: null,
      changed: false,
      error: bundle.error,
    };
  }

  // 3. Re-verify active user did NOT switch accounts or sign out while download was in flight
  if (getCurrentUserId && getCurrentUserId() !== activeUserId) {
    return {
      ok: false,
      status: 'aborted_account_switch',
      reconciledProgress: null,
      changed: false,
    };
  }

  if (!bundle.progress && bundle.assessmentAttempts.length === 0) {
    return {
      ok: true,
      status: 'no_cloud_data',
      reconciledProgress: null,
      changed: false,
    };
  }

  // 4. Read local user-scoped progress & reconcile deterministically
  const localProgress = await storageAdapter.readProgress(userScopeId);
  const reconciled = reconcileLearningProgress(
    localProgress,
    bundle.progress,
    bundle.assessmentAttempts
  );
  const changed = hasProgressChanged(localProgress, reconciled);

  // 5. Commit atomically to userScopeId only if still signed into the same account
  if (getCurrentUserId && getCurrentUserId() !== activeUserId) {
    return {
      ok: false,
      status: 'aborted_account_switch',
      reconciledProgress: null,
      changed: false,
    };
  }

  if (changed) {
    await storageAdapter.writeProgress(reconciled, userScopeId);
  }

  return {
    ok: true,
    status: 'reconciled',
    reconciledProgress: reconciled,
    changed,
  };
}
