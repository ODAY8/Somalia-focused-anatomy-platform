import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { DuFemaleTissueCategory } from '@/features/anatomy/data';
import {
  applyCoordinateFrameTransform,
  DRACO_DECODER_PATH,
  resolveDuFemaleStructure,
  USE_MESHOPT_DECODER,
} from '@/features/anatomy/services';
import {
  applyHighlightToMeshes,
  type HoverSystemBadgeLabel,
  type PickableEntry,
} from './viewerStageShared';

export interface DuCategoryLayerSetting {
  readonly visible: boolean;
  readonly opacity: number;
}

export type DuCategoryDisplayState = Readonly<
  Record<DuFemaleTissueCategory, DuCategoryLayerSetting>
>;

export const DEFAULT_DU_CATEGORY_STATE: DuCategoryDisplayState = {
  muscle: { visible: true, opacity: 1 },
  bone: { visible: true, opacity: 1 },
  cartilage: { visible: true, opacity: 1 },
  ligament: { visible: true, opacity: 1 },
} as const;

export interface DuFemaleMuscularStageProps {
  readonly sourceUrl: string;
  readonly categoryState: DuCategoryDisplayState;
  readonly lateralityFilter: 'all' | 'left' | 'right';
  readonly depthFilter: 'all' | 'superficial' | 'deep';
  readonly wireframeMode: boolean;
  readonly selectedMeshName: string | null;
  readonly hoveredIdRef: MutableRefObject<string | null>;
  readonly isolatedMeshName: string | null;
  readonly hiddenMeshNames: readonly string[];
  readonly objectLookupRef: MutableRefObject<Map<string, THREE.Object3D>>;
  readonly pickablesRef: MutableRefObject<Map<string, PickableEntry>>;
  readonly onModelLoaded: (meshCount: number) => void;
}

function getBadgeForDuCategory(
  category: DuFemaleTissueCategory,
): HoverSystemBadgeLabel {
  switch (category) {
    case 'muscle':
      return 'Muscle';
    case 'bone':
      return 'Bone';
    case 'ligament':
      return 'Ligament';
    case 'cartilage':
      return 'Structure';
  }
}

/**
 * Dedicated lazy-loaded R3F stage for the University of Denver Visible Human Female
 * Regional Lower-Extremity Musculoskeletal GLB (/models/muscular-female-lower-limb.glb).
 *
 * Critical guarantees:
 * - Mounts strictly in `du-vhf-lower-extremity-v1` (literal scale = 1.0, origin = [0, 0, 0]).
 * - Never independently normalizes the 76 muscles vs. 52 co-registered contextual structures.
 * - Preserves all 9 calibrated clinical PBR materials embedded in the GLB.
 * - Keeps all 76 muscles and 52 contextual structures (28 bones, 16 cartilages, 8 ligaments)
 *   independently identifiable, selectable, isolatable, and filterable.
 */
export function DuFemaleMuscularStage({
  sourceUrl,
  categoryState,
  lateralityFilter,
  depthFilter,
  wireframeMode,
  selectedMeshName,
  hoveredIdRef,
  isolatedMeshName,
  hiddenMeshNames,
  objectLookupRef,
  pickablesRef,
  onModelLoaded,
}: DuFemaleMuscularStageProps) {
  const gltf = useGLTF(sourceUrl, DRACO_DECODER_PATH, USE_MESHOPT_DECODER);
  const { invalidate } = useThree();
  const prevSelectedRef = useRef<string | null>(null);

  const {
    stagedScene,
    totalMeshCount,
    clonedMaterials,
    localMap,
    localPickables,
  } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const materials: THREE.Material[] = [];
    const lookup = new Map<string, THREE.Object3D>();
    const pickables = new Map<string, PickableEntry>();
    const meshes: THREE.Mesh[] = [];

    clone.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) {
        return;
      }
      const nodeName = node.name;
      if (!nodeName) return;

      lookup.set(nodeName, node);
      meshes.push(node);

      const cloneMat = (mat: THREE.Material) => {
        const cloned = mat.clone();
        if ('color' in cloned && cloned.color instanceof THREE.Color) {
          cloned.userData.__valBaseColor = cloned.color.clone();
        }
        materials.push(cloned);
        return cloned;
      };

      if (Array.isArray(node.material)) {
        node.material = node.material.map(cloneMat);
      } else if (node.material) {
        node.material = cloneMat(node.material);
      }
    });

    // Strict native DU coordinate frame: scale = [1, 1, 1], position = [0, 0, 0].
    applyCoordinateFrameTransform(clone, 'du-vhf-lower-extremity-v1');

    for (const mesh of meshes) {
      const nodeName = mesh.name;
      const entry = resolveDuFemaleStructure(nodeName);
      const worldBox = new THREE.Box3().setFromObject(mesh);
      const size = new THREE.Vector3();
      worldBox.getSize(size);
      const positionAttr = mesh.geometry.getAttribute('position');
      const primaryMaterial = Array.isArray(mesh.material)
        ? mesh.material[0]
        : mesh.material;
      const singleMeshList = [mesh] as const;

      const category: DuFemaleTissueCategory =
        entry?.tissueCategory ?? 'muscle';

      pickables.set(nodeName, {
        id: nodeName,
        displayLabel: entry?.displayNameWithSide ?? nodeName,
        systemLabel: getBadgeForDuCategory(category),
        owner: mesh,
        meshes: singleMeshList,
        worldBox,
        applyHighlight: (sel, hov) =>
          applyHighlightToMeshes(singleMeshList, sel, hov, 0.38, 0.62),
        buildTelemetry: () => ({
          meshNodeName: nodeName,
          threeObjectName: nodeName,
          displayLabel: entry?.displayNameWithSide ?? nodeName,
          glbId: entry?.canonicalId ?? nodeName,
          glbSide: entry?.sideCode ?? null,
          glbBody: 'f',
          materialName: primaryMaterial?.name || null,
          matchedSystemId: 'muscular',
          matchedLayerId: `du-${category}`,
          vertexCount: positionAttr ? positionAttr.count : 0,
          dimensionsMeters: [
            Number(size.x.toFixed(3)),
            Number(size.y.toFixed(3)),
            Number(size.z.toFixed(3)),
          ],
        }),
      });
    }

    return {
      stagedScene: clone,
      totalMeshCount: meshes.length,
      clonedMaterials: materials,
      localMap: lookup,
      localPickables: pickables,
    };
  }, [gltf.scene]);

  const hiddenMeshSet = useMemo(
    () => new Set(hiddenMeshNames),
    [hiddenMeshNames],
  );

  useEffect(() => {
    localMap.forEach((obj, key) => {
      objectLookupRef.current.set(key, obj);
    });
    localPickables.forEach((entry, key) => {
      pickablesRef.current.set(key, entry);
    });
    onModelLoaded(totalMeshCount);
    invalidate();

    return () => {
      localMap.forEach((_, key) => {
        objectLookupRef.current.delete(key);
      });
      localPickables.forEach((_, key) => {
        pickablesRef.current.delete(key);
        if (hoveredIdRef.current === key) {
          hoveredIdRef.current = null;
        }
      });
      invalidate();
    };
  }, [
    hoveredIdRef,
    invalidate,
    localMap,
    localPickables,
    objectLookupRef,
    onModelLoaded,
    pickablesRef,
    totalMeshCount,
  ]);

  useEffect(() => {
    return () => {
      clonedMaterials.forEach((mat) => mat.dispose());
    };
  }, [clonedMaterials]);

  useEffect(() => {
    localPickables.forEach((entry) => {
      const meta = resolveDuFemaleStructure(entry.id);
      const category: DuFemaleTissueCategory =
        meta?.tissueCategory ?? 'muscle';
      const catSetting = categoryState[category];

      let visible = catSetting.visible;
      if (isolatedMeshName !== null) {
        visible = entry.id === isolatedMeshName;
      } else if (hiddenMeshSet.has(entry.id)) {
        visible = false;
      } else if (visible) {
        if (
          lateralityFilter !== 'all' &&
          meta &&
          meta.laterality !== 'midline' &&
          meta.laterality !== lateralityFilter
        ) {
          visible = false;
        } else if (
          depthFilter !== 'all' &&
          meta?.tissueCategory === 'muscle' &&
          meta.layerDepth !== depthFilter
        ) {
          visible = false;
        }
      }

      entry.owner.visible = visible;

      const opacity = catSetting.opacity;
      const nextTransparent = opacity < 0.99;

      for (const mesh of entry.meshes) {
        const materials = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        for (const material of materials) {
          if ('wireframe' in material) {
            (material as THREE.MeshStandardMaterial).wireframe = wireframeMode;
          }
          if ('opacity' in material) {
            const std = material as THREE.MeshStandardMaterial;
            const prevTransparent = std.transparent;
            std.transparent = nextTransparent;
            std.opacity = opacity;
            std.depthWrite = !nextTransparent;
            if (prevTransparent !== nextTransparent) {
              std.needsUpdate = true;
            }
          }
        }
      }
    });
    invalidate();
  }, [
    categoryState,
    depthFilter,
    hiddenMeshSet,
    invalidate,
    isolatedMeshName,
    lateralityFilter,
    localPickables,
    wireframeMode,
  ]);

  useEffect(() => {
    const prevId = prevSelectedRef.current;
    if (prevId && prevId !== selectedMeshName) {
      const prevEntry = localPickables.get(prevId);
      prevEntry?.applyHighlight(false, hoveredIdRef.current === prevId);
    }
    if (selectedMeshName) {
      const nextEntry = localPickables.get(selectedMeshName);
      nextEntry?.applyHighlight(true, hoveredIdRef.current === selectedMeshName);
    }
    prevSelectedRef.current = selectedMeshName;
    invalidate();
  }, [hoveredIdRef, invalidate, localPickables, selectedMeshName]);

  return <primitive object={stagedScene} />;
}
