import type { LocalizedList, LocalizedText, TranslationStatus } from './localization';

export type Vector3Tuple = readonly [number, number, number];

export type AnatomicalSystemId =
  | 'skeletal'
  | 'muscular'
  | 'organs'
  | 'ligaments'
  | 'cardiovascular'
  | 'respiratory'
  | 'nervous'
  | 'digestive'
  | 'urinary'
  | 'endocrine'
  | 'lymphatic'
  | 'integumentary';

export type AnatomicalPlane = 'sagittal' | 'coronal' | 'transverse';

export type Laterality = 'unpaired' | 'bilateral' | 'left' | 'right';

export type BodyRegion =
  | 'head-and-neck'
  | 'thorax'
  | 'abdomen'
  | 'pelvis-and-perineum'
  | 'upper-limb'
  | 'lower-limb'
  | 'back';

export type AnatomicalRelationshipType =
  | 'articulates-with'
  | 'innervated-by'
  | 'supplied-by'
  | 'drained-by'
  | 'adjacent-to'
  | 'part-of'
  | 'contains';

export type ModelFormat = 'glb' | 'gltf';

export type AssetVerificationStatus =
  | 'awaiting-licensed-asset'
  | 'under-scientific-review'
  | 'verified';

export type CameraViewPreset =
  | 'anterior'
  | 'posterior'
  | 'lateral-left'
  | 'lateral-right'
  | 'superior'
  | 'inferior'
  | 'isometric';

export interface AnatomicalTerminology {
  readonly preferredName: LocalizedText;
  readonly latinName: string;
  /** Official Terminologia Anatomica (TA2) identifier when assigned. */
  readonly terminologiaAnatomicaCode?: string;
  readonly synonyms?: LocalizedList;
  readonly pronunciationGuide?: string;
}

export interface AnatomicalLocation {
  readonly region: BodyRegion;
  readonly subregion?: LocalizedText;
  readonly laterality: Laterality;
  readonly primaryPlane?: AnatomicalPlane;
  readonly surfaceLandmarks?: LocalizedList;
}

export interface AnatomicalRelationship {
  readonly relatedStructureId: string;
  readonly relationshipType: AnatomicalRelationshipType;
  readonly description?: LocalizedText;
}

export interface AcademicReference {
  readonly id: string;
  readonly title: string;
  readonly authors: readonly string[];
  readonly publisher?: string;
  readonly edition?: string;
  readonly year?: number;
  readonly isbnOrDoi?: string;
  readonly url?: string;
}

export interface StructureInformation {
  readonly structureId: string;
  readonly summary: LocalizedText;
  readonly educationalDescription: LocalizedText;
  readonly functions: LocalizedList;
  readonly clinicalNotes?: LocalizedText;
  readonly relatedStructures: readonly AnatomicalRelationship[];
  readonly references: readonly AcademicReference[];
  readonly translationStatus: TranslationStatus;
  readonly scientificallyReviewed: boolean;
  readonly lastReviewedAt?: string;
}

export interface CameraFocusTarget {
  readonly position: Vector3Tuple;
  readonly target: Vector3Tuple;
  readonly minDistance?: number;
  readonly maxDistance?: number;
}

export interface AnatomicalStructure {
  readonly id: string;
  readonly slug: string;
  readonly systemId: AnatomicalSystemId;
  readonly layerId: string;
  /** Exact mesh/node identifier inside the future GLB/glTF scene graph. */
  readonly meshNodeName: string;
  readonly terminology: AnatomicalTerminology;
  readonly location: AnatomicalLocation;
  readonly parentStructureId?: string;
  readonly childStructureIds: readonly string[];
  readonly cameraFocus?: CameraFocusTarget;
  readonly information?: StructureInformation;
}

export interface AnatomicalLayer {
  readonly id: string;
  readonly name: LocalizedText;
  readonly systemId: AnatomicalSystemId;
  /** Anatomical depth order (0 = superficial, higher = deeper). */
  readonly depthOrder: number;
  readonly visible: boolean;
  readonly opacity: number;
  readonly selectable: boolean;
  /** Prefix or collection name used to map meshes inside GLB/glTF hierarchies. */
  readonly meshGroupKey: string;
  readonly description?: LocalizedText;
}

export interface AnatomicalSystem {
  readonly id: AnatomicalSystemId;
  readonly slug: string;
  readonly name: LocalizedText;
  readonly latinName: string;
  readonly summary: LocalizedText;
  readonly moduleRoute: string;
  readonly layerIds: readonly string[];
  readonly assetStatus: AssetVerificationStatus;
  readonly priorityMilestone: 'core' | 'extended';
}

export interface ModelLicenseMetadata {
  readonly provider: string;
  readonly licenseType: string;
  readonly attributionRequired: boolean;
  readonly attributionText?: string;
}

export interface AnatomyModel {
  readonly id: string;
  readonly name: LocalizedText;
  readonly version: string;
  readonly format: ModelFormat;
  /** Null until a licensed, scientifically verified GLB/glTF asset is integrated. */
  readonly sourceUrl: string | null;
  readonly dracoCompressed: boolean;
  readonly ktx2Textures: boolean;
  readonly verificationStatus: AssetVerificationStatus;
  readonly license?: ModelLicenseMetadata;
  readonly unitScaleMeters: number;
  readonly defaultCamera: CameraFocusTarget;
  readonly supportedSystemIds: readonly AnatomicalSystemId[];
  readonly layerIds: readonly string[];
}

export interface AnatomyViewerState {
  readonly activeSystemId: AnatomicalSystemId | 'all';
  readonly selectedStructureId: string | null;
  readonly hoveredStructureId: string | null;
  readonly cameraPreset: CameraViewPreset;
  readonly showReferenceGrid: boolean;
  readonly showAnatomicalAxes: boolean;
  readonly wireframeMode: boolean;
  readonly locale: 'en' | 'so';
}
