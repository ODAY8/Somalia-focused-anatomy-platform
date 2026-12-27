import type { EducationalDomainSystem } from './anatomyExplanation';

export type RelationshipType =
  // Musculoskeletal
  | 'muscle_origin'
  | 'muscle_insertion'
  | 'tendon_attachment'
  | 'ligament_attachment'
  | 'articulates_with'
  // Cardiovascular
  | 'arterial_branch_of'
  | 'venous_tributary_of'
  | 'supplies_blood_to'
  | 'drains_blood_from'
  // Nervous
  | 'branch_of_nerve'
  | 'nerve_supply'
  | 'innervates'
  | 'pathway_through'
  // General anatomical / spatial / visceral
  | 'superior_to'
  | 'inferior_to'
  | 'anterior_to'
  | 'posterior_to'
  | 'medial_to'
  | 'lateral_to'
  | 'adjacent_to'
  | 'passes_through'
  | 'surrounds'
  | 'supports'
  | 'connects_to';

export type RelationshipCategory =
  | 'attachments'
  | 'blood_supply'
  | 'nerve_supply'
  | 'spatial'
  | 'organ'
  | 'other';

export type RelationshipEvidenceStatus =
  | 'evidence_available'
  | 'insufficient_evidence';

export type RelationshipReviewStatus =
  | 'not_started'
  | 'pending_clinical_review'
  | 'clinically_reviewed';

export interface RelationshipSourceReference {
  sourceId: string;
  title: string;
  authorOrOrganization: string;
  publicationOrEdition: string;
  directUrl: string;
  relevantSection: string;
  accessDate: string;
  supportedRelationship: string;
}

export interface AnatomyRelationshipRecord {
  relationshipId: string;
  sourceConceptId: string;
  targetConceptId: string;
  relationshipType: RelationshipType;
  category: RelationshipCategory;
  /** Distinguishes direct anatomical/structural connection from purely spatial proximity */
  isDirectConnection: boolean;
  relationshipDescription: string;
  anatomicalSystem: EducationalDomainSystem;
  evidenceReferences: RelationshipSourceReference[];
  evidenceStatus: RelationshipEvidenceStatus;
  reviewStatus: RelationshipReviewStatus;
  laterality: 'Bilateral' | 'Left' | 'Right' | 'Midline';
  spatialContext: string;
  sourceNotes: string;
}

export interface AnatomyRelationshipsDatabase {
  version: string;
  generatedAt: string;
  policyNote: string;
  totalRelationships: number;
  clinicallyReviewedCount: number;
  countsByType: Partial<Record<RelationshipType, number>>;
  countsByCategory: Record<RelationshipCategory, number>;
  countsBySystem: Record<EducationalDomainSystem, number>;
  relationships: AnatomyRelationshipRecord[];
}
