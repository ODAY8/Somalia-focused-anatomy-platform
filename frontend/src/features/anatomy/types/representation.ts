import type { AnatomicalSystemId, CameraFocusTarget } from '@/types/anatomy';
import type { LocalizedList, LocalizedText } from '@/types/localization';
import type { MetadataVerificationStatus } from './skeletalMetadata';

/**
 * Biological anatomical representation for 3D model selection.
 * `male` remains the default representation.
 */
export type AnatomicalRepresentation = 'male' | 'female';

/**
 * Viewer display mode allowing single-representation viewing or side-by-side comparison.
 */
export type AnatomyViewMode = 'male' | 'female' | 'compare';

export type RepresentationAssetStatus =
  | 'available'
  | 'pending-asset'
  | 'regional-only';

/**
 * Distinguishes structures shared across sexes, structures with documented
 * population-level average variation, and sex-specific anatomical structures.
 */
export type AnatomicalSexScope =
  | 'shared'
  | 'sex-variable'
  | 'male-specific'
  | 'female-specific';

export interface AssetSourceProvenance {
  readonly name: string;
  readonly url?: string;
  readonly revision?: string;
  readonly subjectNote: string;
}

export interface AssetLicenseRecord {
  readonly name: string;
  readonly spdxId: string;
  readonly url: string;
  readonly shareAlikeRequired: boolean;
  readonly attributionText: string;
}

export type MeshMappingRegistryKey =
  | 'skeletal-glb-108'
  | 'skeletal-female-hra-39'
  | 'muscular-glb-126'
  | 'muscular-female-du-128'
  | 'marrow-canonical-extras'
  | 'pending';

export type MetadataMappingRegistryKey =
  | 'skeletal-metadata-v1'
  | 'muscular-metadata-v1'
  | 'pending';

/**
 * Explicit anatomical coordinate-frame policy identifier.
 *
 * - `marrow-male-standing-v1`: Native Marrow male shared frame (scale 1.0, origin [0,0,0], Y: 0.00–1.744 m).
 * - `marrow-female-standing-v1`: Native Marrow female shared frame (scale 1.0, origin [0,0,0], Y: 0.00–1.667 m).
 * - `du-vhf-lower-extremity-v1`: University of Denver Visible Human Female regional lower-extremity frame
 *   (scale 1.0, origin [0,0,0], Y: 0.00–1.1666 m; 76 muscles + 52 contextual structures co-registered).
 * - `hra-female-pelvis-spine-v1`: Specialist NIH HRA v1.5 female pelvis & C1–L6 spine frame (standalone only).
 * - `legacy-anatomy-atlas-male-v1`: Legacy Anatomy Atlas male muscular.glb (2.00 m native height;
 *   standalone 1.75 m framing or explicit documented bridge onto `marrow-male-standing-v1`).
 * - `standalone-normalized-175`: Legacy/local-upload standalone inspection framing (never overlaid).
 */
export type CoordinateFrameId =
  | 'marrow-male-standing-v1'
  | 'marrow-female-standing-v1'
  | 'du-vhf-lower-extremity-v1'
  | 'hra-female-pelvis-spine-v1'
  | 'legacy-anatomy-atlas-male-v1'
  | 'standalone-normalized-175';

export type AssetScope = 'whole-body' | 'regional';

export type AssetCompression = 'meshopt' | 'draco' | 'uncompressed';

export type AssetLod = 'lo' | 'hi';

export type AnatomicalBodyRegion =
  | 'whole-body'
  | 'head'
  | 'neck'
  | 'thorax'
  | 'abdomen'
  | 'pelvis'
  | 'back'
  | 'upper-limb'
  | 'lower-limb';

export interface RegionalTileAsset {
  readonly region: Exclude<AnatomicalBodyRegion, 'whole-body'>;
  readonly assetPath: string;
  readonly lod: 'hi';
  readonly byteSize: number;
  readonly nodeCount: number;
  readonly sha256: string;
}

export interface SubLayerAssetDescriptor {
  readonly id: string;
  readonly label: string;
  readonly assetPath: string;
  readonly sha256: string;
  readonly nodeCount?: number;
}

/**
 * Reusable, system-agnostic asset configuration supporting Male and Female
 * representations, whole-body and regional assets, coordinate-frame policies,
 * progressive regional LOD tiles, and opt-in clinical material assignment.
 */
export interface AnatomicalAssetConfig {
  readonly id: string;
  readonly systemId: AnatomicalSystemId;
  readonly representation: AnatomicalRepresentation;
  readonly assetPath: string | null;
  readonly status: RepresentationAssetStatus;
  readonly source: AssetSourceProvenance;
  readonly license: AssetLicenseRecord | null;
  readonly meshMappingKey: MeshMappingRegistryKey;
  readonly metadataMappingKey: MetadataMappingRegistryKey;
  readonly defaultCamera: CameraFocusTarget;
  readonly meshCount: number | null;
  readonly sha256?: string;
  readonly pendingReason?: string;
  readonly candidateSourceNote?: string;
  /** Whole-body vs. regional anatomical coverage. Defaults to 'whole-body' when omitted. */
  readonly scope?: AssetScope;
  /** Explicit regional scope badge label for regional assets (never mislabeled as whole-body). */
  readonly regionalScopeLabel?: string;
  /** Explicit coordinate-frame policy governing scale, origin, and multi-system overlay compatibility. */
  readonly coordinateFrame?: CoordinateFrameId;
  /** Geometry compression format for loader diagnostics. */
  readonly compression?: AssetCompression;
  /** Level-of-detail tier for Marrow whole-body (.lo) vs. regional detail (.hi) assets. */
  readonly lod?: AssetLod;
  /**
   * Opt-in flag enabling the Clinical Tissue Material Registry for single-material
   * Marrow GLBs. Existing production models MUST keep this false/omitted so their
   * original materials and textures are never recolored.
   */
  readonly useClinicalMaterialRegistry?: boolean;
  /** Optional progressive high-detail regional tiles sharing the same coordinateFrame. */
  readonly regionalTiles?: readonly RegionalTileAsset[];
  /** Optional companion sub-layer GLBs (e.g., lymphoid alongside organs) in the same frame. */
  readonly subLayerAssetPaths?: readonly SubLayerAssetDescriptor[];
  /** Optional ID of a separate specialist high-detail asset (never overlaid cross-frame). */
  readonly companionDetailAssetId?: string;
}

export interface SystemComparisonReadiness {
  readonly systemId: AnatomicalSystemId;
  readonly male: AnatomicalAssetConfig;
  readonly female: AnatomicalAssetConfig;
  readonly bothAvailable: boolean;
}

/**
 * Verified comparative educational note explaining documented population-level
 * anatomical differences while explicitly distinguishing them from individual variation.
 */
export interface ComparativeAnatomyNote {
  readonly id: string;
  readonly systemId: AnatomicalSystemId;
  /** Canonical structure IDs (skeletal `glbId` or muscular `regionKey`) linked to this note. */
  readonly structureIds: readonly string[];
  readonly title: LocalizedText;
  readonly sexScope: AnatomicalSexScope;
  readonly summary: LocalizedText;
  readonly documentedDifferences: LocalizedList;
  readonly individualVariationNote: LocalizedText;
  readonly referenceIds: readonly string[];
  readonly verificationStatus: MetadataVerificationStatus;
}
