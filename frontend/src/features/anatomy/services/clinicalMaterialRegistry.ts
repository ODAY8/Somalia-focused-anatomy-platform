import * as THREE from 'three';
import type { AnatomicalAssetConfig, AnatomicalSystemId } from '../types';

export type ClinicalTissueCategory =
  | 'bone'
  | 'cartilage'
  | 'muscle'
  | 'tendon'
  | 'artery'
  | 'vein'
  | 'heart'
  | 'valve'
  | 'nerve'
  | 'cns'
  | 'liver'
  | 'lung'
  | 'kidney'
  | 'gi-tract'
  | 'spleen'
  | 'pancreas'
  | 'gallbladder'
  | 'lymphoid'
  | 'pelvic-organ'
  | 'organ-default'
  | 'ligament'
  | 'skin';

export interface ClinicalTissuePreset {
  readonly category: ClinicalTissueCategory;
  readonly materialName: string;
  readonly colorHex: string;
  readonly roughness: number;
  readonly metalness: number;
  readonly baseOpacity: number;
  readonly transparent: boolean;
}

export const CLINICAL_TISSUE_PRESETS: Readonly<
  Record<ClinicalTissueCategory, ClinicalTissuePreset>
> = {
  bone: {
    category: 'bone',
    materialName: 'Clinical Bone Ivory',
    colorHex: '#EAE4D7',
    roughness: 0.68,
    metalness: 0.02,
    baseOpacity: 1,
    transparent: false,
  },
  cartilage: {
    category: 'cartilage',
    materialName: 'Clinical Hyaline Cartilage',
    colorHex: '#D4E1E8',
    roughness: 0.48,
    metalness: 0.02,
    baseOpacity: 1,
    transparent: false,
  },
  muscle: {
    category: 'muscle',
    materialName: 'Clinical Striated Muscle',
    colorHex: '#A63A3A',
    roughness: 0.58,
    metalness: 0.04,
    baseOpacity: 1,
    transparent: false,
  },
  tendon: {
    category: 'tendon',
    materialName: 'Clinical Dense Tendon',
    colorHex: '#DDD6C7',
    roughness: 0.52,
    metalness: 0.03,
    baseOpacity: 1,
    transparent: false,
  },
  artery: {
    category: 'artery',
    materialName: 'Clinical Arterial Vessel',
    colorHex: '#C83232',
    roughness: 0.42,
    metalness: 0.06,
    baseOpacity: 1,
    transparent: false,
  },
  vein: {
    category: 'vein',
    materialName: 'Clinical Venous Vessel',
    colorHex: '#2E5FA8',
    roughness: 0.45,
    metalness: 0.05,
    baseOpacity: 1,
    transparent: false,
  },
  heart: {
    category: 'heart',
    materialName: 'Clinical Myocardium',
    colorHex: '#B53844',
    roughness: 0.46,
    metalness: 0.04,
    baseOpacity: 1,
    transparent: false,
  },
  valve: {
    category: 'valve',
    materialName: 'Clinical Cardiac Valve',
    colorHex: '#E5D8C5',
    roughness: 0.5,
    metalness: 0.02,
    baseOpacity: 1,
    transparent: false,
  },
  nerve: {
    category: 'nerve',
    materialName: 'Clinical Peripheral Nerve',
    colorHex: '#E0B84C',
    roughness: 0.48,
    metalness: 0.04,
    baseOpacity: 1,
    transparent: false,
  },
  cns: {
    category: 'cns',
    materialName: 'Clinical Neural Tissue',
    colorHex: '#DFC8B0',
    roughness: 0.58,
    metalness: 0.02,
    baseOpacity: 1,
    transparent: false,
  },
  liver: {
    category: 'liver',
    materialName: 'Clinical Hepatic Tissue',
    colorHex: '#7C362C',
    roughness: 0.46,
    metalness: 0.04,
    baseOpacity: 1,
    transparent: false,
  },
  lung: {
    category: 'lung',
    materialName: 'Clinical Pulmonary Tissue',
    colorHex: '#C9858A',
    roughness: 0.62,
    metalness: 0.02,
    baseOpacity: 1,
    transparent: false,
  },
  kidney: {
    category: 'kidney',
    materialName: 'Clinical Renal Tissue',
    colorHex: '#8C3E38',
    roughness: 0.48,
    metalness: 0.04,
    baseOpacity: 1,
    transparent: false,
  },
  'gi-tract': {
    category: 'gi-tract',
    materialName: 'Clinical Gastrointestinal Tissue',
    colorHex: '#C98C7A',
    roughness: 0.56,
    metalness: 0.03,
    baseOpacity: 1,
    transparent: false,
  },
  spleen: {
    category: 'spleen',
    materialName: 'Clinical Splenic Tissue',
    colorHex: '#6E2C45',
    roughness: 0.48,
    metalness: 0.04,
    baseOpacity: 1,
    transparent: false,
  },
  pancreas: {
    category: 'pancreas',
    materialName: 'Clinical Pancreatic Tissue',
    colorHex: '#D9B675',
    roughness: 0.6,
    metalness: 0.02,
    baseOpacity: 1,
    transparent: false,
  },
  gallbladder: {
    category: 'gallbladder',
    materialName: 'Clinical Biliary Tissue',
    colorHex: '#4D7A4F',
    roughness: 0.48,
    metalness: 0.04,
    baseOpacity: 1,
    transparent: false,
  },
  lymphoid: {
    category: 'lymphoid',
    materialName: 'Clinical Lymphoid Tissue',
    colorHex: '#9C78A8',
    roughness: 0.54,
    metalness: 0.03,
    baseOpacity: 1,
    transparent: false,
  },
  'pelvic-organ': {
    category: 'pelvic-organ',
    materialName: 'Clinical Pelvic Visceral Tissue',
    colorHex: '#BE7878',
    roughness: 0.55,
    metalness: 0.03,
    baseOpacity: 1,
    transparent: false,
  },
  'organ-default': {
    category: 'organ-default',
    materialName: 'Clinical Visceral Tissue',
    colorHex: '#B8736A',
    roughness: 0.56,
    metalness: 0.03,
    baseOpacity: 1,
    transparent: false,
  },
  ligament: {
    category: 'ligament',
    materialName: 'Clinical Fibrous Ligament',
    colorHex: '#D8D0BE',
    roughness: 0.62,
    metalness: 0.02,
    baseOpacity: 1,
    transparent: false,
  },
  skin: {
    category: 'skin',
    materialName: 'Clinical Translucent Dermal',
    colorHex: '#D8B49E',
    roughness: 0.65,
    metalness: 0.0,
    baseOpacity: 0.22,
    transparent: true,
  },
} as const;

/**
 * Strictly opt-in gate: returns true ONLY for assets explicitly registered with
 * `useClinicalMaterialRegistry: true`. Existing production models (`skeletal.glb`,
 * `muscular.glb`, `skeletal-female.glb`) keep this false so they are never recolored.
 */
export function shouldApplyClinicalMaterialRegistry(
  config?: Pick<AnatomicalAssetConfig, 'useClinicalMaterialRegistry'> | null,
): boolean {
  return config?.useClinicalMaterialRegistry === true;
}

/**
 * Maps a `(systemId, canonicalId)` pair from Marrow single-material (`default`) GLBs
 * to a deterministic clinical tissue category.
 */
export function resolveClinicalTissueCategory(
  systemId: AnatomicalSystemId | 'organs' | 'vascular' | 'ligaments' | 'skin',
  canonicalId: string,
): ClinicalTissueCategory {
  const id = canonicalId.toLowerCase();

  if (systemId === 'integumentary' || systemId === 'skin') {
    return 'skin';
  }

  if (systemId === 'ligaments') {
    if (id.includes('menisc') || id.includes('cartilage') || id.includes('disc')) {
      return 'cartilage';
    }
    return 'ligament';
  }

  if (systemId === 'skeletal') {
    if (id.includes('menisc') || id.includes('cartilage') || id.includes('disc')) {
      return 'cartilage';
    }
    return 'bone';
  }

  if (systemId === 'muscular') {
    if (
      id.includes('tendon') ||
      id.includes('aponeurosis') ||
      id.includes('fascia') ||
      id.includes('retinaculum')
    ) {
      return 'tendon';
    }
    return 'muscle';
  }

  if (systemId === 'cardiovascular' || systemId === 'vascular') {
    if (id.includes('valve')) {
      return 'valve';
    }
    if (
      id.includes('vein') ||
      id.includes('vena-cava') ||
      id.includes('jugular') ||
      id.includes('venous') ||
      id.includes('sinus') ||
      id.includes('saphenous') ||
      id.includes('portal')
    ) {
      return 'vein';
    }
    if (
      id.includes('heart') ||
      id.includes('ventricle') ||
      id.includes('atrium') ||
      id.includes('myocardium') ||
      id.includes('pericardium')
    ) {
      return 'heart';
    }
    return 'artery';
  }

  if (systemId === 'nervous') {
    if (
      id.includes('brain') ||
      id.includes('cerebr') ||
      id.includes('cerebell') ||
      id.includes('thalam') ||
      id.includes('pons') ||
      id.includes('medulla') ||
      id.includes('spinal-cord') ||
      id.includes('hippocampus') ||
      id.includes('amygdala') ||
      id.includes('corpus-callosum')
    ) {
      return 'cns';
    }
    return 'nerve';
  }

  if (systemId === 'lymphatic') {
    return id.includes('spleen') ? 'spleen' : 'lymphoid';
  }

  // Visceral organs (respiratory, digestive, urinary, endocrine, generic organs)
  if (id.includes('liver') || id.includes('hepatic')) return 'liver';
  if (
    id.includes('lung') ||
    id.includes('bronch') ||
    id.includes('trachea') ||
    id.includes('larynx')
  ) {
    return 'lung';
  }
  if (id.includes('kidney') || id.includes('renal') || id.includes('adrenal')) {
    return 'kidney';
  }
  if (id.includes('spleen')) return 'spleen';
  if (id.includes('pancreas')) return 'pancreas';
  if (id.includes('gallbladder') || id.includes('bile')) return 'gallbladder';
  if (
    id.includes('lymph') ||
    id.includes('thymus') ||
    id.includes('tonsil') ||
    id.includes('thyroid')
  ) {
    return 'lymphoid';
  }
  if (
    id.includes('stomach') ||
    id.includes('intestin') ||
    id.includes('colon') ||
    id.includes('rectum') ||
    id.includes('duodenum') ||
    id.includes('esophagus') ||
    id.includes('appendix')
  ) {
    return 'gi-tract';
  }
  if (
    id.includes('uterus') ||
    id.includes('ovary') ||
    id.includes('bladder') ||
    id.includes('prostate') ||
    id.includes('breast')
  ) {
    return 'pelvic-organ';
  }

  if (systemId === 'respiratory') return 'lung';
  if (systemId === 'digestive') return 'gi-tract';
  if (systemId === 'urinary') return 'kidney';
  if (systemId === 'endocrine') return 'lymphoid';

  return 'organ-default';
}

/**
 * Instantiates a fresh Three.js MeshStandardMaterial for an opt-in Marrow asset node.
 * Sets `__valBaseColor` and `__valBaseOpacity` on `userData` so highlight and
 * layer-opacity controls compose cleanly without mutating shared presets.
 */
export function createClinicalTissueMaterial(
  systemId: AnatomicalSystemId | 'organs' | 'vascular' | 'ligaments' | 'skin',
  canonicalId: string,
): THREE.MeshStandardMaterial {
  const category = resolveClinicalTissueCategory(systemId, canonicalId);
  const preset = CLINICAL_TISSUE_PRESETS[category];

  const material = new THREE.MeshStandardMaterial({
    name: preset.materialName,
    color: new THREE.Color(preset.colorHex),
    roughness: preset.roughness,
    metalness: preset.metalness,
    transparent: preset.transparent,
    opacity: preset.baseOpacity,
    depthWrite: !preset.transparent,
    side: THREE.FrontSide,
  });

  material.userData.__valBaseColor = material.color.clone();
  material.userData.__valBaseOpacity = preset.baseOpacity;
  material.userData.__valTissueCategory = preset.category;

  return material;
}
