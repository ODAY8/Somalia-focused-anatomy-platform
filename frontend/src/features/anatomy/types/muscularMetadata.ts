import type { LocalizedList, LocalizedText } from '@/types/localization';
import type { MetadataVerificationStatus } from './skeletalMetadata';

export type MuscleLaterality = 'left' | 'right' | 'midline';

export type MuscleLayerDepth = 'superficial' | 'deep' | 'tendon' | 'context';

export type AnatomicalAspect = 'anterior' | 'posterior' | 'lateral' | 'medial';

export type MuscularRegion =
  | 'thorax'
  | 'shoulder'
  | 'arm'
  | 'forearm'
  | 'abdomen'
  | 'back'
  | 'gluteal'
  | 'thigh'
  | 'leg';

export type MuscleGroupId =
  | 'chest'
  | 'front-shoulders'
  | 'rear-shoulders'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abdominals'
  | 'obliques'
  | 'traps'
  | 'traps-middle'
  | 'lats'
  | 'lowerback'
  | 'glutes'
  | 'quads'
  | 'adductors'
  | 'hamstrings'
  | 'tibialis'
  | 'calves';

export type MuscleActionCategory =
  | 'flexion'
  | 'extension'
  | 'abduction'
  | 'adduction'
  | 'rotation'
  | 'pronation'
  | 'supination'
  | 'elevation'
  | 'depression';

export type QuizDifficulty = 'foundational' | 'intermediate' | 'advanced';

/**
 * Strongly typed anatomical metadata record for a human muscular structure.
 * Supports English primary content and future Somali (`so`) faculty translations.
 */
export interface MuscleStructureRecord {
  readonly id: string;
  readonly officialName: LocalizedText;
  readonly latinName: string;
  readonly commonName: LocalizedText;
  readonly region: MuscularRegion;
  readonly muscleGroup: MuscleGroupId;
  readonly aspect: AnatomicalAspect;
  readonly layerDepth: Exclude<MuscleLayerDepth, 'context'>;
  readonly origin: LocalizedList;
  readonly insertion: LocalizedList;
  readonly mainActions: LocalizedList;
  readonly actionCategories: readonly MuscleActionCategory[];
  readonly innervation: LocalizedText;
  readonly bloodSupply?: LocalizedText;
  /** Canonical skeletal.glb `glbId` keys for direct cross-system bone navigation. */
  readonly relatedBoneIds: readonly string[];
  readonly relatedJoints: LocalizedList;
  readonly clinicalRelevance: LocalizedText;
  readonly description: LocalizedText;
  readonly quizExplanation: LocalizedText;
  readonly difficulty: QuizDifficulty;
  readonly referenceIds: readonly string[];
  readonly verificationStatus: MetadataVerificationStatus;
}

/**
 * Exact 1-to-1 mapping from an individual GLB mesh node inside `muscular.glb`
 * to its Z-Anatomy provenance and canonical muscular metadata record (if verified).
 */
export interface MuscularGlbMeshMappingEntry {
  readonly glbMeshName: string;
  readonly manifestId: string;
  readonly regionKey: string;
  readonly sourceName: string;
  readonly label: string;
  readonly laterality: MuscleLaterality;
  readonly region: MuscularRegion;
  readonly muscleGroup: MuscleGroupId;
  readonly aspect: AnatomicalAspect;
  readonly layerDepth: MuscleLayerDepth;
  readonly metadataId: string | null;
  readonly focusDirection?: readonly [number, number, number];
}

export interface RelatedBoneLink {
  readonly skeletalGlbNodeName: string;
  readonly label: string;
}

export interface ResolvedMuscularStructure {
  readonly glbMeshName: string;
  readonly regionKey: string;
  readonly sourceName: string;
  readonly laterality: MuscleLaterality;
  readonly displayName: string;
  readonly officialNameWithSide: string;
  readonly commonName: string | null;
  readonly latinName: string | null;
  readonly region: MuscularRegion;
  readonly muscleGroup: MuscleGroupId;
  readonly aspect: AnatomicalAspect;
  readonly layerDepth: MuscleLayerDepth;
  readonly verificationStatus: MetadataVerificationStatus;
  readonly record: MuscleStructureRecord | null;
  readonly relatedBoneLinks: readonly RelatedBoneLink[];
  readonly references: readonly import('./skeletalMetadata').AnatomicalReferenceSource[];
}

export interface MuscularGuidedStep {
  readonly glbMeshName: string;
  readonly focusPrompt: LocalizedText;
  readonly explanation: LocalizedText;
}

export interface MuscularGuidedTrack {
  readonly id: string;
  readonly title: LocalizedText;
  readonly description: LocalizedText;
  readonly category: string;
  readonly learningObjectives: LocalizedList;
  readonly steps: readonly MuscularGuidedStep[];
}

export interface MuscleActionLearningModule {
  readonly action: MuscleActionCategory;
  readonly label: LocalizedText;
  readonly definition: LocalizedText;
  readonly primaryJoints: LocalizedList;
  readonly planeSummary: LocalizedText;
  /** Canonical verified MuscleStructureRecord IDs performing this action. */
  readonly muscleRecordIds: readonly string[];
}

export interface MuscularSessionProgress {
  readonly inspectedMeshNames: readonly string[];
  readonly completedGuidedTrackIds: readonly string[];
  readonly quizAttempts: number;
  readonly quizCorrect: number;
  readonly quizByDifficulty: Readonly<
    Record<QuizDifficulty, { readonly attempts: number; readonly correct: number }>
  >;
  readonly lastUpdatedAt: string | null;
}
