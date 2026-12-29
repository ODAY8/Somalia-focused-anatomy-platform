import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import type { SyncStatus } from '../types/platform';
import {
  ANONYMOUS_USER_SCOPE,
  storageAdapter,
} from './storageAdapter';
import { createProgressBackupEnvelope, mergeProgressBackup } from './progressBackup';
import {
  fetchCloudProgressResult,
  upsertCloudProgress,
  type CloudProgressFetchResult,
  type CloudWriteResult,
} from './platformService';
import { supabase } from './supabaseClient';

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

export interface MigrateAnonymousOptions {
  getCurrentUserId?: () => string | null | undefined;
  /** Optional overrides strictly for deterministic unit testing */
  getSessionUserId?: () => Promise<{ userId: string | null; error?: string }>;
  fetchCloudProgressFn?: (userId: string) => Promise<CloudProgressFetchResult>;
  upsertCloudProgressFn?: (
    userId: string,
    institutionId: string | null,
    progress: AnatomyLearningProgress
  ) => Promise<CloudWriteResult>;
  storage?: Pick<typeof storageAdapter, 'readProgress' | 'writeProgress'>;
}

export interface MigrateAnonymousResult {
  ok: boolean;
  mergedProgress: AnatomyLearningProgress;
  syncStatus: SyncStatus;
  aborted?: boolean;
  error?: string;
}

/**
 * Safely migrates anonymous local progress into an authenticated user's account:
 * 1. Validates active Supabase session & confirms authenticated user matches target userId.
 * 2. Saves an immutable local backup snapshot in localStorage (never deletes anonymous data).
 * 3. Fetches existing cloud account progress with typed error handling (never silently ignores errors).
 * 4. Revalidates active user identity before local writes AND before cloud writes.
 * 5. Deterministically merges via mergeProgressBackup (canonical revision replay + deduplicated attempts).
 * 6. Persists under user-scoped IndexedDB (`user:<id>`) and upserts to Supabase.
 * 7. Returns 'synced' ONLY after server confirms complete success.
 */
export async function migrateAnonymousProgressToAccount(
  userId: string,
  institutionId: string | null,
  anonymousProgress: AnatomyLearningProgress,
  options: MigrateAnonymousOptions = {}
): Promise<MigrateAnonymousResult> {
  const {
    getCurrentUserId,
    getSessionUserId,
    fetchCloudProgressFn = fetchCloudProgressResult,
    upsertCloudProgressFn = upsertCloudProgress,
    storage = storageAdapter,
  } = options;

  const userScopeId = getUserScopeId(userId);
  const existingLocalAccount = await storage.readProgress(userScopeId);

  if (!userId || userScopeId === ANONYMOUS_USER_SCOPE) {
    return {
      ok: false,
      mergedProgress: existingLocalAccount,
      syncStatus: 'auth_required',
      error: 'Valid authenticated target account is required.',
    };
  }

  // Revalidate active UI account before doing anything
  if (getCurrentUserId && getCurrentUserId() !== userId) {
    return {
      ok: false,
      mergedProgress: existingLocalAccount,
      syncStatus: 'local_only',
      aborted: true,
      error: 'Migration aborted due to account switch or sign-out.',
    };
  }

  // Preserve immutable pre-account-migration backup snapshot locally (never deletes anonymous data)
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

  // Validate active Supabase session when online (or when custom session validator provided)
  if (!isOffline) {
    let verifiedUserId: string | null = null;
    if (getSessionUserId) {
      const sess = await getSessionUserId();
      if (sess.error || !sess.userId || sess.userId !== userId) {
        return {
          ok: false,
          mergedProgress: existingLocalAccount,
          syncStatus: 'auth_required',
          error: sess.error ?? 'Authentication session expired or identity mismatch.',
        };
      }
      verifiedUserId = sess.userId;
    } else if (supabase) {
      const { data: sessData, error: sessErr } = await supabase.auth.getSession();
      verifiedUserId = sessData?.session?.user?.id ?? null;
      if (sessErr || !verifiedUserId || verifiedUserId !== userId) {
        return {
          ok: false,
          mergedProgress: existingLocalAccount,
          syncStatus: 'auth_required',
          error: 'Authentication session expired or identity mismatch.',
        };
      }
    }

    if (verifiedUserId && verifiedUserId !== userId) {
      return {
        ok: false,
        mergedProgress: existingLocalAccount,
        syncStatus: 'auth_required',
        error: 'Authenticated user does not match target account.',
      };
    }
  }

  // Revalidate before offline local write
  if (isOffline) {
    if (getCurrentUserId && getCurrentUserId() !== userId) {
      return {
        ok: false,
        mergedProgress: existingLocalAccount,
        syncStatus: 'local_only',
        aborted: true,
        error: 'Migration aborted due to account switch.',
      };
    }
    const mergedOffline = mergeProgressBackup(existingLocalAccount, anonymousProgress);
    const writeRes = await storage.writeProgress(mergedOffline, userScopeId);
    if (!writeRes.ok) {
      return {
        ok: false,
        mergedProgress: existingLocalAccount,
        syncStatus: 'sync_failed',
        error: writeRes.error ?? 'Failed to save migrated progress locally.',
      };
    }
    return {
      ok: true,
      mergedProgress: mergedOffline,
      syncStatus: 'offline',
    };
  }

  // Fetch existing cloud progress with typed error propagation (never silently treat errors as null!)
  const cloudRes = await fetchCloudProgressFn(userId);
  if (!cloudRes.ok) {
    const syncStatus: SyncStatus =
      cloudRes.errorKind === 'authentication' || cloudRes.errorKind === 'authorization'
        ? 'auth_required'
        : cloudRes.errorKind === 'offline'
          ? 'offline'
          : 'sync_failed';
    return {
      ok: false,
      mergedProgress: existingLocalAccount,
      syncStatus,
      error: cloudRes.error ?? 'Failed to fetch cloud progress before migration.',
    };
  }

  // Revalidate identity BEFORE local write
  if (getCurrentUserId && getCurrentUserId() !== userId) {
    return {
      ok: false,
      mergedProgress: existingLocalAccount,
      syncStatus: 'local_only',
      aborted: true,
      error: 'Migration aborted due to account switch before local write.',
    };
  }

  const baseAccount = cloudRes.progress
    ? mergeProgressBackup(cloudRes.progress, existingLocalAccount)
    : existingLocalAccount;
  const merged = mergeProgressBackup(baseAccount, anonymousProgress);

  const writeRes = await storage.writeProgress(merged, userScopeId);
  if (!writeRes.ok) {
    return {
      ok: false,
      mergedProgress: existingLocalAccount,
      syncStatus: 'sync_failed',
      error: writeRes.error ?? 'Failed to commit migrated progress locally.',
    };
  }

  // Revalidate identity BEFORE cloud write
  if (getCurrentUserId && getCurrentUserId() !== userId) {
    return {
      ok: false,
      mergedProgress: existingLocalAccount,
      syncStatus: 'local_only',
      aborted: true,
      error: 'Migration aborted due to account switch before cloud write.',
    };
  }

  const upsertRes = await upsertCloudProgressFn(userId, institutionId, merged);
  if (!upsertRes.ok) {
    const syncStatus: SyncStatus =
      upsertRes.errorKind === 'authentication' || upsertRes.errorKind === 'authorization'
        ? 'auth_required'
        : upsertRes.errorKind === 'offline'
          ? 'offline'
          : 'sync_failed';
    return {
      ok: false,
      mergedProgress: merged,
      syncStatus,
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
