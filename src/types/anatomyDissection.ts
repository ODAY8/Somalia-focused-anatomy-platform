import type { SystemKey } from './anatomy';

export type AnatomicalLayerId =
  | 'skin_superficial'
  | 'superficial_fascia'
  | 'superficial_muscles'
  | 'deep_muscles'
  | 'bones_joints'
  | 'blood_vessels'
  | 'nerves'
  | 'internal_organs';

export type LayerRepresentationMode =
  | 'authentic_geometry'
  | 'visibility_only'
  | 'transparency_only'
  | 'not_available';

export type RegionGenderAvailability = 'both' | 'male_only' | 'female_only' | 'none';

export type RegionDevelopmentStatus = 'available' | 'partial_coverage' | 'under_development';

export interface DissectionEvidenceReference {
  title: string;
  authorOrOrganization: string;
  relevantSection: string;
  directUrl: string;
  accessDate: string;
  licenseOrUsage: string;
}

export interface RegionLayerDefinition {
  layerId: AnatomicalLayerId;
  label: string;
  mappedSystemKey: SystemKey | null;
  representationMode: LayerRepresentationMode;
  availabilityNote: string;
  canonicalStructureIds: string[];
  genderAvailability: RegionGenderAvailability;
}

export interface AnatomicalRegionDefinition {
  regionId: string;
  regionName: string;
  parentRegionId: string | null;
  anatomicalSystems: SystemKey[];
  canonicalStructureIds: string[];
  genderAvailability: RegionGenderAvailability;
  layers: RegionLayerDefinition[];
  evidenceReferences: DissectionEvidenceReference[];
  developmentStatus: RegionDevelopmentStatus;
  coverageNote: string;
  cameraPreset?: {
    target: [number, number, number];
    distance: number;
    direction?: [number, number, number];
  };
}

export interface GuidedStepCompletionCriteria {
  type: 'identify_structure' | 'inspect_layer';
  requiredTargetConceptId?: string;
  allowSkip: boolean;
}

export interface GuidedDissectionStep {
  stepId: string;
  lessonId: string;
  regionId: string;
  stepOrder: number;
  title: string;
  instruction: string;
  targetStructureIds: string[];
  requiredLayerIds: AnatomicalLayerId[];
  recommendedSystemVisibility: Partial<Record<SystemKey, boolean>>;
  recommendedSystemOpacity?: Partial<Record<SystemKey, number>>;
  relationshipReferences: string[];
  explanationReferences: string[];
  evidenceReferences: DissectionEvidenceReference[];
  completionCriteria: GuidedStepCompletionCriteria;
}

export interface GuidedDissectionLesson {
  lessonId: string;
  regionId: string;
  title: string;
  sequenceClassification: 'educational_exploration_sequence';
  overview: string;
  learningObjectives: string[];
  availableLayerIds: AnatomicalLayerId[];
  unavailableLayerIds: AnatomicalLayerId[];
  steps: GuidedDissectionStep[];
  evidenceReferences: DissectionEvidenceReference[];
  reviewStatus: 'pending_clinical_review' | 'clinically_reviewed';
  coverageNote: string;
}

export interface AnatomyDissectionDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalRegions: number;
  totalTopLevelRegions: number;
  totalSubregions: number;
  totalLessons: number;
  totalSteps: number;
  clinicallyReviewedCount: number;
  regions: AnatomicalRegionDefinition[];
  lessons: GuidedDissectionLesson[];
}

export interface DissectionLessonProgressRecord {
  lessonId: string;
  regionId: string;
  startedAt: string;
  lastVisitedStepId: string;
  completedStepIds: string[];
  identifiedConceptIds: string[];
  completed: boolean;
  completedAt: string | null;
  timeSpentSeconds: number;
}
