import type { SystemKey } from './anatomy';
import type { MuscleSubcategory } from '../utils/muscleCategories';

/**
 * Independent verification status for anatomical terminology (names, Latin, TA2/FMA IDs).
 * Kept strictly separate from clinical/educational prose verification.
 */
export type TerminologyVerificationStatus =
  | 'unreviewed_auto'
  | 'needs_review'
  | 'source_verified';

/**
 * Independent verification status for clinical/educational definitions and notes.
 * May ONLY be set to 'clinically_reviewed' when reviewedBy, reviewedAt, and valid citationIds exist.
 */
export type ClinicalReviewStatus =
  | 'unreviewed_auto'
  | 'needs_review'
  | 'clinically_reviewed';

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

export interface SourceCitation {
  citationId: string;
  title: string;
  authorOrOrg: string;
  url?: string;
  licence: string;
  contentType: CitationContentType;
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

export interface TerminologyRegistryRecord {
  /** Exact immutable 3D mesh lookup ID matching public/data/anatomy_data.json */
  id: string;
  canonicalConceptId: string;
  system: SystemKey;
  side: 'Left' | 'Right' | 'Midline';
  structureCategory: StructureCategory;
  lifecycleStatus: LifecycleStatus;

  /** Authoritative identifiers — null unless verified against a permitted Tier-1 source */
  ta2Id: string | null;
  fmaId: string | null;
  verifiedLatinTerm: string | null;
  synonyms: {
    en: string[];
    la: string[];
  };
  bodyRegion: BodyRegion | null;

  /** Independent terminology vs. clinical verification tracks */
  terminologyStatus: TerminologyVerificationStatus;
  terminologyFlags: string[];
  terminologyCitationIds: string[];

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
  concepts: Record<string, CanonicalConcept>;
  records: Record<string, TerminologyRegistryRecord>;
}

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
  citationIds: string[];
  translatedBy?: string;
  reviewedBy?: string;
  reviewedAt?: string;
}

export interface SomaliLocalizationDatabase {
  version: string;
  generatedAt: string;
  fallbackLabel: string;
  lateralityLabelsReviewed: boolean;
  lateralityLabels: {
    Left: string | null;
    Right: string | null;
    Midline: string | null;
  };
  entries: Record<string, SomaliConceptEntry>;
}
