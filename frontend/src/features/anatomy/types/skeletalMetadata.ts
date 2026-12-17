import type { LocalizedList, LocalizedText } from '@/types/localization';

export type SkeletalLaterality = 'left' | 'right' | 'midline';

export type BoneClassification =
  | 'long-bone'
  | 'short-bone'
  | 'flat-bone'
  | 'irregular-bone'
  | 'sesamoid-bone'
  | 'bone-group'
  | 'cartilage'
  | 'dentition'
  | 'unclassified';

export type SkeletalRegion =
  | 'cranium'
  | 'facial-skeleton'
  | 'vertebral-column'
  | 'thoracic-cage'
  | 'pectoral-girdle'
  | 'upper-limb'
  | 'pelvic-girdle'
  | 'lower-limb'
  | 'laryngeal-and-hyoid'
  | 'auditory-ossicles';

export type MetadataVerificationStatus =
  | 'verified-reference'
  | 'indexed-pending-review'
  | 'unmapped';

export interface AnatomicalReferenceSource {
  readonly id: string;
  readonly title: string;
  readonly authors: readonly string[];
  readonly publisher: string;
  readonly edition?: string;
  readonly year: number;
  readonly url?: string;
  readonly license?: string;
}

/**
 * Canonical anatomical metadata record for a skeletal structure (or composite
 * upstream mesh group). Supports English descriptions and future Somali (`so`)
 * faculty translations.
 */
export interface SkeletalStructureRecord {
  readonly id: string;
  readonly officialName: LocalizedText;
  readonly latinName: string;
  readonly commonName: LocalizedText;
  readonly region: SkeletalRegion;
  readonly locationSummary: LocalizedText;
  readonly classification: BoneClassification;
  readonly isCompositeGroup: boolean;
  readonly description: LocalizedText;
  readonly mainFunctions: LocalizedList;
  readonly articulations: LocalizedList;
  readonly clinicalRelevance: LocalizedText;
  readonly referenceIds: readonly string[];
  readonly verificationStatus: MetadataVerificationStatus;
}

/**
 * Exact 1-to-1 binding between an individual GLB node inside `skeletal.glb`
 * and a canonical `SkeletalStructureRecord` (if mapped). Preserves left/right
 * and midline distinctions independently.
 */
export interface GlbMeshMappingEntry {
  readonly glbNodeName: string;
  readonly glbId: string;
  readonly laterality: SkeletalLaterality;
  readonly metadataId: string | null;
  readonly region: SkeletalRegion;
  readonly classification: BoneClassification;
  readonly isCompositeGroup: boolean;
  readonly mappingNote?: string;
}

/**
 * Runtime resolved view combining a GLB mesh mapping entry with its
 * canonical anatomical metadata record (when available) and references.
 */
export interface ResolvedSkeletalStructure {
  readonly glbNodeName: string;
  readonly glbId: string;
  readonly laterality: SkeletalLaterality;
  readonly displayName: string;
  readonly officialNameWithSide: string;
  readonly commonName: string | null;
  readonly latinName: string | null;
  readonly region: SkeletalRegion;
  readonly classification: BoneClassification;
  readonly isCompositeGroup: boolean;
  readonly verificationStatus: MetadataVerificationStatus;
  readonly mappingNote?: string;
  readonly record: SkeletalStructureRecord | null;
  readonly references: readonly AnatomicalReferenceSource[];
}

export type AnatomyLearningMode = 'explore' | 'guided' | 'quiz' | 'actions';

export interface GuidedLearningStep {
  readonly glbNodeName: string;
  readonly focusPrompt: LocalizedText;
}

export interface GuidedLearningTrack {
  readonly id: string;
  readonly title: LocalizedText;
  readonly description: LocalizedText;
  readonly region: SkeletalRegion | 'axial' | 'appendicular';
  readonly steps: readonly GuidedLearningStep[];
}

export interface SkeletalSessionProgress {
  readonly inspectedNodeNames: readonly string[];
  readonly completedGuidedTrackIds: readonly string[];
  readonly quizAttempts: number;
  readonly quizCorrect: number;
  readonly lastUpdatedAt: string | null;
}
