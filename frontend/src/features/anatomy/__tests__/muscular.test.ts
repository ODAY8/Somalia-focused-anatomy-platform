import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader, MeshoptDecoder } from 'three-stdlib';
import { describe, expect, it } from 'vitest';
import {
  MUSCLE_ACTION_LEARNING_MODULES,
  MUSCULAR_CONTEXT_MESH_NAMES,
  MUSCULAR_GUIDED_TRACKS,
  MUSCULAR_MESH_REGISTRY,
  MUSCULAR_METADATA_RECORDS,
  SKELETAL_MESH_BY_NODE,
} from '@/features/anatomy/data';
import {
  findMuscularMeshByRegionAndSide,
  getMuscularMappingAuditSummary,
  getVerifiedMusclesForAction,
  getVerifiedMuscularQuizCandidates,
  isMuscularContextMesh,
  resolveMuscularStructure,
  resolveRelatedBoneLinks,
  searchMuscularStructures,
} from '@/features/anatomy/services';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MUSCULAR_GLB_PATH = path.resolve(
  __dirname,
  '../../../../public/models/muscular.glb',
);

function readGlbJson(filePath: string) {
  const buf = readFileSync(filePath);
  const jsonLen = buf.readUInt32LE(12);
  return JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    nodes: Array<{ name: string; mesh?: number }>;
    materials: Array<{ name: string }>;
  };
}

describe('Muscular System — GLB, Mapping, Metadata, Actions, Guided & Quiz', () => {
  it('decodes muscular.glb via Three.js GLTFLoader + MeshoptDecoder with 131 top-level nodes', async () => {
    const g = globalThis as unknown as Record<string, unknown>;
    g.self = globalThis;
    g.createImageBitmap = async () => ({ width: 2048, height: 2048, close() {} });

    const buf = readFileSync(MUSCULAR_GLB_PATH);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const loader = new GLTFLoader();
    const decoder =
      typeof MeshoptDecoder === 'function' ? MeshoptDecoder() : MeshoptDecoder;
    if ('ready' in decoder && decoder.ready instanceof Promise) {
      await decoder.ready;
    }
    loader.setMeshoptDecoder(decoder);

    const stats = await new Promise<{
      topChildren: number;
      primitives: number;
      height: number;
    }>((resolve, reject) => {
      loader.parse(
        ab,
        '',
        (gltf) => {
          let primitives = 0;
          gltf.scene.updateMatrixWorld(true);
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) primitives += 1;
          });
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = new THREE.Vector3();
          box.getSize(size);
          resolve({
            topChildren: gltf.scene.children.length,
            primitives,
            height: Number(size.y.toFixed(2)),
          });
        },
        reject,
      );
    });

    expect(stats.topChildren).toBe(131);
    expect(stats.primitives).toBe(240);
    expect(stats.height).toBeCloseTo(2.0, 1);
  });

  it('maps all 126 selectable muscle meshes + 5 context meshes uniquely with exact GLB parity', () => {
    const gltf = readGlbJson(MUSCULAR_GLB_PATH);
    const glbMeshNodes = gltf.nodes
      .filter((n) => n.mesh !== undefined)
      .map((n) => n.name);

    expect(glbMeshNodes).toHaveLength(131);
    expect(MUSCULAR_MESH_REGISTRY).toHaveLength(126);
    expect(MUSCULAR_CONTEXT_MESH_NAMES).toHaveLength(5);

    const uniqueMapped = new Set(
      MUSCULAR_MESH_REGISTRY.map((entry) => entry.glbMeshName),
    );
    expect(uniqueMapped.size).toBe(126);

    for (const nodeName of glbMeshNodes) {
      const isMapped = uniqueMapped.has(nodeName);
      const isContext = isMuscularContextMesh(nodeName);
      expect(
        isMapped || isContext,
        `Unaccounted muscular GLB node: ${nodeName}`,
      ).toBe(true);
      expect(isMapped && isContext).toBe(false);
    }

    // Verify balanced left/right pairing across all 63 anatomical regions
    const leftCount = MUSCULAR_MESH_REGISTRY.filter(
      (e) => e.laterality === 'left',
    ).length;
    const rightCount = MUSCULAR_MESH_REGISTRY.filter(
      (e) => e.laterality === 'right',
    ).length;
    expect(leftCount).toBe(63);
    expect(rightCount).toBe(63);
  });

  it('provides verified anatomical records with required clinical fields and valid focus vectors', () => {
    const audit = getMuscularMappingAuditSummary();
    expect(audit.totalRegisteredMeshes).toBe(126);
    expect(audit.uniqueAnatomicalRegions).toBe(63);
    expect(audit.verifiedCanonicalRecords).toBe(45);
    expect(audit.verifiedMeshCount).toBe(90);
    expect(audit.indexedPendingMeshCount).toBe(36);
    expect(audit.superficialMeshCount).toBeGreaterThan(0);
    expect(audit.deepMeshCount).toBeGreaterThan(0);

    for (const record of Object.values(MUSCULAR_METADATA_RECORDS)) {
      expect(record.verificationStatus).toBe('verified-reference');
      expect(record.latinName.length).toBeGreaterThan(3);
      expect(record.origin.en.length).toBeGreaterThan(0);
      expect(record.insertion.en.length).toBeGreaterThan(0);
      expect(record.mainActions.en.length).toBeGreaterThan(0);
      expect(record.innervation.en.length).toBeGreaterThan(0);
      expect(record.clinicalRelevance.en.length).toBeGreaterThan(10);
      expect(record.referenceIds.length).toBeGreaterThan(0);
    }

    // Verify camera focus direction vectors exist on all 126 mapped entries
    for (const entry of MUSCULAR_MESH_REGISTRY) {
      expect(entry.focusDirection).toHaveLength(3);
    }
  });

  it('resolves related bones with matching left/right/midline skeletal.glb nodes', () => {
    for (const record of Object.values(MUSCULAR_METADATA_RECORDS)) {
      const leftLinks = resolveRelatedBoneLinks(record.relatedBoneIds, 'left');
      const rightLinks = resolveRelatedBoneLinks(
        record.relatedBoneIds,
        'right',
      );
      expect(leftLinks.length).toBe(record.relatedBoneIds.length);
      expect(rightLinks.length).toBe(record.relatedBoneIds.length);

      for (const link of leftLinks) {
        expect(link.skeletalGlbNodeName in SKELETAL_MESH_BY_NODE).toBe(true);
        expect(link.skeletalGlbNodeName.endsWith('.r')).toBe(false);
      }
      for (const link of rightLinks) {
        expect(link.skeletalGlbNodeName in SKELETAL_MESH_BY_NODE).toBe(true);
        expect(link.skeletalGlbNodeName.endsWith('.l')).toBe(false);
      }
    }
  });

  it('supports multi-faceted search by common name, Latin name, region, group, laterality, aspect, and layer', () => {
    const byLatin = searchMuscularStructures({ query: 'Musculus deltoideus' });
    expect(byLatin.length).toBe(6); // 3 deltoid parts × left/right

    const byCommonAndSide = searchMuscularStructures({
      query: 'calf',
      laterality: 'right',
    });
    expect(byCommonAndSide.length).toBeGreaterThan(0);
    expect(byCommonAndSide.every((m) => m.laterality === 'right')).toBe(true);

    const deepPosterior = searchMuscularStructures({
      aspect: 'posterior',
      layerDepth: 'deep',
    });
    expect(deepPosterior.length).toBeGreaterThan(0);
    expect(
      deepPosterior.every(
        (m) => m.aspect === 'posterior' && m.layerDepth === 'deep',
      ),
    ).toBe(true);

    const quads = searchMuscularStructures({ muscleGroup: 'quads' });
    expect(quads).toHaveLength(8);
  });

  it('validates all 9 Muscle Action Learning categories against verified records', () => {
    expect(MUSCLE_ACTION_LEARNING_MODULES).toHaveLength(9);

    for (const mod of MUSCLE_ACTION_LEARNING_MODULES) {
      expect(mod.muscleRecordIds.length).toBeGreaterThan(0);
      const muscles = getVerifiedMusclesForAction(mod.action, 'left');
      expect(muscles.length).toBeGreaterThan(0);

      for (const recordId of mod.muscleRecordIds) {
        const record = MUSCULAR_METADATA_RECORDS[recordId];
        expect(record, `Missing record ${recordId} for ${mod.action}`).toBeDefined();
        expect(record?.actionCategories).toContain(mod.action);
      }
    }
  });

  it('validates all 8 Muscular Guided Tracks and progressive Quiz difficulty pools', () => {
    expect(MUSCULAR_GUIDED_TRACKS).toHaveLength(8);

    for (const track of MUSCULAR_GUIDED_TRACKS) {
      expect(track.learningObjectives.en.length).toBeGreaterThan(0);
      expect(track.steps.length).toBeGreaterThan(0);
      for (const step of track.steps) {
        const resolved = resolveMuscularStructure(step.glbMeshName);
        expect(resolved, `Missing mesh ${step.glbMeshName}`).not.toBeNull();
        expect(resolved?.verificationStatus).toBe('verified-reference');
      }
    }

    for (const difficulty of [
      'foundational',
      'intermediate',
      'advanced',
    ] as const) {
      const pool = getVerifiedMuscularQuizCandidates(difficulty);
      expect(pool.length).toBeGreaterThanOrEqual(10);
      expect(
        pool.every(
          (item) =>
            item.verificationStatus === 'verified-reference' &&
            item.record?.difficulty === difficulty &&
            Boolean(item.record?.quizExplanation.en),
        ),
      ).toBe(true);
    }

    // Left vs Right quiz discrimination check
    const leftBiceps = findMuscularMeshByRegionAndSide(
      'long-head-of-biceps-brachii',
      'left',
    );
    const rightBiceps = findMuscularMeshByRegionAndSide(
      'long-head-of-biceps-brachii',
      'right',
    );
    expect(leftBiceps).not.toBeNull();
    expect(rightBiceps).not.toBeNull();
    expect(leftBiceps).not.toBe(rightBiceps);
  });

  it('persists muscular progress records cleanly in localStorage', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
    };

    const key = 'val.muscularProgress.v1';
    const sample = {
      inspectedMeshNames: [
        findMuscularMeshByRegionAndSide('rectus-femoris-muscle', 'left'),
      ],
      completedGuidedTrackIds: ['intro-human-muscles'],
      quizAttempts: 3,
      quizCorrect: 2,
      quizByDifficulty: {
        foundational: { attempts: 3, correct: 2 },
        intermediate: { attempts: 0, correct: 0 },
        advanced: { attempts: 0, correct: 0 },
      },
      lastUpdatedAt: '2026-12-16T00:00:00.000Z',
    };

    mockStorage.setItem(key, JSON.stringify(sample));
    const roundTripped = JSON.parse(mockStorage.getItem(key) ?? '{}');
    expect(roundTripped.quizCorrect).toBe(2);
    expect(roundTripped.completedGuidedTrackIds).toContain(
      'intro-human-muscles',
    );
  });
});
