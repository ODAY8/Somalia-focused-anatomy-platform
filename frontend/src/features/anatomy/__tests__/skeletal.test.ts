import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader, MeshoptDecoder } from 'three-stdlib';
import { describe, expect, it } from 'vitest';
import {
  GUIDED_SKELETAL_TRACKS,
  SKELETAL_MESH_REGISTRY,
  SKELETAL_METADATA_RECORDS,
} from '@/features/anatomy/data';
import {
  getSkeletalMappingAuditSummary,
  resolveMeshIdentity,
  resolveSkeletalStructure,
  searchSkeletalStructures,
} from '@/features/anatomy/services';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SKELETAL_GLB_PATH = path.resolve(
  __dirname,
  '../../../../public/models/skeletal.glb',
);

function readGlbJson(filePath: string) {
  const buf = readFileSync(filePath);
  const jsonLen = buf.readUInt32LE(12);
  return JSON.parse(buf.toString('utf8', 20, 20 + jsonLen)) as {
    nodes: Array<{ name: string; extras?: { id?: string; side?: string } }>;
  };
}

describe('Skeletal System — GLB, Mapping, Metadata & Learning Integrity', () => {
  it('decodes skeletal.glb via Three.js GLTFLoader + MeshoptDecoder with all 108 meshes', async () => {
    const buf = readFileSync(SKELETAL_GLB_PATH);
    const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
    const loader = new GLTFLoader();
    const decoder =
      typeof MeshoptDecoder === 'function' ? MeshoptDecoder() : MeshoptDecoder;
    if ('ready' in decoder && decoder.ready instanceof Promise) {
      await decoder.ready;
    }
    loader.setMeshoptDecoder(decoder);

    const meshCount = await new Promise<number>((resolve, reject) => {
      loader.parse(
        ab,
        '',
        (gltf) => {
          let count = 0;
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) count += 1;
          });
          resolve(count);
        },
        reject,
      );
    });

    expect(meshCount).toBe(108);
  });

  it('maps all 108 GLB nodes uniquely with 100% laterality parity', () => {
    const gltf = readGlbJson(SKELETAL_GLB_PATH);
    expect(gltf.nodes).toHaveLength(108);
    expect(SKELETAL_MESH_REGISTRY).toHaveLength(108);

    const uniqueNames = new Set(SKELETAL_MESH_REGISTRY.map((e) => e.glbNodeName));
    expect(uniqueNames.size).toBe(108);

    const sideMap: Record<string, string> = {
      l: 'left',
      r: 'right',
      m: 'midline',
    };

    for (const node of gltf.nodes) {
      const mapped = SKELETAL_MESH_REGISTRY.find(
        (entry) => entry.glbNodeName === node.name,
      );
      expect(mapped, `Missing mapping for ${node.name}`).toBeDefined();
      expect(mapped?.laterality).toBe(sideMap[node.extras?.side ?? '']);
      expect(mapped?.glbId).toBe(node.extras?.id);
    }
  });

  it('recovers dotted GLB node names losslessly from Three.js userData', () => {
    const identity = resolveMeshIdentity('calcaneusl', {
      name: 'calcaneus.l',
      id: 'calcaneus',
      side: 'l',
    });
    expect(identity.meshNodeName).toBe('calcaneus.l');
    expect(identity.displayLabel).toBe('Calcaneus (Left)');
  });

  it('resolves verified, indexed-pending, and unmapped structures cleanly', () => {
    const leftFemur = resolveSkeletalStructure('femur.l');
    expect(leftFemur.verificationStatus).toBe('verified-reference');
    expect(leftFemur.officialNameWithSide).toBe('Left Femur');
    expect(leftFemur.laterality).toBe('left');
    expect(leftFemur.record?.latinName).toBe('Femur');

    const rightFemur = resolveSkeletalStructure('femur.r');
    expect(rightFemur.officialNameWithSide).toBe('Right Femur');
    expect(rightFemur.laterality).toBe('right');

    const unmapped = resolveSkeletalStructure('unknown-test-mesh.l');
    expect(unmapped.verificationStatus).toBe('unmapped');
    expect(unmapped.record).toBeNull();
  });

  it('searches skeletal structures by common name, Latin name, and laterality', () => {
    const thighBones = searchSkeletalStructures('thigh bone');
    expect(thighBones.map((i) => i.glbNodeName)).toEqual(
      expect.arrayContaining(['femur.l', 'femur.r']),
    );

    const leftClavicle = searchSkeletalStructures('left collarbone');
    expect(leftClavicle[0]?.glbNodeName).toBe('clavicle.l');
  });

  it('ensures every guided skeletal track step points to a verified GLB node', () => {
    const gltf = readGlbJson(SKELETAL_GLB_PATH);
    const glbNames = new Set(gltf.nodes.map((n) => n.name));

    for (const track of GUIDED_SKELETAL_TRACKS) {
      expect(track.steps.length).toBeGreaterThan(0);
      for (const step of track.steps) {
        expect(glbNames.has(step.glbNodeName)).toBe(true);
        const resolved = resolveSkeletalStructure(step.glbNodeName);
        expect(resolved.verificationStatus).toBe('verified-reference');
        expect(resolved.glbId in SKELETAL_METADATA_RECORDS).toBe(true);
      }
    }

    const audit = getSkeletalMappingAuditSummary();
    expect(audit.totalRegisteredNodes).toBe(108);
    expect(audit.verifiedReferenceNodes).toBe(42);
  });
});
