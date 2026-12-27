export type CaseSystemId =
  | 'respiratory'
  | 'cardiovascular'
  | 'nervous'
  | 'musculoskeletal'
  | 'digestive'
  | 'urinary';

export type CaseDifficulty = 'foundational' | 'intermediate' | 'applied';

export type CaseSectionType =
  | 'scenario_introduction'
  | 'learning_objectives'
  | 'anatomical_exploration'
  | 'structure_identification'
  | 'physiological_concepts'
  | 'guided_questions'
  | 'evidence_explanation'
  | 'case_summary';

export type CaseQuestionType =
  | 'multiple_choice'
  | 'structure_identification'
  | 'relationship_identification'
  | 'sequence_ordering'
  | 'concept_explanation';

export interface CaseEvidenceReference {
  title: string;
  authorOrOrganization: string;
  editionOrPublication: string;
  directUrl: string;
  relevantSection: string;
  accessDate: string;
  conceptsSupported: string[];
  licenseOrUsage: string;
}

export interface CaseQuestionOption {
  optionId: string;
  text: string;
}

export interface AnatomyCaseQuestion {
  questionId: string;
  questionType: CaseQuestionType;
  prompt: string;
  options: CaseQuestionOption[];
  correctOptionId: string;
  explanation: string;
  targetConceptId?: string;
}

export interface AnatomyCaseSection {
  sectionId: string;
  sectionOrder: number;
  sectionType: CaseSectionType;
  title: string;
  body: string;
}

export interface AnatomyCaseDefinition {
  caseId: string;
  title: string;
  shortDescription: string;
  educationalScenario: string;
  anatomicalSystem: CaseSystemId;
  difficulty: CaseDifficulty;
  estimatedMinutes: number;
  learningObjectives: string[];
  fictionalCaseNotice: string;
  caseSections: AnatomyCaseSection[];
  relevantStructureIds: string[];
  relationshipReferences: string[];
  simulationReferences: string[];
  dissectionReferences: string[];
  explanationReferences: string[];
  questions: AnatomyCaseQuestion[];
  evidenceReferences: CaseEvidenceReference[];
  genderAvailability: 'both' | 'male_only' | 'female_only' | 'none';
  reviewStatus: 'pending_clinical_review' | 'clinically_reviewed';
  limitations: string[];
}

export interface AnatomyCasesDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalCases: number;
  totalQuestions: number;
  clinicallyReviewedCount: number;
  cases: AnatomyCaseDefinition[];
}

export interface CaseProgressRecord {
  caseId: string;
  anatomicalSystem: CaseSystemId;
  startedAt: string;
  lastVisitedAt: string;
  lastVisitedSectionId: string;
  completedSectionIds: string[];
  answeredQuestionIds: string[];
  correctQuestionIds: string[];
  completed: boolean;
  completedAt: string | null;
}
