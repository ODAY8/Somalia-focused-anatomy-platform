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
  assessments?: StructuredAssessmentDefinition[];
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

// =========================================================================
// Phase 5B-20: Unified Central Question Bank & Structured Assessments
// =========================================================================

export type UnifiedQuestionType =
  | 'multiple_choice'
  | 'structure_identification'
  | 'relationship_identification'
  | 'sequence_ordering'
  | 'concept_explanation';

export type UnifiedQuestionOrigin = 'exam_bank' | 'case_library' | 'knowledge_check';

export type StructuredAssessmentType =
  | 'practice'
  | 'topic_assessment'
  | 'regional_assessment'
  | 'system_assessment'
  | 'comprehensive_revision';

export interface UnifiedQuestionEvidenceRef {
  title: string;
  authorOrOrganization: string;
  editionOrPublication: string;
  directUrl: string;
  relevantSection: string;
  accessDate: string;
  conceptsSupported: string[];
}

export interface UnifiedQuestionRecord {
  questionId: string;
  questionType: UnifiedQuestionType;
  origin: UnifiedQuestionOrigin;
  questionText: string;
  anatomicalSystem: string;
  difficulty: 'foundational' | 'intermediate' | 'applied';
  learningObjective: string;
  canonicalStructureIds: string[];
  answerOptions: AssessmentAnswerOption[];
  correctAnswer: string;
  explanation: string;
  evidenceReferences: UnifiedQuestionEvidenceRef[];
  reviewStatus: AssessmentReviewStatus;
  sourceReferences: string[];
}

export interface AnatomyQuestionBankDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalQuestions: number;
  reusedQuestionsCount: number;
  newlyAuthoredQuestionsCount: number;
  clinicallyReviewedCount: number;
  countsByOrigin: Record<UnifiedQuestionOrigin, number>;
  countsByType: Record<UnifiedQuestionType, number>;
  questions: UnifiedQuestionRecord[];
}

export interface StructuredAssessmentDefinition {
  assessmentId: string;
  title: string;
  description: string;
  anatomicalSystem: string;
  difficulty: 'foundational' | 'intermediate' | 'applied';
  learningObjectives: string[];
  questionIds: string[];
  estimatedDuration: number;
  assessmentType: StructuredAssessmentType;
  genderAvailability: 'both' | 'male_only' | 'female_only';
  evidenceReferences: UnifiedQuestionEvidenceRef[];
  reviewStatus: AssessmentReviewStatus;
  limitations: string[];
}

export interface StructuredAssessmentBreakdown {
  assessmentId: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  accuracyPercent: number;
  timeSpentSeconds: number;
  bySystem: Record<string, { total: number; correct: number; incorrect: number; unanswered: number }>;
  byQuestionType: Record<string, { total: number; correct: number; incorrect: number; unanswered: number }>;
  topicsNeedingRevision: string[];
  missedQuestionIds: string[];
  flaggedQuestionIds: string[];
}

export interface StructuredAssessmentAttemptRecord {
  attemptId: string;
  assessmentId: string;
  assessmentTitle: string;
  assessmentType: StructuredAssessmentType;
  anatomicalSystem: string;
  completedAt: string;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  accuracyPercent: number;
  timeSpentSeconds: number;
  responses: Record<string, string>;
  flaggedQuestionIds: string[];
  bySystem: Record<string, { total: number; correct: number; incorrect: number; unanswered: number }>;
  byQuestionType: Record<string, { total: number; correct: number; incorrect: number; unanswered: number }>;
}
