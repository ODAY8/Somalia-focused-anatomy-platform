import type { SystemKey } from './anatomy';

export type SimulationSystemId =
  | 'musculoskeletal'
  | 'cardiovascular'
  | 'respiratory'
  | 'nervous'
  | 'digestive'
  | 'urinary'
  | 'endocrine';

export type SimulationVisualisationMode =
  | 'hybrid_3d_and_schematic'
  | 'schematic_with_3d_context'
  | 'unavailable';

export type SimulationAvailabilityStatus = 'available' | 'unavailable_missing_assets';

export type SimulationGenderAvailability = 'both' | 'male_only' | 'female_only' | 'none';

export interface SimulationEvidenceReference {
  title: string;
  authorOrOrganization: string;
  editionOrPublication: string;
  directUrl: string;
  relevantSection: string;
  accessDate: string;
  conceptsSupported: string[];
  licenseOrUsage: string;
}

export interface SimulationParameterDefinition {
  parameterId: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  isIllustrativeOnly: true;
  illustrativeNote: string;
}

export interface SimulationStep {
  stepId: string;
  stepOrder: number;
  title: string;
  physiologicalProcess: string;
  educationalExplanation: string;
  focusConceptIds: string[];
  schematicHighlightKey: string;
  recommendedSystemVisibility: Partial<Record<SystemKey, boolean>>;
}

export interface AnatomySimulationDefinition {
  simulationId: string;
  title: string;
  description: string;
  anatomicalSystem: SimulationSystemId;
  availabilityStatus: SimulationAvailabilityStatus;
  unavailabilityReason?: string;
  learningObjectives: string[];
  targetStructureIds: string[];
  schematicOnlyConcepts: string[];
  relationshipReferences: string[];
  simulationParameters: SimulationParameterDefinition[];
  simulationSteps: SimulationStep[];
  visualisationMode: SimulationVisualisationMode;
  evidenceReferences: SimulationEvidenceReference[];
  reviewStatus: 'pending_clinical_review' | 'clinically_reviewed';
  limitations: string[];
  genderAvailability: SimulationGenderAvailability;
}

export interface AnatomySimulationsDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalSimulations: number;
  availableSimulationsCount: number;
  unavailableSimulationsCount: number;
  clinicallyReviewedCount: number;
  simulations: AnatomySimulationDefinition[];
}

export type SimulationPlaybackStatus = 'idle' | 'running' | 'paused' | 'completed';

export interface SimulationPlaybackState {
  simulationId: string;
  status: SimulationPlaybackStatus;
  stepIndex: number;
  visitedStepIds: string[];
  parameters: Record<string, number>;
}

export interface SimulationProgressRecord {
  simulationId: string;
  anatomicalSystem: SimulationSystemId;
  startedAt: string;
  lastVisitedAt: string;
  exploredStepIds: string[];
  completed: boolean;
  completedAt: string | null;
}
