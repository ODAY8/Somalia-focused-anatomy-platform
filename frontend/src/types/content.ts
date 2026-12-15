import type { AnatomicalSystemId, AcademicReference } from './anatomy';
import type { LocalizedList, LocalizedText, TranslationStatus } from './localization';

export type ModuleImplementationStatus =
  | 'foundation-ready'
  | 'planned-milestone';

export interface PlatformModuleDescriptor {
  readonly id: string;
  readonly title: LocalizedText;
  readonly category: 'core' | 'body-system' | 'learning' | 'assessment';
  readonly route: string;
  readonly featureDirectory: string;
  readonly description: LocalizedText;
  readonly status: ModuleImplementationStatus;
  readonly plannedCapabilities: readonly string[];
}

export interface PhysiologyTopic {
  readonly id: string;
  readonly slug: string;
  readonly systemId: AnatomicalSystemId;
  readonly title: LocalizedText;
  readonly summary: LocalizedText;
  readonly learningObjectives: LocalizedList;
  readonly keyMechanisms: LocalizedList;
  readonly relatedStructureIds: readonly string[];
  readonly references: readonly AcademicReference[];
  readonly translationStatus: TranslationStatus;
}

export type AssessmentQuestionType =
  | 'structure-identification'
  | 'multiple-choice'
  | 'clinical-vignette'
  | 'system-matching';

export interface AssessmentBlueprint {
  readonly id: string;
  readonly title: LocalizedText;
  readonly systemIds: readonly AnatomicalSystemId[];
  readonly questionTypes: readonly AssessmentQuestionType[];
  readonly estimatedDurationMinutes: number;
  readonly passingScorePercent: number;
}

export interface LearningProgressRecord {
  readonly studentId: string;
  readonly moduleId: string;
  readonly completionPercent: number;
  readonly lastAccessedAt: string | null;
  readonly completedStructureIds: readonly string[];
  readonly completedAssessmentIds: readonly string[];
}
