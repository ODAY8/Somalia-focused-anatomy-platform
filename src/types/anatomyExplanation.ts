import type { SystemKey } from './anatomy';

/**
 * Independent workflow states for educational content research, authoring, and clinical review.
 * Research evidence and authored summaries NEVER imply clinical approval.
 */
export type ExplanationReviewState =
  | 'not_started'
  | 'research_in_progress'
  | 'evidence_available'
  | 'pending_clinical_review'
  | 'clinically_reviewed';

export type EducationalDomainSystem =
  | 'skeletal'
  | 'muscular'
  | 'cardiovascular'
  | 'nervous'
  | 'respiratory'
  | 'digestive'
  | 'urinary'
  | 'reproductive';

export interface ExplanationSourceReference {
  sourceId: string;
  title: string;
  authorOrOrganization: string;
  publicationOrEdition: string;
  directUrl: string;
  relevantSection: string;
  accessDate: string;
  evidenceSupportedClaims: string[];
  licenceOrPermittedUse: string;
}

export interface AnatomyExplanationRecord {
  /** Exact existing canonicalConceptId from public/data/terminology_registry.json */
  canonicalConceptId: string;
  preferredName: string;
  alternativeNames: string[];
  anatomicalSystem: SystemKey;
  educationalDomain: EducationalDomainSystem;
  anatomicalCategory: string;
  bodyRegion: string;

  /** Original concise educational summaries (optional when evidence is unavailable) */
  anatomicalDescription?: string;
  primaryFunction?: string;
  anatomicalLocation?: string;
  anatomicalRelationships?: string;
  bloodSupply?: string;
  nerveSupply?: string;
  clinicalRelevance?: string;
  clinicalExamples?: string[];

  sourceReferences: ExplanationSourceReference[];

  /** Strictly independent governance tracks */
  researchStatus: ExplanationReviewState;
  contentReviewStatus: ExplanationReviewState;
  clinicalReviewStatus: ExplanationReviewState;
  reviewerIdentity: string | null;
  reviewerNotes: string | null;
  evidenceGaps?: string[];
  lastUpdated: string;
}

export interface AnatomyExplanationsDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalExplanationRecords: number;
  clinicallyReviewedCount: number;
  pendingClinicalReviewCount: number;
  countsByEducationalDomain: Record<EducationalDomainSystem, number>;
  countsByContentReviewStatus: Record<ExplanationReviewState, number>;
  countsByClinicalReviewStatus: Record<ExplanationReviewState, number>;
  records: Record<string, AnatomyExplanationRecord>;
}
