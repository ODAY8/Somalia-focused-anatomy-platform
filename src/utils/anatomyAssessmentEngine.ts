import type {
  AnatomyQuestionBankDatabase,
  StructuredAssessmentAttemptRecord,
  StructuredAssessmentBreakdown,
  StructuredAssessmentDefinition,
  StructuredAssessmentType,
  UnifiedQuestionRecord,
} from '../types/anatomyAssessment';

export interface AssessmentFilterOptions {
  system: string;
  difficulty: string;
  assessmentType: StructuredAssessmentType | 'all';
  completion: 'all' | 'completed' | 'not_started';
}

export function resolveAssessmentQuestions(
  assessment: StructuredAssessmentDefinition | null,
  questionBank: AnatomyQuestionBankDatabase | null
): UnifiedQuestionRecord[] {
  if (!assessment || !questionBank) return [];
  const byId = new Map<string, UnifiedQuestionRecord>();
  for (const q of questionBank.questions) {
    byId.set(q.questionId, q);
  }
  const resolved: UnifiedQuestionRecord[] = [];
  for (const qid of assessment.questionIds) {
    const found = byId.get(qid);
    if (found) resolved.push(found);
  }
  return resolved;
}

export function filterStructuredAssessments(
  assessments: StructuredAssessmentDefinition[],
  attempts: StructuredAssessmentAttemptRecord[],
  filters: AssessmentFilterOptions
): StructuredAssessmentDefinition[] {
  const completedIds = new Set(attempts.map((a) => a.assessmentId));
  return assessments.filter((a) => {
    if (filters.system !== 'all' && a.anatomicalSystem !== filters.system) return false;
    if (filters.difficulty !== 'all' && a.difficulty !== filters.difficulty) return false;
    if (filters.assessmentType !== 'all' && a.assessmentType !== filters.assessmentType) return false;
    const isDone = completedIds.has(a.assessmentId);
    if (filters.completion === 'completed' && !isDone) return false;
    if (filters.completion === 'not_started' && isDone) return false;
    return true;
  });
}

export function evaluateStructuredAssessment(
  assessment: StructuredAssessmentDefinition,
  questions: UnifiedQuestionRecord[],
  responses: Record<string, string>,
  flaggedQuestionIds: string[],
  timeSpentSeconds: number
): StructuredAssessmentBreakdown {
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  const bySystem: StructuredAssessmentBreakdown['bySystem'] = {};
  const byQuestionType: StructuredAssessmentBreakdown['byQuestionType'] = {};
  const missedQuestionIds: string[] = [];

  for (const q of questions) {
    const sysBucket = bySystem[q.anatomicalSystem] ?? {
      total: 0,
      correct: 0,
      incorrect: 0,
      unanswered: 0,
    };
    const typeBucket = byQuestionType[q.questionType] ?? {
      total: 0,
      correct: 0,
      incorrect: 0,
      unanswered: 0,
    };
    sysBucket.total += 1;
    typeBucket.total += 1;

    const chosen = responses[q.questionId];
    if (!chosen) {
      unansweredCount += 1;
      sysBucket.unanswered += 1;
      typeBucket.unanswered += 1;
      missedQuestionIds.push(q.questionId);
    } else if (chosen === q.correctAnswer) {
      correctCount += 1;
      sysBucket.correct += 1;
      typeBucket.correct += 1;
    } else {
      incorrectCount += 1;
      sysBucket.incorrect += 1;
      typeBucket.incorrect += 1;
      missedQuestionIds.push(q.questionId);
    }

    bySystem[q.anatomicalSystem] = sysBucket;
    byQuestionType[q.questionType] = typeBucket;
  }

  const totalQuestions = questions.length;
  const accuracyPercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const topicsNeedingRevision: string[] = [];
  for (const [sys, stats] of Object.entries(bySystem)) {
    const sysAcc = stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 100;
    if (stats.incorrect >= 2 || (stats.total >= 2 && sysAcc < 65)) {
      topicsNeedingRevision.push(sys);
    }
  }

  return {
    assessmentId: assessment.assessmentId,
    totalQuestions,
    correctCount,
    incorrectCount,
    unansweredCount,
    accuracyPercent,
    timeSpentSeconds: Math.max(0, Math.round(timeSpentSeconds)),
    bySystem,
    byQuestionType,
    topicsNeedingRevision,
    missedQuestionIds,
    flaggedQuestionIds: [...flaggedQuestionIds],
  };
}
