import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import type { SyncStatus } from '../types/platform';
import {
  ANONYMOUS_USER_SCOPE,
  storageAdapter,
} from './storageAdapter';
import { createProgressBackupEnvelope, mergeProgressBackup } from './progressBackup';
import { fetchCloudProgress, upsertCloudProgress } from './platformService';

export interface AnonymousMigrationPreview {
  hasData: boolean;
  exploredConcepts: number;
  completedLessons: number;
  assessmentAttempts: number;
  revisionRecords: number;
  casesStarted: number;
  simulationsStarted: number;
  dissectionLessons: number;
}

export function previewAnonymousProgress(
  anonProgress: AnatomyLearningProgress
): AnonymousMigrationPreview {
  const exploredConcepts = anonProgress.exploredConceptIds.length;
  const completedLessons = anonProgress.completedLessonIds.length;
  const assessmentAttempts =
    (anonProgress.structuredAssessmentAttempts?.length ?? 0) +
    (anonProgress.examHistory?.length ?? 0);
  const revisionRecords = Object.keys(anonProgress.revisionRecords ?? {}).length;
  const casesStarted = Object.keys(anonProgress.caseProgressById ?? {}).length;
  const simulationsStarted = Object.keys(anonProgress.simulationProgressById ?? {}).length;
  const dissectionLessons = Object.keys(anonProgress.dissectionProgressByLesson ?? {}).length;

  const hasData =
    exploredConcepts > 0 ||
    completedLessons > 0 ||
    assessmentAttempts > 0 ||
    revisionRecords > 0 ||
    casesStarted > 0 ||
    simulationsStarted > 0 ||
    dissectionLessons > 0;

  return {
    hasData,
    exploredConcepts,
    completedLessons,
    assessmentAttempts,
    revisionRecords,
    casesStarted,
    simulationsStarted,
    dissectionLessons,
  };
}

export function getUserScopeId(userId: string | null | undefined): string {
  return userId ? `user:${userId}` : ANONYMOUS_USER_SCOPE;
}

/**
 * Safely migrates anonymous local progress into an authenticated user's account:
 * 1. Saves an immutable local backup snapshot in localStorage (never deletes anonymous data).
 * 2. Fetches existing cloud account progress so older anonymous data NEVER overwrites newer account data.
 * 3. Deterministically merges via mergeProgressBackup (union + deduplicated attempts + latest revision).
 * 4. Persists under user-scoped IndexedDB (`user:<id>`) and upserts to Supabase.
 * 5. Returns 'synced' ONLY after server confirms success.
 */
export async function migrateAnonymousProgressToAccount(
  userId: string,
  institutionId: string | null,
  anonymousProgress: AnatomyLearningProgress
): Promise<{
  ok: boolean;
  mergedProgress: AnatomyLearningProgress;
  syncStatus: SyncStatus;
  error?: string;
}> {
  const userScopeId = getUserScopeId(userId);

  // Preserve immutable pre-account-migration backup snapshot locally
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const backupKey = `virtual_anatomy_lab_pre_account_backup_${userId.slice(0, 8)}`;
      if (!window.localStorage.getItem(backupKey)) {
        window.localStorage.setItem(
          backupKey,
          JSON.stringify(createProgressBackupEnvelope(anonymousProgress))
        );
      }
    }
  } catch {
    // Non-fatal in restricted storage
  }

  const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
  const existingLocalAccount = await storageAdapter.readProgress(userScopeId);

  if (isOffline) {
    const mergedOffline = mergeProgressBackup(existingLocalAccount, anonymousProgress);
    await storageAdapter.writeProgress(mergedOffline, userScopeId);
    return {
      ok: true,
      mergedProgress: mergedOffline,
      syncStatus: 'offline',
    };
  }

  const cloudProgress = await fetchCloudProgress(userId);
  const baseAccount = cloudProgress
    ? mergeProgressBackup(cloudProgress, existingLocalAccount)
    : existingLocalAccount;
  const merged = mergeProgressBackup(baseAccount, anonymousProgress);

  await storageAdapter.writeProgress(merged, userScopeId);

  const upsertRes = await upsertCloudProgress(userId, institutionId, merged);
  if (!upsertRes.ok) {
    return {
      ok: false,
      mergedProgress: merged,
      syncStatus: 'sync_failed',
      error: upsertRes.error,
    };
  }

  return {
    ok: true,
    mergedProgress: merged,
    syncStatus: 'synced',
  };
}

export async function syncAccountProgressToCloud(
  userId: string,
  institutionId: string | null,
  progress: AnatomyLearningProgress
): Promise<{ ok: boolean; syncStatus: SyncStatus; error?: string }> {
  const userScopeId = getUserScopeId(userId);
  await storageAdapter.writeProgress(progress, userScopeId);

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: true, syncStatus: 'offline' };
  }

  const res = await upsertCloudProgress(userId, institutionId, progress);
  if (!res.ok) {
    return { ok: false, syncStatus: 'sync_failed', error: res.error };
  }
  return { ok: true, syncStatus: 'synced' };
}
