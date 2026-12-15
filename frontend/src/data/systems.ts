import type {
  AnatomicalLayer,
  AnatomicalSystem,
  AnatomicalSystemId,
  AnatomyModel,
} from '@/types';

/**
 * Core anatomical system registry corresponding to the primary curriculum modules.
 * Individual anatomical structures and descriptions will be populated only from
 * scientifically reviewed, referenced sources in a subsequent milestone.
 */
export const ANATOMICAL_SYSTEMS: readonly AnatomicalSystem[] = [
  {
    id: 'skeletal',
    slug: 'skeletal-system',
    name: {
      en: 'Skeletal System',
      so: 'Nidaamka Lafaha',
    },
    latinName: 'Systema skeletale',
    summary: {
      en: 'Dedicated module prepared for axial and appendicular osteology, articulations, and skeletal landmarks.',
    },
    moduleRoute: '/systems/skeletal',
    layerIds: ['layer-skeletal-axial', 'layer-skeletal-appendicular'],
    assetStatus: 'awaiting-licensed-asset',
    priorityMilestone: 'core',
  },
  {
    id: 'muscular',
    slug: 'muscular-system',
    name: {
      en: 'Muscular System',
      so: 'Nidaamka Murqaha',
    },
    latinName: 'Systema musculare',
    summary: {
      en: 'Dedicated module prepared for superficial and deep musculature, origins, insertions, and biomechanical actions.',
    },
    moduleRoute: '/systems/muscular',
    layerIds: ['layer-muscular-superficial', 'layer-muscular-deep'],
    assetStatus: 'awaiting-licensed-asset',
    priorityMilestone: 'core',
  },
  {
    id: 'cardiovascular',
    slug: 'cardiovascular-system',
    name: {
      en: 'Cardiovascular System',
      so: 'Nidaamka Wadnaha iyo Xididdada Dhiigga',
    },
    latinName: 'Systema cardiovasculare',
    summary: {
      en: 'Dedicated module prepared for cardiac anatomy, arterial trees, venous return, and systemic circulation.',
    },
    moduleRoute: '/systems/cardiovascular',
    layerIds: ['layer-cardiovascular-heart', 'layer-cardiovascular-vessels'],
    assetStatus: 'awaiting-licensed-asset',
    priorityMilestone: 'core',
  },
  {
    id: 'respiratory',
    slug: 'respiratory-system',
    name: {
      en: 'Respiratory System',
      so: 'Nidaamka Neefsashada',
    },
    latinName: 'Systema respiratorium',
    summary: {
      en: 'Dedicated module prepared for upper and lower airways, bronchial architecture, lungs, and pleura.',
    },
    moduleRoute: '/systems/respiratory',
    layerIds: ['layer-respiratory-airways', 'layer-respiratory-lungs'],
    assetStatus: 'awaiting-licensed-asset',
    priorityMilestone: 'core',
  },
] as const;

export const ANATOMICAL_SYSTEM_MAP: Readonly<
  Partial<Record<AnatomicalSystemId, AnatomicalSystem>>
> = Object.fromEntries(
  ANATOMICAL_SYSTEMS.map((system) => [system.id, system]),
);

/**
 * Default anatomical layer schema prepared for future GLB/glTF scene graph binding.
 * Mesh group keys map directly to named collections inside upcoming verified 3D assets.
 */
export const DEFAULT_ANATOMICAL_LAYERS: readonly AnatomicalLayer[] = [
  {
    id: 'layer-skeletal-axial',
    name: { en: 'Axial Skeleton' },
    systemId: 'skeletal',
    depthOrder: 40,
    visible: true,
    opacity: 1,
    selectable: true,
    meshGroupKey: 'skeletal_axial',
    description: {
      en: 'Prepared layer slot for skull, vertebral column, and thoracic cage meshes.',
    },
  },
  {
    id: 'layer-skeletal-appendicular',
    name: { en: 'Appendicular Skeleton' },
    systemId: 'skeletal',
    depthOrder: 41,
    visible: true,
    opacity: 1,
    selectable: true,
    meshGroupKey: 'skeletal_appendicular',
    description: {
      en: 'Prepared layer slot for pectoral girdle, pelvic girdle, and limb bones.',
    },
  },
  {
    id: 'layer-muscular-superficial',
    name: { en: 'Superficial Musculature' },
    systemId: 'muscular',
    depthOrder: 20,
    visible: true,
    opacity: 1,
    selectable: true,
    meshGroupKey: 'muscular_superficial',
    description: {
      en: 'Prepared layer slot for superficial skeletal muscle groups.',
    },
  },
  {
    id: 'layer-muscular-deep',
    name: { en: 'Deep Musculature' },
    systemId: 'muscular',
    depthOrder: 25,
    visible: true,
    opacity: 1,
    selectable: true,
    meshGroupKey: 'muscular_deep',
    description: {
      en: 'Prepared layer slot for deep and intrinsic muscle layers.',
    },
  },
  {
    id: 'layer-cardiovascular-heart',
    name: { en: 'Heart & Pericardium' },
    systemId: 'cardiovascular',
    depthOrder: 30,
    visible: true,
    opacity: 1,
    selectable: true,
    meshGroupKey: 'cardiovascular_heart',
    description: {
      en: 'Prepared layer slot for cardiac chambers, valves, and pericardial structures.',
    },
  },
  {
    id: 'layer-cardiovascular-vessels',
    name: { en: 'Arterial & Venous Tree' },
    systemId: 'cardiovascular',
    depthOrder: 32,
    visible: true,
    opacity: 1,
    selectable: true,
    meshGroupKey: 'cardiovascular_vessels',
    description: {
      en: 'Prepared layer slot for systemic and pulmonary vascular meshes.',
    },
  },
  {
    id: 'layer-respiratory-airways',
    name: { en: 'Conducting Airways' },
    systemId: 'respiratory',
    depthOrder: 28,
    visible: true,
    opacity: 1,
    selectable: true,
    meshGroupKey: 'respiratory_airways',
    description: {
      en: 'Prepared layer slot for nasal cavity, pharynx, larynx, trachea, and bronchi.',
    },
  },
  {
    id: 'layer-respiratory-lungs',
    name: { en: 'Lungs & Pleura' },
    systemId: 'respiratory',
    depthOrder: 29,
    visible: true,
    opacity: 1,
    selectable: true,
    meshGroupKey: 'respiratory_lungs',
    description: {
      en: 'Prepared layer slot for pulmonary lobes, fissures, and pleural cavities.',
    },
  },
] as const;

/**
 * Primary full-body model manifest slot.
 * `sourceUrl` remains intentionally null until a licensed, scientifically reviewed
 * GLB/glTF anatomical dataset is integrated in a later milestone.
 */
export const PRIMARY_ANATOMY_MODEL_MANIFEST: AnatomyModel = {
  id: 'val-human-reference-v0',
  name: {
    en: 'Human Anatomy Reference Dataset (Pending Licensed GLB/glTF Integration)',
  },
  version: '0.0.0-foundation',
  format: 'glb',
  sourceUrl: null,
  dracoCompressed: true,
  ktx2Textures: false,
  verificationStatus: 'awaiting-licensed-asset',
  unitScaleMeters: 1,
  defaultCamera: {
    position: [0, 1.35, 3.4],
    target: [0, 1.0, 0],
    minDistance: 0.45,
    maxDistance: 8.0,
  },
  supportedSystemIds: ['skeletal', 'muscular', 'cardiovascular', 'respiratory'],
  layerIds: DEFAULT_ANATOMICAL_LAYERS.map((layer) => layer.id),
};
