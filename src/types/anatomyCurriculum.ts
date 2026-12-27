import type { EducationalDomainSystem } from './anatomyExplanation';

export type LessonContentStatus =
  | 'available_pending_clinical_review'
  | 'clinically_reviewed'
  | 'not_yet_developed';

export type CurriculumDifficulty = 'foundational' | 'intermediate';

export interface CurriculumLesson {
  lessonId: string;
  title: string;
  description: string;
  learningObjectives: string[];
  anatomicalSystem: EducationalDomainSystem | 'multidisciplinary';
  /** Exact active canonicalConceptIds from public/data/terminology_registry.json */
  canonicalConceptIds: string[];
  /** Keys referencing public/data/anatomy_explanations.json (never duplicated text) */
  explanationReferences: string[];
  /** Question IDs referencing public/data/anatomy_knowledge_checks.json */
  knowledgeCheckIds: string[];
  /** Question IDs referencing public/data/anatomy_assessments.json */
  assessmentReferences: string[];
  estimatedDurationMinutes: number;
  difficulty: CurriculumDifficulty;
  prerequisites: string[];
  contentStatus: LessonContentStatus;
}

export interface CurriculumModule {
  moduleId: string;
  title: string;
  description: string;
  lessons: CurriculumLesson[];
}

export interface CurriculumCourse {
  courseId: string;
  title: string;
  description: string;
  learningObjectives: string[];
  anatomicalSystem: EducationalDomainSystem | 'multidisciplinary';
  difficulty: CurriculumDifficulty;
  prerequisites: string[];
  estimatedDurationMinutes: number;
  modules: CurriculumModule[];
}

export interface LearningPathway {
  pathwayId: string;
  title: string;
  description: string;
  order: number;
  anatomicalSystem: EducationalDomainSystem | 'multidisciplinary';
  courses: CurriculumCourse[];
}

export interface AnatomyCurriculumDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  accreditationStatus: 'unaccredited_self_study';
  summary: {
    totalPathways: number;
    totalCourses: number;
    totalModules: number;
    totalLessons: number;
    lessonsAvailablePendingClinicalReview: number;
    lessonsClinicallyReviewed: number;
    lessonsNotYetDeveloped: number;
  };
  pathways: LearningPathway[];
}
