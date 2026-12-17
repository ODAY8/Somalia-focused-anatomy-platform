import type {
  AnatomicalAssetConfig,
  AnatomicalRepresentation,
  AnatomicalSystemId,
  AnatomyViewMode,
  CameraFocusTarget,
  SystemComparisonReadiness,
} from '@/features/anatomy/types';
import {
  DEFAULT_FEMALE_MUSCULAR_MODEL_URL,
  DEFAULT_FEMALE_SKELETAL_MODEL_URL,
  DEFAULT_MUSCULAR_MODEL_URL,
  DEFAULT_SKELETAL_MODEL_URL,
  FEMALE_MUSCULAR_ASSET_ATTRIBUTION,
  FEMALE_SKELETAL_ASSET_ATTRIBUTION,
  MARROW_FEMALE_ASSET_ATTRIBUTION,
  MARROW_LO_MODEL_URLS,
  MARROW_MALE_ASSET_ATTRIBUTION,
  MUSCULAR_ASSET_ATTRIBUTION,
  SKELETAL_ASSET_ATTRIBUTION,
} from './assetRegistry';

export const DEFAULT_ANATOMY_REPRESENTATION: AnatomicalRepresentation = 'male';
export const DEFAULT_ANATOMY_VIEW_MODE: AnatomyViewMode = 'male';

const STANDARD_STANDING_CAMERA: CameraFocusTarget = {
  position: [0, 0.96, 3.15],
  target: [0, 0.88, 0],
  minDistance: 0.35,
  maxDistance: 7.5,
};

const DU_LOWER_EXTREMITY_CAMERA: CameraFocusTarget = {
  position: [0, 0.62, 2.05],
  target: [0, 0.58, 0],
  minDistance: 0.25,
  maxDistance: 5.5,
};

/**
 * Central, system-agnostic asset registry keyed by `(systemId, representation)`.
 *
 * - Preserves existing Male skeletal (`/models/skeletal.glb`) and Male muscular
 *   (`/models/muscular.glb`) assets without hardcoding paths into viewer components.
 * - Never substitutes a male model as female; unavailable female assets are
 *   explicitly marked `pending-asset` with researched open-license source provenance.
 * - Designed identically for Cardiovascular, Respiratory, Nervous, and Digestive systems.
 */
export const ANATOMICAL_ASSET_CONFIGS: readonly AnatomicalAssetConfig[] = [
  // === SKELETAL SYSTEM ===
  {
    id: 'skeletal-male',
    systemId: 'skeletal',
    representation: 'male',
    assetPath:
      import.meta.env.VITE_ANATOMY_MODEL_URL ?? DEFAULT_SKELETAL_MODEL_URL,
    status: 'available',
    source: {
      name: 'Z-Anatomy / BodyParts3D (DBCLS) via Marrow pipeline',
      url: 'https://www.z-anatomy.com',
      subjectNote:
        'Full-body human skeletal reference (108 meshes) derived from Z-Anatomy and BodyParts3D (male reference subject).',
    },
    license: {
      name: SKELETAL_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: SKELETAL_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: SKELETAL_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'skeletal-glb-108',
    metadataMappingKey: 'skeletal-metadata-v1',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 108,
    sha256: 'b602e2c58dbbb504d39aeccde3a7ac72c1b49e340fc68b67f5065ba42340a6c7',
    scope: 'whole-body',
    coordinateFrame: 'marrow-male-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: false,
  },
  {
    id: 'skeletal-female',
    systemId: 'skeletal',
    representation: 'female',
    assetPath:
      import.meta.env.VITE_FEMALE_SKELETAL_MODEL_URL ??
      DEFAULT_FEMALE_SKELETAL_MODEL_URL,
    status: 'available',
    source: {
      name: 'NIH Human Reference Atlas v1.5 (Visible Human Female — Pelvis & Spine)',
      url: 'https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/',
      revision: 'united-female-v1.5',
      subjectNote:
        'Verified Visible Human Female axial & pelvic skeletal subset (39 meshes: sacrum, coccyx, bilateral ilium/ischium/pubis compact & trabecular bone, and complete C1–L6 vertebral column). Regional trunk scope; limb & skull bones are not included in HRA v1.5.',
    },
    license: {
      name: FEMALE_SKELETAL_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-4.0',
      url: FEMALE_SKELETAL_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: false,
      attributionText: FEMALE_SKELETAL_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'skeletal-female-hra-39',
    metadataMappingKey: 'skeletal-metadata-v1',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 39,
    sha256: 'be7a2d4866a9fe96a6870ed4e70faafaff963c4c2954891ff73002575c1b9747',
    scope: 'regional',
    regionalScopeLabel: 'Pelvis & C1–L6 Spine (39 Meshes)',
    coordinateFrame: 'hra-female-pelvis-spine-v1',
    compression: 'draco',
    useClinicalMaterialRegistry: false,
    candidateSourceNote:
      'High-detail female pelvis & C1–L6 spine (39 meshes, CC BY 4.0) live via NIH HRA v1.5. Full-body female appendicular limbs/cranium await an asset meeting anatomical quality standards.',
  },

  // === MUSCULAR SYSTEM ===
  {
    id: 'muscular-male',
    systemId: 'muscular',
    representation: 'male',
    assetPath:
      import.meta.env.VITE_MUSCULAR_MODEL_URL ?? DEFAULT_MUSCULAR_MODEL_URL,
    status: 'available',
    source: {
      name: 'Z-Anatomy / BodyParts3D via Anatomy Atlas (male.glb)',
      url: 'https://github.com/SirwanAfifi/anatomy-atlas',
      revision: '6271cab1422c5b7baf7ee2a16ac21695da1bb295',
      subjectNote:
        'Male human muscular model (126 selectable muscle/tendon meshes + 5 context meshes) with 2K PBR fibre textures.',
    },
    license: {
      name: MUSCULAR_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MUSCULAR_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MUSCULAR_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'muscular-glb-126',
    metadataMappingKey: 'muscular-metadata-v1',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 126,
    sha256: 'ad14e4f0b9d32e497a7594771c1ffb6cb37e8a61404e93dfb3703ecb51220b2b',
    scope: 'whole-body',
    coordinateFrame: 'legacy-anatomy-atlas-male-v1',
    compression: 'meshopt',
    useClinicalMaterialRegistry: false,
  },
  {
    id: 'muscular-female',
    systemId: 'muscular',
    representation: 'female',
    assetPath:
      import.meta.env.VITE_FEMALE_MUSCULAR_MODEL_URL ??
      DEFAULT_FEMALE_MUSCULAR_MODEL_URL,
    status: 'available',
    source: {
      name: 'University of Denver Visible Human Female (Andreassen et al., Scientific Data 2022)',
      url: 'https://digitalcommons.du.edu/visiblehuman/1/',
      revision: 'DOI:10.56902/COB.vh.2022.1',
      subjectNote:
        'Regional Female Lower-Extremity musculoskeletal asset (76 independently selectable muscles + 52 co-registered University of Denver contextual structures: 28 bones, 16 articular cartilages, 8 knee ligaments). Lower extremity only; upper-body, pelvic floor, and intrinsic foot muscles are not included.',
    },
    license: {
      name: FEMALE_MUSCULAR_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-4.0',
      url: FEMALE_MUSCULAR_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: false,
      attributionText: FEMALE_MUSCULAR_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'muscular-female-du-128',
    metadataMappingKey: 'muscular-metadata-v1',
    defaultCamera: DU_LOWER_EXTREMITY_CAMERA,
    meshCount: 76,
    sha256: 'be91993328d5850f5e7f9add8eb28218a8c8269278ae92b7c0de85f0e764ae5c',
    scope: 'regional',
    regionalScopeLabel: 'Regional Female Lower Extremity (76 Muscles · 52 Contextual)',
    coordinateFrame: 'du-vhf-lower-extremity-v1',
    compression: 'draco',
    useClinicalMaterialRegistry: false,
    candidateSourceNote:
      'Regional Lower-Extremity female muscular system (76 muscles + 52 co-registered DU bones/cartilages/ligaments, CC BY 4.0) live via University of Denver Visible Human Female dataset. Upper-body, pelvic floor, and intrinsic foot muscles are outside dataset scope.',
  },

  // === CARDIOVASCULAR SYSTEM (PREPARED FOR NEXT MILESTONE) ===
  {
    id: 'cardiovascular-male',
    systemId: 'cardiovascular',
    representation: 'male',
    assetPath: null,
    status: 'pending-asset',
    source: {
      name: 'Planned: NIH HuBMAP CCF Visible Human Male Cardiovascular (CC BY 4.0)',
      url: 'https://github.com/hubmapconsortium/ccf-3d-reference-object-library',
      subjectNote:
        'Candidate assets verified: VH_Male/v1.2/VH_M_Heart.glb & VH_Male/v1.2/VH_M_Blood_Vasculature.glb (CC BY 4.0).',
    },
    license: null,
    meshMappingKey: 'pending',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: null,
    pendingReason: 'Scheduled for the upcoming Cardiovascular System milestone.',
    candidateSourceNote:
      'VH_Male/v1.2/VH_M_Heart.glb & VH_Male/v1.2/VH_M_Blood_Vasculature.glb (CC BY 4.0).',
  },
  {
    id: 'cardiovascular-female',
    systemId: 'cardiovascular',
    representation: 'female',
    assetPath: null,
    status: 'pending-asset',
    source: {
      name: 'Planned: NIH HuBMAP CCF Visible Human Female Cardiovascular (CC BY 4.0)',
      url: 'https://github.com/hubmapconsortium/ccf-3d-reference-object-library',
      subjectNote:
        'Candidate assets verified: VH_Female/v1.2/VH_F_Heart.glb & VH_Female/v1.2/VH_F_Blood_Vasculature.glb (CC BY 4.0).',
    },
    license: null,
    meshMappingKey: 'pending',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: null,
    pendingReason:
      'Scheduled for the upcoming Cardiovascular System milestone (both Male and Female CC BY 4.0 assets verified on HuBMAP CCF).',
    candidateSourceNote:
      'VH_Female/v1.2/VH_F_Heart.glb & VH_Female/v1.2/VH_F_Blood_Vasculature.glb (CC BY 4.0).',
  },

  // === RESPIRATORY SYSTEM (PREPARED) ===
  {
    id: 'respiratory-male',
    systemId: 'respiratory',
    representation: 'male',
    assetPath: null,
    status: 'pending-asset',
    source: {
      name: 'Planned: NIH HuBMAP CCF Visible Human Male Respiratory (CC BY 4.0)',
      url: 'https://github.com/hubmapconsortium/ccf-3d-reference-object-library',
      subjectNote:
        'Candidate assets verified: VH_Male/v1.4/3d-vh-m-lung.glb, 3d-vh-m-trachea.glb, 3d-vh-m-larynx.glb (CC BY 4.0).',
    },
    license: null,
    meshMappingKey: 'pending',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: null,
    pendingReason: 'Scheduled for the Respiratory System milestone.',
  },
  {
    id: 'respiratory-female',
    systemId: 'respiratory',
    representation: 'female',
    assetPath: null,
    status: 'pending-asset',
    source: {
      name: 'Planned: NIH HuBMAP CCF Visible Human Female Respiratory (CC BY 4.0)',
      url: 'https://github.com/hubmapconsortium/ccf-3d-reference-object-library',
      subjectNote:
        'Candidate assets verified: VH_Female/v1.2/VH_F_Lung.glb (CC BY 4.0).',
    },
    license: null,
    meshMappingKey: 'pending',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: null,
    pendingReason: 'Scheduled for the Respiratory System milestone.',
  },

  // === NERVOUS SYSTEM (MARROW .lo — STAGE 3A) ===
  {
    id: 'nervous-male',
    systemId: 'nervous',
    representation: 'male',
    assetPath: MARROW_LO_MODEL_URLS.maleNervous,
    status: 'available',
    source: {
      name: 'Z-Anatomy / BodyParts3D (DBCLS) via Marrow pipeline (nervous.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-b84fc321b7',
      subjectNote:
        'Whole-body male central & peripheral nervous system (106 selectable nodes across 52 canonical IDs: brain lobes, cerebellum, brainstem, spinal cord, cranial nerves I–XII, major peripheral plexuses & nerves).',
    },
    license: {
      name: MARROW_MALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_MALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_MALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 106,
    sha256: 'b84fc321b7c4c82f53547cd8a6e35588d554d83de468e742fbefd9538cc467fa',
    scope: 'whole-body',
    coordinateFrame: 'marrow-male-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
  },
  {
    id: 'nervous-female',
    systemId: 'nervous',
    representation: 'female',
    assetPath: MARROW_LO_MODEL_URLS.femaleNervous,
    status: 'available',
    source: {
      name: 'HuBMAP HRA v1.5 (United, Female) via Marrow pipeline (female-nervous.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-54deb14d3d',
      subjectNote:
        'Female central nervous system (37 selectable nodes across 19 canonical IDs: cerebral lobes, cerebellum, brainstem, diencephalon, limbic structures, spinal cord, CN I–II). Peripheral limb nerves are not included in HuBMAP HRA v1.5.',
    },
    license: {
      name: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_FEMALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 37,
    sha256: '54deb14d3d6099f8363f00296dc9ec5ff7519f3a06930a38c01dbb939e170837',
    scope: 'regional',
    regionalScopeLabel: 'Female Central Nervous System Only (37 Meshes)',
    coordinateFrame: 'marrow-female-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
  },

  // === ORGANS (+ MALE LYMPHOID SUB-LAYER) — MARROW .lo STAGE 3A ===
  {
    id: 'organs-male',
    systemId: 'organs',
    representation: 'male',
    assetPath: MARROW_LO_MODEL_URLS.maleOrgans,
    status: 'available',
    source: {
      name: 'Z-Anatomy / BodyParts3D (DBCLS) via Marrow pipeline (organs.lo + lymphoid.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-b0eea96f94',
      subjectNote:
        'Male visceral organs (38 nodes, 31 IDs: respiratory, digestive, urinary, endocrine, reproductive) paired with companion lymphoid sub-layer (lymphoid.lo: 21 nodes, 10 IDs). Heart excluded (held for Cardiovascular milestone).',
    },
    license: {
      name: MARROW_MALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_MALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_MALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 38,
    sha256: 'b0eea96f94842e9ef2f7f282bd33ca084da82e4fbb0886016c1979c0e8eccd8a',
    scope: 'whole-body',
    coordinateFrame: 'marrow-male-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
    subLayerAssetPaths: [
      {
        id: 'lymphoid-male',
        label: 'Lymphoid System (21 Meshes)',
        assetPath: MARROW_LO_MODEL_URLS.maleLymphoid,
        sha256:
          'f7f0fd392cb80169536284a5698b83f9f0be06ca1b4f87b9a99234df8c5ad17d',
        nodeCount: 21,
      },
    ],
  },
  {
    id: 'organs-female',
    systemId: 'organs',
    representation: 'female',
    assetPath: MARROW_LO_MODEL_URLS.femaleOrgans,
    status: 'available',
    source: {
      name: 'HuBMAP HRA v1.5 (United, Female) via Marrow pipeline (female-organs.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-b62a625bbd',
      subjectNote:
        'Female visceral & lymphoid organs (32 nodes, 25 IDs: respiratory, digestive, urinary, spleen, thymus, tonsils, plus uterus, cervix, vagina, ovary, uterine tube, breast, mammary gland). Heart excluded.',
    },
    license: {
      name: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_FEMALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 32,
    sha256: 'b62a625bbd0ec9bbfa90ca32a5558c16e03a6c1f31ea7dc11d332002f3c76a87',
    scope: 'whole-body',
    coordinateFrame: 'marrow-female-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
  },

  // === LIGAMENTS & JOINTS — MARROW .lo STAGE 3A ===
  {
    id: 'ligaments-male',
    systemId: 'ligaments',
    representation: 'male',
    assetPath: MARROW_LO_MODEL_URLS.maleLigaments,
    status: 'available',
    source: {
      name: 'Z-Anatomy / BodyParts3D (DBCLS) via Marrow pipeline (ligaments.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-cba758cb20',
      subjectNote:
        'Whole-body male joint capsules, ligaments, menisci, intervertebral discs, and interosseous membranes (46 nodes, 22 canonical IDs).',
    },
    license: {
      name: MARROW_MALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_MALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_MALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 46,
    sha256: 'cba758cb207c7b83f7314b087f1805629882083a374596af06304cc1ba111d9e',
    scope: 'whole-body',
    coordinateFrame: 'marrow-male-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
  },
  {
    id: 'ligaments-female',
    systemId: 'ligaments',
    representation: 'female',
    assetPath: MARROW_LO_MODEL_URLS.femaleLigaments,
    status: 'available',
    source: {
      name: 'HuBMAP HRA v1.5 (United, Female) via Marrow pipeline (female-ligaments.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-8d714ef0bb',
      subjectNote:
        'Regional female knee ligaments and menisci only (10 nodes, 5 canonical IDs: bilateral ACL, PCL, knee collateral ligaments, menisci, and lower-limb knee ligaments).',
    },
    license: {
      name: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_FEMALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 10,
    sha256: '8d714ef0bb43f5f8dac9da9f1eeaa65f529bfaa4cc9a047aacb2f19ca19fe375',
    scope: 'regional',
    regionalScopeLabel: 'Female Knee Ligaments & Menisci Only (10 Meshes)',
    coordinateFrame: 'marrow-female-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
  },

  // === INTEGUMENTARY / TRANSLUCENT SKIN — MARROW .lo STAGE 3A ===
  {
    id: 'integumentary-male',
    systemId: 'integumentary',
    representation: 'male',
    assetPath: MARROW_LO_MODEL_URLS.maleSkin,
    status: 'available',
    source: {
      name: 'Z-Anatomy / BodyParts3D (DBCLS) via Marrow pipeline (skin.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-617a473af0',
      subjectNote:
        'Whole-body male translucent outer skin surface envelope (3 nodes: skin, skin.l, skin.r) in native marrow-male-standing-v1 frame.',
    },
    license: {
      name: MARROW_MALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_MALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_MALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 3,
    sha256: '617a473af08bf3741c2ef0540890df73152b1bbef33445179d1fa4313bccf76e',
    scope: 'whole-body',
    coordinateFrame: 'marrow-male-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
  },
  {
    id: 'integumentary-female',
    systemId: 'integumentary',
    representation: 'female',
    assetPath: MARROW_LO_MODEL_URLS.femaleSkin,
    status: 'available',
    source: {
      name: 'HuBMAP HRA v1.5 (United, Female) via Marrow pipeline (female-skin.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-cba38f13ec',
      subjectNote:
        'Whole-body female translucent outer skin surface envelope (1 node: skin@f, 1.666 m height) co-registered in marrow-female-standing-v1.',
    },
    license: {
      name: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_FEMALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 1,
    sha256: 'cba38f13ec57bf66f1b76b54803644bad481d784df6c11b164d8a8ed4c406211',
    scope: 'whole-body',
    coordinateFrame: 'marrow-female-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
  },

  // === DIGESTIVE SYSTEM (PREPARED) ===
  {
    id: 'digestive-male',
    systemId: 'digestive',
    representation: 'male',
    assetPath: null,
    status: 'pending-asset',
    source: {
      name: 'Planned: NIH HuBMAP CCF Visible Human Male Digestive (CC BY 4.0)',
      url: 'https://github.com/hubmapconsortium/ccf-3d-reference-object-library',
      subjectNote:
        'Candidate assets verified: VH_M_Liver.glb, VH_M_Small_Intestine.glb, VH_M_Pancreas.glb.',
    },
    license: null,
    meshMappingKey: 'pending',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: null,
    pendingReason: 'Scheduled for the Digestive System milestone.',
  },
  {
    id: 'digestive-female',
    systemId: 'digestive',
    representation: 'female',
    assetPath: null,
    status: 'pending-asset',
    source: {
      name: 'Planned: NIH HuBMAP CCF Visible Human Female Digestive (CC BY 4.0)',
      url: 'https://github.com/hubmapconsortium/ccf-3d-reference-object-library',
      subjectNote:
        'Candidate assets verified: VH_F_Liver.glb, VH_F_Small_Intestine.glb, SBU_F_Intestine_Large.glb, VH_F_Pancreas.glb.',
    },
    license: null,
    meshMappingKey: 'pending',
    metadataMappingKey: 'pending',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: null,
    pendingReason: 'Scheduled for the Digestive System milestone.',
  },
] as const;

/**
 * Dedicated multi-system context asset configs that coexist alongside primary
 * specialist models without replacing them.
 *
 * - `skeletal-female-marrow-context` (`female-skeletal.lo`, 21 meshes, CC BY-SA 4.0)
 *   provides co-registered female skeletal context in `marrow-female-standing-v1`,
 *   while `skeletal-female` (`skeletal-female.glb`, 39 meshes, CC BY 4.0) remains
 *   the untouched primary Female Pelvis & C1–L6 Spine specialist model.
 */
export const MARROW_CONTEXT_ASSET_CONFIGS: readonly AnatomicalAssetConfig[] = [
  {
    id: 'skeletal-female-marrow-context',
    systemId: 'skeletal',
    representation: 'female',
    assetPath: MARROW_LO_MODEL_URLS.femaleSkeletalContext,
    status: 'available',
    source: {
      name: 'HuBMAP HRA v1.5 (United, Female) via Marrow pipeline (female-skeletal.lo)',
      url: 'https://marrow.akhan.me/downloads/',
      revision: 'marrow-lo-b86a9274bd',
      subjectNote:
        'Co-registered female multi-system context skeleton (21 nodes, 15 canonical IDs: pelvis, sacrum, coccyx, spine groups, femur/patella/tibia/fibula L/R, laryngeal cartilages). Missing skull, ribs, sternum, upper limbs, and feet. Companion to (never replacing) high-detail CC BY 4.0 skeletal-female.glb.',
    },
    license: {
      name: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseName,
      spdxId: 'CC-BY-SA-4.0',
      url: MARROW_FEMALE_ASSET_ATTRIBUTION.licenseUrl,
      shareAlikeRequired: true,
      attributionText: MARROW_FEMALE_ASSET_ATTRIBUTION.copyrightStatement,
    },
    meshMappingKey: 'marrow-canonical-extras',
    metadataMappingKey: 'skeletal-metadata-v1',
    defaultCamera: STANDARD_STANDING_CAMERA,
    meshCount: 21,
    sha256: 'b86a9274bde13c7264df35ee1f1704ddfb7779d3982e1e22d1646644ff515b65',
    scope: 'regional',
    regionalScopeLabel: 'Female Multi-System Context Skeleton (21 Meshes)',
    coordinateFrame: 'marrow-female-standing-v1',
    compression: 'meshopt',
    lod: 'lo',
    useClinicalMaterialRegistry: true,
    companionDetailAssetId: 'skeletal-female',
  },
] as const;

export function getMarrowContextAssetConfig(
  id: string,
): AnatomicalAssetConfig | null {
  return MARROW_CONTEXT_ASSET_CONFIGS.find((cfg) => cfg.id === id) ?? null;
}

/**
 * Returns all approved Marrow multi-system overlay configs for a biological representation
 * (strictly sharing `marrow-male-standing-v1` or `marrow-female-standing-v1`, excluding
 * held vascular and muscular Marrow assets).
 */
export function getMarrowOverlayConfigs(
  representation: AnatomicalRepresentation,
): readonly AnatomicalAssetConfig[] {
  const targetFrame =
    representation === 'female'
      ? 'marrow-female-standing-v1'
      : 'marrow-male-standing-v1';

  const primaryOverlays = ANATOMICAL_ASSET_CONFIGS.filter(
    (cfg) =>
      cfg.representation === representation &&
      cfg.status === 'available' &&
      cfg.coordinateFrame === targetFrame &&
      cfg.meshMappingKey === 'marrow-canonical-extras',
  );

  const contextOverlays = MARROW_CONTEXT_ASSET_CONFIGS.filter(
    (cfg) =>
      cfg.representation === representation &&
      cfg.status === 'available' &&
      cfg.coordinateFrame === targetFrame,
  );

  return [...contextOverlays, ...primaryOverlays];
}

export function getAssetConfig(
  systemId: AnatomicalSystemId,
  representation: AnatomicalRepresentation = DEFAULT_ANATOMY_REPRESENTATION,
): AnatomicalAssetConfig | null {
  return (
    ANATOMICAL_ASSET_CONFIGS.find(
      (cfg) =>
        cfg.systemId === systemId && cfg.representation === representation,
    ) ?? null
  );
}

export function getAvailableRepresentations(
  systemId: AnatomicalSystemId,
): readonly AnatomicalRepresentation[] {
  return ANATOMICAL_ASSET_CONFIGS.filter(
    (cfg) => cfg.systemId === systemId && cfg.status === 'available',
  ).map((cfg) => cfg.representation);
}

export function getSystemComparisonReadiness(
  systemId: AnatomicalSystemId,
): SystemComparisonReadiness | null {
  const male = getAssetConfig(systemId, 'male');
  const female = getAssetConfig(systemId, 'female');
  if (!male || !female) {
    return null;
  }
  return {
    systemId,
    male,
    female,
    bothAvailable: male.status === 'available' && female.status === 'available',
  };
}
