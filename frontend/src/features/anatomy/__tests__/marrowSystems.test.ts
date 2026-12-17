import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANATOMICAL_ASSET_CONFIGS,
  DEFAULT_SKELETAL_MODEL_URL,
  getAssetConfig,
  getMarrowContextAssetConfig,
  getMarrowOverlayConfigs,
  MARROW_CONTEXT_ASSET_CONFIGS,
  MARROW_LO_MODEL_URLS,
} from '@/assets/anatomy';
import { getHoverSystemBadgeLabel } from '@/components/anatomy/viewerStageShared';
import { MARROW_STRUCTURE_INDEX } from '@/features/anatomy/data';
import {
  DEFAULT_FEMALE_MARROW_OVERLAY_STATE,
  DEFAULT_MALE_MARROW_OVERLAY_STATE,
} from '@/features/anatomy/hooks';
import {
  canOverlayCoordinateFrames,
  createClinicalTissueMaterial,
  getMarrowAuditSummary,
  getMarrowSharedCanonicalIds,
  getPrefetchedAssetUrls,
  releaseAnatomyAsset,
  resolveClinicalTissueCategory,
  resolveMarrowStructure,
  searchMarrowStructures,
  shouldApplyClinicalMaterialRegistry,
} from '@/features/anatomy/services';

const MODELS_DIR = path.resolve(process.cwd(), 'public/models');
const MARROW_DIR = path.resolve(MODELS_DIR, 'marrow');

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

const EXPECTED_EXISTING_GLBS: Readonly<Record<string, { bytes: number; sha256: string }>> = {
  'skeletal.glb': {
    bytes: 1_574_768,
    sha256: 'b602e2c58dbbb504d39aeccde3a7ac72c1b49e340fc68b67f5065ba42340a6c7',
  },
  'muscular.glb': {
    bytes: 20_633_668,
    sha256: 'ad14e4f0b9d32e497a7594771c1ffb6cb37e8a61404e93dfb3703ecb51220b2b',
  },
  'skeletal-female.glb': {
    bytes: 1_356_072,
    sha256: 'be7a2d4866a9fe96a6870ed4e70faafaff963c4c2954891ff73002575c1b9747',
  },
  'muscular-female-lower-limb.glb': {
    bytes: 5_403_800,
    sha256: 'be91993328d5850f5e7f9add8eb28218a8c8269278ae92b7c0de85f0e764ae5c',
  },
};

const EXPECTED_MARROW_LO_GLBS: Readonly<
  Record<string, { bytes: number; nodes: number; sha256: string }>
> = {
  'organs.lo.b0eea96f94.glb': {
    bytes: 860_620,
    nodes: 38,
    sha256: 'b0eea96f94842e9ef2f7f282bd33ca084da82e4fbb0886016c1979c0e8eccd8a',
  },
  'lymphoid.lo.f7f0fd392c.glb': {
    bytes: 302_976,
    nodes: 21,
    sha256: 'f7f0fd392cb80169536284a5698b83f9f0be06ca1b4f87b9a99234df8c5ad17d',
  },
  'nervous.lo.b84fc321b7.glb': {
    bytes: 1_421_112,
    nodes: 106,
    sha256: 'b84fc321b7c4c82f53547cd8a6e35588d554d83de468e742fbefd9538cc467fa',
  },
  'ligaments.lo.cba758cb20.glb': {
    bytes: 480_176,
    nodes: 46,
    sha256: 'cba758cb207c7b83f7314b087f1805629882083a374596af06304cc1ba111d9e',
  },
  'skin.lo.617a473af0.glb': {
    bytes: 147_868,
    nodes: 3,
    sha256: '617a473af08bf3741c2ef0540890df73152b1bbef33445179d1fa4313bccf76e',
  },
  'female-skeletal.lo.b86a9274bd.glb': {
    bytes: 401_928,
    nodes: 21,
    sha256: 'b86a9274bde13c7264df35ee1f1704ddfb7779d3982e1e22d1646644ff515b65',
  },
  'female-organs.lo.b62a625bbd.glb': {
    bytes: 477_576,
    nodes: 32,
    sha256: 'b62a625bbd0ec9bbfa90ca32a5558c16e03a6c1f31ea7dc11d332002f3c76a87',
  },
  'female-nervous.lo.54deb14d3d.glb': {
    bytes: 388_496,
    nodes: 37,
    sha256: '54deb14d3d6099f8363f00296dc9ec5ff7519f3a06930a38c01dbb939e170837',
  },
  'female-ligaments.lo.8d714ef0bb.glb': {
    bytes: 66_212,
    nodes: 10,
    sha256: '8d714ef0bb43f5f8dac9da9f1eeaa65f529bfaa4cc9a047aacb2f19ca19fe375',
  },
  'female-skin.lo.cba38f13ec.glb': {
    bytes: 243_004,
    nodes: 1,
    sha256: 'cba38f13ec57bf66f1b76b54803644bad481d784df6c11b164d8a8ed4c406211',
  },
};

describe('Phase 3 Stage 3A — Marrow Multi-System .lo Asset Onboarding & Integrity', () => {
  it('verifies exact SHA-256 and byte sizes for all 10 onboarded Marrow .lo GLBs and all 4 existing production GLBs', () => {
    // 4 existing production GLBs remain bit-for-bit untouched
    for (const [filename, spec] of Object.entries(EXPECTED_EXISTING_GLBS)) {
      const fullPath = path.join(MODELS_DIR, filename);
      expect(fs.existsSync(fullPath), `Missing existing asset: ${filename}`).toBe(true);
      expect(fs.statSync(fullPath).size, `Size changed: ${filename}`).toBe(spec.bytes);
      expect(sha256File(fullPath), `SHA-256 changed: ${filename}`).toBe(spec.sha256);
    }

    // Exactly 10 approved Marrow .lo GLBs exist in public/models/marrow/
    const actualFiles = fs
      .readdirSync(MARROW_DIR)
      .filter((f) => f.endsWith('.glb'))
      .sort();
    expect(actualFiles).toEqual(Object.keys(EXPECTED_MARROW_LO_GLBS).sort());

    // Excluded vascular / muscular / .hi Marrow assets must NOT exist in public/models/marrow/
    for (const f of actualFiles) {
      expect(f).not.toContain('vascular');
      expect(f).not.toContain('muscular');
      expect(f).not.toContain('.hi.');
    }

    for (const [filename, spec] of Object.entries(EXPECTED_MARROW_LO_GLBS)) {
      const fullPath = path.join(MARROW_DIR, filename);
      expect(fs.statSync(fullPath).size, `Size mismatch: ${filename}`).toBe(spec.bytes);
      expect(sha256File(fullPath), `SHA-256 mismatch: ${filename}`).toBe(spec.sha256);
    }

    // Verify every registered config & sub-layer sha256 matches the actual file on disk
    for (const cfg of [...ANATOMICAL_ASSET_CONFIGS, ...MARROW_CONTEXT_ASSET_CONFIGS]) {
      if (cfg.assetPath && cfg.sha256) {
        const diskPath = path.resolve(process.cwd(), 'public', cfg.assetPath.replace(/^\//, ''));
        expect(sha256File(diskPath), `Registry sha256 mismatch for ${cfg.id}`).toBe(cfg.sha256);
      }
      for (const sub of cfg.subLayerAssetPaths ?? []) {
        const subDiskPath = path.resolve(process.cwd(), 'public', sub.assetPath.replace(/^\//, ''));
        expect(sha256File(subDiskPath), `Sub-layer sha256 mismatch for ${sub.id}`).toBe(sub.sha256);
      }
    }
  });

  it('verifies 315/315 exact GLB node parity across all 10 Marrow .lo files and preserves embedded copyright headers', () => {
    const actualGlbNodeKeys: string[] = [];

    for (const [filename, spec] of Object.entries(EXPECTED_MARROW_LO_GLBS)) {
      const fullPath = path.join(MARROW_DIR, filename);
      const buf = fs.readFileSync(fullPath);
      const jsonLen = buf.readUInt32LE(12);
      const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
        asset?: { copyright?: string; generator?: string };
        extensionsRequired?: string[];
        nodes: { name: string; mesh?: number }[];
      };

      expect(gltf.asset?.generator).toBe('marrow-pipeline');
      expect(gltf.asset?.copyright).toContain('CC BY-SA 4.0');
      expect(gltf.extensionsRequired).toContain('EXT_meshopt_compression');
      expect(gltf.extensionsRequired).toContain('KHR_mesh_quantization');

      const meshNodes = gltf.nodes.filter((n) => n.mesh !== undefined);
      expect(meshNodes, `Node count mismatch for ${filename}`).toHaveLength(spec.nodes);

      for (const node of meshNodes) {
        actualGlbNodeKeys.push(`/models/marrow/${filename}::${node.name}`);
      }
    }

    const indexedNodeKeys = MARROW_STRUCTURE_INDEX.map(
      (e) => `${e.sourceGlb}::${e.glbNodeName}`,
    );

    expect(actualGlbNodeKeys).toHaveLength(315);
    expect(indexedNodeKeys).toHaveLength(315);
    expect([...indexedNodeKeys].sort()).toEqual([...actualGlbNodeKeys].sort());

    const audit = getMarrowAuditSummary();
    expect(audit.totalNodes).toBe(315);
    expect(audit.maleNodes).toBe(214);
    expect(audit.femaleNodes).toBe(101);
  });

  it('enforces coordinate-frame policies, clinical material opt-in gates, and keeps vascular/cardiovascular excluded', () => {
    // Existing 4 production configs remain unchanged and keep clinical recoloring disabled
    const existingIds = [
      'skeletal-male',
      'skeletal-female',
      'muscular-male',
      'muscular-female',
    ];
    for (const id of existingIds) {
      const cfg = ANATOMICAL_ASSET_CONFIGS.find((c) => c.id === id);
      expect(cfg, `Missing existing config: ${id}`).toBeDefined();
      expect(shouldApplyClinicalMaterialRegistry(cfg)).toBe(false);
    }

    // Existing female specialist skeletal and DU female muscular remain primary defaults
    expect(getAssetConfig('skeletal', 'female')?.id).toBe('skeletal-female');
    expect(getAssetConfig('skeletal', 'female')?.coordinateFrame).toBe(
      'hra-female-pelvis-spine-v1',
    );
    expect(getAssetConfig('skeletal', 'female')?.license?.spdxId).toBe('CC-BY-4.0');
    expect(getAssetConfig('muscular', 'female')?.id).toBe('muscular-female');
    expect(getAssetConfig('muscular', 'female')?.coordinateFrame).toBe(
      'du-vhf-lower-extremity-v1',
    );
    expect(getAssetConfig('muscular', 'female')?.license?.spdxId).toBe('CC-BY-4.0');

    // Cardiovascular stays strictly pending (zero vascular Marrow assets registered)
    expect(getAssetConfig('cardiovascular', 'male')?.status).toBe('pending-asset');
    expect(getAssetConfig('cardiovascular', 'male')?.assetPath).toBeNull();
    expect(getAssetConfig('cardiovascular', 'female')?.status).toBe('pending-asset');
    expect(getAssetConfig('cardiovascular', 'female')?.assetPath).toBeNull();

    // All new Marrow overlay configs opt in to Clinical Tissue Material Registry & native frames
    const maleOverlays = getMarrowOverlayConfigs('male');
    const femaleOverlays = getMarrowOverlayConfigs('female');
    expect(maleOverlays).toHaveLength(4); // organs (+ lymphoid sub-layer), nervous, ligaments, skin
    expect(femaleOverlays).toHaveLength(5); // female-skeletal context, organs, nervous, ligaments, skin

    for (const cfg of maleOverlays) {
      expect(cfg.coordinateFrame).toBe('marrow-male-standing-v1');
      expect(shouldApplyClinicalMaterialRegistry(cfg)).toBe(true);
      expect(cfg.license?.spdxId).toBe('CC-BY-SA-4.0');
      expect(
        canOverlayCoordinateFrames(cfg.coordinateFrame!, 'marrow-male-standing-v1'),
      ).toBe(true);
    }

    for (const cfg of femaleOverlays) {
      expect(cfg.coordinateFrame).toBe('marrow-female-standing-v1');
      expect(shouldApplyClinicalMaterialRegistry(cfg)).toBe(true);
      expect(cfg.license?.spdxId).toBe('CC-BY-SA-4.0');
      expect(
        canOverlayCoordinateFrames(cfg.coordinateFrame!, 'marrow-female-standing-v1'),
      ).toBe(true);
      // Must NEVER overlay onto specialist CC BY 4.0 female frames
      expect(
        canOverlayCoordinateFrames(cfg.coordinateFrame!, 'hra-female-pelvis-spine-v1'),
      ).toBe(false);
      expect(
        canOverlayCoordinateFrames(cfg.coordinateFrame!, 'du-vhf-lower-extremity-v1'),
      ).toBe(false);
    }

    // Companion female context skeleton links back to high-detail CC BY 4.0 skeletal-female
    const femaleContextSkel = getMarrowContextAssetConfig(
      'skeletal-female-marrow-context',
    );
    expect(femaleContextSkel?.assetPath).toBe(
      MARROW_LO_MODEL_URLS.femaleSkeletalContext,
    );
    expect(femaleContextSkel?.companionDetailAssetId).toBe('skeletal-female');
    expect(MARROW_CONTEXT_ASSET_CONFIGS).toHaveLength(1);
  });

  it('supports Marrow structure resolution, cross-sex canonical matching, tissue classification, and zero eager preloading', () => {
    expect(resolveMarrowStructure('liver')?.subcategory).toBe('digestive');
    expect(resolveMarrowStructure('uterus@f')?.subcategory).toBe('reproductive');
    expect(resolveMarrowStructure('uterus@f')?.representation).toBe('female');
    expect(resolveMarrowStructure('cerebellum.l@f')?.subcategory).toBe('cns');
    expect(resolveMarrowStructure('spinal-cord@f')?.subcategory).toBe('cns');
    expect(resolveMarrowStructure('anterior-cruciate-ligament.l@f')?.systemId).toBe(
      'ligaments',
    );

    expect(
      searchMarrowStructures({ systemId: 'organs', representation: 'female' }),
    ).toHaveLength(32);
    expect(
      searchMarrowStructures({
        systemId: 'organs',
        representation: 'male',
        subcategory: 'lymphoid',
      }),
    ).toHaveLength(21);

    // Cross-sex canonical IDs match cleanly for Compare Mode
    expect(getMarrowSharedCanonicalIds('organs')).toHaveLength(18);
    expect(getMarrowSharedCanonicalIds('nervous')).toHaveLength(19);
    expect(getMarrowSharedCanonicalIds('ligaments')).toHaveLength(5);
    expect(getMarrowSharedCanonicalIds('integumentary')).toEqual(['skin']);

    // Clinical tissue classification works for newly onboarded Marrow systems
    expect(resolveClinicalTissueCategory('organs', 'liver')).toBe('liver');
    expect(resolveClinicalTissueCategory('organs', 'uterus')).toBe('pelvic-organ');
    expect(resolveClinicalTissueCategory('nervous', 'cerebellum')).toBe('cns');
    expect(resolveClinicalTissueCategory('ligaments', 'menisci')).toBe('cartilage');
    expect(resolveClinicalTissueCategory('integumentary', 'skin')).toBe('skin');

    // None of the 10 new Marrow assets are eagerly preloaded on initial startup
    const prefetched = getPrefetchedAssetUrls();
    for (const url of Object.values(MARROW_LO_MODEL_URLS)) {
      expect(prefetched).not.toContain(url);
    }
    if (prefetched.length > 0) {
      expect(prefetched).toEqual([DEFAULT_SKELETAL_MODEL_URL]);
    }
  });

  it('Stage 3B: defaults all 5 Male Marrow overlays to disabled (lazy), sets translucent skin opacity 0.22, supports cache eviction, and maps system badges cleanly', () => {
    const keys = ['organs', 'lymphoid', 'nervous', 'ligaments', 'skin'] as const;
    for (const key of keys) {
      expect(DEFAULT_MALE_MARROW_OVERLAY_STATE[key].enabled).toBe(false);
    }
    expect(DEFAULT_MALE_MARROW_OVERLAY_STATE.organs.opacity).toBe(1);
    expect(DEFAULT_MALE_MARROW_OVERLAY_STATE.lymphoid.opacity).toBe(1);
    expect(DEFAULT_MALE_MARROW_OVERLAY_STATE.nervous.opacity).toBe(1);
    expect(DEFAULT_MALE_MARROW_OVERLAY_STATE.ligaments.opacity).toBe(1);
    expect(DEFAULT_MALE_MARROW_OVERLAY_STATE.skin.opacity).toBeCloseTo(0.22, 2);

    // Translucent dermal material depth-sorting flags
    const skinMat = createClinicalTissueMaterial('integumentary', 'skin');
    expect(skinMat.transparent).toBe(true);
    expect(skinMat.opacity).toBeCloseTo(0.22, 2);
    expect(skinMat.depthWrite).toBe(false);
    skinMat.dispose();

    // Hover badge labels for all Stage 3B systems
    expect(getHoverSystemBadgeLabel('skeletal')).toBe('Bone');
    expect(getHoverSystemBadgeLabel('organs')).toBe('Organ');
    expect(getHoverSystemBadgeLabel('lymphatic')).toBe('Organ');
    expect(getHoverSystemBadgeLabel('nervous')).toBe('Nerve');
    expect(getHoverSystemBadgeLabel('ligaments')).toBe('Ligament');
    expect(getHoverSystemBadgeLabel('integumentary')).toBe('Skin');

    // Cache eviction protects base skeletal.glb while releasing non-default Marrow GLBs
    expect(releaseAnatomyAsset(DEFAULT_SKELETAL_MODEL_URL)).toBe(false);
    expect(releaseAnatomyAsset(MARROW_LO_MODEL_URLS.maleOrgans)).toBe(true);
  });

  it('Stage 3C: defaults all 5 Female Marrow overlays to disabled (lazy), enforces strict frame separation, validates Compare Mode shared vs unavailable canonical IDs, and supports female cache eviction', () => {
    const femaleKeys = [
      'skeletalContext',
      'organs',
      'nervous',
      'ligaments',
      'skin',
    ] as const;
    for (const key of femaleKeys) {
      expect(DEFAULT_FEMALE_MARROW_OVERLAY_STATE[key].enabled).toBe(false);
    }
    expect(DEFAULT_FEMALE_MARROW_OVERLAY_STATE.skeletalContext.opacity).toBe(1);
    expect(DEFAULT_FEMALE_MARROW_OVERLAY_STATE.organs.opacity).toBe(1);
    expect(DEFAULT_FEMALE_MARROW_OVERLAY_STATE.nervous.opacity).toBe(1);
    expect(DEFAULT_FEMALE_MARROW_OVERLAY_STATE.ligaments.opacity).toBe(1);
    expect(DEFAULT_FEMALE_MARROW_OVERLAY_STATE.skin.opacity).toBeCloseTo(0.22, 2);

    // Female Marrow overlay inventory counts match the 101 verified nodes across 5 GLBs
    expect(
      searchMarrowStructures({ representation: 'female', systemId: 'skeletal' }),
    ).toHaveLength(21);
    expect(
      searchMarrowStructures({ representation: 'female', systemId: 'organs' }),
    ).toHaveLength(32);
    expect(
      searchMarrowStructures({ representation: 'female', systemId: 'nervous' }),
    ).toHaveLength(37);
    expect(
      searchMarrowStructures({ representation: 'female', systemId: 'ligaments' }),
    ).toHaveLength(10);
    expect(
      searchMarrowStructures({
        representation: 'female',
        systemId: 'integumentary',
      }),
    ).toHaveLength(1);

    // Compare Mode verified canonical matching: shared structures match, sex-specific or absent structures do NOT match
    const sharedOrgans = new Set(getMarrowSharedCanonicalIds('organs'));
    expect(sharedOrgans.has('liver')).toBe(true);
    expect(sharedOrgans.has('spleen')).toBe(true);
    expect(sharedOrgans.has('thymus')).toBe(true);
    expect(sharedOrgans.has('uterus')).toBe(false);
    expect(sharedOrgans.has('prostate')).toBe(false);

    const sharedNervous = new Set(getMarrowSharedCanonicalIds('nervous'));
    expect(sharedNervous.has('cerebellum')).toBe(true);
    expect(sharedNervous.has('spinal-cord')).toBe(true);
    expect(sharedNervous.has('sciatic-nerve')).toBe(false);

    const sharedLigaments = new Set(getMarrowSharedCanonicalIds('ligaments'));
    expect(sharedLigaments.has('anterior-cruciate-ligament')).toBe(true);
    expect(sharedLigaments.has('menisci')).toBe(true);
    expect(sharedLigaments.has('inguinal-ligament')).toBe(false);

    // Female Marrow frame strictly forbids overlays onto HRA or DU specialist assets
    expect(
      canOverlayCoordinateFrames(
        'marrow-female-standing-v1',
        'marrow-female-standing-v1',
      ),
    ).toBe(true);
    expect(
      canOverlayCoordinateFrames(
        'marrow-female-standing-v1',
        'hra-female-pelvis-spine-v1',
      ),
    ).toBe(false);
    expect(
      canOverlayCoordinateFrames(
        'marrow-female-standing-v1',
        'du-vhf-lower-extremity-v1',
      ),
    ).toBe(false);

    // Cache eviction works cleanly for all 5 Female Marrow .lo URLs
    const femaleUrls = [
      MARROW_LO_MODEL_URLS.femaleSkeletalContext,
      MARROW_LO_MODEL_URLS.femaleOrgans,
      MARROW_LO_MODEL_URLS.femaleNervous,
      MARROW_LO_MODEL_URLS.femaleLigaments,
      MARROW_LO_MODEL_URLS.femaleSkin,
    ];
    for (const url of femaleUrls) {
      expect(releaseAnatomyAsset(url)).toBe(true);
    }
  });
});
