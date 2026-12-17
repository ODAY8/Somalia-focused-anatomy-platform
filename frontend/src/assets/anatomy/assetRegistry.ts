import type { AnatomyModel } from '@/types';

/**
 * Audit metadata describing the attached MotionSites.ai reference export.
 * Explicitly records that the export is a pre-rendered MP4 video hero design
 * rather than an interactive 3D mesh, so UI and engineers never misrepresent it.
 */
export interface MotionSitesDesignAudit {
  readonly sourcePlatform: 'MotionSites.ai';
  readonly exportFormat: 'react-tailwind-hero-with-mp4-video';
  readonly containsInteractive3DMesh: false;
  readonly referenceVideoUrl: string;
  readonly referenceSubject: string;
  readonly preservedDesignElements: readonly string[];
  readonly requiredForTrue3DAnatomy: string;
}

export const MOTIONSITES_DESIGN_AUDIT: MotionSitesDesignAudit = {
  sourcePlatform: 'MotionSites.ai',
  exportFormat: 'react-tailwind-hero-with-mp4-video',
  containsInteractive3DMesh: false,
  referenceVideoUrl:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260508_215831_c6a8989c-d716-4d8d-8745-e972a2eec711.mp4',
  referenceSubject:
    'Pre-rendered prosthetics showcase video (not a human anatomy 3D mesh)',
  preservedDesignElements: [
    'Centered two-pill navigation (#EDEDED circular logo pill + links pill)',
    'Fullscreen hero composition with bottom-left editorial stack',
    'Smooth 200ms hover transitions and arrow translation micro-interactions',
    'Minimal uncluttered chrome framing the central visual subject',
  ],
  requiredForTrue3DAnatomy:
    'Licensed, scientifically verified GLB/glTF human anatomy model placed in frontend/public/models/ or loaded locally for inspection.',
};

export interface AnatomyAssetAttribution {
  readonly modelFile: string;
  readonly licenseName: string;
  readonly licenseUrl: string;
  readonly shareAlikeRequired: boolean;
  readonly copyrightStatement: string;
  readonly sources: readonly {
    readonly name: string;
    readonly url?: string;
    readonly license: string;
  }[];
}

export const SKELETAL_ASSET_ATTRIBUTION: AnatomyAssetAttribution = {
  modelFile: '/models/skeletal.glb',
  licenseName: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  shareAlikeRequired: true,
  copyrightStatement:
    'Derived from Z-Anatomy (CC BY-SA 4.0, z-anatomy.com) and BodyParts3D, (c) The Database Center for Life Science (CC BY-SA 2.1 Japan). Converted, renamed, merged, simplified and compressed by Marrow. Licensed CC BY-SA 4.0.',
  sources: [
    {
      name: 'Z-Anatomy',
      url: 'https://www.z-anatomy.com',
      license: 'CC BY-SA 4.0',
    },
    {
      name: 'BodyParts3D, © The Database Center for Life Science (DBCLS)',
      url: 'https://lifesciencedb.jp/bp3d/',
      license: 'CC BY-SA 2.1 Japan',
    },
    {
      name: 'Marrow (marrow-pipeline conversion & compression)',
      license: 'CC BY-SA 4.0',
    },
  ],
};

export const DEFAULT_SKELETAL_MODEL_URL = '/models/skeletal.glb';
export const DEFAULT_FEMALE_SKELETAL_MODEL_URL = '/models/skeletal-female.glb';
export const DEFAULT_MUSCULAR_MODEL_URL = '/models/muscular.glb';
export const DEFAULT_FEMALE_MUSCULAR_MODEL_URL =
  '/models/muscular-female-lower-limb.glb';

/**
 * Approved Phase 3A Marrow .lo asset URLs (10 non-vascular, non-muscular files).
 * Male skeletal.glb (108 nodes) is already bit-identical to Marrow skeletal.lo
 * and is reused directly without duplication.
 * Vascular (.lo) and male muscular (.lo) remain excluded from Phase 3.
 */
export const MARROW_LO_MODEL_URLS = {
  maleOrgans: '/models/marrow/organs.lo.b0eea96f94.glb',
  maleLymphoid: '/models/marrow/lymphoid.lo.f7f0fd392c.glb',
  maleNervous: '/models/marrow/nervous.lo.b84fc321b7.glb',
  maleLigaments: '/models/marrow/ligaments.lo.cba758cb20.glb',
  maleSkin: '/models/marrow/skin.lo.617a473af0.glb',
  femaleSkeletalContext: '/models/marrow/female-skeletal.lo.b86a9274bd.glb',
  femaleOrgans: '/models/marrow/female-organs.lo.b62a625bbd.glb',
  femaleNervous: '/models/marrow/female-nervous.lo.54deb14d3d.glb',
  femaleLigaments: '/models/marrow/female-ligaments.lo.8d714ef0bb.glb',
  femaleSkin: '/models/marrow/female-skin.lo.cba38f13ec.glb',
} as const;

export const MARROW_MALE_ASSET_ATTRIBUTION: AnatomyAssetAttribution = {
  modelFile: '/models/marrow/*.lo.*.glb (Male)',
  licenseName: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  shareAlikeRequired: true,
  copyrightStatement:
    'Derived from Z-Anatomy (CC BY-SA 4.0, z-anatomy.com) and BodyParts3D, (c) The Database Center for Life Science (CC BY-SA 2.1 Japan). Includes Z-Anatomy third-party credits: Brainder & White Matter (University of Washington) and Cranial Nerves and Foramina (University of Dundee CAHID, CC BY 4.0). Converted, renamed, merged, simplified and compressed by Marrow. Licensed CC BY-SA 4.0.',
  sources: [
    {
      name: 'Marrow Atlas (marrow-pipeline .lo derived GLBs)',
      url: 'https://marrow.akhan.me/credits/',
      license: 'CC BY-SA 4.0',
    },
    {
      name: 'Z-Anatomy — The Open-Source Atlas of Anatomy',
      url: 'https://www.z-anatomy.com',
      license: 'CC BY-SA 4.0',
    },
    {
      name: 'BodyParts3D, © The Database Center for Life Science (DBCLS)',
      url: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/',
      license: 'CC BY-SA 2.1 Japan',
    },
    {
      name: 'University of Washington (Brainder / White Matter) & University of Dundee CAHID (Cranial Nerves & Foramina)',
      url: 'https://marrow.akhan.me/credits/',
      license: 'CC BY 4.0 (within Z-Anatomy)',
    },
  ],
};

export const MARROW_FEMALE_ASSET_ATTRIBUTION: AnatomyAssetAttribution = {
  modelFile: '/models/marrow/female-*.lo.*.glb (Female)',
  licenseName: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  shareAlikeRequired: true,
  copyrightStatement:
    'Female body derived from the HuBMAP Human Reference Atlas: Kristen Browne and Heidi Schlehlein, 2023, 3D Reference Organ Set for Female (United, Female v1.5), https://doi.org/10.48539/HBM352.BTSQ.586, licensed CC BY 4.0. Source data: Visible Human Project, U.S. National Library of Medicine. Selected, renamed, simplified and compressed by Marrow; derived files licensed CC BY-SA 4.0.',
  sources: [
    {
      name: 'HuBMAP Human Reference Atlas — 3D Reference Organ Set for Female (United, Female v1.5)',
      url: 'https://doi.org/10.48539/HBM352.BTSQ.586',
      license: 'CC BY 4.0 (upstream)',
    },
    {
      name: 'Visible Human Project (Female), U.S. National Library of Medicine (NIH)',
      url: 'https://www.nlm.nih.gov/research/visible/visible_human.html',
      license: 'Public Domain / HuBMAP HRA derivative',
    },
    {
      name: 'Marrow Atlas (marrow-pipeline female .lo derived GLBs)',
      url: 'https://marrow.akhan.me/credits/',
      license: 'CC BY-SA 4.0',
    },
  ],
};

export const FEMALE_MUSCULAR_ASSET_ATTRIBUTION: AnatomyAssetAttribution = {
  modelFile: '/models/muscular-female-lower-limb.glb',
  licenseName: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  shareAlikeRequired: false,
  copyrightStatement:
    'University of Denver Center for Orthopaedic Biomechanics — Visible Human Female Lower Extremity Musculoskeletal Geometry (Andreassen et al., Scientific Data 2022, DOI: 10.1038/s41597-022-01905-2; Dataset DOI: 10.56902/COB.vh.2022.1; NIH NLM Visible Human Female; NIH Grant U01 AR072989). Converted to glTF 2.0 (mm-to-m, RAS-to-Y-up rigid transform, 6 naming defect normalizations, 2 outlier remesh normalizations, Draco compression) by Virtual Anatomy Lab. Licensed CC BY 4.0 (strictly separate from CC BY-SA 4.0 male assets).',
  sources: [
    {
      name: 'University of Denver Center for Orthopaedic Biomechanics — Visible Human Female Final 3D STL Models',
      url: 'https://digitalcommons.du.edu/visiblehuman/1/',
      license: 'CC BY 4.0',
    },
    {
      name: 'Andreassen TE et al., Scientific Data (2022) — DOI: 10.1038/s41597-022-01905-2',
      url: 'https://doi.org/10.1038/s41597-022-01905-2',
      license: 'CC BY 4.0',
    },
    {
      name: 'Visible Human Project (Female), U.S. National Library of Medicine (NIH) · NIH Grant U01 AR072989',
      url: 'https://www.nlm.nih.gov/research/visible/visible_human.html',
      license: 'Public Domain / CC BY 4.0 derivative',
    },
  ],
};

export const FEMALE_SKELETAL_ASSET_ATTRIBUTION: AnatomyAssetAttribution = {
  modelFile: '/models/skeletal-female.glb',
  licenseName: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  shareAlikeRequired: false,
  copyrightStatement:
    'Derived from the Visible Human Female (U.S. National Library of Medicine, NIH) via the Human Reference Atlas (HRA) 3D Reference Organ Library (ref-organ/united-female v1.5, HuBMAP Consortium / NIH, Börner et al.), Draco-compressed via Anatria3D extract-hra. Licensed CC BY 4.0 (strictly separate from CC BY-SA 4.0 male assets).',
  sources: [
    {
      name: 'NIH Human Reference Atlas — 3D Reference Organ Library (united-female v1.5)',
      url: 'https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/v1.5/',
      license: 'CC BY 4.0',
    },
    {
      name: 'Visible Human Project (Female), U.S. National Library of Medicine (NIH)',
      url: 'https://www.nlm.nih.gov/research/visible/visible_human.html',
      license: 'Public Domain / CC BY 4.0 HRA derivative',
    },
    {
      name: 'Anatria3D HRA Extraction & Draco Compression (public/anatomy/skeletal_female.glb)',
      url: 'https://github.com/Nurkan1/Anatria-3D',
      license: 'CC BY 4.0',
    },
  ],
};

export const MUSCULAR_ASSET_ATTRIBUTION: AnatomyAssetAttribution = {
  modelFile: '/models/muscular.glb',
  licenseName: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  shareAlikeRequired: true,
  copyrightStatement:
    'Derived from Z-Anatomy (CC BY-SA 4.0, rev. 6271cab1422c) and BodyParts3D, (c) The Database Center for Life Science (CC BY-SA 2.1 Japan). Adapted with PBR muscle/tendon materials and Meshopt compression by Anatomy Atlas (SirwanAfifi/anatomy-atlas). Licensed CC BY-SA 4.0.',
  sources: [
    {
      name: 'Z-Anatomy — The libre 3D atlas of anatomy',
      url: 'https://github.com/Z-Anatomy/Models-of-human-anatomy',
      license: 'CC BY-SA 4.0',
    },
    {
      name: 'BodyParts3D, © The Database Center for Life Science (DBCLS)',
      url: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/',
      license: 'CC BY-SA 2.1 Japan',
    },
    {
      name: 'Anatomy Atlas adapted GLB & manifest (SirwanAfifi/anatomy-atlas)',
      url: 'https://github.com/SirwanAfifi/anatomy-atlas',
      license: 'CC BY-SA 4.0',
    },
  ],
};

export const REGISTERED_MUSCULAR_MODEL: AnatomyModel = {
  id: 'val-muscular-z-anatomy-bp3d-v1',
  name: {
    en: 'Human Muscular System (Z-Anatomy / BodyParts3D)',
    so: 'Nidaamka Murqaha Bini’aadamka',
  },
  version: '1.0.0-muscular',
  format: 'glb',
  sourceUrl:
    import.meta.env.VITE_MUSCULAR_MODEL_URL ?? DEFAULT_MUSCULAR_MODEL_URL,
  dracoCompressed: false,
  ktx2Textures: false,
  verificationStatus: 'verified',
  license: {
    provider: 'Z-Anatomy / BodyParts3D (DBCLS) / Anatomy Atlas',
    licenseType: 'CC BY-SA 4.0 (ShareAlike)',
    attributionRequired: true,
    attributionText: MUSCULAR_ASSET_ATTRIBUTION.copyrightStatement,
  },
  unitScaleMeters: 1,
  defaultCamera: {
    position: [0, 0.96, 3.15],
    target: [0, 0.88, 0],
    minDistance: 0.35,
    maxDistance: 7.5,
  },
  supportedSystemIds: ['muscular'],
  layerIds: [
    'layer-muscular-superficial',
    'layer-muscular-deep',
    'layer-muscular-tendons',
  ],
};

/**
 * Primary GLB/glTF model configuration for the Virtual Anatomy Lab 3D Engine.
 * Loads the verified human skeletal anatomy model (/models/skeletal.glb) by default.
 * Override via VITE_ANATOMY_MODEL_URL in frontend/.env.local if needed.
 */
export const REGISTERED_ANATOMY_MODEL: AnatomyModel = {
  id: 'val-skeletal-z-anatomy-bp3d-v1',
  name: {
    en: 'Human Skeletal System (Z-Anatomy / BodyParts3D)',
    so: 'Nidaamka Lafaha Bini’aadamka',
  },
  version: '1.0.0-skeletal',
  format: 'glb',
  sourceUrl: import.meta.env.VITE_ANATOMY_MODEL_URL ?? DEFAULT_SKELETAL_MODEL_URL,
  dracoCompressed: false,
  ktx2Textures: false,
  verificationStatus: 'verified',
  license: {
    provider: 'Z-Anatomy / BodyParts3D (DBCLS) / Marrow',
    licenseType: 'CC BY-SA 4.0 (ShareAlike)',
    attributionRequired: true,
    attributionText: SKELETAL_ASSET_ATTRIBUTION.copyrightStatement,
  },
  unitScaleMeters: 1,
  defaultCamera: {
    position: [0, 0.96, 3.15],
    target: [0, 0.88, 0],
    minDistance: 0.35,
    maxDistance: 7.5,
  },
  supportedSystemIds: ['skeletal'],
  layerIds: ['layer-skeletal-complete'],
};
