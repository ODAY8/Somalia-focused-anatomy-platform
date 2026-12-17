import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ANATOMICAL_ASSET_CONFIGS,
  DEFAULT_ANATOMY_REPRESENTATION,
  DEFAULT_ANATOMY_VIEW_MODE,
  getAssetConfig,
  getAvailableRepresentations,
  getSystemComparisonReadiness,
} from '@/assets/anatomy';
import {
  COMPARATIVE_ANATOMY_NOTES,
  FEMALE_GUIDED_SKELETAL_TRACKS,
  FEMALE_SKELETAL_MESH_BY_NODE,
  FEMALE_SKELETAL_MESH_REGISTRY,
  findComparativeNoteForStructure,
  getComparativeNotesForSystem,
} from '@/features/anatomy/data';
import {
  getFemaleSkeletalMappingAuditSummary,
  getVerifiedFemaleSkeletalQuizCandidates,
  isRegisteredMuscularMesh,
  resolveMuscularStructure,
  resolveSkeletalStructure,
  searchFemaleSkeletalStructures,
  validateLocalModelFile,
} from '@/features/anatomy/services';
import type { AnatomicalSystemId } from '@/features/anatomy/types';

const FEMALE_SKELETAL_GLB_PATH = path.resolve(
  process.cwd(),
  'public/models/skeletal-female.glb',
);
const REJECTED_PUBLIC_GLB_PATH = path.resolve(
  process.cwd(),
  'public/models/anatomy-female.glb',
);
const ARCHIVED_GLB_PATH = path.resolve(
  process.cwd(),
  '../source-assets/archive/anatomy-female.glb',
);
const LOCAL_DRACO_DIR = path.resolve(process.cwd(), 'public/draco');

describe('Anatomical Representation Architecture — Male, Female & Compare', () => {
  it('keeps Male as the default anatomical representation and view mode', () => {
    expect(DEFAULT_ANATOMY_REPRESENTATION).toBe('male');
    expect(DEFAULT_ANATOMY_VIEW_MODE).toBe('male');
  });

  it('registers both male and female configs for all 6 planned anatomical systems', () => {
    const systems: AnatomicalSystemId[] = [
      'skeletal',
      'muscular',
      'cardiovascular',
      'respiratory',
      'nervous',
      'digestive',
    ];

    expect(ANATOMICAL_ASSET_CONFIGS.length).toBeGreaterThanOrEqual(12);

    for (const sys of systems) {
      const readiness = getSystemComparisonReadiness(sys);
      expect(readiness, `Missing comparison config for ${sys}`).not.toBeNull();
      expect(readiness?.male.representation).toBe('male');
      expect(readiness?.female.representation).toBe('female');
    }
  });

  it('disables rejected anatomy-female.glb in production, archives it safely, restores skeletal-female.glb, and serves verified regional DU Female Muscular', () => {
    // Rejected asset must NOT live in public/models and must be preserved in source-assets/archive
    expect(fs.existsSync(REJECTED_PUBLIC_GLB_PATH)).toBe(false);
    expect(fs.existsSync(ARCHIVED_GLB_PATH)).toBe(true);

    // Zero active asset configs may reference anatomy-female.glb
    for (const cfg of ANATOMICAL_ASSET_CONFIGS) {
      expect(cfg.assetPath ?? '').not.toContain('anatomy-female.glb');
    }

    // Rejected grouped female muscle names must NOT resolve as registered muscles
    expect(isRegisteredMuscularMesh('chest_muscles_l')).toBe(false);
    expect(isRegisteredMuscularMesh('quadriceps_l')).toBe(false);
    expect(resolveMuscularStructure('deltoid_l')).toBeNull();

    const maleSkeletal = getAssetConfig('skeletal', 'male');
    const femaleSkeletal = getAssetConfig('skeletal', 'female');
    expect(maleSkeletal?.status).toBe('available');
    expect(maleSkeletal?.assetPath).toBe('/models/skeletal.glb');
    expect(maleSkeletal?.meshCount).toBe(108);
    expect(maleSkeletal?.license?.spdxId).toBe('CC-BY-SA-4.0');

    expect(femaleSkeletal?.status).toBe('available');
    expect(femaleSkeletal?.assetPath).toBe('/models/skeletal-female.glb');
    expect(femaleSkeletal?.meshCount).toBe(39);
    expect(femaleSkeletal?.meshMappingKey).toBe('skeletal-female-hra-39');
    expect(femaleSkeletal?.license?.spdxId).toBe('CC-BY-4.0');
    expect(femaleSkeletal?.license?.shareAlikeRequired).toBe(false);

    const maleMuscular = getAssetConfig('muscular', 'male');
    const femaleMuscular = getAssetConfig('muscular', 'female');
    expect(maleMuscular?.status).toBe('available');
    expect(maleMuscular?.assetPath).toBe('/models/muscular.glb');
    expect(maleMuscular?.meshCount).toBe(126);

    expect(femaleMuscular?.status).toBe('available');
    expect(femaleMuscular?.assetPath).toBe('/models/muscular-female-lower-limb.glb');
    expect(femaleMuscular?.scope).toBe('regional');
    expect(femaleMuscular?.meshCount).toBe(76);
    expect(femaleMuscular?.meshMappingKey).toBe('muscular-female-du-128');
    expect(femaleMuscular?.coordinateFrame).toBe('du-vhf-lower-extremity-v1');
    expect(femaleMuscular?.license?.spdxId).toBe('CC-BY-4.0');
    expect(femaleMuscular?.license?.shareAlikeRequired).toBe(false);

    expect(getAvailableRepresentations('skeletal')).toEqual(['male', 'female']);
    expect(getAvailableRepresentations('muscular')).toEqual(['male', 'female']);
  });

  it('matches all 39 nodes in skeletal-female.glb 1-to-1 with FEMALE_SKELETAL_MESH_REGISTRY and bundles local Draco decoders', () => {
    expect(fs.existsSync(FEMALE_SKELETAL_GLB_PATH)).toBe(true);
    expect(fs.existsSync(path.join(LOCAL_DRACO_DIR, 'draco_decoder.js'))).toBe(true);
    expect(fs.existsSync(path.join(LOCAL_DRACO_DIR, 'draco_decoder.wasm'))).toBe(true);
    expect(fs.existsSync(path.join(LOCAL_DRACO_DIR, 'draco_wasm_wrapper.js'))).toBe(true);

    const buf = fs.readFileSync(FEMALE_SKELETAL_GLB_PATH);
    const jsonLen = buf.readUInt32LE(12);
    const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as {
      nodes: { name: string }[];
    };

    const glbNodeNames = gltf.nodes.map((n) => n.name).sort();
    const mappedNames = FEMALE_SKELETAL_MESH_REGISTRY.map((e) => e.glbNodeName).sort();

    expect(glbNodeNames).toHaveLength(39);
    expect(mappedNames).toEqual(glbNodeNames);
  });

  it('resolves female skeletal structures, search filters, and quiz candidates without Z-Anatomy license bleed', () => {
    const leftIlium = resolveSkeletalStructure('VH_F_ilium_compact_bone_L');
    expect(leftIlium.officialNameWithSide).toBe('Left Ilium (Compact Bone)');
    expect(leftIlium.glbId).toBe('hip-bone');
    expect(leftIlium.laterality).toBe('left');
    expect(leftIlium.verificationStatus).toBe('verified-reference');
    expect(leftIlium.references.some((r) => r.id === 'nih-hra-v15')).toBe(true);
    expect(leftIlium.references.some((r) => r.id === 'z-anatomy-bp3d')).toBe(false);

    const sacrum = resolveSkeletalStructure('VH_F_sacrum');
    expect(sacrum.officialNameWithSide).toBe('Sacrum');
    expect(sacrum.laterality).toBe('midline');

    const l6Variant = resolveSkeletalStructure('VH_F_lumbar_vertebra_6');
    expect(l6Variant.officialNameWithSide).toContain('Anatomical Variant');
    expect(l6Variant.mappingNote).toContain('transitional');

    expect(searchFemaleSkeletalStructures('pubis')).toHaveLength(4);
    expect(searchFemaleSkeletalStructures('', 'pelvic-girdle')).toHaveLength(12);
    expect(searchFemaleSkeletalStructures('', 'vertebral-column')).toHaveLength(27);

    const audit = getFemaleSkeletalMappingAuditSummary();
    expect(audit.totalRegisteredNodes).toBe(39);
    expect(audit.verifiedReferenceNodes).toBe(38);
    expect(audit.indexedPendingReviewNodes).toBe(1);
    expect(getVerifiedFemaleSkeletalQuizCandidates('en')).toHaveLength(38);
  });

  it('reports comparison readiness accurately (Skeletal live, Regional Female Muscular live)', () => {
    const skeletalReadiness = getSystemComparisonReadiness('skeletal');
    expect(skeletalReadiness?.bothAvailable).toBe(true);
    expect(skeletalReadiness?.female.assetPath).toBe('/models/skeletal-female.glb');

    const muscularReadiness = getSystemComparisonReadiness('muscular');
    expect(muscularReadiness?.bothAvailable).toBe(true);
    expect(muscularReadiness?.male.status).toBe('available');
    expect(muscularReadiness?.female.status).toBe('available');
    expect(muscularReadiness?.female.scope).toBe('regional');
    expect(muscularReadiness?.female.assetPath).toBe(
      '/models/muscular-female-lower-limb.glb',
    );
  });

  it('grounds all Female Guided Skeletal tracks strictly in verified VH_F_* nodes', () => {
    expect(FEMALE_GUIDED_SKELETAL_TRACKS.length).toBeGreaterThanOrEqual(2);
    for (const track of FEMALE_GUIDED_SKELETAL_TRACKS) {
      for (const step of track.steps) {
        expect(step.glbNodeName.startsWith('VH_F_')).toBe(true);
        expect(FEMALE_SKELETAL_MESH_BY_NODE[step.glbNodeName]).toBeDefined();
        expect(resolveSkeletalStructure(step.glbNodeName).verificationStatus).toBe(
          'verified-reference',
        );
      }
    }
  });

  it('matches canonical skeletal IDs across Male and Female for Compare Mode', () => {
    const pairs: [string, string, string][] = [
      ['sacrum', 'VH_F_sacrum', 'sacrum'],
      ['hip-bone.l', 'VH_F_ilium_compact_bone_L', 'hip-bone'],
      ['atlas', 'VH_F_cervical_vertebra_1', 'atlas'],
      ['axis', 'VH_F_cervical_vertebra_2', 'axis'],
      ['lumbar-vertebrae', 'VH_F_lumbar_vertebra_5', 'lumbar-vertebrae'],
    ];
    for (const [mNode, fNode, expected] of pairs) {
      expect(resolveSkeletalStructure(mNode).glbId).toBe(expected);
      expect(resolveSkeletalStructure(fNode).glbId).toBe(expected);
    }
  });

  it('provides verified comparative notes and validates local GLB/glTF uploads cleanly', async () => {
    expect(COMPARATIVE_ANATOMY_NOTES.length).toBeGreaterThanOrEqual(4);
    expect(findComparativeNoteForStructure('skeletal', 'hip-bone')?.sexScope).toBe('sex-variable');
    expect(getComparativeNotesForSystem('muscular')[0]?.sexScope).toBe('shared');

    const makeMockFile = (name: string, bytes: Uint8Array) => ({
      name,
      size: bytes.byteLength,
      slice: (start?: number, end?: number) => new Blob([bytes.slice(start, end)]),
    });

    const validGlb = new Uint8Array([
      0x67, 0x6c, 0x54, 0x46, 2, 0, 0, 0, 20, 0, 0, 0, 0, 0, 0, 0,
    ]);
    expect((await validateLocalModelFile(makeMockFile('female.glb', validGlb))).valid).toBe(true);
    expect((await validateLocalModelFile(makeMockFile('bad.obj', validGlb))).valid).toBe(false);
    expect((await validateLocalModelFile(makeMockFile('empty.glb', new Uint8Array()))).valid).toBe(false);
  });
});
