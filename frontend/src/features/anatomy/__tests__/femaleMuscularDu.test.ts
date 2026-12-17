import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getAssetConfig } from '@/assets/anatomy';
import {
  DU_FEMALE_DATASET_PROVENANCE,
  DU_FEMALE_STRUCTURE_BY_NODE,
  DU_FEMALE_STRUCTURE_REGISTRY,
} from '@/features/anatomy/data';
import {
  canOverlayCoordinateFrames,
  getDuFemaleAuditSummary,
  resolveDuFemaleStructure,
  searchDuFemaleStructures,
  shouldApplyClinicalMaterialRegistry,
} from '@/features/anatomy/services';

const DU_GLB_PATH = path.resolve(
  process.cwd(),
  'public/models/muscular-female-lower-limb.glb',
);

describe('Phase 2 — DU Regional Female Lower-Extremity Muscular Asset (128 Nodes, CC BY 4.0)', () => {
  it('matches all 128 GLB mesh nodes 1-to-1 with DU_FEMALE_STRUCTURE_REGISTRY (76 muscles + 28 bones + 16 cartilages + 8 ligaments)', () => {
    expect(fs.existsSync(DU_GLB_PATH)).toBe(true);

    const buf = fs.readFileSync(DU_GLB_PATH);
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
      nodes: { name: string; mesh?: number; extras?: Record<string, unknown> }[];
    };

    const glbMeshNodes = gltf.nodes.filter((n) => n.mesh !== undefined);
    const glbNodeNames = glbMeshNodes.map((n) => n.name).sort();
    const mappedNames = DU_FEMALE_STRUCTURE_REGISTRY.map((e) => e.glbNodeName).sort();

    expect(glbNodeNames).toHaveLength(128);
    expect(mappedNames).toEqual(glbNodeNames);

    const audit = getDuFemaleAuditSummary();
    expect(audit.totalNodes).toBe(128);
    expect(audit.muscleCount).toBe(76);
    expect(audit.boneCount).toBe(28);
    expect(audit.cartilageCount).toBe(16);
    expect(audit.ligamentCount).toBe(8);
    expect(audit.contextualCount).toBe(52);
  });

  it('enforces strict female coordinate-frame separation (DU regional vs. NIH HRA female skeleton) and preserves GLB materials', () => {
    const femaleSkeletal = getAssetConfig('skeletal', 'female');
    const femaleMuscular = getAssetConfig('muscular', 'female');

    expect(femaleSkeletal?.coordinateFrame).toBe('hra-female-pelvis-spine-v1');
    expect(femaleMuscular?.coordinateFrame).toBe('du-vhf-lower-extremity-v1');
    expect(femaleMuscular?.scope).toBe('regional');
    expect(femaleMuscular?.regionalScopeLabel).toContain('Regional Female Lower Extremity');

    // Never bypass canOverlayCoordinateFrames() between DU and HRA
    expect(
      canOverlayCoordinateFrames(
        'du-vhf-lower-extremity-v1',
        'hra-female-pelvis-spine-v1',
      ),
    ).toBe(false);
    expect(
      canOverlayCoordinateFrames(
        'hra-female-pelvis-spine-v1',
        'du-vhf-lower-extremity-v1',
      ),
    ).toBe(false);

    // Must preserve the 9 embedded clinical PBR materials in muscular-female-lower-limb.glb
    expect(shouldApplyClinicalMaterialRegistry(femaleMuscular)).toBe(false);
  });

  it('preserves verified source STL filenames for normalized naming defects and excludes unverified/invented structures', () => {
    // Verified naming normalizations preserve exact upstream DU filenames
    expect(
      resolveDuFemaleStructure('VHF_F_Muscle_QuadratusFemoris_R')?.sourceFile,
    ).toBe('VHF_Right_Muscle_QuadratisFemoris_smooth.stl');
    expect(
      resolveDuFemaleStructure('VHF_F_Muscle_Iliacus_L')?.sourceFile,
    ).toBe('VHF_Left_Muscle_Illiacus_smooth.stl');
    expect(
      resolveDuFemaleStructure('VHF_F_Bone_Calcaneus_L')?.sourceFile,
    ).toBe('VHF_Left_Bone_Calcaneous_smooth.stl');
    expect(
      resolveDuFemaleStructure('VHF_F_Muscle_Semitendinosus_R')?.sourceFile,
    ).toBe('VHF_Right_Muscle_Semitendonosus_smooth.stl');

    // Zero invented upper-body, pelvic-floor (Zenodo), or intrinsic foot muscles
    const forbidden = [
      'biceps brachii',
      'deltoid',
      'pectoralis',
      'levator ani',
      'coccygeus',
      'bulbospongiosus',
      'abductor hallucis',
      'flexor digitorum brevis',
    ];
    for (const term of forbidden) {
      expect(
        searchDuFemaleStructures({ query: term, category: 'all' }),
        `Forbidden/invented structure must not appear: ${term}`,
      ).toHaveLength(0);
    }

    // Verified CC BY 4.0 provenance metadata
    expect(DU_FEMALE_DATASET_PROVENANCE.licenseName).toBe('CC BY 4.0');
    expect(DU_FEMALE_DATASET_PROVENANCE.datasetDoi).toBe('10.56902/COB.vh.2022.1');
    expect(DU_FEMALE_DATASET_PROVENANCE.publicationDoi).toBe(
      '10.1038/s41597-022-01905-2',
    );
  });

  it('supports accurate left/right, category, compartment, and superficial/deep filtering', () => {
    expect(searchDuFemaleStructures({ category: 'muscle' })).toHaveLength(76);
    expect(
      searchDuFemaleStructures({ category: 'muscle', laterality: 'left' }),
    ).toHaveLength(38);
    expect(
      searchDuFemaleStructures({ category: 'muscle', laterality: 'right' }),
    ).toHaveLength(38);
    expect(searchDuFemaleStructures({ category: 'bone' })).toHaveLength(28);
    expect(searchDuFemaleStructures({ category: 'cartilage' })).toHaveLength(16);
    expect(searchDuFemaleStructures({ category: 'ligament' })).toHaveLength(8);
    expect(searchDuFemaleStructures({ category: 'all' })).toHaveLength(128);

    const quads = searchDuFemaleStructures({
      category: 'muscle',
      region: 'anterior-thigh',
    });
    // 4 bilateral quadriceps + bilateral sartorius = 10 muscles
    expect(quads).toHaveLength(10);

    const superficial = searchDuFemaleStructures({
      category: 'muscle',
      layerDepth: 'superficial',
    });
    const deep = searchDuFemaleStructures({
      category: 'muscle',
      layerDepth: 'deep',
    });
    expect(superficial.length + deep.length).toBe(76);

    // Midline contextual bones preserved accurately
    expect(DU_FEMALE_STRUCTURE_BY_NODE['VHF_F_Bone_Sacrum']?.laterality).toBe(
      'midline',
    );
    expect(DU_FEMALE_STRUCTURE_BY_NODE['VHF_F_Bone_Coccyx']?.laterality).toBe(
      'midline',
    );
  });
});
