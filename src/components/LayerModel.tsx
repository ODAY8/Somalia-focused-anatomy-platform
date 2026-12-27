import React, { useEffect, useMemo } from 'react';
import { ThreeEvent } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { AnatomyStructure, Gender, SystemKey } from '../types/anatomy';
import {
  classifyMuscularStructure,
  MuscleSubcategory,
} from '../utils/muscleCategories';

interface LayerModelProps {
  gender: Gender;
  system: SystemKey;
  visible: boolean;
  opacity: number;
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: Set<string>;
  isolatedId: string | null;
  muscleSubcategoryVisibility?: Record<MuscleSubcategory, boolean>;
  structures: Record<string, AnatomyStructure>;
  onHover: (id: string | null) => void;
  onSelect: (id: string, system: SystemKey, worldPoint?: [number, number, number]) => void;
}

const HOVER_EMISSIVE = new THREE.Color('#0ea5e9');
const SELECT_COLOR = new THREE.Color('#22d3ee');
const SELECT_EMISSIVE = new THREE.Color('#0891b2');
const NOOP_RAYCAST: THREE.Object3D['raycast'] = () => {};

// Thin serous membrane sacs that wrap organs tightly (render translucent & pass-through unless directly selected/isolated)
const PASS_THROUGH_MEMBRANES = new Set(['Pleura']);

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
  muscleSubcategory: MuscleSubcategory | null;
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
  muscleSubcategoryVisibility,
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
          muscleSubcategory:
            gender === 'male' && system === 'muscles'
              ? classifyMuscularStructure(structureId)
              : null,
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

  // Only outer Skin in X-Ray mode (< 50%) lets clicks pass through to deeper systems;
  // all other visible systems (Muscles, Skeleton, Organs, Nerves, Vessels) are ALWAYS clickable whenever > 0%.
  const passThroughLayer = system === 'skin' && opacity < 0.5;

  // Update per-mesh visibility, raycast eligibility, X-ray opacity, hover & selection highlights
  useEffect(() => {
    const isTransparentLayer = opacity < 0.99;

    for (let i = 0; i < meshEntries.length; i++) {
      const entry = meshEntries[i];
      const { mesh, structureId, muscleSubcategory, baseColor, baseEmissive } = entry;
      const mat = mesh.material as THREE.MeshStandardMaterial;

      const isSelected = selectedId === structureId;
      const isHovered = hoveredId === structureId;
      const isIsolatedTarget = isolatedId === structureId;
      const isHiddenByUser = hiddenIds.has(structureId);
      const isHiddenByIsolation = isolatedId !== null && !isIsolatedTarget;
      const isHiddenBySubcategory =
        muscleSubcategory !== null &&
        muscleSubcategoryVisibility !== undefined &&
        !muscleSubcategoryVisibility[muscleSubcategory] &&
        !isIsolatedTarget;

      const shouldShow =
        visible &&
        opacity > 0.005 &&
        !isHiddenByUser &&
        !isHiddenByIsolation &&
        !isHiddenBySubcategory;
      mesh.visible = shouldShow;

      const isPassThroughMembrane =
        PASS_THROUGH_MEMBRANES.has(structureId) && !isSelected && !isIsolatedTarget;

      // Disable Three.js raycast completely on hidden, invisible, or pass-through meshes
      // so clicks and hovers ALWAYS hit the exact visible structure behind them.
      const isPickable = shouldShow && !passThroughLayer && !isPassThroughMembrane;
      mesh.raycast = isPickable ? THREE.Mesh.prototype.raycast : NOOP_RAYCAST;

      if (!shouldShow) continue;

      if (isIsolatedTarget) {
        // When isolated, preserve natural anatomical color/texture with a subtle highlight
        mat.color.copy(baseColor);
        mat.emissive.copy(SELECT_EMISSIVE);
        mat.emissiveIntensity = 0.16;
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
      } else if (isSelected) {
        mat.color.copy(SELECT_COLOR);
        mat.emissive.copy(SELECT_EMISSIVE);
        mat.emissiveIntensity = 0.65;
        mat.transparent = false;
        mat.opacity = 1;
        mat.depthWrite = true;
      } else if (isPassThroughMembrane) {
        mat.color.copy(baseColor);
        mat.emissive.copy(baseEmissive);
        mat.emissiveIntensity = 0;
        mat.transparent = true;
        mat.opacity = Math.min(opacity, 0.14);
        mat.depthWrite = false;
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
  }, [
    meshEntries,
    visible,
    opacity,
    passThroughLayer,
    selectedId,
    hoveredId,
    hiddenIds,
    isolatedId,
    muscleSubcategoryVisibility,
  ]);

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!visible || passThroughLayer || !e.object.visible) return;
    const id =
      (e.object.userData?.structureId as string) ||
      resolveStructureId(e.object, structures, sanitizedMap);
    if (
      hiddenIds.has(id) ||
      (isolatedId !== null && isolatedId !== id) ||
      (PASS_THROUGH_MEMBRANES.has(id) && selectedId !== id && isolatedId !== id)
    ) {
      return;
    }
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    onHover(id);
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (passThroughLayer) return;
    e.stopPropagation();
    document.body.style.cursor = 'auto';
    onHover(null);
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!visible || passThroughLayer || !e.object.visible) return;
    const id =
      (e.object.userData?.structureId as string) ||
      resolveStructureId(e.object, structures, sanitizedMap);
    if (
      hiddenIds.has(id) ||
      (isolatedId !== null && isolatedId !== id) ||
      (PASS_THROUGH_MEMBRANES.has(id) && selectedId !== id && isolatedId !== id)
    ) {
      return;
    }
    e.stopPropagation();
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
