/**
 * Phase 5B-24G-B3 — Executable Runtime Unit Tests (F-07, F-13, F-14, F-15, F-16)
 *
 * Compiles the REAL TypeScript modules via esbuild and executes all 14 required
 * B3 deterministic test cases directly against the production functions.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..', '..');
const TMP_BUNDLE = path.join(__dirname, '_b3_runtime_bundle.mjs');

async function buildAndLoadModules() {
  const entryCode = `
    export * from './src/utils/anatomyLearningProgress.ts';
    export * from './src/services/progressBackup.ts';
    export * from './src/services/backgroundSyncService.ts';
    export * from './src/services/storageAdapter.ts';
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

function makeExam(examId, completedAt, missedSystems) {
  return {
    examId,
    completedAt,
    requestedSize: 5,
    totalQuestions: 5,
    correctCount: 4,
    incorrectCount: 1,
    unansweredCount: 0,
    scorePercent: 80,
    timed: false,
    timeTakenSeconds: 90,
    missedSystems,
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
    // 1. Different missed counts on Device A and Device B
    await runCase('B3-U1', 'F-07: Independent offline exams on Device A & Device B accumulate missedCountBySystem accurately', async () => {
      const devA = {
        ...mod.createEmptyLearningProgress(),
        examHistory: [makeExam('ex_a1', '2026-12-21T10:00:00.000Z', ['cardiovascular', 'respiratory'])],
        missedCountBySystem: { cardiovascular: 1, respiratory: 1 },
      };
      const devB = {
        ...mod.createEmptyLearningProgress(),
        examHistory: [makeExam('ex_b1', '2026-12-22T10:00:00.000Z', ['cardiovascular', 'nervous'])],
        missedCountBySystem: { cardiovascular: 1, nervous: 1 },
      };
      const merged = mod.reconcileLearningProgress(devA, devB, []);
      assert.deepEqual(merged.missedCountBySystem, { cardiovascular: 2, respiratory: 1, nervous: 1 });
      return { missedCountBySystem: merged.missedCountBySystem };
    });

    // 2. Repeated missed-count reconciliation is strictly idempotent (zero double-counting)
    await runCase('B3-U2', 'F-07: Repeated missed-count reconciliation is strictly idempotent', async () => {
      const devA = {
        ...mod.createEmptyLearningProgress(),
        examHistory: [makeExam('ex_shared', '2026-12-21T10:00:00.000Z', ['cardiovascular'])],
        missedCountBySystem: { cardiovascular: 1 },
        lastUpdated: '2026-12-21T10:00:00.000Z',
      };
      const once = mod.reconcileLearningProgress(devA, devA, []);
      const twice = mod.reconcileLearningProgress(once, devA, []);
      assert.deepEqual(once.missedCountBySystem, { cardiovascular: 1 });
      assert.deepEqual(twice.missedCountBySystem, { cardiovascular: 1 });
      assert.deepEqual(once, twice);
      return { afterOnce: once.missedCountBySystem, afterTwice: twice.missedCountBySystem };
    });

    // 3. Newer cloud lastVisited* timestamp wins
    await runCase('B3-U3', 'F-07: Newer cloud lastVisitedLesson, lastVisitedSimulationId & lastVisitedCaseId win over older local', async () => {
      const local = {
        ...mod.createEmptyLearningProgress(),
        lastVisitedLesson: { pathwayId: 'p1', courseId: 'c1', moduleId: 'm1', lessonId: 'les_old', visitedAt: '2026-12-20T10:00:00.000Z' },
        lastVisitedSimulationId: 'sim_old',
        simulationProgressById: { sim_old: { simulationId: 'sim_old', anatomicalSystem: 'cardiovascular', startedAt: '2026-12-20T09:00:00.000Z', exploredStepIds: [], lastVisitedAt: '2026-12-20T10:00:00.000Z' } },
        lastVisitedCaseId: 'case_old',
        caseProgressById: { case_old: { caseId: 'case_old', anatomicalSystem: 'cardiovascular', startedAt: '2026-12-20T09:00:00.000Z', completedSectionIds: [], answeredQuestionIds: [], correctQuestionIds: [], completed: false, lastVisitedAt: '2026-12-20T10:00:00.000Z' } },
        lastUpdated: '2026-12-20T10:00:00.000Z',
      };
      const cloud = {
        ...mod.createEmptyLearningProgress(),
        lastVisitedLesson: { pathwayId: 'p2', courseId: 'c2', moduleId: 'm2', lessonId: 'les_new', visitedAt: '2026-12-22T15:00:00.000Z' },
        lastVisitedSimulationId: 'sim_new',
        simulationProgressById: { sim_new: { simulationId: 'sim_new', anatomicalSystem: 'respiratory', startedAt: '2026-12-22T14:00:00.000Z', exploredStepIds: [], lastVisitedAt: '2026-12-22T15:00:00.000Z' } },
        lastVisitedCaseId: 'case_new',
        caseProgressById: { case_new: { caseId: 'case_new', anatomicalSystem: 'respiratory', startedAt: '2026-12-22T14:00:00.000Z', completedSectionIds: [], answeredQuestionIds: [], correctQuestionIds: [], completed: false, lastVisitedAt: '2026-12-22T15:00:00.000Z' } },
        lastUpdated: '2026-12-22T15:00:00.000Z',
      };
      const merged = mod.reconcileLearningProgress(local, cloud, []);
      assert.equal(merged.lastVisitedLesson.lessonId, 'les_new');
      assert.equal(merged.lastVisitedSimulationId, 'sim_new');
      assert.equal(merged.lastVisitedCaseId, 'case_new');
      return { lesson: merged.lastVisitedLesson.lessonId, sim: merged.lastVisitedSimulationId, case: merged.lastVisitedCaseId };
    });

    // 4. Newer local lastVisited* timestamp wins
    await runCase('B3-U4', 'F-07: Newer local lastVisited* timestamps are preserved over older cloud values', async () => {
      const local = {
        ...mod.createEmptyLearningProgress(),
        lastVisitedLesson: { pathwayId: 'p1', courseId: 'c1', moduleId: 'm1', lessonId: 'les_local_newer', visitedAt: '2026-12-25T10:00:00.000Z' },
        lastVisitedSimulationId: 'sim_local_newer',
        lastVisitedCaseId: 'case_local_newer',
        lastUpdated: '2026-12-25T10:00:00.000Z',
      };
      const cloud = {
        ...mod.createEmptyLearningProgress(),
        lastVisitedLesson: { pathwayId: 'p2', courseId: 'c2', moduleId: 'm2', lessonId: 'les_cloud_older', visitedAt: '2026-12-20T10:00:00.000Z' },
        lastVisitedSimulationId: 'sim_cloud_older',
        lastVisitedCaseId: 'case_cloud_older',
        lastUpdated: '2026-12-20T10:00:00.000Z',
      };
      const merged = mod.reconcileLearningProgress(local, cloud, []);
      assert.equal(merged.lastVisitedLesson.lessonId, 'les_local_newer');
      assert.equal(merged.lastVisitedSimulationId, 'sim_local_newer');
      assert.equal(merged.lastVisitedCaseId, 'case_local_newer');
      return { lesson: merged.lastVisitedLesson.lessonId };
    });

    // 5. Missing and invalid timestamps handled safely + commutative tie-break
    await runCase('B3-U5', 'F-07: Missing and invalid timestamps fall back safely with commutative tie-breaking', async () => {
      assert.equal(mod.pickLatestVisit(null, null, 'sim_b', '2026-12-20T00:00:00.000Z', (s) => s), 'sim_b');
      assert.equal(mod.pickLatestVisit('sim_a', 'not-a-date', 'sim_b', '2026-12-20T00:00:00.000Z', (s) => s), 'sim_b');
      const ab = mod.pickLatestVisit('sim_a', '2026-12-20T00:00:00.000Z', 'sim_b', '2026-12-20T00:00:00.000Z', (s) => s);
      const ba = mod.pickLatestVisit('sim_b', '2026-12-20T00:00:00.000Z', 'sim_a', '2026-12-20T00:00:00.000Z', (s) => s);
      assert.equal(ab, ba);
      return { tieBreakWinner: ab };
    });

    // 6. Empty progress schema version consistency
    await runCase('B3-U6', 'F-13: createEmptyLearningProgress() uses CURRENT_PROGRESS_SCHEMA_VERSION (1.7.0-stage5b20)', async () => {
      const empty = mod.createEmptyLearningProgress();
      const parsed = mod.parseLearningProgressSafe(JSON.stringify(empty));
      assert.equal(empty.version, '1.7.0-stage5b20');
      assert.equal(parsed.version, '1.7.0-stage5b20');
      assert.equal(empty.version, mod.CURRENT_PROGRESS_SCHEMA_VERSION);
      return { emptyVersion: empty.version, parsedVersion: parsed.version };
    });

    // 7. Legacy backup compatibility
    await runCase('B3-U7', 'F-13: Legacy v1.0 / 1.3.0-stage5b14 backup imports cleanly and upgrades to 1.7.0-stage5b20', async () => {
      const legacyBackup = JSON.stringify({
        backupFormat: mod.BACKUP_FORMAT_ID,
        backupVersion: '1.0.0',
        exportedAt: '2026-06-01T00:00:00.000Z',
        progressSchemaVersion: '1.3.0-stage5b14',
        containsSecrets: false,
        progress: {
          version: '1.3.0-stage5b14',
          exploredConceptIds: ['organs:heart'],
          completedLessonIds: ['les_legacy_1'],
        },
      });
      const preview = mod.parseAndPreviewBackup(legacyBackup, mod.createEmptyLearningProgress());
      assert.equal(preview.valid, true);
      assert.equal(preview.schemaVersion, '1.7.0-stage5b20');
      assert.deepEqual(preview.importedProgress.completedLessonIds, ['les_legacy_1']);
      return { valid: preview.valid, upgradedVersion: preview.schemaVersion };
    });

    // 8. HTTP 409 recoverable conflict triggers bounded single-pass pull-reconcile retry
    await runCase('B3-U8', 'F-14: HTTP 409 recoverable conflict triggers single bounded pull-reconcile retry and succeeds', async () => {
      assert.equal(mod.classifySyncError('Conflict', 409), 'conflict');
      assert.equal(mod.isRecoverableConflict('learning_progress', 'Conflict'), true);

      let reconcileCalls = 0;
      let pushCalls = 0;
      const cycle = await mod.synchronizeAccountCycle({
        activeUserId: 'user-409',
        institutionId: null,
        forceManual: true,
        getCurrentUserId: () => 'user-409',
        reconcileFn: async () => {
          reconcileCalls += 1;
          return { ok: true, status: 'reconciled', reconciledProgress: mod.createEmptyLearningProgress(), changed: true };
        },
        getOutboxSummaryFn: async () => ({ pendingCount: 1, needsAttentionCount: 0, totalCount: 1, nextRetryAt: null }),
        enqueueOutboxFn: async () => ({ enqueued: true, summary: { pendingCount: 1, needsAttentionCount: 0, totalCount: 1, nextRetryAt: null } }),
        processOutboxFn: async () => {
          pushCalls += 1;
          if (pushCalls === 1) {
            return {
              syncStatus: 'sync_failed',
              processedCount: 1,
              acknowledgedCount: 0,
              remainingPendingCount: 1,
              needsAttentionCount: 0,
              authRequired: false,
              conflictDetected: true,
              recoverableConflictDetected: true,
              lastError: 'HTTP 409 Conflict',
            };
          }
          return {
            syncStatus: 'synced',
            processedCount: 1,
            acknowledgedCount: 1,
            remainingPendingCount: 0,
            needsAttentionCount: 0,
            authRequired: false,
            conflictDetected: false,
            recoverableConflictDetected: false,
            lastError: null,
          };
        },
      });
      assert.equal(cycle.ok, true);
      assert.equal(cycle.conflictRecoveryAttempted, true);
      assert.equal(reconcileCalls, 2);
      assert.equal(pushCalls, 2);
      return { reconcileCalls, pushCalls, syncStatus: cycle.syncStatus };
    });

    // 9. HTTP 409 non-recoverable conflict does NOT loop infinitely
    await runCase('B3-U9', 'F-14: HTTP 409 non-recoverable conflict stops cleanly with needs_attention (zero infinite loop)', async () => {
      assert.equal(mod.isRecoverableConflict('assessment_attempt', 'duplicate key conflict'), false);
      assert.equal(mod.isRecoverableConflict('learning_progress', 'violates foreign key constraint'), false);

      let pushCalls = 0;
      const cycle = await mod.synchronizeAccountCycle({
        activeUserId: 'user-409-nonrec',
        institutionId: null,
        forceManual: true,
        getCurrentUserId: () => 'user-409-nonrec',
        reconcileFn: async () => ({ ok: true, status: 'no_cloud_data', reconciledProgress: null, changed: false }),
        getOutboxSummaryFn: async () => ({ pendingCount: 1, needsAttentionCount: 0, totalCount: 1, nextRetryAt: null }),
        enqueueOutboxFn: async () => ({ enqueued: true, summary: { pendingCount: 1, needsAttentionCount: 0, totalCount: 1, nextRetryAt: null } }),
        storage: { readProgress: async () => mod.createEmptyLearningProgress(), writeProgress: async () => ({ ok: true, backend: 'memory_fallback' }) },
        processOutboxFn: async () => {
          pushCalls += 1;
          return {
            syncStatus: 'sync_failed',
            processedCount: 1,
            acknowledgedCount: 0,
            remainingPendingCount: 0,
            needsAttentionCount: 1,
            authRequired: false,
            conflictDetected: true,
            recoverableConflictDetected: false,
            lastError: 'Non-recoverable 409 conflict',
          };
        },
      });
      assert.equal(cycle.ok, false);
      assert.equal(cycle.conflictRecoveryAttempted, false);
      assert.equal(pushCalls, 1);
      return { pushCalls, conflictRecoveryAttempted: cycle.conflictRecoveryAttempted };
    });

    // 10 & 11. F-15 Memory fallback sign-out hygiene (Account A cleared, Account B & anonymous preserved, in-flight write deferred)
    await runCase('B3-U10', 'F-15: clearMemoryScope clears Account A while preserving Account B & anonymous and deferring in-flight writes', async () => {
      const adapter = new mod.LocalFirstStorageAdapter();
      await adapter.writeProgress({ ...mod.createEmptyLearningProgress(), completedLessonIds: ['anon_l'] }, 'anonymous');
      await adapter.writeProgress({ ...mod.createEmptyLearningProgress(), completedLessonIds: ['a_l'] }, 'user:stu-a');
      await adapter.writeProgress({ ...mod.createEmptyLearningProgress(), completedLessonIds: ['b_l'] }, 'user:stu-b');

      // Anonymous must NEVER be cleared
      const anonRes = adapter.clearMemoryScope('anonymous');
      assert.equal(anonRes.cleared, false);
      assert.equal(adapter.hasMemoryScope('anonymous'), true);

      // Clear Account A -> Account B & anonymous survive!
      const clearA = adapter.clearMemoryScope('user:stu-a');
      assert.equal(clearA.cleared, true);
      assert.equal(adapter.hasMemoryScope('user:stu-a'), false);
      assert.equal(adapter.hasMemoryScope('user:stu-b'), true);
      assert.equal(adapter.hasMemoryScope('anonymous'), true);

      // Simulate in-flight write deferral
      adapter.inFlightWritesByScope.set('user:stu-b', 1);
      const deferredB = adapter.clearMemoryScope('user:stu-b');
      assert.equal(deferredB.deferred, true);
      assert.equal(adapter.hasMemoryScope('user:stu-b'), true, 'Must not clear while write is active');
      adapter.inFlightWritesByScope.delete('user:stu-b');
      // Next write completes & flushes pending clear
      await adapter.writeProgress(mod.createEmptyLearningProgress(), 'user:stu-b');
      assert.equal(adapter.hasMemoryScope('user:stu-b'), false, 'Cleared immediately after in-flight write settled');

      return { anonPreserved: true, accountACleared: true, deferredClearSettled: true };
    });

    // 12, 13, 14. F-16 Knowledge-check independent offline retries, duplicate sync & repeated backup import
    await runCase('B3-U11', 'F-16: Two independent offline knowledge-check attempts merge to 2; duplicate sync & repeat import stay 2 (zero double-counting)', async () => {
      const devA = {
        ...mod.createEmptyLearningProgress(),
        attemptsByQuestionId: {
          q_heart_1: {
            attempts: 1,
            correctCount: 0,
            lastCorrect: false,
            lastAnsweredAt: '2026-12-21T10:00:00.000Z',
            attemptEvents: [{ answeredAt: '2026-12-21T10:00:00.000Z', correct: false }],
          },
        },
        lastUpdated: '2026-12-21T10:00:00.000Z',
      };
      const devB = {
        ...mod.createEmptyLearningProgress(),
        attemptsByQuestionId: {
          q_heart_1: {
            attempts: 1,
            correctCount: 1,
            lastCorrect: true,
            lastAnsweredAt: '2026-12-21T10:05:00.000Z',
            attemptEvents: [{ answeredAt: '2026-12-21T10:05:00.000Z', correct: true }],
          },
        },
        lastUpdated: '2026-12-21T10:05:00.000Z',
      };

      const merged = mod.reconcileLearningProgress(devA, devB, []);
      assert.equal(merged.attemptsByQuestionId.q_heart_1.attempts, 2);
      assert.equal(merged.attemptsByQuestionId.q_heart_1.correctCount, 1);
      assert.equal(merged.attemptsByQuestionId.q_heart_1.lastCorrect, true);

      // Duplicate reconciliation stays 2 (idempotent)
      const mergedAgain = mod.reconcileLearningProgress(merged, devB, []);
      assert.equal(mergedAgain.attemptsByQuestionId.q_heart_1.attempts, 2);

      // Repeated backup import stays 2 (idempotent)
      const imported1 = mod.mergeProgressBackup(mergedAgain, devA);
      const imported2 = mod.mergeProgressBackup(imported1, devB);
      assert.equal(imported2.attemptsByQuestionId.q_heart_1.attempts, 2);
      assert.equal(imported2.attemptsByQuestionId.q_heart_1.correctCount, 1);

      return {
        attemptsAfterMerge: merged.attemptsByQuestionId.q_heart_1.attempts,
        attemptsAfterRepeatImport: imported2.attemptsByQuestionId.q_heart_1.attempts,
      };
    });

    console.log(JSON.stringify({ totalUnitCases: results.length, passed: results.length, results }, null, 2));
  } finally {
    fs.rmSync(TMP_BUNDLE, { force: true });
  }
}

run().catch((err) => {
  console.error('5B-24G-B3 UNIT SUITE FAILED:', err);
  process.exit(1);
});
