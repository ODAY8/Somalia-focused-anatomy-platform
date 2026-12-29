import type {
  AnatomyLearningProgress,
  KnowledgeCheckAttemptRecord,
} from '../utils/anatomyLearningProgress';
import type { StructuredAssessmentAttemptRecord } from '../types/anatomyAssessment';
import type { AnatomyRevisionRecord } from '../types/anatomyRevision';
import type { SyncStatus } from '../types/platform';
import {
  mergeRevisionRecord,
  replayRevisionHistory,
} from '../utils/anatomyRevisionEngine';
import {
  mergeKnowledgeCheckAttemptRecord,
  mergeMissedCountBySystem,
  mergeProgressBackup,
  pickLatestVisit,
  resolveLastVisitedLesson,
} from './progressBackup';
import { ANONYMOUS_USER_SCOPE, storageAdapter } from './storageAdapter';
import { supabase } from './supabaseClient';
import { fetchCloudLearningBundle } from './platformService';
import {
  classifySyncError,
  enqueueLearningOutboxOperations,
  getOutboxSummaryForUser,
  processPendingOutbox,
  type ProcessOutboxResult,
} from './backgroundSyncService';

export { mergeRevisionRecord, replayRevisionHistory };

export type ReconciliationStatus =
  | 'reconciled'
  | 'no_cloud_data'
  | 'offline'
  | 'auth_required'
  | 'server_unavailable'
  | 'local_write_failed'
  | 'aborted_account_switch';

export interface ReconciliationResult {
  ok: boolean;
  status: ReconciliationStatus;
  reconciledProgress: AnatomyLearningProgress | null;
  changed: boolean;
  quotaExceeded?: boolean;
  error?: string;
}

export interface AccountSyncCycleResult {
  ok: boolean;
  syncStatus: SyncStatus;
  reconciliation: ReconciliationResult;
  outbox: ProcessOutboxResult | null;
  pushSkippedDueToReconciliationFailure: boolean;
  joinedInFlightCycle: boolean;
  conflictRecoveryAttempted?: boolean;
}

function unionStrings(a: readonly string[] = [], b: readonly string[] = []): string[] {
  return Array.from(new Set([...a, ...b]));
}

/**
 * Deterministic, field-level, strictly idempotent reconciliation of local progress,
 * cloud progress snapshot, and individual cloud assessment_attempts rows.
 *
 * Guarantees:
 * - Completed concepts & lessons never disappear when an older snapshot is merged.
 * - Assessment attempts & exam history preserve all distinct IDs (no destructive slicing).
 * - Spaced-repetition reviewHistory events from both devices are preserved in canonical
 *   newest-first order and deterministically replayed via mergeRevisionRecord().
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

  // 2. Field-level merge of attemptsByQuestionId (F-16: lossless deduplicated attemptEvents)
  const mergedQAttempts: Record<string, KnowledgeCheckAttemptRecord> = {
    ...(local.attemptsByQuestionId ?? {}),
  };
  for (const [qid, rec] of Object.entries(cloud?.attemptsByQuestionId ?? {})) {
    const cur = mergedQAttempts[qid];
    mergedQAttempts[qid] = cur ? mergeKnowledgeCheckAttemptRecord(cur, rec) : rec;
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

  // 4. Canonical lossless spaced-repetition merge + deterministic replay
  const mergedRevision: Record<string, AnatomyRevisionRecord> = {
    ...(local.revisionRecords ?? {}),
  };
  for (const [cid, cloudRec] of Object.entries(cloud?.revisionRecords ?? {})) {
    const localRec = mergedRevision[cid];
    mergedRevision[cid] = localRec ? mergeRevisionRecord(localRec, cloudRec) : cloudRec;
  }

  // 5. Deduplicated assessment attempts across local + cloud snapshot + cloud assessment_attempts rows
  //    (no destructive 50-item truncation; sorted deterministically newest-first)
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
  const mergedAttempts = Array.from(attMap.values()).sort(
    (a, b) =>
      (b.completedAt || '').localeCompare(a.completedAt || '') ||
      (a.attemptId || '').localeCompare(b.attemptId || '')
  );

  // 6. Deduplicated exam history (no destructive 25-item truncation; sorted newest-first)
  const examMap = new Map((local.examHistory ?? []).map((e) => [e.examId, e]));
  for (const e of cloud?.examHistory ?? []) {
    if (e?.examId && !examMap.has(e.examId)) {
      examMap.set(e.examId, e);
    }
  }
  const mergedExamHistory = Array.from(examMap.values()).sort(
    (a, b) =>
      (b.completedAt || '').localeCompare(a.completedAt || '') ||
      (a.examId || '').localeCompare(b.examId || '')
  );

  // 7. Deterministic missedCountBySystem & lastVisited* (F-07)
  const mergedMissed = mergeMissedCountBySystem(
    local.missedCountBySystem,
    cloud?.missedCountBySystem,
    mergedExamHistory
  );
  const mergedLastLesson = resolveLastVisitedLesson(local, cloud);
  const mergedLastSim = pickLatestVisit(
    local.lastVisitedSimulationId,
    (local.lastVisitedSimulationId
      ? mergedSims[local.lastVisitedSimulationId]?.lastVisitedAt
      : undefined) ?? local.lastUpdated,
    cloud?.lastVisitedSimulationId,
    (cloud?.lastVisitedSimulationId
      ? mergedSims[cloud.lastVisitedSimulationId]?.lastVisitedAt
      : undefined) ?? cloud?.lastUpdated,
    (s) => s
  );
  const mergedLastCase = pickLatestVisit(
    local.lastVisitedCaseId,
    (local.lastVisitedCaseId
      ? mergedCases[local.lastVisitedCaseId]?.lastVisitedAt
      : undefined) ?? local.lastUpdated,
    cloud?.lastVisitedCaseId,
    (cloud?.lastVisitedCaseId
      ? mergedCases[cloud.lastVisitedCaseId]?.lastVisitedAt
      : undefined) ?? cloud?.lastUpdated,
    (s) => s
  );

  // 8. Deterministic lessonCompletedAt (keep earliest completion timestamp for each lesson)
  const mergedLessonCompletedAt: Record<string, string> = { ...(local.lessonCompletedAt ?? {}) };
  for (const [lid, ts] of Object.entries(cloud?.lessonCompletedAt ?? {})) {
    if (!mergedLessonCompletedAt[lid] || ts < mergedLessonCompletedAt[lid]) {
      mergedLessonCompletedAt[lid] = ts;
    }
  }

  // 9. Deterministic lastUpdated (strictly idempotent: max of local & cloud, never wall-clock now())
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
    lastVisitedSimulationId: mergedLastSim,
    caseProgressById: mergedCases,
    lastVisitedCaseId: mergedLastCase,
    revisionRecords: mergedRevision,
    structuredAssessmentAttempts: mergedAttempts,
    examHistory: mergedExamHistory,
    missedCountBySystem: mergedMissed,
    lessonCompletedAt: mergedLessonCompletedAt,
    lastVisitedLesson: mergedLastLesson,
    lastUpdated: deterministicLastUpdated,
  };
}

export function hasProgressChanged(
  before: AnatomyLearningProgress,
  after: AnatomyLearningProgress
): boolean {
  return JSON.stringify(before) !== JSON.stringify(after);
}

export interface ReconcileAccountOptions {
  activeUserId: string | null | undefined;
  getCurrentUserId?: () => string | null | undefined;
  /** Optional overrides strictly for deterministic unit testing of storage/network failures */
  storage?: Pick<typeof storageAdapter, 'readProgress' | 'writeProgress'>;
  fetchBundle?: typeof fetchCloudLearningBundle;
  getSessionUserId?: () => Promise<{ userId: string | null; error?: string }>;
}

/**
 * Downloads the verified active user's cloud progress & assessment attempts from Supabase,
 * reconciles them deterministically with the user's local IndexedDB scope, and commits
 * atomically via LocalFirstStorageAdapter.
 *
 * Security & Storage Integrity invariants:
 * - Never runs for anonymous scope.
 * - Verifies active Supabase session matches activeUserId before download AND before local write.
 * - Checks writeProgress() result and NEVER reports 'reconciled' if local commit failed.
 * - Preserves pending sync_outbox entries intact.
 */
export async function reconcileAccountFromCloud(
  options: ReconcileAccountOptions
): Promise<ReconciliationResult> {
  const {
    activeUserId,
    getCurrentUserId,
    storage = storageAdapter,
    fetchBundle = fetchCloudLearningBundle,
    getSessionUserId,
  } = options;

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

  if (!getSessionUserId && !supabase) {
    return {
      ok: false,
      status: 'server_unavailable',
      reconciledProgress: null,
      changed: false,
      error: 'Cloud backend not configured.',
    };
  }

  // 1. Validate active Supabase session matches activeUserId
  let verifiedUserId: string | null = null;
  if (getSessionUserId) {
    const sess = await getSessionUserId();
    if (sess.error || !sess.userId || sess.userId !== activeUserId) {
      return {
        ok: false,
        status: 'auth_required',
        reconciledProgress: null,
        changed: false,
        error: sess.error ?? 'Authentication session expired or identity mismatch.',
      };
    }
    verifiedUserId = sess.userId;
  } else if (supabase) {
    const { data: sessData, error: sessErr } = await supabase.auth.getSession();
    verifiedUserId = sessData?.session?.user?.id ?? null;
    if (sessErr || !verifiedUserId || verifiedUserId !== activeUserId) {
      return {
        ok: false,
        status: 'auth_required',
        reconciledProgress: null,
        changed: false,
        error: 'Authentication session expired or identity mismatch.',
      };
    }
  }

  if (!verifiedUserId) {
    return { ok: false, status: 'auth_required', reconciledProgress: null, changed: false };
  }

  // 2. Fetch user-scoped cloud progress + assessment_attempts (RLS-enforced)
  const bundle = await fetchBundle(verifiedUserId);
  if (!bundle.ok) {
    const syncKind = classifySyncError(bundle.error, bundle.statusCode);
    const status: ReconciliationStatus =
      bundle.errorKind === 'offline'
        ? 'offline'
        : bundle.errorKind === 'authentication' ||
            bundle.errorKind === 'authorization' ||
            syncKind === 'auth_required'
          ? 'auth_required'
          : 'server_unavailable';
    return {
      ok: false,
      status,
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
  const localProgress = await storage.readProgress(userScopeId);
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
    const writeRes = await storage.writeProgress(reconciled, userScopeId);
    if (!writeRes.ok) {
      return {
        ok: false,
        status: 'local_write_failed',
        reconciledProgress: null,
        changed: false,
        quotaExceeded: Boolean(writeRes.quotaExceeded),
        error: writeRes.error ?? 'Failed to persist reconciled progress to local storage.',
      };
    }
  }

  return {
    ok: true,
    status: 'reconciled',
    reconciledProgress: reconciled,
    changed,
  };
}

/**
 * Per-account single-flight lock table keyed strictly by userScopeId (`user:<uid>`).
 * Prevents competing startup/reconnect/visibility/manual sync cycles for the same account
 * while keeping distinct accounts completely isolated.
 */
const activeSyncCyclesByScope = new Map<string, Promise<AccountSyncCycleResult>>();

export interface SynchronizeAccountCycleOptions {
  activeUserId: string | null | undefined;
  institutionId: string | null;
  forceManual?: boolean;
  getCurrentUserId?: () => string | null | undefined;
  /** Optional overrides for deterministic unit testing */
  reconcileFn?: typeof reconcileAccountFromCloud;
  processOutboxFn?: typeof processPendingOutbox;
  getOutboxSummaryFn?: typeof getOutboxSummaryForUser;
  enqueueOutboxFn?: typeof enqueueLearningOutboxOperations;
  storage?: Pick<typeof storageAdapter, 'readProgress' | 'writeProgress'>;
}

/**
 * Authoritative Pull-Reconcile-Before-Push synchronization cycle for an authenticated user:
 * 1. Enforces per-account single-flight lock (no concurrent pull/push races).
 * 2. Downloads & reconciles cloud progress locally FIRST via reconcileAccountFromCloud().
 * 3. Aborts immediately (never pushes!) if reconciliation fails or local write fails.
 * 4. If reconciliation merged cloud changes and outbox has pending work (or manual Sync),
 *    refreshes the queued primary progress snapshot with the reconciled result before pushing.
 * 5. Revalidates active user identity, then processes pending outbox operations.
 */
export async function synchronizeAccountCycle(
  options: SynchronizeAccountCycleOptions
): Promise<AccountSyncCycleResult> {
  const { activeUserId } = options;
  if (!activeUserId) {
    return {
      ok: false,
      syncStatus: 'local_only',
      reconciliation: {
        ok: false,
        status: 'auth_required',
        reconciledProgress: null,
        changed: false,
      },
      outbox: null,
      pushSkippedDueToReconciliationFailure: true,
      joinedInFlightCycle: false,
    };
  }

  const userScopeId = `user:${activeUserId}`;
  const existing = activeSyncCyclesByScope.get(userScopeId);
  if (existing) {
    const joinedResult = await existing;
    return { ...joinedResult, joinedInFlightCycle: true };
  }

  const cyclePromise = runSynchronizeAccountCycleInternal(options, userScopeId).finally(() => {
    if (activeSyncCyclesByScope.get(userScopeId) === cyclePromise) {
      activeSyncCyclesByScope.delete(userScopeId);
    }
  });

  activeSyncCyclesByScope.set(userScopeId, cyclePromise);
  return cyclePromise;
}

async function runSynchronizeAccountCycleInternal(
  options: SynchronizeAccountCycleOptions,
  userScopeId: string
): Promise<AccountSyncCycleResult> {
  const {
    activeUserId,
    institutionId,
    forceManual = false,
    getCurrentUserId,
    reconcileFn = reconcileAccountFromCloud,
    processOutboxFn = processPendingOutbox,
    getOutboxSummaryFn = getOutboxSummaryForUser,
    enqueueOutboxFn = enqueueLearningOutboxOperations,
    storage = storageAdapter,
  } = options;

  // Step 1-4: Pull & Reconcile FIRST (includes session verification & local IDB commit check)
  const rec = await reconcileFn({
    activeUserId,
    getCurrentUserId,
    storage,
  });

  if (!rec.ok) {
    const syncStatus: SyncStatus =
      rec.status === 'offline'
        ? 'offline'
        : rec.status === 'auth_required'
          ? 'auth_required'
          : rec.status === 'aborted_account_switch'
            ? 'local_only'
            : 'sync_failed';

    return {
      ok: false,
      syncStatus,
      reconciliation: rec,
      outbox: null,
      pushSkippedDueToReconciliationFailure: true,
      joinedInFlightCycle: false,
    };
  }

  // Revalidate active account before preparing or pushing outbox operations
  if (getCurrentUserId && getCurrentUserId() !== activeUserId) {
    return {
      ok: false,
      syncStatus: 'local_only',
      reconciliation: {
        ok: false,
        status: 'aborted_account_switch',
        reconciledProgress: null,
        changed: false,
      },
      outbox: null,
      pushSkippedDueToReconciliationFailure: true,
      joinedInFlightCycle: false,
    };
  }

  // Step 5: If outbox already has pending work or user clicked manual Sync, ensure the queued
  // primary learning_progress payload reflects the RECONCILED state (never an older snapshot!)
  const preSummary = await getOutboxSummaryFn(activeUserId);
  if (forceManual || preSummary.totalCount > 0) {
    const latestReconciled = rec.reconciledProgress ?? (await storage.readProgress(userScopeId));
    await enqueueOutboxFn({
      userId: activeUserId,
      institutionId,
      progress: latestReconciled,
    });
  }

  // Revalidate active account once more immediately before push
  if (getCurrentUserId && getCurrentUserId() !== activeUserId) {
    return {
      ok: false,
      syncStatus: 'local_only',
      reconciliation: {
        ok: false,
        status: 'aborted_account_switch',
        reconciledProgress: null,
        changed: false,
      },
      outbox: null,
      pushSkippedDueToReconciliationFailure: true,
      joinedInFlightCycle: false,
    };
  }

  // Step 6: Push ONLY if there is pending outbox work or manual Sync was requested
  const postSummary = await getOutboxSummaryFn(activeUserId);
  if (!forceManual && postSummary.totalCount === 0) {
    return {
      ok: true,
      syncStatus: 'synced',
      reconciliation: rec,
      outbox: null,
      pushSkippedDueToReconciliationFailure: false,
      joinedInFlightCycle: false,
    };
  }

  let outboxRes = await processOutboxFn({
    activeUserId,
    forceManual,
    getCurrentUserId,
  });

  // F-14: Bounded single-pass HTTP 409 conflict recovery (at most 1 pull-reconcile retry per cycle — zero infinite loops!)
  let conflictRecoveryAttempted = false;
  let finalRec = rec;
  if (outboxRes.recoverableConflictDetected) {
    conflictRecoveryAttempted = true;
    const retryRec = await reconcileFn({
      activeUserId,
      getCurrentUserId,
      storage,
    });
    if (retryRec.ok) {
      finalRec = retryRec;
      if (!getCurrentUserId || getCurrentUserId() === activeUserId) {
        const refreshed = retryRec.reconciledProgress ?? (await storage.readProgress(userScopeId));
        await enqueueOutboxFn({
          userId: activeUserId,
          institutionId,
          progress: refreshed,
        });
        outboxRes = await processOutboxFn({
          activeUserId,
          forceManual: true,
          getCurrentUserId,
        });
      }
    }
  }

  return {
    ok: outboxRes.syncStatus === 'synced',
    syncStatus: outboxRes.syncStatus,
    reconciliation: finalRec,
    outbox: outboxRes,
    pushSkippedDueToReconciliationFailure: false,
    joinedInFlightCycle: false,
    conflictRecoveryAttempted,
  };
}
