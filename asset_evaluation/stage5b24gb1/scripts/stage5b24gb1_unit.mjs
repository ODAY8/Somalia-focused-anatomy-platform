/**
 * Phase 5B-24G-B1 — Executable Runtime Unit Tests (Cases A through O)
 *
 * Compiles the REAL TypeScript modules via esbuild (bundled with Vite) and executes
 * all 15 deterministic test cases directly against the production functions.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..', '..');
const TMP_BUNDLE = path.join(__dirname, '_b1_runtime_bundle.mjs');

async function buildAndLoadModules() {
  const entryCode = `
    export * from './src/utils/anatomyLearningProgress.ts';
    export * from './src/utils/anatomyRevisionEngine.ts';
    export * from './src/services/progressBackup.ts';
    export * from './src/services/crossDeviceSyncService.ts';
  `;
  await esbuild.build({
    stdin: { contents: entryCode, resolveDir: ROOT, loader: 'ts' },
    bundle: true,
    format: 'esm',
    platform: 'node',
    outfile: TMP_BUNDLE,
    define: {
      'import.meta.env.VITE_SUPABASE_URL': '""',
      'import.meta.env.VITE_SUPABASE_ANON_KEY': '""',
    },
  });
  return import(`${pathToFileURL(TMP_BUNDLE).href}?t=${Date.now()}`);
}

function makeAttempt(id, completedAt, score = 80) {
  return {
    attemptId: id,
    assessmentId: 'asmt_thorax',
    assessmentType: 'practice_quiz',
    startedAt: completedAt,
    completedAt,
    totalQuestions: 5,
    correctCount: 4,
    incorrectCount: 1,
    unansweredCount: 0,
    accuracyPercent: score,
    timeSpentSeconds: 90,
    systemBreakdown: { cardiovascular: { total: 5, correct: 4, accuracyPercent: score } },
    conceptBreakdown: {},
    missedQuestionIds: [],
  };
}

function makeExam(id, completedAt) {
  return {
    examId: id,
    completedAt,
    requestedSize: 5,
    totalQuestions: 5,
    correctCount: 4,
    incorrectCount: 1,
    unansweredCount: 0,
    scorePercent: 80,
    timed: false,
    timeTakenSeconds: 120,
    missedSystems: ['cardiovascular'],
  };
}

async function run() {
  const mod = await buildAndLoadModules();
  const results = [];

  const runCase = async (id, name, fn) => {
    try {
      const evidence = await fn();
      results.push({ id, name, type: 'deterministic_unit_test', status: 'PASS', evidence });
    } catch (err) {
      results.push({
        id,
        name,
        type: 'deterministic_unit_test',
        status: 'FAIL',
        error: err instanceof Error ? err.message : String(err),
      });
      throw err;
    }
  };

  try {
    // A. Pull/reconcile before push
    await runCase('A', 'Pull/reconcile completes before push and pushes reconciled state', async () => {
      const callOrder = [];
      let pushedProgress = null;
      const baseLocal = {
        ...mod.createEmptyLearningProgress(),
        completedLessonIds: ['lesson_device_b'],
        lastUpdated: '2026-12-28T10:00:00.000Z',
      };
      const mergedReconciled = {
        ...baseLocal,
        completedLessonIds: ['lesson_device_b', 'lesson_device_a'],
        lastUpdated: '2026-12-28T12:00:00.000Z',
      };

      const res = await mod.synchronizeAccountCycle({
        activeUserId: 'user-a',
        institutionId: null,
        forceManual: false,
        getCurrentUserId: () => 'user-a',
        reconcileFn: async () => {
          callOrder.push('pull_reconcile');
          return { ok: true, status: 'reconciled', reconciledProgress: mergedReconciled, changed: true };
        },
        getOutboxSummaryFn: async () => ({ pendingCount: 1, needsAttentionCount: 0, totalCount: 1, nextRetryAt: null }),
        enqueueOutboxFn: async ({ progress }) => {
          callOrder.push('refresh_outbox_with_reconciled');
          pushedProgress = progress;
          return { enqueued: true, summary: { pendingCount: 1, needsAttentionCount: 0, totalCount: 1, nextRetryAt: null } };
        },
        processOutboxFn: async () => {
          callOrder.push('push_outbox');
          return { syncStatus: 'synced', processedCount: 1, acknowledgedCount: 1, remainingPendingCount: 0, needsAttentionCount: 0, authRequired: false, lastError: null };
        },
      });

      assert.equal(res.ok, true);
      assert.deepEqual(callOrder, ['pull_reconcile', 'refresh_outbox_with_reconciled', 'push_outbox']);
      assert.deepEqual(pushedProgress.completedLessonIds, ['lesson_device_b', 'lesson_device_a']);
      return { callOrder, pushedLessons: pushedProgress.completedLessonIds };
    });

    // B. Concurrent synchronization trigger protection (per-account single-flight lock)
    await runCase('B', 'Per-account single-flight lock prevents competing sync cycles while isolating distinct users', async () => {
      let userARuns = 0;
      let userBRuns = 0;

      const makeSlowCycle = (uid, counterFn) =>
        mod.synchronizeAccountCycle({
          activeUserId: uid,
          institutionId: null,
          reconcileFn: async () => {
            counterFn();
            await new Promise((r) => setTimeout(r, 60));
            return { ok: true, status: 'no_cloud_data', reconciledProgress: null, changed: false };
          },
          getOutboxSummaryFn: async () => ({ pendingCount: 0, needsAttentionCount: 0, totalCount: 0, nextRetryAt: null }),
        });

      const [r1, r2, rB] = await Promise.all([
        makeSlowCycle('user-lock-a', () => (userARuns += 1)),
        makeSlowCycle('user-lock-a', () => (userARuns += 1)),
        makeSlowCycle('user-lock-b', () => (userBRuns += 1)),
      ]);

      assert.equal(userARuns, 1, 'Same account must execute only 1 cycle concurrently');
      assert.equal(userBRuns, 1, 'Distinct account must not be blocked by user A');
      assert.equal(r1.joinedInFlightCycle, false);
      assert.equal(r2.joinedInFlightCycle, true);
      assert.equal(rB.joinedInFlightCycle, false);
      return { userARuns, userBRuns, r2Joined: r2.joinedInFlightCycle };
    });

    // C, D, E. Failed IndexedDB write, QuotaExceededError, Aborted local transaction + push skipped!
    const makeCloudBundle = () => ({
      ok: true,
      progress: {
        ...mod.createEmptyLearningProgress(),
        completedLessonIds: ['lesson_cloud_1'],
        lastUpdated: '2026-12-28T12:00:00.000Z',
      },
      assessmentAttempts: [],
    });

    await runCase('C', 'Generic storage error returns local_write_failed and skips push', async () => {
      let pushCalled = false;
      const localPrev = { ...mod.createEmptyLearningProgress(), completedLessonIds: ['lesson_local_only'] };
      const storage = {
        readProgress: async () => localPrev,
        writeProgress: async () => ({ ok: false, backend: 'memory_fallback', error: 'Generic IDB error' }),
      };
      const rec = await mod.reconcileAccountFromCloud({
        activeUserId: 'user-err',
        getSessionUserId: async () => ({ userId: 'user-err' }),
        fetchBundle: async () => makeCloudBundle(),
        storage,
      });
      assert.equal(rec.ok, false);
      assert.equal(rec.status, 'local_write_failed');
      assert.equal(rec.quotaExceeded, false);

      const cycle = await mod.synchronizeAccountCycle({
        activeUserId: 'user-err',
        institutionId: null,
        reconcileFn: async () => rec,
        processOutboxFn: async () => { pushCalled = true; throw new Error('Should not push!'); },
      });
      assert.equal(cycle.ok, false);
      assert.equal(cycle.pushSkippedDueToReconciliationFailure, true);
      assert.equal(pushCalled, false);
      return { status: rec.status, pushCalled };
    });

    await runCase('D', 'QuotaExceededError returns local_write_failed with quotaExceeded=true', async () => {
      const storage = {
        readProgress: async () => mod.createEmptyLearningProgress(),
        writeProgress: async () => ({ ok: false, backend: 'memory_fallback', quotaExceeded: true, error: 'QuotaExceededError' }),
      };
      const rec = await mod.reconcileAccountFromCloud({
        activeUserId: 'user-quota',
        getSessionUserId: async () => ({ userId: 'user-quota' }),
        fetchBundle: async () => makeCloudBundle(),
        storage,
      });
      assert.equal(rec.ok, false);
      assert.equal(rec.status, 'local_write_failed');
      assert.equal(rec.quotaExceeded, true);
      return { status: rec.status, quotaExceeded: rec.quotaExceeded };
    });

    await runCase('E', 'Aborted local transaction returns local_write_failed without reporting reconciled', async () => {
      const storage = {
        readProgress: async () => mod.createEmptyLearningProgress(),
        writeProgress: async () => ({ ok: false, backend: 'memory_fallback', error: 'IndexedDB transactional progress write aborted.' }),
      };
      const rec = await mod.reconcileAccountFromCloud({
        activeUserId: 'user-abort',
        getSessionUserId: async () => ({ userId: 'user-abort' }),
        fetchBundle: async () => makeCloudBundle(),
        storage,
      });
      assert.equal(rec.ok, false);
      assert.equal(rec.status, 'local_write_failed');
      assert.notEqual(rec.status, 'reconciled');
      return { status: rec.status, error: rec.error };
    });

    // F, G, H, I, J. Revision history ordering, deduplication, equal timestamp tie-breaking, interleaved replay, idempotency
    await runCase('F', 'Canonical reviewHistory ordering is newest-first across scheduleNextRevision and mergeRevisionRecord', async () => {
      let rec = mod.scheduleNextRevision(null, 'organs:heart', 'good', '2026-12-20T10:00:00.000Z');
      rec = mod.scheduleNextRevision(rec, 'organs:heart', 'good', '2026-12-22T10:00:00.000Z');
      assert.equal(rec.reviewHistory[0].reviewedAt, '2026-12-22T10:00:00.000Z');
      assert.equal(rec.reviewHistory[1].reviewedAt, '2026-12-20T10:00:00.000Z');

      const merged = mod.mergeRevisionRecord(rec, rec);
      assert.equal(merged.reviewHistory[0].reviewedAt, '2026-12-22T10:00:00.000Z');
      assert.equal(merged.reviewHistory[1].reviewedAt, '2026-12-20T10:00:00.000Z');
      return { order: merged.reviewHistory.map((h) => h.reviewedAt) };
    });

    await runCase('G', 'Revision history deduplicates identical events by eventId or content fallback', async () => {
      const a = mod.scheduleNextRevision(null, 'organs:heart', 'good', '2026-12-20T10:00:00.000Z');
      const b = structuredClone(a);
      const merged = mod.mergeRevisionRecord(a, b);
      assert.equal(merged.reviewHistory.length, 1);
      assert.equal(merged.reviewCount, 1);
      return { count: merged.reviewHistory.length };
    });

    await runCase('H', 'Equal timestamp events resolve deterministically and commutatively (merge(A,B) === merge(B,A))', async () => {
      const ts = '2026-12-21T10:00:00.000Z';
      const recA = mod.scheduleNextRevision(null, 'organs:heart', 'again', ts);
      const recB = mod.scheduleNextRevision(null, 'organs:heart', 'good', ts);
      const ab = mod.mergeRevisionRecord(recA, recB);
      const ba = mod.mergeRevisionRecord(recB, recA);
      assert.deepEqual(ab, ba, 'Merge must be strictly commutative on equal timestamps');
      assert.equal(ab.reviewHistory.length, 2);
      return { commutative: true, ratingsNewestFirst: ab.reviewHistory.map((h) => h.rating) };
    });

    await runCase('I', 'Interleaved offline revision sessions replay deterministically via scheduleNextRevision()', async () => {
      // Base: 1st review on Dec 20 (good -> 1d)
      const base = mod.scheduleNextRevision(null, 'organs:heart', 'good', '2026-12-20T09:00:00.000Z');
      // Device A offline: Dec 21 good (consecutive=2, interval=3d)
      const devA = mod.scheduleNextRevision(base, 'organs:heart', 'good', '2026-12-21T09:00:00.000Z');
      // Device B offline: Dec 22 good (on B alone consecutive=2, interval=3d — but combined should be consecutive=3, interval=7d!)
      const devB = mod.scheduleNextRevision(base, 'organs:heart', 'good', '2026-12-22T09:00:00.000Z');

      const mergedAB = mod.mergeRevisionRecord(devA, devB);
      const mergedBA = mod.mergeRevisionRecord(devB, devA);
      assert.deepEqual(mergedAB, mergedBA);
      assert.equal(mergedAB.reviewHistory.length, 3);
      assert.equal(mergedAB.consecutiveCorrectCount, 3);
      assert.equal(mergedAB.currentIntervalDays, 7);
      assert.equal(mergedAB.firstStudiedAt, '2026-12-20T09:00:00.000Z');
      return {
        reviewHistoryCount: mergedAB.reviewHistory.length,
        consecutiveCorrectCount: mergedAB.consecutiveCorrectCount,
        currentIntervalDays: mergedAB.currentIntervalDays,
      };
    });

    await runCase('J', 'Repeated reconciliation is strictly idempotent', async () => {
      const local = {
        ...mod.createEmptyLearningProgress(),
        completedLessonIds: ['l1'],
        lastUpdated: '2026-12-28T10:00:00.000Z',
      };
      const cloud = {
        ...mod.createEmptyLearningProgress(),
        completedLessonIds: ['l2'],
        lastUpdated: '2026-12-28T11:00:00.000Z',
      };
      const once = mod.reconcileLearningProgress(local, cloud, []);
      const twice = mod.reconcileLearningProgress(once, cloud, []);
      assert.deepEqual(once, twice);
      assert.equal(mod.hasProgressChanged(once, twice), false);
      return { idempotent: true };
    });

    // K & L. Backup import & anonymous migration revision history preservation (A, C + B, D -> 4 events, repeat -> 4 events)
    await runCase('K', 'Backup import preserves all 4 interleaved review events (A,C + B,D) with zero duplicates on repeat', async () => {
      let localRev = mod.scheduleNextRevision(null, 'organs:heart', 'good', '2026-12-20T10:00:00.000Z'); // A
      localRev = mod.scheduleNextRevision(localRev, 'organs:heart', 'good', '2026-12-22T10:00:00.000Z'); // C
      let backupRev = mod.scheduleNextRevision(null, 'organs:heart', 'difficult', '2026-12-21T10:00:00.000Z'); // B
      backupRev = mod.scheduleNextRevision(backupRev, 'organs:heart', 'easy', '2026-12-23T10:00:00.000Z'); // D

      const localProg = { ...mod.createEmptyLearningProgress(), revisionRecords: { 'organs:heart': localRev } };
      const backupProg = { ...mod.createEmptyLearningProgress(), revisionRecords: { 'organs:heart': backupRev } };

      const merged1 = mod.mergeProgressBackup(localProg, backupProg);
      assert.equal(merged1.revisionRecords['organs:heart'].reviewHistory.length, 4);
      const merged2 = mod.mergeProgressBackup(merged1, backupProg);
      assert.equal(merged2.revisionRecords['organs:heart'].reviewHistory.length, 4);
      return {
        afterFirstImport: merged1.revisionRecords['organs:heart'].reviewHistory.length,
        afterSecondImport: merged2.revisionRecords['organs:heart'].reviewHistory.length,
      };
    });

    await runCase('L', 'Anonymous-to-account migration path preserves both review histories via mergeProgressBackup', async () => {
      const acctRev = mod.scheduleNextRevision(null, 'organs:lungs', 'good', '2026-12-20T08:00:00.000Z');
      const anonRev = mod.scheduleNextRevision(null, 'organs:lungs', 'easy', '2026-12-21T08:00:00.000Z');
      const acctProg = { ...mod.createEmptyLearningProgress(), revisionRecords: { 'organs:lungs': acctRev } };
      const anonProg = { ...mod.createEmptyLearningProgress(), revisionRecords: { 'organs:lungs': anonRev } };
      const merged = mod.mergeProgressBackup(acctProg, anonProg);
      assert.equal(merged.revisionRecords['organs:lungs'].reviewHistory.length, 2);
      assert.equal(merged.revisionRecords['organs:lungs'].firstStudiedAt, '2026-12-20T08:00:00.000Z');
      return { survivingEvents: merged.revisionRecords['organs:lungs'].reviewHistory.length };
    });

    // M. More than 30 revision events
    await runCase('M', 'Preserves >30 revision events losslessly in newest-first order', async () => {
      let rec = null;
      for (let i = 1; i <= 35; i++) {
        const day = String(i).padStart(2, '0');
        const ts = i <= 31 ? `2026-10-${day}T10:00:00.000Z` : `2026-11-0${i - 31}T10:00:00.000Z`;
        rec = mod.scheduleNextRevision(rec, 'organs:heart', 'good', ts);
      }
      assert.equal(rec.reviewHistory.length, 35);
      assert.equal(rec.reviewHistory[0].reviewedAt, '2026-11-04T10:00:00.000Z');
      const merged = mod.mergeRevisionRecord(rec, rec);
      assert.equal(merged.reviewHistory.length, 35);
      assert.equal(merged.reviewHistory[0].reviewedAt, '2026-11-04T10:00:00.000Z');
      return { retainedEvents: merged.reviewHistory.length, newest: merged.reviewHistory[0].reviewedAt };
    });

    // N. More than 50 structured assessment attempts
    await runCase('N', 'Preserves >50 structured assessment attempts without truncation across merge & reconcile', async () => {
      const localAttempts = Array.from({ length: 35 }, (_, i) =>
        makeAttempt(`att_local_${i + 1}`, `2026-11-${String((i % 28) + 1).padStart(2, '0')}T10:00:00.000Z`)
      );
      const cloudAttempts = Array.from({ length: 30 }, (_, i) =>
        makeAttempt(`att_cloud_${i + 1}`, `2026-12-${String((i % 28) + 1).padStart(2, '0')}T10:00:00.000Z`)
      );
      const local = { ...mod.createEmptyLearningProgress(), structuredAssessmentAttempts: localAttempts };
      const cloud = { ...mod.createEmptyLearningProgress(), structuredAssessmentAttempts: cloudAttempts };
      const merged = mod.reconcileLearningProgress(local, cloud, cloudAttempts);
      assert.equal(merged.structuredAssessmentAttempts.length, 65);
      return { retainedAttempts: merged.structuredAssessmentAttempts.length };
    });

    // O. More than 25 exam history entries
    await runCase('O', 'Preserves >25 exam history entries sorted chronologically newest-first', async () => {
      const localExams = Array.from({ length: 18 }, (_, i) =>
        makeExam(`exam_local_${i + 1}`, `2026-11-${String(i + 1).padStart(2, '0')}T10:00:00.000Z`)
      );
      const cloudExams = Array.from({ length: 15 }, (_, i) =>
        makeExam(`exam_cloud_${i + 1}`, `2026-12-${String(i + 1).padStart(2, '0')}T10:00:00.000Z`)
      );
      const local = { ...mod.createEmptyLearningProgress(), examHistory: localExams };
      const cloud = { ...mod.createEmptyLearningProgress(), examHistory: cloudExams };
      const merged = mod.reconcileLearningProgress(local, cloud, []);
      assert.equal(merged.examHistory.length, 33);
      assert.equal(merged.examHistory[0].examId, 'exam_cloud_15');
      return { retainedExams: merged.examHistory.length, newestExamId: merged.examHistory[0].examId };
    });

    console.log(JSON.stringify({ totalUnitCases: results.length, passed: results.length, results }, null, 2));
  } finally {
    fs.rmSync(TMP_BUNDLE, { force: true });
  }
}

run().catch((err) => {
  console.error('UNIT SUITE FAILED:', err);
  process.exit(1);
});
