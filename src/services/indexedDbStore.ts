import type { AnatomyLearningProgress } from '../utils/anatomyLearningProgress';
import type { StructuredAssessmentAttemptRecord } from '../types/anatomyAssessment';

export const IDB_DATABASE_NAME = 'virtual_anatomy_lab_db';
export const IDB_DATABASE_VERSION = 1;

export const IDB_STORES = {
  LEARNING_PROGRESS: 'learning_progress',
  PROGRESS_METADATA: 'progress_metadata',
  ASSESSMENT_RECORDS: 'assessment_records',
  SYNC_OUTBOX: 'sync_outbox',
} as const;

export interface StoredProgressRecord {
  userScopeId: string;
  schemaVersion: string;
  updatedAt: string;
  progress: AnatomyLearningProgress;
}

export interface StoredMetadataRecord {
  key: string;
  value: Record<string, unknown>;
  updatedAt: string;
}

export interface StoredAssessmentRecord extends StructuredAssessmentAttemptRecord {
  userScopeId: string;
  /** Preserves canonical attemptId if stored under a scope-prefixed key to avoid v1 cross-scope collision */
  originalAttemptId?: string;
}

/**
 * Compatible v1 ownership guard for `assessment_records` (which uses keyPath `attemptId`).
 * If another userScopeId already owns `att.attemptId`, stores the incoming record under a
 * deterministic scoped key `${att.userScopeId}::${att.attemptId}` with `originalAttemptId`
 * preserved, so neither account's record is ever overwritten without bumping IDB_DATABASE_VERSION.
 */
export function resolveScopedAssessmentRecordForPut(
  incoming: StoredAssessmentRecord,
  existingAtCanonicalKey: StoredAssessmentRecord | undefined
): StoredAssessmentRecord {
  const canonicalId = incoming.originalAttemptId ?? incoming.attemptId;
  if (
    existingAtCanonicalKey &&
    existingAtCanonicalKey.userScopeId &&
    existingAtCanonicalKey.userScopeId !== incoming.userScopeId
  ) {
    return {
      ...incoming,
      attemptId: `${incoming.userScopeId}::${canonicalId}`,
      originalAttemptId: canonicalId,
    };
  }
  return incoming;
}

export interface SyncOutboxRecord {
  outboxId: string;
  userScopeId: string;
  clientRecordId: string;
  entityType: 'learning_progress' | 'assessment_attempt';
  institutionId?: string | null;
  payload: unknown;
  schemaVersion: string;
  createdAt: string;
  updatedAt?: string;
  retryCount: number;
  nextRetryAt?: string | null;
  lastError?: string | null;
  failureKind?: 'transient' | 'auth_required' | 'conflict' | 'permanent' | null;
  status: 'pending' | 'needs_attention';
}

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined' && window.indexedDB !== null;
  } catch {
    return false;
  }
}

export function openAnatomyDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB is not available in this environment.'));
      return;
    }

    const request = window.indexedDB.open(IDB_DATABASE_NAME, IDB_DATABASE_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains(IDB_STORES.LEARNING_PROGRESS)) {
        db.createObjectStore(IDB_STORES.LEARNING_PROGRESS, { keyPath: 'userScopeId' });
      }
      if (!db.objectStoreNames.contains(IDB_STORES.PROGRESS_METADATA)) {
        db.createObjectStore(IDB_STORES.PROGRESS_METADATA, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(IDB_STORES.ASSESSMENT_RECORDS)) {
        const asmtStore = db.createObjectStore(IDB_STORES.ASSESSMENT_RECORDS, {
          keyPath: 'attemptId',
        });
        asmtStore.createIndex('by_userScopeId', 'userScopeId', { unique: false });
      }
      if (!db.objectStoreNames.contains(IDB_STORES.SYNC_OUTBOX)) {
        const outboxStore = db.createObjectStore(IDB_STORES.SYNC_OUTBOX, {
          keyPath: 'outboxId',
        });
        outboxStore.createIndex('by_status', 'status', { unique: false });
        outboxStore.createIndex('by_clientRecordId', 'clientRecordId', { unique: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB.'));
    request.onblocked = () => reject(new Error('IndexedDB open request was blocked.'));
  });
}

export async function idbGet<T>(storeName: string, key: IDBValidKey): Promise<T | null> {
  const db = await openAnatomyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
    req.onerror = () => reject(req.error ?? new Error(`IndexedDB get failed on ${storeName}`));
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

export async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openAnatomyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.put(value);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error(`IndexedDB put failed on ${storeName}`));
    };
  });
}

export async function idbPutBatch<T>(storeName: string, values: T[]): Promise<void> {
  if (values.length === 0) return;
  const db = await openAnatomyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    for (const v of values) {
      store.put(v);
    }
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error(`IndexedDB batch put failed on ${storeName}`));
    };
  });
}

/**
 * Atomically writes a user's progress snapshot and its structured assessment attempts
 * within a single IndexedDB readwrite transaction (no schema version bump required).
 */
export async function idbWriteProgressBundle(
  progressRecord: StoredProgressRecord,
  assessments: StoredAssessmentRecord[]
): Promise<void> {
  const db = await openAnatomyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      [IDB_STORES.LEARNING_PROGRESS, IDB_STORES.ASSESSMENT_RECORDS],
      'readwrite'
    );
    const progStore = tx.objectStore(IDB_STORES.LEARNING_PROGRESS);
    progStore.put(progressRecord);

    if (assessments.length > 0) {
      const asmtStore = tx.objectStore(IDB_STORES.ASSESSMENT_RECORDS);
      for (const att of assessments) {
        const canonicalId = att.originalAttemptId ?? att.attemptId;
        const getReq = asmtStore.get(canonicalId);
        getReq.onsuccess = () => {
          const existing = getReq.result as StoredAssessmentRecord | undefined;
          const recordToPut = resolveScopedAssessmentRecordForPut(att, existing);
          asmtStore.put(recordToPut);
        };
      }
    }

    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('IndexedDB transactional progress write failed.'));
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error ?? new Error('IndexedDB transactional progress write aborted.'));
    };
  });
}

export async function idbGetAssessmentsByScope(
  userScopeId: string
): Promise<StoredAssessmentRecord[]> {
  const db = await openAnatomyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORES.ASSESSMENT_RECORDS, 'readonly');
    const store = tx.objectStore(IDB_STORES.ASSESSMENT_RECORDS);
    const index = store.index('by_userScopeId');
    const req = index.getAll(userScopeId);
    req.onsuccess = () => {
      const raw = (req.result as StoredAssessmentRecord[] | undefined) ?? [];
      resolve(
        raw.map((rec) =>
          rec.originalAttemptId
            ? { ...rec, attemptId: rec.originalAttemptId }
            : rec
        )
      );
    };
    req.onerror = () =>
      reject(req.error ?? new Error('IndexedDB assessment query by userScopeId failed.'));
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

export async function idbPutOutboxRecord(record: SyncOutboxRecord): Promise<void> {
  await idbPut<SyncOutboxRecord>(IDB_STORES.SYNC_OUTBOX, record);
}

export async function idbGetOutboxRecord(outboxId: string): Promise<SyncOutboxRecord | null> {
  return idbGet<SyncOutboxRecord>(IDB_STORES.SYNC_OUTBOX, outboxId);
}

export async function idbGetOutboxForScope(userScopeId: string): Promise<SyncOutboxRecord[]> {
  const db = await openAnatomyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORES.SYNC_OUTBOX, 'readonly');
    const store = tx.objectStore(IDB_STORES.SYNC_OUTBOX);
    const req = store.getAll();
    req.onsuccess = () => {
      const all = (req.result as SyncOutboxRecord[] | undefined) ?? [];
      resolve(all.filter((r) => r.userScopeId === userScopeId));
    };
    req.onerror = () => reject(req.error ?? new Error('IndexedDB outbox read failed.'));
    tx.oncomplete = () => db.close();
    tx.onerror = () => db.close();
  });
}

export async function idbDeleteOutboxRecord(outboxId: string): Promise<void> {
  const db = await openAnatomyDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORES.SYNC_OUTBOX, 'readwrite');
    tx.objectStore(IDB_STORES.SYNC_OUTBOX).delete(outboxId);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('IndexedDB outbox delete failed.'));
    };
  });
}
