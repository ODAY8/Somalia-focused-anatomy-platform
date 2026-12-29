import type { AnatomyExplanationRecord } from '../types/anatomyExplanation';
import type { AnatomyCurriculumDatabase } from '../types/anatomyCurriculum';
import type {
  AnatomyRevisionRecord,
  RecallDifficulty,
  RecallRating,
  RevisionDashboardSummary,
  RevisionHistoryEntry,
  RevisionRecommendation,
  RevisionScheduleConfig,
  RevisionStatus,
} from '../types/anatomyRevision';
import type { AnatomyLearningProgress } from './anatomyLearningProgress';

export const DEFAULT_REVISION_CONFIG: RevisionScheduleConfig = {
  goodIntervalsDays: [1, 3, 7, 14, 30],
  resetIntervalDays: 1,
  masteredIntervalDays: 30,
  masteredMinCorrectCount: 5,
};

const MS_PER_DAY = 86_400_000;

/**
 * Normalize any ISO date/timestamp to UTC midnight (00:00:00.000Z) so
 * local timezones and DST shifts never skew day-interval calculations.
 */
export function toUtcDayStartMs(isoOrDate: string | Date): number {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  if (Number.isNaN(d.getTime())) {
    const fallback = new Date();
    return Date.UTC(fallback.getUTCFullYear(), fallback.getUTCMonth(), fallback.getUTCDate());
  }
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function addUtcDaysIso(isoOrDate: string | Date, days: number): string {
  const baseMs = toUtcDayStartMs(isoOrDate);
  return new Date(baseMs + days * MS_PER_DAY).toISOString();
}

export function diffUtcDays(earlierIso: string, laterIso: string): number {
  return Math.floor((toUtcDayStartMs(laterIso) - toUtcDayStartMs(earlierIso)) / MS_PER_DAY);
}

export function createInitialRevisionRecord(
  canonicalConceptId: string,
  nowIso: string = new Date().toISOString()
): AnatomyRevisionRecord {
  return {
    canonicalConceptId,
    firstStudiedAt: nowIso,
    lastReviewedAt: null,
    nextReviewAt: addUtcDaysIso(nowIso, 0),
    reviewCount: 0,
    correctRecallCount: 0,
    incorrectRecallCount: 0,
    consecutiveCorrectCount: 0,
    currentIntervalDays: 0,
    recallDifficulty: 'normal',
    revisionStatus: 'new',
    reviewHistory: [],
  };
}

/**
 * Deterministic spaced-repetition scheduler.
 *
 * - "again": resets interval to 1 day, marks learning/hard, records incorrect recall.
 * - "difficult": advances cautiously (~60% of next Good interval, min 1 day), marks hard.
 * - "good": follows deterministic interval ladder [1, 3, 7, 14, 30] days.
 * - "easy": advances one step ahead of "good" (capped at ladder max), marks easy.
 */
export function scheduleNextRevision(
  existing: AnatomyRevisionRecord | null,
  canonicalConceptId: string,
  rating: RecallRating,
  nowIso: string = new Date().toISOString(),
  config: RevisionScheduleConfig = DEFAULT_REVISION_CONFIG
): AnatomyRevisionRecord {
  const base = existing ?? createInitialRevisionRecord(canonicalConceptId, nowIso);
  const ladder = config.goodIntervalsDays;
  const maxInterval = ladder[ladder.length - 1];

  let nextIntervalDays: number;
  let nextConsecutive: number;
  let nextCorrect = base.correctRecallCount;
  let nextIncorrect = base.incorrectRecallCount;
  let nextDifficulty: RecallDifficulty = base.recallDifficulty;
  let nextStatus: RevisionStatus;

  if (rating === 'again') {
    nextIntervalDays = config.resetIntervalDays;
    nextConsecutive = 0;
    nextIncorrect += 1;
    nextDifficulty = 'hard';
    nextStatus = 'learning';
  } else {
    nextConsecutive = base.consecutiveCorrectCount + 1;
    nextCorrect += 1;

    const goodStepIdx = Math.min(nextConsecutive - 1, ladder.length - 1);
    const goodInterval = ladder[goodStepIdx];

    if (rating === 'difficult') {
      nextIntervalDays = Math.max(1, Math.round(goodInterval * 0.6));
      nextDifficulty = 'hard';
      nextStatus = nextConsecutive <= 1 ? 'learning' : 'reviewing';
    } else if (rating === 'good') {
      nextIntervalDays = goodInterval;
      nextDifficulty = 'normal';
      nextStatus =
        nextIntervalDays >= config.masteredIntervalDays &&
        nextCorrect >= config.masteredMinCorrectCount
          ? 'mastered'
          : nextConsecutive <= 1
          ? 'learning'
          : 'reviewing';
    } else {
      // easy: advance one step ahead on the deterministic ladder
      const easyStepIdx = Math.min(goodStepIdx + 1, ladder.length - 1);
      nextIntervalDays = Math.min(maxInterval, ladder[easyStepIdx]);
      nextDifficulty = 'easy';
      nextStatus =
        nextIntervalDays >= config.masteredIntervalDays &&
        nextCorrect >= config.masteredMinCorrectCount
          ? 'mastered'
          : 'reviewing';
    }
  }

  const nextReviewAt = addUtcDaysIso(nowIso, nextIntervalDays);
  const historyEntry = {
    reviewedAt: nowIso,
    rating,
    previousIntervalDays: base.currentIntervalDays,
    nextIntervalDays,
  };

  return {
    ...base,
    lastReviewedAt: nowIso,
    nextReviewAt,
    reviewCount: base.reviewCount + 1,
    correctRecallCount: nextCorrect,
    incorrectRecallCount: nextIncorrect,
    consecutiveCorrectCount: nextConsecutive,
    currentIntervalDays: nextIntervalDays,
    recallDifficulty: nextDifficulty,
    revisionStatus: nextStatus,
    // Canonical reviewHistory order: newest-first, lossless (no destructive 30-item truncation)
    reviewHistory: [historyEntry, ...base.reviewHistory],
  };
}

const RATING_ORDER: Record<RecallRating, number> = {
  again: 0,
  difficult: 1,
  good: 2,
  easy: 3,
};

function isValidRecallRating(value: unknown): value is RecallRating {
  return value === 'again' || value === 'difficult' || value === 'good' || value === 'easy';
}

function isValidIsoTimestamp(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && !Number.isNaN(Date.parse(value));
}

/**
 * Stable deduplication identity for a review event.
 * Uses explicit eventId when present; otherwise falls back to the immutable
 * event tuple (reviewedAt, rating) — never derived interval outputs that change
 * when interleaved offline history is replayed.
 */
export function getRevisionEventKey(entry: RevisionHistoryEntry): string {
  if (typeof entry.eventId === 'string' && entry.eventId.trim().length > 0) {
    return `id:${entry.eventId.trim()}`;
  }
  return `ts:${entry.reviewedAt}|${entry.rating}`;
}

/**
 * Strictly commutative ascending comparator for reviewHistory events.
 * Resolves identical timestamps deterministically using immutable fields only.
 */
export function compareRevisionEventsAsc(
  a: RevisionHistoryEntry,
  b: RevisionHistoryEntry
): number {
  const tsCmp = (a.reviewedAt || '').localeCompare(b.reviewedAt || '');
  if (tsCmp !== 0) return tsCmp;
  const rankA = isValidRecallRating(a.rating) ? RATING_ORDER[a.rating] : 99;
  const rankB = isValidRecallRating(b.rating) ? RATING_ORDER[b.rating] : 99;
  if (rankA !== rankB) return rankA - rankB;
  return (a.eventId ?? '').localeCompare(b.eventId ?? '');
}

export interface RevisionReplayOutcome {
  record: AnatomyRevisionRecord;
  replayedEventCount: number;
  unreplayableEventCount: number;
}

/**
 * Replays a merged set of reviewHistory events chronologically through the existing
 * scheduleNextRevision() engine without fabricating missing ratings or timestamps.
 * Stores the resulting reviewHistory in canonical newest-first order.
 */
export function replayRevisionHistory(
  canonicalConceptId: string,
  firstStudiedAt: string,
  events: readonly RevisionHistoryEntry[],
  config: RevisionScheduleConfig = DEFAULT_REVISION_CONFIG
): RevisionReplayOutcome {
  const dedupedMap = new Map<string, RevisionHistoryEntry>();
  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue;
    const key = getRevisionEventKey(ev);
    if (!dedupedMap.has(key)) {
      dedupedMap.set(key, ev);
    }
  }

  const sortedAsc = Array.from(dedupedMap.values()).sort(compareRevisionEventsAsc);
  const replayable: RevisionHistoryEntry[] = [];
  const unreplayable: RevisionHistoryEntry[] = [];

  for (const ev of sortedAsc) {
    if (isValidIsoTimestamp(ev.reviewedAt) && isValidRecallRating(ev.rating)) {
      replayable.push(ev);
    } else {
      unreplayable.push(ev);
    }
  }

  let current = createInitialRevisionRecord(canonicalConceptId, firstStudiedAt);
  const replayedEntries: RevisionHistoryEntry[] = [];

  for (const ev of replayable) {
    const next = scheduleNextRevision(current, canonicalConceptId, ev.rating, ev.reviewedAt, config);
    const computedEntry = next.reviewHistory[0];
    replayedEntries.push(
      ev.eventId ? { ...computedEntry, eventId: ev.eventId } : computedEntry
    );
    current = next;
  }

  // Canonical newest-first order: newest replayed events first, followed by any preserved unreplayable events
  const canonicalNewestFirst = [...replayedEntries].reverse().concat(unreplayable);

  return {
    record: {
      ...current,
      firstStudiedAt,
      reviewHistory: canonicalNewestFirst,
    },
    replayedEventCount: replayable.length,
    unreplayableEventCount: unreplayable.length,
  };
}

/**
 * Canonical, commutative, idempotent merge of two spaced-repetition records.
 * - Preserves earliest valid firstStudiedAt.
 * - Preserves every distinct reviewHistory event from both devices in canonical newest-first order.
 * - Replays valid chronological history via scheduleNextRevision() so interleaved offline
 *   sessions converge identically regardless of which device is local.
 * - Preserves monotonic baseline counts if historical records predate full reviewHistory retention.
 */
export function mergeRevisionRecord(
  localRec: AnatomyRevisionRecord,
  cloudRec: AnatomyRevisionRecord,
  config: RevisionScheduleConfig = DEFAULT_REVISION_CONFIG
): AnatomyRevisionRecord {
  const firstStudiedAt =
    localRec.firstStudiedAt && cloudRec.firstStudiedAt
      ? localRec.firstStudiedAt < cloudRec.firstStudiedAt
        ? localRec.firstStudiedAt
        : cloudRec.firstStudiedAt
      : localRec.firstStudiedAt || cloudRec.firstStudiedAt;

  const combinedEvents = [
    ...(localRec.reviewHistory ?? []),
    ...(cloudRec.reviewHistory ?? []),
  ];

  const replay = replayRevisionHistory(
    localRec.canonicalConceptId,
    firstStudiedAt,
    combinedEvents,
    config
  );

  if (replay.replayedEventCount > 0) {
    const rec = replay.record;
    return {
      ...rec,
      firstStudiedAt,
      reviewCount: Math.max(rec.reviewCount, localRec.reviewCount, cloudRec.reviewCount),
      correctRecallCount: Math.max(
        rec.correctRecallCount,
        localRec.correctRecallCount,
        cloudRec.correctRecallCount
      ),
      incorrectRecallCount: Math.max(
        rec.incorrectRecallCount,
        localRec.incorrectRecallCount,
        cloudRec.incorrectRecallCount
      ),
    };
  }

  // Fallback when neither record has replayable reviewHistory events: commutative deterministic pick
  const pickCloud =
    (cloudRec.lastReviewedAt ?? '').localeCompare(localRec.lastReviewedAt ?? '') > 0 ||
    ((cloudRec.lastReviewedAt ?? '') === (localRec.lastReviewedAt ?? '') &&
      (cloudRec.reviewCount > localRec.reviewCount ||
        (cloudRec.reviewCount === localRec.reviewCount &&
          cloudRec.currentIntervalDays > localRec.currentIntervalDays)));
  const winner = pickCloud ? cloudRec : localRec;

  return {
    ...winner,
    canonicalConceptId: localRec.canonicalConceptId,
    firstStudiedAt,
    reviewCount: Math.max(localRec.reviewCount, cloudRec.reviewCount),
    correctRecallCount: Math.max(localRec.correctRecallCount, cloudRec.correctRecallCount),
    incorrectRecallCount: Math.max(localRec.incorrectRecallCount, cloudRec.incorrectRecallCount),
    reviewHistory: replay.record.reviewHistory,
  };
}

export function getEffectiveRevisionStatus(
  record: AnatomyRevisionRecord,
  nowIso: string = new Date().toISOString()
): RevisionStatus {
  if (record.reviewCount === 0) return 'new';
  const daysPastDue = diffUtcDays(record.nextReviewAt, nowIso);
  if (daysPastDue >= 0) return 'due';
  return record.revisionStatus;
}

export function isRevisionOverdue(
  record: AnatomyRevisionRecord,
  nowIso: string = new Date().toISOString()
): boolean {
  if (record.reviewCount === 0) return false;
  return diffUtcDays(record.nextReviewAt, nowIso) >= 1;
}

export function computeRevisionStreakDays(
  records: Record<string, AnatomyRevisionRecord>,
  nowIso: string = new Date().toISOString()
): number {
  const reviewedDayMs = new Set<number>();
  for (const rec of Object.values(records)) {
    for (const ev of rec.reviewHistory) {
      reviewedDayMs.add(toUtcDayStartMs(ev.reviewedAt));
    }
  }
  if (reviewedDayMs.size === 0) return 0;

  let cursor = toUtcDayStartMs(nowIso);
  // If nothing reviewed today yet, allow streak ending yesterday
  if (!reviewedDayMs.has(cursor) && reviewedDayMs.has(cursor - MS_PER_DAY)) {
    cursor -= MS_PER_DAY;
  }

  let streak = 0;
  while (reviewedDayMs.has(cursor)) {
    streak += 1;
    cursor -= MS_PER_DAY;
  }
  return streak;
}

export function buildRevisionDashboardSummary(
  revisionRecords: Record<string, AnatomyRevisionRecord>,
  authoredConceptIds: string[],
  nowIso: string = new Date().toISOString()
): RevisionDashboardSummary {
  const dueTodayIds: string[] = [];
  const overdueIds: string[] = [];
  const learningIds: string[] = [];
  const frequentlyMissedIds: string[] = [];
  const reviewedWithTs: { id: string; ts: string }[] = [];

  for (const cid of authoredConceptIds) {
    const rec = revisionRecords[cid];
    if (!rec || rec.reviewCount === 0) continue;

    const eff = getEffectiveRevisionStatus(rec, nowIso);
    const daysPast = diffUtcDays(rec.nextReviewAt, nowIso);
    if (daysPast >= 1) {
      overdueIds.push(cid);
    } else if (eff === 'due') {
      dueTodayIds.push(cid);
    }
    if (rec.revisionStatus === 'learning') {
      learningIds.push(cid);
    }
    if (rec.incorrectRecallCount >= 1) {
      frequentlyMissedIds.push(cid);
    }
    if (rec.lastReviewedAt) {
      reviewedWithTs.push({ id: cid, ts: rec.lastReviewedAt });
    }
  }

  const newToStudyIds = authoredConceptIds.filter(
    (cid) => !revisionRecords[cid] || revisionRecords[cid].reviewCount === 0
  );

  reviewedWithTs.sort((a, b) => (a.ts < b.ts ? 1 : -1));
  const recentlyReviewedIds = reviewedWithTs.slice(0, 8).map((x) => x.id);

  const dueTotal = overdueIds.length + dueTodayIds.length;
  const sessionCards = dueTotal > 0 ? Math.min(dueTotal, 15) : Math.min(newToStudyIds.length, 5);
  const estimatedWorkloadMinutes = Math.max(1, Math.ceil(sessionCards * 0.75));

  return {
    dueTodayIds,
    overdueIds,
    newToStudyIds,
    learningIds,
    frequentlyMissedIds,
    recentlyReviewedIds,
    revisionStreakDays: computeRevisionStreakDays(revisionRecords, nowIso),
    estimatedWorkloadMinutes,
  };
}

/**
 * Deterministic, deduplicated session queue prioritizing:
 * 1. Overdue -> 2. Due today -> 3. Frequently missed / learning -> 4. New authored structures.
 */
export function buildRevisionSessionQueue(
  revisionRecords: Record<string, AnatomyRevisionRecord>,
  candidateConceptIds: string[],
  maxCards: number = 10,
  nowIso: string = new Date().toISOString()
): string[] {
  const uniqueCandidates = Array.from(new Set(candidateConceptIds));
  const scored = uniqueCandidates.map((cid) => {
    const rec = revisionRecords[cid];
    let priority = 10;
    if (rec && rec.reviewCount > 0) {
      const daysPast = diffUtcDays(rec.nextReviewAt, nowIso);
      if (daysPast >= 1) priority = 100 + daysPast * 5 + rec.incorrectRecallCount * 10;
      else if (daysPast === 0) priority = 80 + rec.incorrectRecallCount * 10;
      else if (rec.revisionStatus === 'learning' || rec.incorrectRecallCount > 0) {
        priority = 50 + rec.incorrectRecallCount * 10;
      } else {
        priority = 5;
      }
    }
    return { cid, priority };
  });

  scored.sort((a, b) => b.priority - a.priority || a.cid.localeCompare(b.cid));
  return scored.slice(0, maxCards).map((x) => x.cid);
}

/**
 * Deterministic weak-area recommendations with explicit human-readable reasons.
 * Never recommends unavailable (not_yet_developed) content as though it exists.
 */
export function buildWeakAreaRecommendations(
  progress: AnatomyLearningProgress,
  explanations: Record<string, AnatomyExplanationRecord>,
  curriculum: AnatomyCurriculumDatabase | null,
  questionIdToConceptId: Record<string, string>,
  nowIso: string = new Date().toISOString()
): RevisionRecommendation[] {
  const recs: RevisionRecommendation[] = [];
  const seenConcepts = new Set<string>();

  // 1. Overdue / due spaced-repetition structures
  for (const rec of Object.values(progress.revisionRecords ?? {})) {
    const exp = explanations[rec.canonicalConceptId];
    if (!exp || rec.reviewCount === 0) continue;
    const daysPast = diffUtcDays(rec.nextReviewAt, nowIso);
    if (daysPast >= 1) {
      seenConcepts.add(rec.canonicalConceptId);
      recs.push({
        id: `rec-overdue-${rec.canonicalConceptId}`,
        kind: 'structure',
        title: `Review ${exp.preferredName}`,
        reason: `Review ${exp.preferredName} because its spaced-repetition review is ${daysPast} day${daysPast === 1 ? '' : 's'} overdue.`,
        priority: 100 + daysPast,
        canonicalConceptId: rec.canonicalConceptId,
      });
    } else if (daysPast === 0) {
      seenConcepts.add(rec.canonicalConceptId);
      recs.push({
        id: `rec-due-${rec.canonicalConceptId}`,
        kind: 'structure',
        title: `Review ${exp.preferredName}`,
        reason: `Review ${exp.preferredName} because it is scheduled for spaced repetition today.`,
        priority: 90,
        canonicalConceptId: rec.canonicalConceptId,
      });
    } else if (rec.incorrectRecallCount > 0) {
      seenConcepts.add(rec.canonicalConceptId);
      recs.push({
        id: `rec-missed-rev-${rec.canonicalConceptId}`,
        kind: 'structure',
        title: `Reinforce ${exp.preferredName}`,
        reason: `Review ${exp.preferredName} because recall was rated difficult or missed ${rec.incorrectRecallCount} time${rec.incorrectRecallCount === 1 ? '' : 's'}.`,
        priority: 85 + rec.incorrectRecallCount,
        canonicalConceptId: rec.canonicalConceptId,
      });
    }
  }

  // 2. Missed knowledge-check structures
  for (const [qid, att] of Object.entries(progress.attemptsByQuestionId ?? {})) {
    if (att.lastCorrect) continue;
    const cid = questionIdToConceptId[qid];
    if (!cid || seenConcepts.has(cid) || !explanations[cid]) continue;
    seenConcepts.add(cid);
    const name = explanations[cid].preferredName;
    recs.push({
      id: `rec-kc-${cid}`,
      kind: 'structure',
      title: `Review ${name}`,
      reason: `Review ${name} because its knowledge check was answered incorrectly on your last attempt.`,
      priority: 88,
      canonicalConceptId: cid,
    });
  }

  // 3. Frequently missed examination systems
  for (const [sys, count] of Object.entries(progress.missedCountBySystem ?? {})) {
    if (count <= 0) continue;
    recs.push({
      id: `rec-sys-${sys}`,
      kind: 'system',
      title: `Study the ${sys} system`,
      reason: `Study the ${sys} system because questions in this system were missed in ${count} previous examination${count === 1 ? '' : 's'}.`,
      priority: 75 + count * 3,
      system: sys,
    });
  }

  // 4. Unfinished curriculum lessons with genuinely available content only
  if (curriculum) {
    const doneSet = new Set(progress.completedLessonIds ?? []);
    for (const pw of curriculum.pathways) {
      for (const crs of pw.courses) {
        for (const mod of crs.modules) {
          for (const les of mod.lessons) {
            if (les.contentStatus === 'not_yet_developed') continue;
            if (doneSet.has(les.lessonId)) continue;
            recs.push({
              id: `rec-les-${les.lessonId}`,
              kind: 'lesson',
              title: `Continue: ${les.title}`,
              reason: `Continue "${les.title}" because this available curriculum lesson is unfinished.`,
              priority: 40,
              lessonRef: {
                pathwayId: pw.pathwayId,
                courseId: crs.courseId,
                moduleId: mod.moduleId,
                lessonId: les.lessonId,
              },
            });
            break;
          }
        }
      }
    }
  }

  recs.sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id));
  return recs.slice(0, 6);
}
