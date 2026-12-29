import {
  createEmptyLearningProgress,
  loadLearningProgress,
  parseLearningProgressSafe,
  saveLearningProgress,
  type AnatomyLearningProgress,
} from '../utils/anatomyLearningProgress';
import {
  IDB_STORES,
  idbGet,
  idbPut,
  idbPutBatch,
  idbWriteProgressBundle,
  isIndexedDbAvailable,
  type StoredAssessmentRecord,
  type StoredMetadataRecord,
  type StoredProgressRecord,
} from './indexedDbStore';

export const LEGACY_STORAGE_KEY = 'virtual_anatomy_lab_study_progress_v1';
export const LEGACY_BACKUP_KEY = 'virtual_anatomy_lab_study_progress_v1_backup_pre_idb';
export const ANONYMOUS_USER_SCOPE = 'anonymous';
export const MIGRATION_META_KEY = 'legacy_localstorage_migration_v1';

export type ActiveStorageBackend = 'indexeddb' | 'localstorage_fallback' | 'memory_fallback';

export type MigrationState =
  | 'not_started'
  | 'in_progress'
  | 'verified'
  | 'fallback_legacy'
  | 'failed_recovered_to_legacy';

export interface WriteProgressResult {
  ok: boolean;
  backend: ActiveStorageBackend;
  error?: string;
  quotaExceeded?: boolean;
}

export interface StorageDiagnostics {
  activeBackend: ActiveStorageBackend;
  indexedDbAvailable: boolean;
  migrationState: MigrationState;
  userScopeId: string;
  legacyBackupPreserved: boolean;
  lastVerifiedAt: string | null;
}

export function verifyProgressEquivalence(
  expected: AnatomyLearningProgress,
  actual: AnatomyLearningProgress
): boolean {
  return (
    expected.exploredConceptIds.length === actual.exploredConceptIds.length &&
    expected.completedLessonIds.length === actual.completedLessonIds.length &&
    expected.examHistory.length === actual.examHistory.length &&
    (expected.structuredAssessmentAttempts?.length ?? 0) ===
      (actual.structuredAssessmentAttempts?.length ?? 0) &&
    Object.keys(expected.revisionRecords ?? {}).length ===
      Object.keys(actual.revisionRecords ?? {}).length &&
    Object.keys(expected.caseProgressById ?? {}).length ===
      Object.keys(actual.caseProgressById ?? {}).length &&
    Object.keys(expected.dissectionProgressByLesson ?? {}).length ===
      Object.keys(actual.dissectionProgressByLesson ?? {}).length &&
    Object.keys(expected.simulationProgressById ?? {}).length ===
      Object.keys(actual.simulationProgressById ?? {}).length
  );
}

function preserveLegacyBackupSnapshot(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const raw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return false;
    // Immutable backup: never overwrite an existing pre-migration snapshot
    if (!window.localStorage.getItem(LEGACY_BACKUP_KEY)) {
      window.localStorage.setItem(LEGACY_BACKUP_KEY, raw);
    }
    return true;
  } catch {
    return false;
  }
}

export class LocalFirstStorageAdapter {
  private activeBackend: ActiveStorageBackend = 'localstorage_fallback';
  private migrationState: MigrationState = 'not_started';
  private lastVerifiedAt: string | null = null;
  private legacyBackupPreserved = false;
  private memoryFallback: Record<string, AnatomyLearningProgress> = {};
  private inFlightWritesByScope = new Map<string, number>();
  private pendingMemoryClearScopes = new Set<string>();

  /**
   * Clears account-owned in-memory fallback state on sign-out or account switch (F-15).
   * - Never clears anonymous progress or another authenticated user's scope.
   * - If a write is currently in flight for userScopeId, defers clearing until that write settles.
   */
  clearMemoryScope(userScopeId: string): { cleared: boolean; deferred: boolean } {
    if (!userScopeId || userScopeId === ANONYMOUS_USER_SCOPE) {
      return { cleared: false, deferred: false };
    }
    const activeWrites = this.inFlightWritesByScope.get(userScopeId) ?? 0;
    if (activeWrites > 0) {
      this.pendingMemoryClearScopes.add(userScopeId);
      return { cleared: false, deferred: true };
    }
    const existed = Object.prototype.hasOwnProperty.call(this.memoryFallback, userScopeId);
    delete this.memoryFallback[userScopeId];
    this.pendingMemoryClearScopes.delete(userScopeId);
    return { cleared: existed, deferred: false };
  }

  hasMemoryScope(userScopeId: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.memoryFallback, userScopeId);
  }

  async initializeAndMigrate(
    userScopeId: string = ANONYMOUS_USER_SCOPE
  ): Promise<{ progress: AnatomyLearningProgress; diagnostics: StorageDiagnostics }> {
    const legacyProgress = loadLearningProgress();
    this.legacyBackupPreserved = preserveLegacyBackupSnapshot();

    if (!isIndexedDbAvailable()) {
      this.activeBackend =
        typeof window !== 'undefined' && window.localStorage
          ? 'localstorage_fallback'
          : 'memory_fallback';
      this.migrationState = 'fallback_legacy';
      return { progress: legacyProgress, diagnostics: this.getDiagnostics(userScopeId) };
    }

    try {
      const meta = await idbGet<StoredMetadataRecord>(
        IDB_STORES.PROGRESS_METADATA,
        `${MIGRATION_META_KEY}:${userScopeId}`
      );
      const existingIdb = await idbGet<StoredProgressRecord>(
        IDB_STORES.LEARNING_PROGRESS,
        userScopeId
      );

      // Idempotent path: already verified in IndexedDB
      if (meta?.value?.status === 'verified' && existingIdb?.progress) {
        const parsed = parseLearningProgressSafe(JSON.stringify(existingIdb.progress));
        this.activeBackend = 'indexeddb';
        this.migrationState = 'verified';
        this.lastVerifiedAt =
          typeof meta.value.verifiedAt === 'string' ? meta.value.verifiedAt : meta.updatedAt;
        return { progress: parsed, diagnostics: this.getDiagnostics(userScopeId) };
      }

      // Mark migration in_progress (recovers safely if previously interrupted)
      this.migrationState = 'in_progress';
      await idbPut<StoredMetadataRecord>(IDB_STORES.PROGRESS_METADATA, {
        key: `${MIGRATION_META_KEY}:${userScopeId}`,
        value: { status: 'in_progress', sourceKey: LEGACY_STORAGE_KEY },
        updatedAt: new Date().toISOString(),
      });

      const recordToStore: StoredProgressRecord = {
        userScopeId,
        schemaVersion: legacyProgress.version,
        updatedAt: new Date().toISOString(),
        progress: legacyProgress,
      };
      await idbPut<StoredProgressRecord>(IDB_STORES.LEARNING_PROGRESS, recordToStore);

      // Mirror structured assessment attempts into assessment_records object store (deduped by attemptId)
      const attempts: StoredAssessmentRecord[] = (
        legacyProgress.structuredAssessmentAttempts ?? []
      ).map((att) => ({ ...att, userScopeId }));
      if (attempts.length > 0) {
        await idbPutBatch<StoredAssessmentRecord>(IDB_STORES.ASSESSMENT_RECORDS, attempts);
      }

      // Mandatory read-back verification before marking migration verified
      const verifiedRead = await idbGet<StoredProgressRecord>(
        IDB_STORES.LEARNING_PROGRESS,
        userScopeId
      );
      if (!verifiedRead?.progress || !verifyProgressEquivalence(legacyProgress, verifiedRead.progress)) {
        throw new Error('IndexedDB migration verification failed equivalence check.');
      }

      const verifiedAt = new Date().toISOString();
      await idbPut<StoredMetadataRecord>(IDB_STORES.PROGRESS_METADATA, {
        key: `${MIGRATION_META_KEY}:${userScopeId}`,
        value: {
          status: 'verified',
          sourceKey: LEGACY_STORAGE_KEY,
          legacyKeyPreserved: true,
          verifiedAt,
        },
        updatedAt: verifiedAt,
      });

      this.activeBackend = 'indexeddb';
      this.migrationState = 'verified';
      this.lastVerifiedAt = verifiedAt;
      return { progress: verifiedRead.progress, diagnostics: this.getDiagnostics(userScopeId) };
    } catch {
      // Safe recovery: never delete legacy localStorage; continue using fallback
      this.activeBackend = 'localstorage_fallback';
      this.migrationState = 'failed_recovered_to_legacy';
      return { progress: legacyProgress, diagnostics: this.getDiagnostics(userScopeId) };
    }
  }

  async readProgress(userScopeId: string = ANONYMOUS_USER_SCOPE): Promise<AnatomyLearningProgress> {
    if (isIndexedDbAvailable()) {
      try {
        const rec = await idbGet<StoredProgressRecord>(IDB_STORES.LEARNING_PROGRESS, userScopeId);
        if (rec?.progress) {
          this.activeBackend = 'indexeddb';
          return parseLearningProgressSafe(JSON.stringify(rec.progress));
        }
        // Authenticated account scopes MUST NEVER fall back to anonymous localStorage!
        if (userScopeId !== ANONYMOUS_USER_SCOPE) {
          this.activeBackend = 'indexeddb';
          return this.memoryFallback[userScopeId] ?? createEmptyLearningProgress();
        }
      } catch {
        if (userScopeId !== ANONYMOUS_USER_SCOPE) {
          return this.memoryFallback[userScopeId] ?? createEmptyLearningProgress();
        }
      }
    }
    // Anonymous-only localStorage fallback
    if (userScopeId === ANONYMOUS_USER_SCOPE && typeof window !== 'undefined' && window.localStorage) {
      return loadLearningProgress();
    }
    return this.memoryFallback[userScopeId] ?? createEmptyLearningProgress();
  }

  async writeProgress(
    progress: AnatomyLearningProgress,
    userScopeId: string = ANONYMOUS_USER_SCOPE
  ): Promise<WriteProgressResult> {
    let localStorageError: string | undefined;
    // Preserve synchronous localStorage mirror ONLY for anonymous scope (never leak auth progress into anonymous key!)
    if (userScopeId === ANONYMOUS_USER_SCOPE) {
      try {
        saveLearningProgress(progress);
      } catch (err) {
        localStorageError = err instanceof Error ? err.message : 'localStorage write failed';
      }
    }
    this.memoryFallback[userScopeId] = progress;
    this.inFlightWritesByScope.set(
      userScopeId,
      (this.inFlightWritesByScope.get(userScopeId) ?? 0) + 1
    );

    const finalizeWriteScope = () => {
      const remaining = (this.inFlightWritesByScope.get(userScopeId) ?? 1) - 1;
      if (remaining <= 0) {
        this.inFlightWritesByScope.delete(userScopeId);
        if (this.pendingMemoryClearScopes.has(userScopeId)) {
          delete this.memoryFallback[userScopeId];
          this.pendingMemoryClearScopes.delete(userScopeId);
        }
      } else {
        this.inFlightWritesByScope.set(userScopeId, remaining);
      }
    };

    if (!isIndexedDbAvailable()) {
      this.activeBackend =
        userScopeId === ANONYMOUS_USER_SCOPE && !localStorageError
          ? 'localstorage_fallback'
          : 'memory_fallback';
      finalizeWriteScope();
      return {
        ok: userScopeId === ANONYMOUS_USER_SCOPE && !localStorageError,
        backend: this.activeBackend,
        error: localStorageError ?? 'IndexedDB is unavailable in this browser context.',
      };
    }

    try {
      const progressRecord: StoredProgressRecord = {
        userScopeId,
        schemaVersion: progress.version,
        updatedAt: new Date().toISOString(),
        progress,
      };
      const attempts: StoredAssessmentRecord[] = (progress.structuredAssessmentAttempts ?? []).map(
        (att) => ({ ...att, userScopeId })
      );
      await idbWriteProgressBundle(progressRecord, attempts);
      this.activeBackend = 'indexeddb';
      return { ok: true, backend: 'indexeddb' };
    } catch (err) {
      const errName = err instanceof Error ? err.name : '';
      const errMsg = err instanceof Error ? err.message : 'IndexedDB write failed';
      const quotaExceeded = errName === 'QuotaExceededError' || /quota/i.test(errMsg);
      this.activeBackend =
        userScopeId === ANONYMOUS_USER_SCOPE ? 'localstorage_fallback' : 'memory_fallback';
      return {
        ok: false,
        backend: this.activeBackend,
        error: errMsg,
        quotaExceeded,
      };
    } finally {
      finalizeWriteScope();
    }
  }

  getDiagnostics(userScopeId: string = ANONYMOUS_USER_SCOPE): StorageDiagnostics {
    return {
      activeBackend: this.activeBackend,
      indexedDbAvailable: isIndexedDbAvailable(),
      migrationState: this.migrationState,
      userScopeId,
      legacyBackupPreserved: this.legacyBackupPreserved,
      lastVerifiedAt: this.lastVerifiedAt,
    };
  }
}

export const storageAdapter = new LocalFirstStorageAdapter();
