import type {
  BoneClassification,
  GlbMeshMappingEntry,
  SkeletalLaterality,
  SkeletalRegion,
} from '../types';
import { SKELETAL_METADATA_RECORDS } from './skeletalMetadata';

export interface FemaleSkeletalMeshEntry extends GlbMeshMappingEntry {
  readonly displayTitle: string;
  readonly uberonId?: string;
}

interface RawFemaleSkeletalSpec {
  readonly glbNodeName: string;
  readonly glbId: string;
  readonly displayTitle: string;
  readonly laterality: SkeletalLaterality;
  readonly region: SkeletalRegion;
  readonly classification: BoneClassification;
  readonly uberonId?: string;
  readonly mappingNote?: string;
}

/**
 * Exhaustive 1-to-1 mapping of all 39 nodes in `frontend/public/models/skeletal-female.glb`
 * (NIH Human Reference Atlas v1.5 — Visible Human Female pelvis & vertebral column, CC BY 4.0).
 *
 * Kept strictly separate from `skeletalMeshMap.ts` (Z-Anatomy / BodyParts3D, CC BY-SA 4.0)
 * to preserve upstream license separation.
 */
const RAW_FEMALE_SKELETAL_SPECS: readonly RawFemaleSkeletalSpec[] = [
  { glbNodeName: 'VH_F_sacrum', glbId: 'sacrum', displayTitle: 'Sacrum', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0003690' },
  { glbNodeName: 'VH_F_coccyx', glbId: 'coccyx', displayTitle: 'Coccyx', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0001350' },
  { glbNodeName: 'VH_F_pubis_compact_bone_L', glbId: 'hip-bone', displayTitle: 'Pubis (Compact Bone)', laterality: 'left', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0001439', mappingNote: 'Pubic component of the left female hip bone (os coxae) in NIH HRA.' },
  { glbNodeName: 'VH_F_pubis_compact_bone_R', glbId: 'hip-bone', displayTitle: 'Pubis (Compact Bone)', laterality: 'right', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0001439', mappingNote: 'Pubic component of the right female hip bone (os coxae) in NIH HRA.' },
  { glbNodeName: 'VH_F_pubis_spongy_bone_L', glbId: 'hip-bone', displayTitle: 'Pubis (Trabecular Bone)', laterality: 'left', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0002483', mappingNote: 'Internal trabecular bone of the left female pubis.' },
  { glbNodeName: 'VH_F_pubis_spongy_bone_R', glbId: 'hip-bone', displayTitle: 'Pubis (Trabecular Bone)', laterality: 'right', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0002483', mappingNote: 'Internal trabecular bone of the right female pubis.' },
  { glbNodeName: 'VH_F_ilium_compact_bone_L', glbId: 'hip-bone', displayTitle: 'Ilium (Compact Bone)', laterality: 'left', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0001439', mappingNote: 'Iliac wing component of the left female hip bone (os coxae).' },
  { glbNodeName: 'VH_F_ilium_compact_bone_R', glbId: 'hip-bone', displayTitle: 'Ilium (Compact Bone)', laterality: 'right', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0001439', mappingNote: 'Iliac wing component of the right female hip bone (os coxae).' },
  { glbNodeName: 'VH_F_ilium_spongy_bone_L', glbId: 'hip-bone', displayTitle: 'Ilium (Trabecular Bone)', laterality: 'left', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0002483', mappingNote: 'Internal trabecular bone of the left female ilium.' },
  { glbNodeName: 'VH_F_ilium_spongy_bone_R', glbId: 'hip-bone', displayTitle: 'Ilium (Trabecular Bone)', laterality: 'right', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0002483', mappingNote: 'Internal trabecular bone of the right female ilium.' },
  { glbNodeName: 'VH_F_ischium_compact_bone_L', glbId: 'hip-bone', displayTitle: 'Ischium (Compact Bone)', laterality: 'left', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0001439', mappingNote: 'Ischial component of the left female hip bone (os coxae).' },
  { glbNodeName: 'VH_F_ischium_compact_bone_R', glbId: 'hip-bone', displayTitle: 'Ischium (Compact Bone)', laterality: 'right', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0001439', mappingNote: 'Ischial component of the right female hip bone (os coxae).' },
  { glbNodeName: 'VH_F_ischium_spongy_bone_L', glbId: 'hip-bone', displayTitle: 'Ischium (Trabecular Bone)', laterality: 'left', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0002483', mappingNote: 'Internal trabecular bone of the left female ischium.' },
  { glbNodeName: 'VH_F_ischium_spongy_bone_R', glbId: 'hip-bone', displayTitle: 'Ischium (Trabecular Bone)', laterality: 'right', region: 'pelvic-girdle', classification: 'irregular-bone', uberonId: 'UBERON:0002483', mappingNote: 'Internal trabecular bone of the right female ischium.' },
  { glbNodeName: 'VH_F_cervical_vertebra_1', glbId: 'atlas', displayTitle: 'Atlas (C1 Vertebra)', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0001092' },
  { glbNodeName: 'VH_F_cervical_vertebra_2', glbId: 'axis', displayTitle: 'Axis (C2 Vertebra)', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0001093' },
  { glbNodeName: 'VH_F_cervical_vertebra_3', glbId: 'cervical-vertebrae', displayTitle: 'Cervical Vertebra C3', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004612' },
  { glbNodeName: 'VH_F_cervical_vertebra_4', glbId: 'cervical-vertebrae', displayTitle: 'Cervical Vertebra C4', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004613' },
  { glbNodeName: 'VH_F_cervical_vertebra_5', glbId: 'cervical-vertebrae', displayTitle: 'Cervical Vertebra C5', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004614' },
  { glbNodeName: 'VH_F_cervical_vertebra_6', glbId: 'cervical-vertebrae', displayTitle: 'Cervical Vertebra C6', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004615' },
  { glbNodeName: 'VH_F_cervical_vertebra_7', glbId: 'cervical-vertebrae', displayTitle: 'Cervical Vertebra C7', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004616' },
  { glbNodeName: 'VH_F_thoracic_vertebra_1', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T1', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004626' },
  { glbNodeName: 'VH_F_thoracic_vertebra_2', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T2', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004627' },
  { glbNodeName: 'VH_F_thoracic_vertebra_3', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T3', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004628' },
  { glbNodeName: 'VH_F_thoracic_vertebra_4', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T4', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004629' },
  { glbNodeName: 'VH_F_thoracic_vertebra_5', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T5', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004630' },
  { glbNodeName: 'VH_F_thoracic_vertebra_6', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T6', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004631' },
  { glbNodeName: 'VH_F_thoracic_vertebra_7', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T7', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004632' },
  { glbNodeName: 'VH_F_thoracic_vertebra_8', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T8', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0011050' },
  { glbNodeName: 'VH_F_thoracic_vertebra_9', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T9', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004633' },
  { glbNodeName: 'VH_F_thoracic_vertebra_10', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T10', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004634' },
  { glbNodeName: 'VH_F_thoracic_vertebra_11', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T11', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004635' },
  { glbNodeName: 'VH_F_thoracic_vertebra_12', glbId: 'thoracic-vertebrae', displayTitle: 'Thoracic Vertebra T12', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004636' },
  { glbNodeName: 'VH_F_lumbar_vertebra_1', glbId: 'lumbar-vertebrae', displayTitle: 'Lumbar Vertebra L1', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004617' },
  { glbNodeName: 'VH_F_lumbar_vertebra_2', glbId: 'lumbar-vertebrae', displayTitle: 'Lumbar Vertebra L2', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004618' },
  { glbNodeName: 'VH_F_lumbar_vertebra_3', glbId: 'lumbar-vertebrae', displayTitle: 'Lumbar Vertebra L3', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004619' },
  { glbNodeName: 'VH_F_lumbar_vertebra_4', glbId: 'lumbar-vertebrae', displayTitle: 'Lumbar Vertebra L4', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004620' },
  { glbNodeName: 'VH_F_lumbar_vertebra_5', glbId: 'lumbar-vertebrae', displayTitle: 'Lumbar Vertebra L5', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', uberonId: 'UBERON:0004621' },
  { glbNodeName: 'VH_F_lumbar_vertebra_6', glbId: 'lumbar-vertebrae', displayTitle: 'Lumbar Vertebra L6 (Anatomical Variant)', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone', mappingNote: 'Normal individual anatomical variation (lumbosacral transitional vertebra / 6th lumbar segment) documented in the NIH Visible Human Female donor.' },
] as const;

export const FEMALE_SKELETAL_MESH_REGISTRY: readonly FemaleSkeletalMeshEntry[] =
  RAW_FEMALE_SKELETAL_SPECS.map((spec) => ({
    glbNodeName: spec.glbNodeName,
    glbId: spec.glbId,
    displayTitle: spec.displayTitle,
    laterality: spec.laterality,
    metadataId: spec.glbId in SKELETAL_METADATA_RECORDS ? spec.glbId : null,
    region: spec.region,
    classification: spec.classification,
    isCompositeGroup: false,
    uberonId: spec.uberonId,
    mappingNote: spec.mappingNote,
  }));

export const FEMALE_SKELETAL_MESH_BY_NODE: Readonly<
  Record<string, FemaleSkeletalMeshEntry>
> = Object.fromEntries(
  FEMALE_SKELETAL_MESH_REGISTRY.map((entry) => [entry.glbNodeName, entry]),
);
