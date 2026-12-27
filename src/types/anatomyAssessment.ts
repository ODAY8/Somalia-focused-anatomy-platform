import type { EducationalDomainSystem } from './anatomyExplanation';

export type AssessmentQuestionType =
  | 'multiple_choice'
  | 'identify_structure'
  | 'function_identification'
  | 'anatomical_location'
  | 'anatomical_relationship';

export type AssessmentDifficulty = 'foundational' | 'intermediate';

export type AssessmentReviewStatus =
  | 'not_started'
  | 'pending_clinical_review'
  | 'clinically_reviewed';

export interface AssessmentAnswerOption {
  id: string;
  label: string;
}

export interface AnatomyAssessmentQuestion {
  questionId: string;
  canonicalConceptId: string;
  questionType: AssessmentQuestionType;
  questionText: string;
  answerOptions: AssessmentAnswerOption[];
  correctAnswerId: string;
  explanation: string;
  sourceReferences: string[];
  anatomicalSystem: EducationalDomainSystem;
  difficulty: AssessmentDifficulty;
  reviewStatus: AssessmentReviewStatus;
}

export interface AnatomyAssessmentsDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalQuestions: number;
  countsByType: Record<AssessmentQuestionType, number>;
  countsBySystem: Record<EducationalDomainSystem, number>;
  questions: AnatomyAssessmentQuestion[];
}

export type ExamSizePreset = 5 | 10 | 20;

export interface ExamScoreBreakdown {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  scorePercent: number;
  timeTakenSeconds: number;
  bySystem: Record<string, { total: number; correct: number; incorrect: number; unanswered: number }>;
  missedQuestionIds: string[];
}
