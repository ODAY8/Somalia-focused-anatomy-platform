import React, { useEffect, useMemo } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { AnatomyStructure, Gender, SystemKey } from '../types/anatomy';

interface LayerModelProps {
  gender: Gender;
  system: SystemKey;
  visible: boolean;
  opacity: number;
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: Set<string>;
  isolatedId: string | null;
  structures: Record<string, AnatomyStructure>;
  onHover: (id: string | null) => void;
  onSelect: (id: string, system: SystemKey, worldPoint?: [number, number, number]) => void;
}

const HOVER_EMISSIVE = new THREE.Color('#0ea5e9');
const SELECT_COLOR = new THREE.Color('#22d3ee');
const SELECT_EMISSIVE = new THREE.Color('#0891b2');

const SYSTEM_RENDER_ORDER: Record<SystemKey, number> = {
  skeleton: 1,
  organs: 2,
  vessels: 3,
  nerves: 4,
  muscles: 5,
  skin: 10,
};

interface MeshEntry {
  mesh: THREE.Mesh;
  structureId: string;
  baseColor: THREE.Color;
  baseEmissive: THREE.Color;
  baseRoughness: number;
  baseMetalness: number;
}

function normalizeCandidate(name: string): string {
  return name.replace(/(?:_+\d+|\.?\d{3})$/, '').trim();
}

function sanitizeKey(name: string): string {
  return name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
}

function resolveStructureId(
  obj: THREE.Object3D,
  structures: Record<string, AnatomyStructure>,
  sanitizedMap: Map<string, string>
): string {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.name) {
      if (structures[curr.name]) return curr.name;
      const norm = normalizeCandidate(curr.name);
      if (structures[norm]) return norm;
      const exactSanitized = sanitizedMap.get(sanitizeKey(curr.name));
      if (exactSanitized) return exactSanitized;
      const normSanitized = sanitizedMap.get(sanitizeKey(norm));
      if (normSanitized) return normSanitized;
    }
    curr = curr.parent;
  }
  return obj.name || obj.parent?.name || 'Unknown structure';
}

export const LayerModel: React.FC<LayerModelProps> = ({
  gender,
  system,
  visible,
  opacity,
  selectedId,
  hoveredId,
  hiddenIds,
  isolatedId,
  structures,
  onHover,
  onSelect,
}) => {
  const url = `/models/${gender}/${system}.glb`;
  const gltf = useGLTF(url, '/draco/');

  const sanitizedMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const id of Object.keys(structures)) {
      map.set(sanitizeKey(id), id);
    }
    return map;
  }, [structures]);

  // Clone scene once per glTF load so each mesh owns an independent material instance
  const { clonedScene, meshEntries } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const entries: MeshEntry[] = [];

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const structureId = resolveStructureId(mesh, structures, sanitizedMap);
        mesh.userData.structureId = structureId;
        mesh.castShadow = false;
        mesh.receiveShadow = false;

        const srcMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        let clonedMat: THREE.MeshStandardMaterial;

        if (srcMat && (srcMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          clonedMat = (srcMat as THREE.MeshStandardMaterial).clone();
        } else {
          const fallbackColor =
            srcMat && 'color' in srcMat && (srcMat as THREE.MeshBasicMaterial).color
              ? (srcMat as THREE.MeshBasicMaterial).color.clone()
              : new THREE.Color('#cbd5e1');
          clonedMat = new THREE.MeshStandardMaterial({
            color: fallbackColor,
            roughness: 0.55,
            metalness: 0.05,
          });
        }

        // Use FrontSide on outer skin to avoid muddy back-face double-ghosting during X-Ray
        clonedMat.side = system === 'skin' ? THREE.FrontSide : THREE.DoubleSide;
        mesh.renderOrder = SYSTEM_RENDER_ORDER[system];
        mesh.material = clonedMat;

        entries.push({
          mesh,
          structureId,
          baseColor: clonedMat.color.clone(),
          baseEmissive: clonedMat.emissive ? clonedMat.emissive.clone() : new THREE.Color('#000000'),
          baseRoughness: clonedMat.roughness ?? 0.55,
          baseMetalness: clonedMat.metalness ?? 0.05,
        });
      }
    });

    return { clonedScene: clone, meshEntries: entries };
  }, [gltf.scene, structures, sanitizedMap]);

  // Dispose cloned materials on unmount
  useEffect(() => {
    return () => {
      meshEntries.forEach(({ mesh }) => {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      });
    };
  }, [meshEntries]);

  // Update per-mesh visibility, X-ray opacity, hover & selection highlights
  useEffect(() => {
    const isTransparentLayer = opacity < 0.99;

    for (let i = 0; i < meshEntries.length; i++) {
      const entry = meshEntries[i];
      const { mesh, structureId, baseColor, baseEmissive } = entry;
      const mat = mesh.material as THREE.MeshStandardMaterial;

      const isSelected = selectedId === structureId;
      const isHovered = hoveredId === structureId;
      const isHiddenByUser = hiddenIds.has(structureId);
      const isHiddenByIsolation = isolatedId !== null && isolatedId !== structureId;

      const shouldShow = visible && !isHiddenByUser && !isHiddenByIsolation;
      mesh.visible = shouldShow;

      if (!shouldShow) continue;

      if (isSelected) {
        mat.color.copy(SELECT_COLOR);
        mat.emissive.copy(SELECT_EMISSIVE);
        mat.emissiveIntensity = 0.65;
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
      } else if (isHovered) {
        mat.color.copy(baseColor).lerp(SELECT_COLOR, 0.35);
        mat.emissive.copy(HOVER_EMISSIVE);
        mat.emissiveIntensity = 0.4;
        mat.transparent = isTransparentLayer;
        mat.opacity = Math.min(1, opacity + 0.15);
        mat.depthWrite = !isTransparentLayer || opacity > 0.85;
      } else {
        mat.color.copy(baseColor);
        mat.emissive.copy(baseEmissive);
        mat.emissiveIntensity = 0;
        mat.transparent = isTransparentLayer;
        mat.opacity = opacity;
        mat.depthWrite = !isTransparentLayer;
      }

      mat.needsUpdate = true;
    }
  }, [meshEntries, visible, opacity, selectedId, hoveredId, hiddenIds, isolatedId]);

  // When outer Skin is in X-Ray mode (< 85% opacity), let raycasts pass through to internal structures
  const passThroughRaycast = system === 'skin' && opacity < 0.85;

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!visible || passThroughRaycast) return;
    e.stopPropagation();
    const id =
      (e.object.userData?.structureId as string) ||
      resolveStructureId(e.object, structures, sanitizedMap);
    if (hiddenIds.has(id) || (isolatedId !== null && isolatedId !== id)) return;
    document.body.style.cursor = 'pointer';
    onHover(id);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (passThroughRaycast) return;
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHover(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!visible || passThroughRaycast) return;
    e.stopPropagation();
    const id =
      (e.object.userData?.structureId as string) ||
      resolveStructureId(e.object, structures, sanitizedMap);
    if (hiddenIds.has(id) || (isolatedId !== null && isolatedId !== id)) return;
    const pt: [number, number, number] = [e.point.x, e.point.y, e.point.z];
    onSelect(id, system, pt);
  };

  return (
    <primitive
      object={clonedScene}
      position={[0, 0, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    />
  );
};
