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

export type SomaliSourceCategory =
  | 'somali_health_education'
  | 'somali_medical_dictionary'
  | 'somali_university_institution'
  | 'international_anatomical_nomenclature'
  | 'peer_reviewed_or_clinical_glossary'
  | 'baseline_3d_nomenclature'
  | 'unverified_community_excluded';

export type SomaliSourceAccessStatus =
  | 'accessible_online'
  | 'print_library_only'
  | 'institutional_outreach_required'
  | 'not_available_in_somali'
  | 'excluded_by_policy';

export type SomaliSourceLicenceClassification =
  | 'reference_only'
  | 'reproducible_attributed'
  | 'excluded_unverified';

export type SomaliSourceVerificationStatus =
  | 'verified_reference_only'
  | 'verified_reproducible_attributed'
  | 'cataloged_acquisition_required'
  | 'institutional_outreach_pending'
  | 'not_available_in_somali'
  | 'excluded_unverified';

export interface SomaliTerminologySource {
  sourceId: string;
  sourceCategory: SomaliSourceCategory;
  name: string;
  institution: string;
  author: string;
  publicationTitle: string;
  publicationDate: string;
  urlOrReference: string;
  accessDate: string;
  language: string[];
  terminologyCoverage: string;
  reliability: string;
  accessStatus: SomaliSourceAccessStatus;
  accessNotes: string;
  licenceClassification: SomaliSourceLicenceClassification;
  permittedUse: string;
  verificationStatus: SomaliSourceVerificationStatus;
  linkedCitationId: string | null;
}

export interface SomaliTerminologySourcesDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  summary: {
    totalCatalogedSources: number;
    accessibleOnlineCount: number;
    inaccessibleOrAcquisitionRequiredCount: number;
    excludedUnverifiedCount: number;
    linkedToCitationsRegistryCount: number;
  };
  sources: SomaliTerminologySource[];
}

export type SomaliPilotResearchStatus =
  | 'not_researched'
  | 'research_in_progress'
  | 'evidence_found'
  | 'proposal_pending_review'
  | 'insufficient_evidence'
  | 'medical_review_pending'
  | 'language_review_pending'
  | 'reviewed_somali';

export type SomaliPilotIndependentReviewStatus =
  | 'not_started'
  | 'medical_review_pending'
  | 'language_review_pending'
  | 'approved'
  | 'rejected';

export interface SomaliPilotSourceEvidence {
  originalSomaliTerm: string;
  sourceId: string;
  documentTitle: string;
  directUrl: string;
  directUrlStatus: string;
  pageOrSectionReference: string;
  accessDate: string;
  sourceLocation: string;
  originalContext: string;
  englishAnatomicalEquivalent: string;
  anatomicalInterpretation: string;
  evidenceQuality: string;
  outstandingQuestions: string[];
}

export interface SomaliPilotClinicalAmbiguity {
  hasAmbiguity: boolean;
  ambiguityType: string | null;
  summary: string;
  requiresQualifiedMedicalReview: boolean;
}

export interface SomaliPilotAnatomicalAudit {
  auditedAgainst: string;
  recordedRegistryLaterality: string;
  authoritativeLaterality: string;
  recordedRegistrySystem: string;
  authoritativeSystemNote: string;
  auditStatus: string;
  productionRegistryUnchanged: boolean;
}

export interface SomaliPilotRegionalAlternative {
  term: string;
  regionOrVariety: string;
  sourceId: string;
  context: string;
  reviewStatus: 'pending_review' | 'approved' | 'rejected';
}

export interface SomaliPilotRecord {
  canonicalConceptId: string;
  englishPreferredTerm: string;
  verifiedLatinTerm: string | null;
  researchStatus: SomaliPilotResearchStatus;
  somaliProposedTerm: string | null;
  somaliExplanation: string | null;
  clinicalAmbiguity: SomaliPilotClinicalAmbiguity | null;
  sourceReferences: string[];
  sourceEvidence: SomaliPilotSourceEvidence[];
  regionalAlternatives: SomaliPilotRegionalAlternative[];
  anatomicalContext: {
    system: SystemKey;
    domainGroup: ReviewDomainGroup;
    bodyRegion: string;
    laterality: 'Bilateral' | 'Left' | 'Right' | 'Midline';
    granularity: StructureGranularity;
    researchPriority: 'P1' | 'P2';
    requiredEvidence: string;
    maleMeshCount: number;
    femaleMeshCount: number;
    anatomicalAudit?: SomaliPilotAnatomicalAudit;
  };
  medicalReviewStatus: SomaliPilotIndependentReviewStatus;
  languageReviewStatus: SomaliPilotIndependentReviewStatus;
  reviewerIdentity: string | null;
  reviewNotes: string;
  researchConfidence: 'high' | 'medium' | 'low' | 'insufficient';
  lastUpdated: string;
}

export interface SomaliTerminologyPilotDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalPilotConcepts: number;
  approvedCount: number;
  proposalsPendingReviewCount: number;
  insufficientEvidenceCount: number;
  humanReviewersEnrolled: number;
  countsByStatus: Record<SomaliPilotResearchStatus, number>;
  countsByResearchStatus: Record<SomaliPilotResearchStatus, number>;
  countsByMedicalReviewStatus: Record<'not_started' | 'medical_review_pending' | 'approved' | 'rejected', number>;
  countsByLanguageReviewStatus: Record<'not_started' | 'language_review_pending' | 'approved' | 'rejected', number>;
  countsByDomainGroup: Partial<Record<ReviewDomainGroup, number>>;
  records: SomaliPilotRecord[];
}

export interface SomaliExpansionSourceEvidence {
  originalSomaliTerm: string;
  sourceId: string;
  documentTitle: string;
  directUrl: string;
  directUrlStatus: string;
  pageOrSectionReference: string;
  originalContext: string;
  accessDate: string;
  sourceLicence: string;
  permittedUse: string;
  evidenceQuality: string;
  researcherNotes: string;
  conflictingTerminology: string[];
  unresolvedAnatomicalAmbiguity: string | null;
}

export interface SomaliExpansionRecord {
  canonicalConceptId: string;
  englishPreferredTerm: string;
  verifiedLatinTerm: string | null;
  anatomicalSystem: SystemKey;
  domainGroup: ReviewDomainGroup;
  bodyRegion: string;
  laterality: 'Bilateral' | 'Left' | 'Right' | 'Midline';
  researchPriority: 'P1' | 'P2';
  researchStatus: SomaliPilotResearchStatus;
  somaliProposedTerm: string | null;
  somaliExplanation: string | null;
  requiredSourceTypes: string[];
  sourceReferences: string[];
  sourceEvidence: SomaliExpansionSourceEvidence[];
  regionalAlternatives: SomaliPilotRegionalAlternative[];
  medicalReviewStatus: SomaliPilotIndependentReviewStatus;
  languageReviewStatus: SomaliPilotIndependentReviewStatus;
  reviewerIdentity: string | null;
  researchConfidence: 'high' | 'medium' | 'low' | 'insufficient';
  researchGaps: string;
  lastUpdated: string;
}

export interface SomaliTerminologyExpansionDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalActiveCanonicalConcepts: number;
  excludedArchivedRollbackConcepts: number;
  expansionConceptCount: number;
  pilotConceptCount: number;
  totalResearchedConcepts: number;
  humanReviewersEnrolled: number;
  expansionCounts: {
    byResearchStatus: Record<SomaliPilotResearchStatus, number>;
    byMedicalReviewStatus: Record<'not_started' | 'medical_review_pending' | 'approved' | 'rejected', number>;
    byLanguageReviewStatus: Record<'not_started' | 'language_review_pending' | 'approved' | 'rejected', number>;
    byDomainGroup: Partial<Record<ReviewDomainGroup, number>>;
  };
  combinedPriority100Summary: {
    totalResearched: number;
    byResearchStatus: Record<SomaliPilotResearchStatus, number>;
    byMedicalReviewStatus: Record<'not_started' | 'medical_review_pending' | 'approved' | 'rejected', number>;
    byLanguageReviewStatus: Record<'not_started' | 'language_review_pending' | 'approved' | 'rejected', number>;
    progressBySystem: Record<
      string,
      { researched: number; withEvidence: number; insufficientEvidence: number; approved: number }
    >;
  };
  records: SomaliExpansionRecord[];
}
