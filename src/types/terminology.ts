import type { SystemKey } from './anatomy';
import type { MuscleSubcategory } from '../utils/muscleCategories';

/**
 * Verification statuses shared across terminology and clinical tracks,
 * while each track is stored and governed strictly independently.
 */
export type VerificationStatus =
  | 'unreviewed_auto'
  | 'needs_review'
  | 'source_verified'
  | 'clinically_reviewed';

export type TerminologyVerificationStatus = VerificationStatus;
export type ClinicalReviewStatus = VerificationStatus;

/**
 * Independent status for Somali localization.
 * Somali review approval NEVER implies clinical review approval of the source content.
 */
export type LocalizationStatus =
  | 'untranslated'
  | 'draft_community'
  | 'reviewed_somali';

export type LifecycleStatus = 'active' | 'archived_rollback';

export type StructureGranularity = 'individual' | 'sub_part' | 'group';

export type BodyRegion =
  | 'head_neck'
  | 'thorax'
  | 'abdomen'
  | 'pelvis_perineum'
  | 'back'
  | 'upper_limb'
  | 'lower_limb'
  | 'systemic';

export type StructureCategory =
  | MuscleSubcategory
  | 'bone'
  | 'cartilage'
  | 'organ'
  | 'nerve'
  | 'vessel'
  | 'skin_region';

export type CitationContentType =
  | 'terminology'
  | 'sourced_fact'
  | 'curated_summary'
  | 'translation'
  | 'fallback'
  | 'geometry_asset';

export type UsageClassification =
  | 'reference_only'
  | 'reproducible_attributed'
  | 'internal_fallback';

export interface SourceCitation {
  citationId: string;
  title: string;
  publisher: string;
  versionOrEdition: string;
  url?: string;
  accessedDate?: string;
  contentType: CitationContentType;
  licence: string;
  usageClassification: UsageClassification;
  permittedUseAndAttribution: string;
  notes?: string;
}

export interface CitationsDatabase {
  version: string;
  generatedAt: string;
  citations: Record<string, SourceCitation>;
}

export interface CanonicalConcept {
  canonicalConceptId: string;
  preferredEnglishName: string;
  system: SystemKey;
  parentConceptId: string | null;
  granularity: StructureGranularity;
  anatomicalVariant: boolean;
  meshBindings: {
    male: string[];
    female: string[];
  };
}

export interface OntologyProvenance {
  citationId: string;
  matchedBy: string;
  verifiedAt: string;
}

export interface TerminologyRegistryRecord {
  /** Exact immutable 3D mesh lookup ID matching public/data/anatomy_data.json */
  id: string;
  canonicalConceptId: string;
  system: SystemKey;
  side: 'Left' | 'Right' | 'Midline';
  structureCategory: StructureCategory;
  lifecycleStatus: LifecycleStatus;

  /** Preserved original source strings (never silently deleted) */
  originalSourceName: string;
  originalSourceLatin: string;
  proposedDisplayName: string;

  /** Authoritative identifiers — null unless verified against a permitted Tier-1 source */
  ta2Id: string | null;
  ta2Provenance: OntologyProvenance | null;
  fmaId: string | null;
  fmaProvenance: OntologyProvenance | null;

  /** Verified TA2 Latin term ONLY (null when unverified/fallback/corrupted) */
  verifiedLatinTerm: string | null;
  latinDisplayPolicy: 'show_verified' | 'hide_under_review';
  synonyms: {
    en: string[];
    la: string[];
  };
  bodyRegion: BodyRegion | null;

  /** Independent terminology vs. clinical verification tracks */
  terminologyStatus: TerminologyVerificationStatus;
  terminologyFlags: string[];
  terminologyCitationIds: string[];
  terminologyReviewedBy?: string;
  terminologyReviewedAt?: string;

  clinicalReviewStatus: ClinicalReviewStatus;
  clinicalCitationIds: string[];
  clinicalReviewedBy?: string;
  clinicalReviewedAt?: string;

  licenceCitationId: string;
  sourceAssets: string[];
}

export interface TerminologyRegistryDatabase {
  version: string;
  generatedAt: string;
  accounting: {
    totalAuditedRecords: number;
    productionActiveRecords: number;
    archivedRollbackRecords: number;
  };
  ontologyStatus: {
    ta2VerifiedCount: number;
    fmaVerifiedCount: number;
    limitationNote: string;
  };
  concepts: Record<string, CanonicalConcept>;
  records: Record<string, TerminologyRegistryRecord>;
}

export type LanguageMode = 'en' | 'en_so' | 'so';

export interface SomaliRegionalAlternative {
  term: string;
  regionNote?: string;
}

export interface SomaliConceptEntry {
  canonicalConceptId: string;
  somaliDisplayName: string | null;
  somaliExplanation: string | null;
  status: LocalizationStatus;
  regionalAlternatives?: SomaliRegionalAlternative[];
  translatorNotes?: string;
  evidenceRef?: string;
  translatedBy?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface SomaliLocalizationDatabase {
  version: string;
  generatedAt: string;
  supportedCanonicalConcepts: number;
  fallbackLabel: string;
  lateralityLabelsReviewed: boolean;
  lateralityLabels: {
    Left: string | null;
    Right: string | null;
    Midline: string | null;
  };
  entries: Record<string, SomaliConceptEntry>;
}
