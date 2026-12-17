import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getAssetConfig } from '@/assets/anatomy';
import {
  applyCoordinateFrameTransform,
  canOverlayCoordinateFrames,
  createClinicalTissueMaterial,
  MARROW_MALE_SKELETAL_SPAN,
  resolveAssetUrlsForConfig,
  resolveClinicalTissueCategory,
  resolveMeshIdentity,
  shouldApplyClinicalMaterialRegistry,
} from '@/features/anatomy/services';
import type { AnatomicalAssetConfig } from '@/features/anatomy/types';

function makeBoxRoot(
  width: number,
  height: number,
  depth: number,
  centerY: number,
): THREE.Group {
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, depth),
    new THREE.MeshStandardMaterial(),
  );
  mesh.position.set(0, centerY, 0);
  root.add(mesh);
  return root;
}

function sha256File(filePath: string): string {
  const data = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(data).digest('hex');
}

describe('Phase 1 — Coordinate Frames, Clinical Material Registry & Multi-System Engine', () => {
  it('keeps Marrow male, Marrow female, and DU VHF regional frames at strict scale 1.0 and origin [0,0,0]', () => {
    // Example partial-body organ / knee ligament mesh that would be distorted by blind 1.75 m scaling
    const organsRoot = makeBoxRoot(0.32, 0.893, 0.21, 1.1735);
    const maleResult = applyCoordinateFrameTransform(
      organsRoot,
      'marrow-male-standing-v1',
    );
    expect(maleResult.mode).toBe('native-identity');
    expect(maleResult.scale).toBe(1);
    expect(maleResult.position).toEqual([0, 0, 0]);
    expect(organsRoot.scale.toArray()).toEqual([1, 1, 1]);
    expect(organsRoot.position.toArray()).toEqual([0, 0, 0]);

    const femaleLigamentsRoot = makeBoxRoot(0.18, 0.115, 0.14, 0.3955);
    const femaleResult = applyCoordinateFrameTransform(
      femaleLigamentsRoot,
      'marrow-female-standing-v1',
    );
    expect(femaleResult.mode).toBe('native-identity');
    expect(femaleResult.scale).toBe(1);
    expect(femaleResult.position).toEqual([0, 0, 0]);

    // DU lower-extremity muscles + co-registered bones must never be independently normalized
    const duRoot = makeBoxRoot(0.3426, 1.1666, 0.217, 0.5833);
    const duResult = applyCoordinateFrameTransform(
      duRoot,
      'du-vhf-lower-extremity-v1',
    );
    expect(duResult.mode).toBe('native-identity');
    expect(duResult.scale).toBe(1);
    expect(duResult.position).toEqual([0, 0, 0]);
    const duBox = new THREE.Box3().setFromObject(duRoot);
    expect(duBox.max.y - duBox.min.y).toBeCloseTo(1.1666, 3);
  });

  it('bridges legacy muscular.glb onto marrow-male-standing-v1 without mutating skeletal.glb', () => {
    const legacyMuscularRoot = makeBoxRoot(0.7947, 1.9999, 0.3217, 0.99995);

    // Standalone legacy muscular framing stays 1.75 m
    const standalone = applyCoordinateFrameTransform(
      legacyMuscularRoot,
      'legacy-anatomy-atlas-male-v1',
    );
    expect(standalone.mode).toBe('standalone-normalized-175');
    const standaloneBox = new THREE.Box3().setFromObject(legacyMuscularRoot);
    expect(standaloneBox.max.y - standaloneBox.min.y).toBeCloseTo(1.75, 3);
    expect(standaloneBox.min.y).toBeCloseTo(0, 3);

    // Combined with skeletal.glb bridges onto Marrow male native span
    const bridged = applyCoordinateFrameTransform(
      legacyMuscularRoot,
      'legacy-anatomy-atlas-male-v1',
      { overlayTargetFrame: 'marrow-male-standing-v1' },
    );
    expect(bridged.mode).toBe('legacy-bridge-to-marrow-male');
    const bridgedBox = new THREE.Box3().setFromObject(legacyMuscularRoot);
    expect(bridgedBox.max.y - bridgedBox.min.y).toBeCloseTo(
      MARROW_MALE_SKELETAL_SPAN.height,
      3,
    );
    expect(bridgedBox.min.y).toBeCloseTo(MARROW_MALE_SKELETAL_SPAN.minY, 3);
  });

  it('enforces strict cross-frame overlay compatibility guards', () => {
    // Valid co-registered overlays
    expect(
      canOverlayCoordinateFrames(
        'marrow-male-standing-v1',
        'marrow-male-standing-v1',
      ),
    ).toBe(true);
    expect(
      canOverlayCoordinateFrames(
        'marrow-female-standing-v1',
        'marrow-female-standing-v1',
      ),
    ).toBe(true);
    expect(
      canOverlayCoordinateFrames(
        'du-vhf-lower-extremity-v1',
        'du-vhf-lower-extremity-v1',
      ),
    ).toBe(true);
    expect(
      canOverlayCoordinateFrames(
        'marrow-male-standing-v1',
        'legacy-anatomy-atlas-male-v1',
      ),
    ).toBe(true);

    // Prohibited cross-frame overlays
    expect(
      canOverlayCoordinateFrames(
        'hra-female-pelvis-spine-v1',
        'marrow-female-standing-v1',
      ),
    ).toBe(false);
    expect(
      canOverlayCoordinateFrames(
        'du-vhf-lower-extremity-v1',
        'hra-female-pelvis-spine-v1',
      ),
    ).toBe(false);
    expect(
      canOverlayCoordinateFrames(
        'du-vhf-lower-extremity-v1',
        'marrow-female-standing-v1',
      ),
    ).toBe(false);
    expect(
      canOverlayCoordinateFrames(
        'marrow-male-standing-v1',
        'marrow-female-standing-v1',
      ),
    ).toBe(false);
    expect(
      canOverlayCoordinateFrames(
        'standalone-normalized-175',
        'marrow-male-standing-v1',
      ),
    ).toBe(false);
    expect(
      canOverlayCoordinateFrames(
        'hra-female-pelvis-spine-v1',
        'hra-female-pelvis-spine-v1',
      ),
    ).toBe(false);

    // Attempting an incompatible overlay throws explicitly
    const hraRoot = makeBoxRoot(0.317, 0.765, 0.183, 0.3825);
    expect(() =>
      applyCoordinateFrameTransform(hraRoot, 'hra-female-pelvis-spine-v1', {
        overlayTargetFrame: 'marrow-female-standing-v1',
      }),
    ).toThrow(/Incompatible coordinate frame overlay blocked/);
  });

  it('keeps Clinical Tissue Material Registry strictly opt-in and never recolors existing production models', () => {
    const maleSkeletal = getAssetConfig('skeletal', 'male');
    const femaleSkeletal = getAssetConfig('skeletal', 'female');
    const maleMuscular = getAssetConfig('muscular', 'male');
    const femaleMuscular = getAssetConfig('muscular', 'female');

    expect(maleSkeletal?.coordinateFrame).toBe('marrow-male-standing-v1');
    expect(femaleSkeletal?.coordinateFrame).toBe('hra-female-pelvis-spine-v1');
    expect(maleMuscular?.coordinateFrame).toBe('legacy-anatomy-atlas-male-v1');
    expect(femaleMuscular?.coordinateFrame).toBe('du-vhf-lower-extremity-v1');

    // None of the existing production models opt in to recoloring
    expect(shouldApplyClinicalMaterialRegistry(maleSkeletal)).toBe(false);
    expect(shouldApplyClinicalMaterialRegistry(femaleSkeletal)).toBe(false);
    expect(shouldApplyClinicalMaterialRegistry(maleMuscular)).toBe(false);
    expect(shouldApplyClinicalMaterialRegistry(femaleMuscular)).toBe(false);

    // Opt-in Marrow assets receive deterministic tissue materials
    expect(
      shouldApplyClinicalMaterialRegistry({ useClinicalMaterialRegistry: true }),
    ).toBe(true);
    expect(resolveClinicalTissueCategory('vascular', 'aorta')).toBe('artery');
    expect(resolveClinicalTissueCategory('vascular', 'inferior-vena-cava')).toBe(
      'vein',
    );
    expect(resolveClinicalTissueCategory('vascular', 'heart')).toBe('heart');
    expect(resolveClinicalTissueCategory('nervous', 'sciatic-nerve')).toBe(
      'nerve',
    );
    expect(resolveClinicalTissueCategory('nervous', 'cerebellum')).toBe('cns');
    expect(resolveClinicalTissueCategory('organs', 'liver')).toBe('liver');
    expect(resolveClinicalTissueCategory('ligaments', 'anterior-cruciate-ligament')).toBe(
      'ligament',
    );

    const skinMat = createClinicalTissueMaterial('skin', 'skin');
    expect(skinMat.transparent).toBe(true);
    expect(skinMat.opacity).toBeCloseTo(0.22, 2);
    expect(skinMat.depthWrite).toBe(false);
    skinMat.dispose();
  });

  it('parses Marrow cross-sex node extras (@f / body) while preserving existing skeletal node resolution', () => {
    const femaleHeart = resolveMeshIdentity('heart@f', {
      id: 'heart',
      side: 'm',
      body: 'f',
    });
    expect(femaleHeart.canonicalId).toBe('heart');
    expect(femaleHeart.glbBody).toBe('f');
    expect(femaleHeart.meshNodeName).toBe('heart@f');

    const femaleFemur = resolveMeshIdentity('femurl@f', {
      id: 'femur',
      side: 'l',
      body: 'f',
    });
    expect(femaleFemur.canonicalId).toBe('femur');
    expect(femaleFemur.glbSide).toBe('l');
    expect(femaleFemur.glbBody).toBe('f');
    expect(femaleFemur.displayLabel).toBe('Femur (Left)');

    const maleFemur = resolveMeshIdentity('femurl', {
      id: 'femur',
      side: 'l',
    });
    expect(maleFemur.meshNodeName).toBe('femur.l');
    expect(maleFemur.canonicalId).toBe('femur');
    expect(maleFemur.glbBody).toBeNull();
  });

  it('resolves lazy whole-body .lo + selective .hi regional tile URLs cleanly', () => {
    const sampleConfig: AnatomicalAssetConfig = {
      id: 'sample-marrow-skeletal',
      systemId: 'skeletal',
      representation: 'male',
      assetPath: '/models/skeletal.glb',
      status: 'available',
      source: { name: 'Marrow', subjectNote: 'Test' },
      license: null,
      meshMappingKey: 'marrow-canonical-extras',
      metadataMappingKey: 'pending',
      defaultCamera: { position: [0, 0.96, 3.15], target: [0, 0.88, 0] },
      meshCount: 108,
      scope: 'whole-body',
      coordinateFrame: 'marrow-male-standing-v1',
      compression: 'meshopt',
      lod: 'lo',
      regionalTiles: [
        {
          region: 'head',
          assetPath: '/models/marrow/skeletal-head.hi.glb',
          lod: 'hi',
          byteSize: 500000,
          nodeCount: 28,
          sha256: 'abc',
        },
        {
          region: 'thorax',
          assetPath: '/models/marrow/skeletal-thorax.hi.glb',
          lod: 'hi',
          byteSize: 400000,
          nodeCount: 25,
          sha256: 'def',
        },
      ],
    };

    const baseOnly = resolveAssetUrlsForConfig(sampleConfig);
    expect(baseOnly.baseUrl).toBe('/models/skeletal.glb');
    expect(baseOnly.regionalTileUrls).toEqual([]);

    const withHeadHi = resolveAssetUrlsForConfig(
      sampleConfig,
      new Set(['head']),
    );
    expect(withHeadHi.regionalTileUrls).toEqual([
      '/models/marrow/skeletal-head.hi.glb',
    ]);
  });

  it('verifies all four existing production GLB assets remain bit-for-bit unchanged (SHA-256)', () => {
    const modelsDir = path.resolve(process.cwd(), 'public/models');
    const expected: Record<string, string> = {
      'skeletal.glb':
        'b602e2c58dbbb504d39aeccde3a7ac72c1b49e340fc68b67f5065ba42340a6c7',
      'muscular.glb':
        'ad14e4f0b9d32e497a7594771c1ffb6cb37e8a61404e93dfb3703ecb51220b2b',
      'skeletal-female.glb':
        'be7a2d4866a9fe96a6870ed4e70faafaff963c4c2954891ff73002575c1b9747',
      'muscular-female-lower-limb.glb':
        'be91993328d5850f5e7f9add8eb28218a8c8269278ae92b7c0de85f0e764ae5c',
    };

    for (const [filename, expectedHash] of Object.entries(expected)) {
      const fullPath = path.join(modelsDir, filename);
      expect(fs.existsSync(fullPath), `${filename} must exist`).toBe(true);
      expect(sha256File(fullPath), `${filename} SHA-256 mismatch`).toBe(
        expectedHash,
      );
    }
  });
});
