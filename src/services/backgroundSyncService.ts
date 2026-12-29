import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import type { StructuredAssessmentAttemptRecord } from '../types/anatomyAssessment';
import type { SyncStatus } from '../types/platform';
import {
  idbDeleteOutboxRecord,
  idbGetOutboxForScope,
  idbGetOutboxRecord,
  idbPutOutboxRecord,
  isIndexedDbAvailable,
  type SyncOutboxRecord,
} from './indexedDbStore';
import { ANONYMOUS_USER_SCOPE } from './storageAdapter';
import { supabase } from './supabaseClient';
import {
  upsertCloudProgress,
  upsertSingleAssessmentAttempt,
  type CloudWriteResult,
} from './platformService';

export const BACKGROUND_SYNC_TAG = 'val-sync-outbox';
export const MAX_SYNC_RETRY_ATTEMPTS = 6;
export const BASE_RETRY_DELAY_MS = 2000;
export const MAX_RETRY_DELAY_MS = 300_000; // 5 minutes cap

export type SyncFailureKind = 'transient' | 'auth_required' | 'conflict' | 'permanent';

export interface OutboxSummary {
  pendingCount: number;
  needsAttentionCount: number;
  totalCount: number;
  nextRetryAt: string | null;
}

export interface ProcessOutboxResult {
  syncStatus: SyncStatus;
  processedCount: number;
  acknowledgedCount: number;
  remainingPendingCount: number;
  needsAttentionCount: number;
  authRequired: boolean;
  conflictDetected?: boolean;
  recoverableConflictDetected?: boolean;
  lastError: string | null;
}

let syncInFlight = false;

export function buildProgressOutboxId(userScopeId: string): string {
  return `progress:${userScopeId}:primary`;
}

export function buildAttemptOutboxId(userScopeId: string, attemptId: string): string {
  return `attempt:${userScopeId}:${attemptId}`;
}

export function computeNextRetryDelayMs(retryCount: number): number {
  const exp = Math.max(0, Math.min(retryCount, 10));
  return Math.min(BASE_RETRY_DELAY_MS * Math.pow(2, exp), MAX_RETRY_DELAY_MS);
}

export function isRecoverableConflict(
  entityType: 'learning_progress' | 'assessment_attempt',
  errorMessage?: string
): boolean {
  const msg = (errorMessage || '').toLowerCase();
  if (
    msg.includes('violates foreign key') ||
    msg.includes('violates check constraint') ||
    msg.includes('non_recoverable') ||
    msg.includes('immutable')
  ) {
    return false;
  }
  return entityType === 'learning_progress';
}

export function classifySyncError(errorMessage?: string, statusCode?: number): SyncFailureKind {
  const msg = (errorMessage || '').toLowerCase();
  if (
    statusCode === 401 ||
    statusCode === 403 ||
    msg.includes('jwt') ||
    msg.includes('expired') ||
    msg.includes('invalid claim') ||
    msg.includes('auth session') ||
    msg.includes('not authenticated') ||
    msg.includes('row-level security')
  ) {
    return 'auth_required';
  }
  if (
    statusCode === 409 ||
    msg.includes('duplicate key') ||
    msg.includes('conflict')
  ) {
    return 'conflict';
  }
  if (
    statusCode === 400 ||
    statusCode === 404 ||
    statusCode === 422 ||
    msg.includes('invalid input syntax') ||
    msg.includes('violates check constraint') ||
    msg.includes('violates foreign key')
  ) {
    return 'permanent';
  }
  return 'transient';
}

export function isEligibleForRetry(record: SyncOutboxRecord, nowMs: number = Date.now()): boolean {
  if (record.status !== 'pending') return false;
  if (record.retryCount >= MAX_SYNC_RETRY_ATTEMPTS) return false;
  if (record.failureKind === 'auth_required' || record.failureKind === 'permanent') return false;
  if (record.nextRetryAt) {
    const nextMs = Date.parse(record.nextRetryAt);
    if (Number.isFinite(nextMs) && nextMs > nowMs) return false;
  }
  return true;
}

/**
 * Enqueues deterministic, user-scoped outbox operations into IndexedDB `sync_outbox`.
 * Strictly NEVER enqueues private authenticated operations under the anonymous scope.
 */
export async function enqueueLearningOutboxOperations(input: {
  userId: string | null | undefined;
  institutionId: string | null;
  progress: AnatomyLearningProgress;
}): Promise<{ enqueued: boolean; summary: OutboxSummary }> {
  const { userId, institutionId, progress } = input;
  if (!userId || !isIndexedDbAvailable()) {
    return {
      enqueued: false,
      summary: { pendingCount: 0, needsAttentionCount: 0, totalCount: 0, nextRetryAt: null },
    };
  }

  const userScopeId = `user:${userId}`;
  if (userScopeId === ANONYMOUS_USER_SCOPE) {
    return {
      enqueued: false,
      summary: { pendingCount: 0, needsAttentionCount: 0, totalCount: 0, nextRetryAt: null },
    };
  }

  const nowIso = new Date().toISOString();

  // 1. Deterministic primary learning_progress snapshot operation (deduped by outboxId + clientRecordId)
  const progOutboxId = buildProgressOutboxId(userScopeId);
  const existingProg = await idbGetOutboxRecord(progOutboxId);
  const progRecord: SyncOutboxRecord = {
    outboxId: progOutboxId,
    userScopeId,
    clientRecordId: `primary:${userId}`,
    entityType: 'learning_progress',
    institutionId,
    payload: progress,
    schemaVersion: progress.version,
    createdAt: existingProg?.createdAt ?? nowIso,
    updatedAt: nowIso,
    retryCount: 0,
    nextRetryAt: null,
    lastError: null,
    failureKind: null,
    status: 'pending',
  };
  await idbPutOutboxRecord(progRecord);

  // 2. Deterministic assessment_attempt operations (preserving original attemptId)
  const attempts = progress.structuredAssessmentAttempts ?? [];
  for (const att of attempts) {
    if (!att.attemptId) continue;
    const attOutboxId = buildAttemptOutboxId(userScopeId, att.attemptId);
    const existingAtt = await idbGetOutboxRecord(attOutboxId);
    if (!existingAtt) {
      const attRecord: SyncOutboxRecord = {
        outboxId: attOutboxId,
        userScopeId,
        clientRecordId: `attempt:${userId}:${att.attemptId}`,
        entityType: 'assessment_attempt',
        institutionId,
        payload: att,
        schemaVersion: progress.version,
        createdAt: nowIso,
        updatedAt: nowIso,
        retryCount: 0,
        nextRetryAt: null,
        lastError: null,
        failureKind: null,
        status: 'pending',
      };
      await idbPutOutboxRecord(attRecord);
    }
  }

  const summary = await getOutboxSummaryForUser(userId);
  void registerBackgroundSyncIfSupported();
  return { enqueued: true, summary };
}

export async function getOutboxSummaryForUser(
  userId: string | null | undefined
): Promise<OutboxSummary> {
  if (!userId || !isIndexedDbAvailable()) {
    return { pendingCount: 0, needsAttentionCount: 0, totalCount: 0, nextRetryAt: null };
  }
  const records = await idbGetOutboxForScope(`user:${userId}`);
  const pending = records.filter((r) => r.status === 'pending');
  const attention = records.filter((r) => r.status === 'needs_attention');
  const retryTimes = pending
    .map((r) => r.nextRetryAt)
    .filter((t): t is string => Boolean(t))
    .sort();
  return {
    pendingCount: pending.length,
    needsAttentionCount: attention.length,
    totalCount: records.length,
    nextRetryAt: retryTimes[0] ?? null,
  };
}

export async function registerBackgroundSyncIfSupported(): Promise<boolean> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return false;
  if (!('SyncManager' in window)) return false;
  try {
    const reg = (await navigator.serviceWorker.ready) as ServiceWorkerRegistration & {
      sync?: { register: (tag: string) => Promise<void> };
    };
    if (reg.sync && typeof reg.sync.register === 'function') {
      await reg.sync.register(BACKGROUND_SYNC_TAG);
      return true;
    }
  } catch {
    // Graceful fallback when Background Sync is denied or unsupported
  }
  return false;
}

/**
 * Processes pending outbox operations ONLY for the verified active authenticated user.
 * - Never uploads another user's records.
 * - Never acknowledges (deletes) an outbox record before confirmed server success.
 * - Applies bounded exponential backoff on transient failures.
 * - Stops immediately on auth expiry without deleting queued records.
 */
export async function processPendingOutbox(options: {
  activeUserId: string | null | undefined;
  forceManual?: boolean;
  getCurrentUserId?: () => string | null | undefined;
}): Promise<ProcessOutboxResult> {
  const { activeUserId, forceManual = false, getCurrentUserId } = options;

  if (!activeUserId) {
    return {
      syncStatus: 'local_only',
      processedCount: 0,
      acknowledgedCount: 0,
      remainingPendingCount: 0,
      needsAttentionCount: 0,
      authRequired: false,
      lastError: null,
    };
  }

  const expectedScope = `user:${activeUserId}`;

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const summary = await getOutboxSummaryForUser(activeUserId);
    return {
      syncStatus: 'offline',
      processedCount: 0,
      acknowledgedCount: 0,
      remainingPendingCount: summary.pendingCount,
      needsAttentionCount: summary.needsAttentionCount,
      authRequired: false,
      lastError: null,
    };
  }

  if (!supabase) {
    const summary = await getOutboxSummaryForUser(activeUserId);
    return {
      syncStatus: summary.totalCount > 0 ? 'sync_pending' : 'local_only',
      processedCount: 0,
      acknowledgedCount: 0,
      remainingPendingCount: summary.pendingCount,
      needsAttentionCount: summary.needsAttentionCount,
      authRequired: false,
      lastError: 'Cloud sync is not configured.',
    };
  }

  if (syncInFlight) {
    const summary = await getOutboxSummaryForUser(activeUserId);
    return {
      syncStatus: 'syncing',
      processedCount: 0,
      acknowledgedCount: 0,
      remainingPendingCount: summary.pendingCount,
      needsAttentionCount: summary.needsAttentionCount,
      authRequired: false,
      lastError: null,
    };
  }

  syncInFlight = true;
  let processedCount = 0;
  let acknowledgedCount = 0;
  let authRequired = false;
  let conflictDetected = false;
  let recoverableConflictDetected = false;
  let lastError: string | null = null;

  try {
    // 1. Verify active Supabase session matches activeUserId before uploading anything
    const { data: sessData, error: sessErr } = await supabase.auth.getSession();
    const verifiedSessionUserId = sessData?.session?.user?.id ?? null;
    if (sessErr || !verifiedSessionUserId || verifiedSessionUserId !== activeUserId) {
      authRequired = true;
      lastError = 'Authentication session expired or does not match active account.';
      const summary = await getOutboxSummaryForUser(activeUserId);
      return {
        syncStatus: 'auth_required',
        processedCount: 0,
        acknowledgedCount: 0,
        remainingPendingCount: summary.pendingCount,
        needsAttentionCount: summary.needsAttentionCount,
        authRequired: true,
        lastError,
      };
    }

    const scopedRecords = await idbGetOutboxForScope(expectedScope);
    const nowMs = Date.now();
    const eligible = scopedRecords.filter((rec) => {
      // Strict owner check on EVERY individual record
      if (rec.userScopeId !== expectedScope) return false;
      if (forceManual) {
        return rec.status === 'pending' || rec.failureKind === 'transient' || rec.failureKind === 'auth_required';
      }
      return isEligibleForRetry(rec, nowMs);
    });

    for (const rec of eligible) {
      // Re-verify active user did NOT sign out or switch accounts mid-sync!
      if (getCurrentUserId && getCurrentUserId() !== activeUserId) {
        break;
      }
      if (rec.userScopeId !== expectedScope) {
        continue;
      }

      processedCount += 1;
      let res: CloudWriteResult;
      try {
        if (rec.entityType === 'learning_progress') {
          res = await upsertCloudProgress(
            verifiedSessionUserId,
            rec.institutionId ?? null,
            rec.payload as AnatomyLearningProgress
          );
        } else {
          res = await upsertSingleAssessmentAttempt(
            verifiedSessionUserId,
            rec.institutionId ?? null,
            rec.payload as StructuredAssessmentAttemptRecord
          );
        }
      } catch (err) {
        res = {
          ok: false,
          error: err instanceof Error ? err.message : 'Network error during synchronization.',
        };
      }

      if (res.ok) {
        // Server confirmed write -> safe to acknowledge and delete outbox entry
        await idbDeleteOutboxRecord(rec.outboxId);
        acknowledgedCount += 1;
      } else {
        const failureKind = classifySyncError(res.error, res.statusCode);
        lastError = res.error ?? 'Synchronization failed.';
        const nextRetryCount = rec.retryCount + 1;
        const exhausted = nextRetryCount >= MAX_SYNC_RETRY_ATTEMPTS;
        const isConflict = failureKind === 'conflict';
        const recoverableConflict = isConflict && isRecoverableConflict(rec.entityType, res.error);
        if (isConflict) {
          conflictDetected = true;
          if (recoverableConflict) recoverableConflictDetected = true;
        }

        const updatedRec: SyncOutboxRecord = {
          ...rec,
          retryCount: nextRetryCount,
          updatedAt: new Date().toISOString(),
          lastError,
          failureKind,
          nextRetryAt:
            failureKind === 'transient' && !exhausted
              ? new Date(Date.now() + computeNextRetryDelayMs(nextRetryCount)).toISOString()
              : null,
          status:
            failureKind === 'permanent' ||
            (isConflict && !recoverableConflict) ||
            exhausted
              ? 'needs_attention'
              : 'pending',
        };
        await idbPutOutboxRecord(updatedRec);

        if (failureKind === 'auth_required' || isConflict) {
          if (failureKind === 'auth_required') authRequired = true;
          break; // Stop loop immediately on auth expiry or conflict so pull-reconcile can resolve
        }
      }
    }

    const summary = await getOutboxSummaryForUser(activeUserId);
    const syncStatus: SyncStatus = authRequired
      ? 'auth_required'
      : summary.needsAttentionCount > 0 || (lastError && summary.pendingCount > 0)
        ? 'sync_failed'
        : summary.pendingCount > 0
          ? 'sync_pending'
          : 'synced';

    return {
      syncStatus,
      processedCount,
      acknowledgedCount,
      remainingPendingCount: summary.pendingCount,
      needsAttentionCount: summary.needsAttentionCount,
      authRequired,
      conflictDetected,
      recoverableConflictDetected,
      lastError,
    };
  } finally {
    syncInFlight = false;
  }
}
