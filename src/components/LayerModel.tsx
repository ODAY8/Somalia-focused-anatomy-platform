import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { AnatomyStructure, Gender, SystemKey } from '../types/anatomy';
import {
  classifyMuscularStructure,
  MuscleSubcategory,
} from '../utils/muscleCategories';
import {
  acceleratedRaycast,
  acquireGeometryBVH,
  releaseGeometryBVH,
} from '../utils/bvh';
import { isPointClippedByPlane } from '../utils/anatomyClipping';
import { HoverStore } from '../utils/hoverStore';

const EMPTY_CLIPPING_PLANES: THREE.Plane[] = [];

interface LayerModelProps {
  gender: Gender;
  system: SystemKey;
  visible: boolean;
  opacity: number;
  selectedId: string | null;
  hiddenIds: Set<string>;
  isolatedId: string | null;
  muscleSubcategoryVisibility?: Record<MuscleSubcategory, boolean>;
  clippingPlane?: THREE.Plane | null;
  clippingRevision?: number;
  dimSurrounding?: boolean;
  relatedHighlightIds?: Set<string>;
  structures: Record<string, AnatomyStructure>;
  hoverStore: HoverStore;
  isOrbitingRef: React.MutableRefObject<boolean>;
  onSelect: (id: string, system: SystemKey, worldPoint?: [number, number, number]) => void;
}

const HOVER_EMISSIVE = new THREE.Color('#0ea5e9');
const SELECT_COLOR = new THREE.Color('#22d3ee');
const SELECT_EMISSIVE = new THREE.Color('#0891b2');
const RELATED_COLOR = new THREE.Color('#f59e0b');
const RELATED_EMISSIVE = new THREE.Color('#d97706');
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

function setMaterialTransparent(mat: THREE.MeshStandardMaterial, nextTransparent: boolean): void {
  if (mat.transparent !== nextTransparent) {
    mat.transparent = nextTransparent;
    // Only trigger shader program re-check when transparency blend state actually flips
    mat.needsUpdate = true;
  }
}

export const LayerModel: React.FC<LayerModelProps> = React.memo(({
  gender,
  system,
  visible,
  opacity,
  selectedId,
  hiddenIds,
  isolatedId,
  muscleSubcategoryVisibility,
  clippingPlane = null,
  clippingRevision = 0,
  dimSurrounding = false,
  relatedHighlightIds,
  structures,
  hoverStore,
  isOrbitingRef,
  onSelect,
}) => {
  const { invalidate } = useThree();
  const url = `/models/${gender}/${system}.glb`;
  const gltf = useGLTF(url, '/draco/');
  const clippingPlaneRef = useRef<THREE.Plane | null>(clippingPlane);
  clippingPlaneRef.current = clippingPlane;

  const sanitizedMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const id of Object.keys(structures)) {
      map.set(sanitizeKey(id), id);
    }
    return map;
  }, [structures]);

  // Accelerated BVH raycast that short-circuits during OrbitControls drag
  // and excludes intersections on the clipped-away side of an active sectional plane.
  const pickableRaycast = useMemo<THREE.Object3D['raycast']>(() => {
    return function (this: THREE.Mesh, raycaster: THREE.Raycaster, intersects: THREE.Intersection[]) {
      if (isOrbitingRef.current) return;
      const beforeLen = intersects.length;
      acceleratedRaycast.call(this, raycaster, intersects);
      const activePlane = clippingPlaneRef.current;
      if (activePlane && intersects.length > beforeLen) {
        let write = beforeLen;
        for (let i = beforeLen; i < intersects.length; i++) {
          if (!isPointClippedByPlane(intersects[i].point, activePlane)) {
            intersects[write++] = intersects[i];
          }
        }
        intersects.length = write;
      }
    };
  }, [isOrbitingRef]);

  // Clone scene once per glTF load so each mesh owns an independent material instance,
  // and build per-geometry BVH once (ref-counted for clean disposal on unmount).
  const { clonedScene, meshEntries, entriesById, acquiredGeometries } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const entries: MeshEntry[] = [];
    const byId = new Map<string, MeshEntry[]>();
    const geoms = new Set<THREE.BufferGeometry>();

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const structureId = resolveStructureId(mesh, structures, sanitizedMap);
        mesh.userData.structureId = structureId;
        mesh.castShadow = false;
        mesh.receiveShadow = false;

        if (mesh.geometry && !geoms.has(mesh.geometry)) {
          geoms.add(mesh.geometry);
          acquireGeometryBVH(mesh.geometry);
        }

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

        const entry: MeshEntry = {
          mesh,
          structureId,
          muscleSubcategory:
            gender === 'male' && system === 'muscles'
              ? classifyMuscularStructure(structureId)
              : null,
          baseColor: clonedMat.color.clone(),
          baseEmissive: clonedMat.emissive ? clonedMat.emissive.clone() : new THREE.Color('#000000'),
        };

        entries.push(entry);
        const list = byId.get(structureId);
        if (list) list.push(entry);
        else byId.set(structureId, [entry]);
      }
    });

    return {
      clonedScene: clone,
      meshEntries: entries,
      entriesById: byId,
      acquiredGeometries: Array.from(geoms),
    };
  }, [gltf.scene, structures, sanitizedMap, gender, system]);

  // Dispose cloned materials & release BVH ref-counts cleanly on unmount
  useEffect(() => {
    return () => {
      for (let i = 0; i < meshEntries.length; i++) {
        const m = meshEntries[i].mesh.material;
        if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
        else if (m) m.dispose();
      }
      for (let i = 0; i < acquiredGeometries.length; i++) {
        releaseGeometryBVH(acquiredGeometries[i]);
      }
    };
  }, [meshEntries, acquiredGeometries]);

  // Only outer Skin in X-Ray mode (< 50%) lets clicks pass through to deeper systems;
  // all other visible systems (Muscles, Skeleton, Organs, Nerves, Vessels) are ALWAYS clickable whenever > 0%.
  const passThroughLayer = system === 'skin' && opacity < 0.5;

  // Keep latest render-state flags in a ref so hover subscription can restyle ONLY 1-2 meshes in O(1)
  const stateRef = useRef({
    visible,
    opacity,
    passThroughLayer,
    selectedId,
    hiddenIds,
    isolatedId,
    muscleSubcategoryVisibility,
    dimSurrounding,
    relatedHighlightIds,
  });
  stateRef.current = {
    visible,
    opacity,
    passThroughLayer,
    selectedId,
    hiddenIds,
    isolatedId,
    muscleSubcategoryVisibility,
    dimSurrounding,
    relatedHighlightIds,
  };

  const applyEntryStyle = useCallback(
    (entry: MeshEntry, hoveredId: string | null) => {
      const s = stateRef.current;
      const { mesh, structureId, muscleSubcategory, baseColor, baseEmissive } = entry;
      const mat = mesh.material as THREE.MeshStandardMaterial;

      const isSelected = s.selectedId === structureId;
      const isRelatedHighlight = Boolean(s.relatedHighlightIds?.has(structureId)) && !isSelected;
      const isHovered = hoveredId === structureId;
      const isIsolatedTarget = s.isolatedId === structureId;
      const isHiddenByUser = s.hiddenIds.has(structureId);
      const isHiddenByIsolation = s.isolatedId !== null && !isIsolatedTarget;
      const isHiddenBySubcategory =
        muscleSubcategory !== null &&
        s.muscleSubcategoryVisibility !== undefined &&
        !s.muscleSubcategoryVisibility[muscleSubcategory] &&
        !isIsolatedTarget;

      const shouldShow =
        s.visible &&
        s.opacity > 0.005 &&
        !isHiddenByUser &&
        !isHiddenByIsolation &&
        !isHiddenBySubcategory;
      mesh.visible = shouldShow;

      const isPassThroughMembrane =
        PASS_THROUGH_MEMBRANES.has(structureId) && !isSelected && !isIsolatedTarget;

      // Disable raycast completely on hidden, invisible, or pass-through meshes;
      // pickable meshes use BVH-accelerated raycast gated by OrbitControls drag state.
      const isPickable = shouldShow && !s.passThroughLayer && !isPassThroughMembrane;
      mesh.raycast = isPickable ? pickableRaycast : NOOP_RAYCAST;

      if (!shouldShow) return;

      const isTransparentLayer = s.opacity < 0.99;

      if (isIsolatedTarget) {
        mat.color.copy(baseColor);
        mat.emissive.copy(SELECT_EMISSIVE);
        mat.emissiveIntensity = 0.16;
        setMaterialTransparent(mat, false);
        mat.opacity = 1;
        mat.depthWrite = true;
      } else if (isSelected) {
        mat.color.copy(SELECT_COLOR);
        mat.emissive.copy(SELECT_EMISSIVE);
        mat.emissiveIntensity = 0.65;
        setMaterialTransparent(mat, false);
        mat.opacity = 1;
        mat.depthWrite = true;
      } else if (isRelatedHighlight) {
        mat.color.copy(baseColor).lerp(RELATED_COLOR, 0.55);
        mat.emissive.copy(RELATED_EMISSIVE);
        mat.emissiveIntensity = 0.42;
        setMaterialTransparent(mat, false);
        mat.opacity = 1;
        mat.depthWrite = true;
      } else if (isPassThroughMembrane) {
        mat.color.copy(baseColor);
        mat.emissive.copy(baseEmissive);
        mat.emissiveIntensity = 0;
        setMaterialTransparent(mat, true);
        mat.opacity = Math.min(s.opacity, 0.14);
        mat.depthWrite = false;
      } else if (isHovered) {
        mat.color.copy(baseColor).lerp(SELECT_COLOR, 0.35);
        mat.emissive.copy(HOVER_EMISSIVE);
        mat.emissiveIntensity = 0.4;
        setMaterialTransparent(mat, isTransparentLayer);
        mat.opacity = Math.min(1, s.opacity + 0.15);
        mat.depthWrite = !isTransparentLayer || s.opacity > 0.85;
      } else if (s.dimSurrounding && s.selectedId !== null) {
        mat.color.copy(baseColor);
        mat.emissive.copy(baseEmissive);
        mat.emissiveIntensity = 0;
        setMaterialTransparent(mat, true);
        mat.opacity = Math.min(s.opacity, 0.22);
        mat.depthWrite = false;
      } else {
        mat.color.copy(baseColor);
        mat.emissive.copy(baseEmissive);
        mat.emissiveIntensity = 0;
        setMaterialTransparent(mat, isTransparentLayer);
        mat.opacity = s.opacity;
        mat.depthWrite = !isTransparentLayer;
      }
    },
    [pickableRaycast]
  );

  // Full layer update when visibility, opacity, category filters, or dissection state changes
  // (selectedId is intentionally handled in O(1) below so clicking never loops over all 1,090+ meshes)
  useEffect(() => {
    const currentHovered = hoverStore.get();
    for (let i = 0; i < meshEntries.length; i++) {
      applyEntryStyle(meshEntries[i], currentHovered);
    }
    invalidate();
  }, [
    meshEntries,
    visible,
    opacity,
    passThroughLayer,
    hiddenIds,
    isolatedId,
    muscleSubcategoryVisibility,
    dimSurrounding,
    relatedHighlightIds,
    selectedId,
    hoverStore,
    applyEntryStyle,
    invalidate,
  ]);

  // Attach/detach reusable clipping plane on cloned materials without cloning or rebuilding BVH
  const clippingEnabled = clippingPlane !== null;
  useEffect(() => {
    const planes = clippingPlane ? [clippingPlane] : EMPTY_CLIPPING_PLANES;
    for (let i = 0; i < meshEntries.length; i++) {
      const mat = meshEntries[i].mesh.material as THREE.MeshStandardMaterial;
      mat.clippingPlanes = planes;
      mat.clipShadows = false;
    }
    invalidate();
  }, [meshEntries, clippingEnabled, clippingPlane, invalidate]);

  // Request demand re-render when the shared clipping plane position/direction updates
  useEffect(() => {
    if (clippingEnabled) {
      invalidate();
    }
  }, [clippingEnabled, clippingRevision, invalidate]);

  // O(1) selection update: only restyle the previous & next selected structureId
  const prevSelectedRef = useRef<string | null>(selectedId);
  useEffect(() => {
    const prevSelected = prevSelectedRef.current;
    prevSelectedRef.current = selectedId;
    if (prevSelected === selectedId) return;

    const currentHovered = hoverStore.get();
    let touched = false;
    if (prevSelected) {
      const prevList = entriesById.get(prevSelected);
      if (prevList) {
        for (let i = 0; i < prevList.length; i++) applyEntryStyle(prevList[i], currentHovered);
        touched = true;
      }
    }
    if (selectedId) {
      const nextList = entriesById.get(selectedId);
      if (nextList) {
        for (let i = 0; i < nextList.length; i++) applyEntryStyle(nextList[i], currentHovered);
        touched = true;
      }
    }
    if (touched) invalidate();
  }, [selectedId, entriesById, hoverStore, applyEntryStyle, invalidate]);

  // O(1) hover update: only restyle the previous & next hovered structureId without React re-render
  useEffect(() => {
    let prevHovered: string | null = hoverStore.get();
    return hoverStore.subscribe((nextHovered) => {
      let touched = false;
      if (prevHovered && prevHovered !== nextHovered) {
        const prevList = entriesById.get(prevHovered);
        if (prevList) {
          for (let i = 0; i < prevList.length; i++) applyEntryStyle(prevList[i], nextHovered);
          touched = true;
        }
      }
      if (nextHovered) {
        const nextList = entriesById.get(nextHovered);
        if (nextList) {
          for (let i = 0; i < nextList.length; i++) applyEntryStyle(nextList[i], nextHovered);
          touched = true;
        }
      }
      prevHovered = nextHovered;
      if (touched) invalidate();
    });
  }, [hoverStore, entriesById, applyEntryStyle, invalidate]);

  const handlePointerOver = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (isOrbitingRef.current || !visible || passThroughLayer || !e.object.visible) return;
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
      hoverStore.set(id);
    },
    [
      isOrbitingRef,
      visible,
      passThroughLayer,
      structures,
      sanitizedMap,
      hiddenIds,
      isolatedId,
      selectedId,
      hoverStore,
    ]
  );

  const handlePointerOut = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (passThroughLayer) return;
      e.stopPropagation();
      document.body.style.cursor = 'auto';
      hoverStore.set(null);
    },
    [passThroughLayer, hoverStore]
  );

  const handleClick = useCallback(
    (e: ThreeEvent<MouseEvent>) => {
      if (isOrbitingRef.current || !visible || passThroughLayer || !e.object.visible) return;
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
    },
    [
      isOrbitingRef,
      visible,
      passThroughLayer,
      structures,
      sanitizedMap,
      hiddenIds,
      isolatedId,
      selectedId,
      onSelect,
      system,
    ]
  );

  return (
    <primitive
      object={clonedScene}
      position={[0, 0, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    />
  );
});

LayerModel.displayName = 'LayerModel';
