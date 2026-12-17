import type {
  BoneClassification,
  GlbMeshMappingEntry,
  SkeletalLaterality,
  SkeletalRegion,
} from '../types';
import { SKELETAL_METADATA_RECORDS } from './skeletalMetadata';

interface RawMeshSpec {
  readonly glbNodeName: string;
  readonly glbId: string;
  readonly laterality: SkeletalLaterality;
  readonly region: SkeletalRegion;
  readonly classification: BoneClassification;
  readonly isCompositeGroup?: boolean;
  readonly mappingNote?: string;
}

/**
 * Exhaustive 1-to-1 mapping of all 108 GLB nodes inside `frontend/public/models/skeletal.glb`.
 *
 * - Preserves exact verbatim GLB node identifiers (including `.l` / `.r` suffixes).
 * - Handles left, right, and midline structures independently.
 * - Explicitly flags composite grouped meshes (e.g. `ribs.l`, `thoracic-vertebrae`)
 *   and non-osseous structures present in `skeletal.glb` (cartilages & dentition).
 * - Links nodes to `SKELETAL_METADATA_RECORDS` ONLY where verified textbook metadata
 *   exists; unreviewed structures remain cleanly indexed (`metadataId: null`) until reviewed.
 */
const RAW_SKELETAL_MESH_SPECS: readonly RawMeshSpec[] = [
  { glbNodeName: 'atlas', glbId: 'atlas', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone' },
  { glbNodeName: 'axis', glbId: 'axis', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone' },
  { glbNodeName: 'calcaneus.l', glbId: 'calcaneus', laterality: 'left', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'calcaneus.r', glbId: 'calcaneus', laterality: 'right', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'capitate-bone.l', glbId: 'capitate-bone', laterality: 'left', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'capitate-bone.r', glbId: 'capitate-bone', laterality: 'right', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'cervical-vertebrae', glbId: 'cervical-vertebrae', laterality: 'midline', region: 'vertebral-column', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping C3–C7 cervical vertebrae.' },
  { glbNodeName: 'clavicle.l', glbId: 'clavicle', laterality: 'left', region: 'pectoral-girdle', classification: 'long-bone' },
  { glbNodeName: 'clavicle.r', glbId: 'clavicle', laterality: 'right', region: 'pectoral-girdle', classification: 'long-bone' },
  { glbNodeName: 'coccyx', glbId: 'coccyx', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone' },
  { glbNodeName: 'costal-cartilages.l', glbId: 'costal-cartilages', laterality: 'left', region: 'thoracic-cage', classification: 'cartilage', isCompositeGroup: true, mappingNote: 'Non-osseous hyaline cartilage group (left costal cartilages).' },
  { glbNodeName: 'costal-cartilages.r', glbId: 'costal-cartilages', laterality: 'right', region: 'thoracic-cage', classification: 'cartilage', isCompositeGroup: true, mappingNote: 'Non-osseous hyaline cartilage group (right costal cartilages).' },
  { glbNodeName: 'cricoid-cartilage', glbId: 'cricoid-cartilage', laterality: 'midline', region: 'laryngeal-and-hyoid', classification: 'cartilage', mappingNote: 'Non-osseous laryngeal cartilage included in skeletal.glb.' },
  { glbNodeName: 'cuboid-bone.l', glbId: 'cuboid-bone', laterality: 'left', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'cuboid-bone.r', glbId: 'cuboid-bone', laterality: 'right', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'ethmoid-bone.l', glbId: 'ethmoid-bone', laterality: 'left', region: 'cranium', classification: 'irregular-bone', mappingNote: 'Left ethmoidal labyrinth partition of the unpaired ethmoid bone.' },
  { glbNodeName: 'ethmoid-bone', glbId: 'ethmoid-bone', laterality: 'midline', region: 'cranium', classification: 'irregular-bone', mappingNote: 'Midline partition of the unpaired ethmoid bone.' },
  { glbNodeName: 'ethmoid-bone.r', glbId: 'ethmoid-bone', laterality: 'right', region: 'cranium', classification: 'irregular-bone', mappingNote: 'Right ethmoidal labyrinth partition of the unpaired ethmoid bone.' },
  { glbNodeName: 'femur.l', glbId: 'femur', laterality: 'left', region: 'lower-limb', classification: 'long-bone' },
  { glbNodeName: 'femur.r', glbId: 'femur', laterality: 'right', region: 'lower-limb', classification: 'long-bone' },
  { glbNodeName: 'fibula.l', glbId: 'fibula', laterality: 'left', region: 'lower-limb', classification: 'long-bone' },
  { glbNodeName: 'fibula.r', glbId: 'fibula', laterality: 'right', region: 'lower-limb', classification: 'long-bone' },
  { glbNodeName: 'frontal-bone', glbId: 'frontal-bone', laterality: 'midline', region: 'cranium', classification: 'flat-bone' },
  { glbNodeName: 'hamate-bone.l', glbId: 'hamate-bone', laterality: 'left', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'hamate-bone.r', glbId: 'hamate-bone', laterality: 'right', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'hip-bone.l', glbId: 'hip-bone', laterality: 'left', region: 'pelvic-girdle', classification: 'irregular-bone' },
  { glbNodeName: 'hip-bone.r', glbId: 'hip-bone', laterality: 'right', region: 'pelvic-girdle', classification: 'irregular-bone' },
  { glbNodeName: 'humerus.l', glbId: 'humerus', laterality: 'left', region: 'upper-limb', classification: 'long-bone' },
  { glbNodeName: 'humerus.r', glbId: 'humerus', laterality: 'right', region: 'upper-limb', classification: 'long-bone' },
  { glbNodeName: 'hyoid-bone', glbId: 'hyoid-bone', laterality: 'midline', region: 'laryngeal-and-hyoid', classification: 'irregular-bone' },
  { glbNodeName: 'inferior-nasal-concha-bone.l', glbId: 'inferior-nasal-concha-bone', laterality: 'left', region: 'facial-skeleton', classification: 'irregular-bone' },
  { glbNodeName: 'inferior-nasal-concha-bone.r', glbId: 'inferior-nasal-concha-bone', laterality: 'right', region: 'facial-skeleton', classification: 'irregular-bone' },
  { glbNodeName: 'intermediate-cuneiform-bone.l', glbId: 'intermediate-cuneiform-bone', laterality: 'left', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'intermediate-cuneiform-bone.r', glbId: 'intermediate-cuneiform-bone', laterality: 'right', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'lacrimal-bone.l', glbId: 'lacrimal-bone', laterality: 'left', region: 'facial-skeleton', classification: 'flat-bone' },
  { glbNodeName: 'lacrimal-bone.r', glbId: 'lacrimal-bone', laterality: 'right', region: 'facial-skeleton', classification: 'flat-bone' },
  { glbNodeName: 'laryngeal-cartilages.l', glbId: 'laryngeal-cartilages', laterality: 'left', region: 'laryngeal-and-hyoid', classification: 'cartilage', isCompositeGroup: true, mappingNote: 'Non-osseous paired laryngeal cartilages group (left).' },
  { glbNodeName: 'laryngeal-cartilages.r', glbId: 'laryngeal-cartilages', laterality: 'right', region: 'laryngeal-and-hyoid', classification: 'cartilage', isCompositeGroup: true, mappingNote: 'Non-osseous paired laryngeal cartilages group (right).' },
  { glbNodeName: 'lateral-cuneiform-bone.l', glbId: 'lateral-cuneiform-bone', laterality: 'left', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'lateral-cuneiform-bone.r', glbId: 'lateral-cuneiform-bone', laterality: 'right', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'lumbar-vertebrae', glbId: 'lumbar-vertebrae', laterality: 'midline', region: 'vertebral-column', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping L1–L5 lumbar vertebrae.' },
  { glbNodeName: 'lunate-bone.l', glbId: 'lunate-bone', laterality: 'left', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'lunate-bone.r', glbId: 'lunate-bone', laterality: 'right', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'mandible', glbId: 'mandible', laterality: 'midline', region: 'facial-skeleton', classification: 'irregular-bone' },
  { glbNodeName: 'maxilla.l', glbId: 'maxilla', laterality: 'left', region: 'facial-skeleton', classification: 'irregular-bone' },
  { glbNodeName: 'maxilla.r', glbId: 'maxilla', laterality: 'right', region: 'facial-skeleton', classification: 'irregular-bone' },
  { glbNodeName: 'medial-cuneiform-bone.l', glbId: 'medial-cuneiform-bone', laterality: 'left', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'medial-cuneiform-bone.r', glbId: 'medial-cuneiform-bone', laterality: 'right', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'metacarpals.l', glbId: 'metacarpals', laterality: 'left', region: 'upper-limb', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping left metacarpals I–V.' },
  { glbNodeName: 'metacarpals.r', glbId: 'metacarpals', laterality: 'right', region: 'upper-limb', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping right metacarpals I–V.' },
  { glbNodeName: 'metatarsals.l', glbId: 'metatarsals', laterality: 'left', region: 'lower-limb', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping left metatarsals I–V.' },
  { glbNodeName: 'metatarsals.r', glbId: 'metatarsals', laterality: 'right', region: 'lower-limb', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping right metatarsals I–V.' },
  { glbNodeName: 'nasal-bone.l', glbId: 'nasal-bone', laterality: 'left', region: 'facial-skeleton', classification: 'flat-bone' },
  { glbNodeName: 'nasal-bone.r', glbId: 'nasal-bone', laterality: 'right', region: 'facial-skeleton', classification: 'flat-bone' },
  { glbNodeName: 'nasal-cartilages.l', glbId: 'nasal-cartilages', laterality: 'left', region: 'facial-skeleton', classification: 'cartilage', isCompositeGroup: true, mappingNote: 'Non-osseous nasal cartilage group (left).' },
  { glbNodeName: 'nasal-cartilages', glbId: 'nasal-cartilages', laterality: 'midline', region: 'facial-skeleton', classification: 'cartilage', isCompositeGroup: true, mappingNote: 'Non-osseous midline nasal septal cartilage.' },
  { glbNodeName: 'nasal-cartilages.r', glbId: 'nasal-cartilages', laterality: 'right', region: 'facial-skeleton', classification: 'cartilage', isCompositeGroup: true, mappingNote: 'Non-osseous nasal cartilage group (right).' },
  { glbNodeName: 'navicular-bone.l', glbId: 'navicular-bone', laterality: 'left', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'navicular-bone.r', glbId: 'navicular-bone', laterality: 'right', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'occipital-bone', glbId: 'occipital-bone', laterality: 'midline', region: 'cranium', classification: 'flat-bone' },
  { glbNodeName: 'ossicles.l', glbId: 'ossicles', laterality: 'left', region: 'auditory-ossicles', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping left malleus, incus, and stapes.' },
  { glbNodeName: 'ossicles.r', glbId: 'ossicles', laterality: 'right', region: 'auditory-ossicles', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping right malleus, incus, and stapes.' },
  { glbNodeName: 'palatine-bone.l', glbId: 'palatine-bone', laterality: 'left', region: 'facial-skeleton', classification: 'irregular-bone' },
  { glbNodeName: 'palatine-bone.r', glbId: 'palatine-bone', laterality: 'right', region: 'facial-skeleton', classification: 'irregular-bone' },
  { glbNodeName: 'parietal-bone.l', glbId: 'parietal-bone', laterality: 'left', region: 'cranium', classification: 'flat-bone' },
  { glbNodeName: 'parietal-bone.r', glbId: 'parietal-bone', laterality: 'right', region: 'cranium', classification: 'flat-bone' },
  { glbNodeName: 'patella.l', glbId: 'patella', laterality: 'left', region: 'lower-limb', classification: 'sesamoid-bone' },
  { glbNodeName: 'patella.r', glbId: 'patella', laterality: 'right', region: 'lower-limb', classification: 'sesamoid-bone' },
  { glbNodeName: 'phalanges-of-foot.l', glbId: 'phalanges-of-foot', laterality: 'left', region: 'lower-limb', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping left pedal phalanges.' },
  { glbNodeName: 'phalanges-of-foot.r', glbId: 'phalanges-of-foot', laterality: 'right', region: 'lower-limb', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping right pedal phalanges.' },
  { glbNodeName: 'phalanges-of-hand.l', glbId: 'phalanges-of-hand', laterality: 'left', region: 'upper-limb', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping left manual phalanges.' },
  { glbNodeName: 'phalanges-of-hand.r', glbId: 'phalanges-of-hand', laterality: 'right', region: 'upper-limb', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping right manual phalanges.' },
  { glbNodeName: 'pisiform-bone.l', glbId: 'pisiform-bone', laterality: 'left', region: 'upper-limb', classification: 'sesamoid-bone' },
  { glbNodeName: 'pisiform-bone.r', glbId: 'pisiform-bone', laterality: 'right', region: 'upper-limb', classification: 'sesamoid-bone' },
  { glbNodeName: 'radius.l', glbId: 'radius', laterality: 'left', region: 'upper-limb', classification: 'long-bone' },
  { glbNodeName: 'radius.r', glbId: 'radius', laterality: 'right', region: 'upper-limb', classification: 'long-bone' },
  { glbNodeName: 'ribs.l', glbId: 'ribs', laterality: 'left', region: 'thoracic-cage', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping left ribs 1–12.' },
  { glbNodeName: 'ribs.r', glbId: 'ribs', laterality: 'right', region: 'thoracic-cage', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping right ribs 1–12.' },
  { glbNodeName: 'sacrum', glbId: 'sacrum', laterality: 'midline', region: 'vertebral-column', classification: 'irregular-bone' },
  { glbNodeName: 'scaphoid-bone.l', glbId: 'scaphoid-bone', laterality: 'left', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'scaphoid-bone.r', glbId: 'scaphoid-bone', laterality: 'right', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'scapula.l', glbId: 'scapula', laterality: 'left', region: 'pectoral-girdle', classification: 'flat-bone' },
  { glbNodeName: 'scapula.r', glbId: 'scapula', laterality: 'right', region: 'pectoral-girdle', classification: 'flat-bone' },
  { glbNodeName: 'sesamoid-bones-of-foot.l', glbId: 'sesamoid-bones-of-foot', laterality: 'left', region: 'lower-limb', classification: 'sesamoid-bone', isCompositeGroup: true, mappingNote: 'Composite mesh grouping left hallucal sesamoid bones.' },
  { glbNodeName: 'sesamoid-bones-of-foot.r', glbId: 'sesamoid-bones-of-foot', laterality: 'right', region: 'lower-limb', classification: 'sesamoid-bone', isCompositeGroup: true, mappingNote: 'Composite mesh grouping right hallucal sesamoid bones.' },
  { glbNodeName: 'sphenoid-bone', glbId: 'sphenoid-bone', laterality: 'midline', region: 'cranium', classification: 'irregular-bone' },
  { glbNodeName: 'sternum', glbId: 'sternum', laterality: 'midline', region: 'thoracic-cage', classification: 'flat-bone' },
  { glbNodeName: 'talus.l', glbId: 'talus', laterality: 'left', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'talus.r', glbId: 'talus', laterality: 'right', region: 'lower-limb', classification: 'short-bone' },
  { glbNodeName: 'teeth.l', glbId: 'teeth', laterality: 'left', region: 'facial-skeleton', classification: 'dentition', isCompositeGroup: true, mappingNote: 'Non-osseous dentition mesh (left upper and lower teeth).' },
  { glbNodeName: 'teeth.r', glbId: 'teeth', laterality: 'right', region: 'facial-skeleton', classification: 'dentition', isCompositeGroup: true, mappingNote: 'Non-osseous dentition mesh (right upper and lower teeth).' },
  { glbNodeName: 'temporal-bone.l', glbId: 'temporal-bone', laterality: 'left', region: 'cranium', classification: 'irregular-bone' },
  { glbNodeName: 'temporal-bone.r', glbId: 'temporal-bone', laterality: 'right', region: 'cranium', classification: 'irregular-bone' },
  { glbNodeName: 'thoracic-vertebrae', glbId: 'thoracic-vertebrae', laterality: 'midline', region: 'vertebral-column', classification: 'bone-group', isCompositeGroup: true, mappingNote: 'Composite mesh grouping T1–T12 thoracic vertebrae.' },
  { glbNodeName: 'thyroid-cartilage', glbId: 'thyroid-cartilage', laterality: 'midline', region: 'laryngeal-and-hyoid', classification: 'cartilage', mappingNote: 'Non-osseous laryngeal cartilage included in skeletal.glb.' },
  { glbNodeName: 'tibia.l', glbId: 'tibia', laterality: 'left', region: 'lower-limb', classification: 'long-bone' },
  { glbNodeName: 'tibia.r', glbId: 'tibia', laterality: 'right', region: 'lower-limb', classification: 'long-bone' },
  { glbNodeName: 'trapezium-bone.l', glbId: 'trapezium-bone', laterality: 'left', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'trapezium-bone.r', glbId: 'trapezium-bone', laterality: 'right', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'trapezoid-bone.l', glbId: 'trapezoid-bone', laterality: 'left', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'trapezoid-bone.r', glbId: 'trapezoid-bone', laterality: 'right', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'triquetrum-bone.l', glbId: 'triquetrum-bone', laterality: 'left', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'triquetrum-bone.r', glbId: 'triquetrum-bone', laterality: 'right', region: 'upper-limb', classification: 'short-bone' },
  { glbNodeName: 'ulna.l', glbId: 'ulna', laterality: 'left', region: 'upper-limb', classification: 'long-bone' },
  { glbNodeName: 'ulna.r', glbId: 'ulna', laterality: 'right', region: 'upper-limb', classification: 'long-bone' },
  { glbNodeName: 'vomer', glbId: 'vomer', laterality: 'midline', region: 'facial-skeleton', classification: 'flat-bone' },
  { glbNodeName: 'zygomatic-bone.l', glbId: 'zygomatic-bone', laterality: 'left', region: 'facial-skeleton', classification: 'irregular-bone' },
  { glbNodeName: 'zygomatic-bone.r', glbId: 'zygomatic-bone', laterality: 'right', region: 'facial-skeleton', classification: 'irregular-bone' },
] as const;

export const SKELETAL_MESH_REGISTRY: readonly GlbMeshMappingEntry[] =
  RAW_SKELETAL_MESH_SPECS.map((spec) => ({
    glbNodeName: spec.glbNodeName,
    glbId: spec.glbId,
    laterality: spec.laterality,
    metadataId:
      spec.glbId in SKELETAL_METADATA_RECORDS ? spec.glbId : null,
    region: spec.region,
    classification: spec.classification,
    isCompositeGroup: spec.isCompositeGroup ?? false,
    mappingNote: spec.mappingNote,
  }));

export const SKELETAL_MESH_BY_NODE: Readonly<
  Record<string, GlbMeshMappingEntry>
> = Object.fromEntries(
  SKELETAL_MESH_REGISTRY.map((entry) => [entry.glbNodeName, entry]),
);
