import type { SystemKey } from './anatomy';
import type {
  BodyRegion,
  SomaliRegionalAlternative,
  StructureGranularity,
  VerificationStatus,
} from './terminology';

export type SomaliReviewStatus =
  | 'untranslated'
  | 'draft_community'
  | 'pending_medical_review'
  | 'pending_language_review'
  | 'reviewed_somali'
  | 'rejected';

export type ReviewDomainGroup =
  | 'bones_skeletal_landmarks'
  | 'muscles_muscle_groups'
  | 'organs'
  | 'cardiovascular_system'
  | 'nervous_system'
  | 'respiratory_system'
  | 'digestive_system'
  | 'urinary_reproductive_systems'
  | 'joints_ligaments_connective'
  | 'skin_other_structures';

export const REVIEW_DOMAIN_GROUP_LABELS: Record<ReviewDomainGroup, string> = {
  bones_skeletal_landmarks: 'Bones & Skeletal Landmarks',
  muscles_muscle_groups: 'Muscles & Muscle Groups',
  organs: 'Organs (General / Endocrine / Lymphatic)',
  cardiovascular_system: 'Cardiovascular System',
  nervous_system: 'Nervous System',
  respiratory_system: 'Respiratory System',
  digestive_system: 'Digestive System',
  urinary_reproductive_systems: 'Urinary & Reproductive Systems',
  joints_ligaments_connective: 'Joints, Ligaments & Connective Tissues',
  skin_other_structures: 'Skin & Other Structures',
};

export type EvidenceCategory =
  | 'authoritative_nomenclature'
  | 'medical_textbook'
  | 'published_somali_terminology'
  | 'qualified_clinician_educator'
  | 'regional_somali_source';

export interface SomaliReviewEvidenceRef {
  citationId: string;
  category: EvidenceCategory;
  locator?: string;
}

export interface SomaliReviewHistoryEvent {
  timestamp: string;
  actor: string;
  fromStatus: SomaliReviewStatus | null;
  toStatus: SomaliReviewStatus;
  note: string;
}

export interface SomaliReviewQueueRecord {
  canonicalConceptId: string;
  englishPreferredTerm: string;
  verifiedLatinTerm: string | null;
  latinVerificationStatus: VerificationStatus;
  somaliProposedTerm: string | null;
  somaliExplanation: string | null;
  anatomicalContext: {
    system: SystemKey;
    domainGroup: ReviewDomainGroup;
    granularity: StructureGranularity;
    anatomicalVariant: boolean;
    parentConceptId: string | null;
    lifecycleStatus: 'active' | 'archived_rollback';
    maleMeshIds: string[];
    femaleMeshIds: string[];
  };
  bodyRegion: BodyRegion | null;
  laterality: 'Bilateral' | 'Left' | 'Right' | 'Midline';
  regionalAlternatives: SomaliRegionalAlternative[];
  sourceReferences: SomaliReviewEvidenceRef[];
  reviewStatus: SomaliReviewStatus;
  reviewerIdentity: string | null;
  reviewerQualification: string | null;
  reviewDate: string | null;
  reviewNotes: string | null;
  rejectionReason: string | null;
  reviewHistory: SomaliReviewHistoryEvent[];
  version: string;
}

export interface SomaliLateralityReviewEntry {
  englishLabel: 'Left' | 'Right' | 'Midline';
  somaliProposedLabel: string | null;
  reviewStatus: SomaliReviewStatus;
  reviewerIdentity: string | null;
  reviewerQualification: string | null;
  reviewDate: string | null;
  sourceReferences: SomaliReviewEvidenceRef[];
  reviewNotes: string | null;
}

export interface SomaliTerminologyReviewQueueDatabase {
  version: string;
  generatedAt: string;
  totalCanonicalConcepts: number;
  lateralityLabelsReviewed: boolean;
  lateralityReview: {
    Left: SomaliLateralityReviewEntry;
    Right: SomaliLateralityReviewEntry;
    Midline: SomaliLateralityReviewEntry;
  };
  countsByGroup: Record<ReviewDomainGroup, number>;
  countsByStatus: Record<SomaliReviewStatus, number>;
  records: SomaliReviewQueueRecord[];
}
