import type { AnatomyCasesDatabase } from '../types/anatomyCase';
import type { AnatomySimulationsDatabase } from '../types/anatomySimulation';
import type { AnatomyLearningProgress } from './anatomyLearningProgress';
import { isRevisionOverdue } from './anatomyRevisionEngine';

export interface WeakTopicFinding {
  topicId: string;
  topicLabel: string;
  anatomicalSystem: string;
  attemptsCount: number;
  incorrectCount: number;
  accuracyPercent: number;
  evidenceReason: string;
  suggestedActivity: string;
  suggestedActionType: 'assessment' | 'simulation' | 'case' | 'revision';
}

export interface AdaptiveRecommendation {
  recommendationId: string;
  title: string;
  reason: string;
  category: 'weak_system' | 'overdue_revision' | 'unfinished_case' | 'unfinished_simulation' | 'practice_start';
  priority: 'high' | 'medium' | 'low';
  actionLabel: string;
  actionTarget: 'assessments' | 'cases' | 'simulations' | 'revision';
}

export interface PersonalStudyPlan {
  dailySuggestions: AdaptiveRecommendation[];
  weeklyTargets: { id: string; label: string; completed: boolean }[];
  revisionPriorityCount: number;
}

export interface StudentAnalyticsSummary {
  assessmentsCompletedCount: number;
  totalQuestionsAttempted: number;
  totalQuestionsCorrect: number;
  cumulativeAccuracyPercent: number | null;
  historicalTrend: { label: string; accuracyPercent: number; completedAt: string }[];
  systemPerformance: { system: string; attempts: number; correct: number; accuracyPercent: number }[];
  lessonsCompletedCount: number;
  dissectionLessonsCompletedCount: number;
  simulationsCompletedCount: number;
  casesCompletedCount: number;
  casesExploredCount: number;
  overdueRevisionCount: number;
  studySessionsCount: number;
}

/**
 * Transparent weak-topic detection:
 * Never classifies a topic as weak using only one incorrect answer.
 * Requires >= 2 attempts AND (incorrect >= 2 OR accuracy < 65%).
 */
export function detectWeakTopics(progress: AnatomyLearningProgress): WeakTopicFinding[] {
  const bySystem: Record<string, { attempts: number; correct: number; incorrect: number }> = {};

  for (const attempt of progress.structuredAssessmentAttempts ?? []) {
    for (const [sys, stats] of Object.entries(attempt.bySystem ?? {})) {
      const b = bySystem[sys] ?? { attempts: 0, correct: 0, incorrect: 0 };
      b.attempts += stats.correct + stats.incorrect;
      b.correct += stats.correct;
      b.incorrect += stats.incorrect;
      bySystem[sys] = b;
    }
  }

  // Also include Phase 5B-12 missedCountBySystem where >= 2 misses recorded
  for (const [sys, missCount] of Object.entries(progress.missedCountBySystem ?? {})) {
    if (missCount >= 2 && !bySystem[sys]) {
      bySystem[sys] = { attempts: missCount, correct: 0, incorrect: missCount };
    }
  }

  const findings: WeakTopicFinding[] = [];
  for (const [sys, stats] of Object.entries(bySystem)) {
    if (stats.attempts < 2) continue; // Strict rule: never flag on a single attempt!
    const acc = Math.round((stats.correct / stats.attempts) * 100);
    if (stats.incorrect >= 2 || acc < 65) {
      findings.push({
        topicId: `weak_sys_${sys}`,
        topicLabel: `${sys.charAt(0).toUpperCase() + sys.slice(1)} System`,
        anatomicalSystem: sys,
        attemptsCount: stats.attempts,
        incorrectCount: stats.incorrect,
        accuracyPercent: acc,
        evidenceReason: `You answered ${stats.incorrect} of ${stats.attempts} questions incorrectly (${acc}% accuracy) in the ${sys} system.`,
        suggestedActivity: `Review ${sys} explanations and complete a focused practice assessment.`,
        suggestedActionType: 'assessment',
      });
    }
  }

  return findings.sort((a, b) => a.accuracyPercent - b.accuracyPercent);
}

export function buildAdaptiveRecommendations(
  progress: AnatomyLearningProgress,
  casesDb: AnatomyCasesDatabase | null,
  simulationsDb: AnatomySimulationsDatabase | null,
  nowIso: string = new Date().toISOString()
): AdaptiveRecommendation[] {
  const dismissed = new Set(progress.dismissedRecommendationIds ?? []);
  const recs: AdaptiveRecommendation[] = [];

  // 1. Weak systems from transparent evidence rules
  for (const wt of detectWeakTopics(progress)) {
    const id = `rec_${wt.topicId}`;
    if (!dismissed.has(id)) {
      recs.push({
        recommendationId: id,
        title: `Practice ${wt.topicLabel}`,
        reason: wt.evidenceReason,
        category: 'weak_system',
        priority: 'high',
        actionLabel: 'Open Assessment Centre',
        actionTarget: 'assessments',
      });
    }
  }

  // 2. Overdue spaced repetition items
  const overdueCount = Object.values(progress.revisionRecords ?? {}).filter((r) =>
    isRevisionOverdue(r, nowIso)
  ).length;
  if (overdueCount > 0 && !dismissed.has('rec_overdue_revision')) {
    recs.push({
      recommendationId: 'rec_overdue_revision',
      title: `Review ${overdueCount} Overdue Structure${overdueCount === 1 ? '' : 's'}`,
      reason: `You have ${overdueCount} spaced-repetition item${overdueCount === 1 ? '' : 's'} currently due for recall review.`,
      category: 'overdue_revision',
      priority: 'high',
      actionLabel: 'Open Revision Dashboard',
      actionTarget: 'revision',
    });
  }

  // 3. Unfinished started cases
  for (const cp of Object.values(progress.caseProgressById ?? {})) {
    if (!cp.completed) {
      const id = `rec_case_${cp.caseId}`;
      if (!dismissed.has(id)) {
        const title = casesDb?.cases.find((c) => c.caseId === cp.caseId)?.title ?? cp.caseId;
        recs.push({
          recommendationId: id,
          title: `Continue Case: ${title}`,
          reason: `You started this educational case (${cp.completedSectionIds.length} sections completed) and have not finished it yet.`,
          category: 'unfinished_case',
          priority: 'medium',
          actionLabel: 'Open Case Library',
          actionTarget: 'cases',
        });
      }
    }
  }

  // 4. Unfinished started simulations
  for (const sp of Object.values(progress.simulationProgressById ?? {})) {
    if (!sp.completed) {
      const id = `rec_sim_${sp.simulationId}`;
      if (!dismissed.has(id)) {
        const title =
          simulationsDb?.simulations.find((s) => s.simulationId === sp.simulationId)?.title ??
          sp.simulationId;
        recs.push({
          recommendationId: id,
          title: `Finish Simulation: ${title}`,
          reason: `You explored ${sp.exploredStepIds.length} step(s) in this simulation and can complete the remaining steps.`,
          category: 'unfinished_simulation',
          priority: 'medium',
          actionLabel: 'Open Simulations',
          actionTarget: 'simulations',
        });
      }
    }
  }

  // 5. Helpful starter recommendation when no attempts exist yet
  if (
    recs.length === 0 &&
    (progress.structuredAssessmentAttempts?.length ?? 0) === 0 &&
    !dismissed.has('rec_starter_practice')
  ) {
    recs.push({
      recommendationId: 'rec_starter_practice',
      title: 'Start Core Human Anatomy Practice Check',
      reason: 'You have not yet completed a structured assessment. Completing one establishes your real baseline analytics.',
      category: 'practice_start',
      priority: 'low',
      actionLabel: 'Start Practice Check',
      actionTarget: 'assessments',
    });
  }

  return recs;
}

export function buildPersonalStudyPlan(
  progress: AnatomyLearningProgress,
  recommendations: AdaptiveRecommendation[],
  nowIso: string = new Date().toISOString()
): PersonalStudyPlan {
  const completedSet = new Set(progress.completedStudyPlanItemIds ?? []);
  const overdueCount = Object.values(progress.revisionRecords ?? {}).filter((r) =>
    isRevisionOverdue(r, nowIso)
  ).length;

  const weeklyTargets = [
    {
      id: 'target_complete_1_assessment',
      label: 'Complete at least 1 structured educational assessment',
      completed:
        completedSet.has('target_complete_1_assessment') ||
        (progress.structuredAssessmentAttempts?.length ?? 0) >= 1,
    },
    {
      id: 'target_explore_1_case',
      label: 'Explore at least 1 fictional educational case',
      completed:
        completedSet.has('target_explore_1_case') ||
        Object.keys(progress.caseProgressById ?? {}).length >= 1,
    },
    {
      id: 'target_explore_1_simulation',
      label: 'Explore at least 1 functional physiology simulation',
      completed:
        completedSet.has('target_explore_1_simulation') ||
        Object.keys(progress.simulationProgressById ?? {}).length >= 1,
    },
  ];

  return {
    dailySuggestions: recommendations.slice(0, 3), // Realistic daily cap of 3 items
    weeklyTargets,
    revisionPriorityCount: overdueCount,
  };
}

export function computeStudentAnalytics(
  progress: AnatomyLearningProgress,
  nowIso: string = new Date().toISOString()
): StudentAnalyticsSummary {
  const attempts = progress.structuredAssessmentAttempts ?? [];
  let totalQuestionsAttempted = 0;
  let totalQuestionsCorrect = 0;
  const sysAgg: Record<string, { attempts: number; correct: number }> = {};

  for (const a of attempts) {
    totalQuestionsAttempted += a.totalQuestions;
    totalQuestionsCorrect += a.correctCount;
    for (const [sys, stats] of Object.entries(a.bySystem ?? {})) {
      const b = sysAgg[sys] ?? { attempts: 0, correct: 0 };
      b.attempts += stats.total;
      b.correct += stats.correct;
      sysAgg[sys] = b;
    }
  }

  // Only actual historical attempts — never fabricate trend points
  const historicalTrend = [...attempts]
    .reverse()
    .slice(-10)
    .map((a, idx) => ({
      label: `#${idx + 1}`,
      accuracyPercent: a.accuracyPercent,
      completedAt: a.completedAt,
    }));

  const systemPerformance = Object.entries(sysAgg)
    .map(([system, s]) => ({
      system,
      attempts: s.attempts,
      correct: s.correct,
      accuracyPercent: s.attempts > 0 ? Math.round((s.correct / s.attempts) * 100) : 0,
    }))
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent);

  const overdueRevisionCount = Object.values(progress.revisionRecords ?? {}).filter((r) =>
    isRevisionOverdue(r, nowIso)
  ).length;

  return {
    assessmentsCompletedCount: attempts.length + (progress.examHistory?.length ?? 0),
    totalQuestionsAttempted,
    totalQuestionsCorrect,
    cumulativeAccuracyPercent:
      totalQuestionsAttempted > 0
        ? Math.round((totalQuestionsCorrect / totalQuestionsAttempted) * 100)
        : null,
    historicalTrend,
    systemPerformance,
    lessonsCompletedCount: progress.completedLessonIds?.length ?? 0,
    dissectionLessonsCompletedCount: Object.values(progress.dissectionProgressByLesson ?? {}).filter(
      (d) => d.completed
    ).length,
    simulationsCompletedCount: Object.values(progress.simulationProgressById ?? {}).filter(
      (s) => s.completed
    ).length,
    casesCompletedCount: Object.values(progress.caseProgressById ?? {}).filter((c) => c.completed)
      .length,
    casesExploredCount: Object.keys(progress.caseProgressById ?? {}).length,
    overdueRevisionCount,
    studySessionsCount: progress.studySessionsCount ?? 0,
  };
}
