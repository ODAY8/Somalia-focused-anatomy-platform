import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  applyCoordinateFrameTransform,
  canOverlayCoordinateFrames,
  createClinicalTissueMaterial,
  DRACO_DECODER_PATH,
  matchLayerForMesh,
  resolveAssetCoordinateFrame,
  resolveMarrowStructure,
  resolveMeshIdentity,
  shouldApplyClinicalMaterialRegistry,
  USE_MESHOPT_DECODER,
} from '@/features/anatomy/services';
import type {
  AnatomicalAssetConfig,
  AnatomicalLayer,
  CoordinateFrameId,
} from '@/features/anatomy/types';
import {
  applyHighlightToMeshes,
  getHoverSystemBadgeLabel,
  type PickableEntry,
} from './viewerStageShared';

export interface MarrowSystemLayerStageProps {
  /** Registered asset descriptor (supports whole-body, regional, and Marrow .lo/.hi tiles). */
  readonly config: AnatomicalAssetConfig;
  /** Optional override URL when mounting a specific regional .hi tile or companion sub-layer. */
  readonly sourceUrlOverride?: string;
  /**
   * Primary stage coordinate frame when this layer is overlaid with another system.
   * Enforced via `canOverlayCoordinateFrames` to prevent invalid cross-frame overlays.
   */
  readonly overlayTargetFrame?: CoordinateFrameId | null;
  /** Optional set of node names to hide (e.g. .lo nodes superseded by a mounted .hi tile). */
  readonly supersededNodeNames?: ReadonlySet<string>;
  /**
   * Optional explicit opacity override (0.1..1.0) for multi-system overlay sliders.
   * When set on translucent skin, controls final opacity directly (default 0.22).
   */
  readonly layerOpacityOverride?: number;
  /**
   * When true, releases the lazy GLTF cache entry via `releaseAnatomyAsset(url)` on
   * unmount in addition to disposing cloned Three.js materials.
   */
  readonly releaseOnUnmount?: boolean;
  readonly layers: readonly AnatomicalLayer[];
  readonly wireframeMode: boolean;
  readonly selectedMeshName: string | null;
  readonly hoveredIdRef: MutableRefObject<string | null>;
  readonly isolatedMeshName: string | null;
  readonly hiddenMeshNames: readonly string[];
  readonly objectLookupRef: MutableRefObject<Map<string, THREE.Object3D>>;
  readonly pickablesRef: MutableRefObject<Map<string, PickableEntry>>;
  readonly onModelLoaded?: (meshCount: number) => void;
}

/**
 * Generic, system-agnostic, lazy-loaded R3F stage for Marrow and multi-system GLB layers.
 *
 * - Mounts assets strictly according to their declared `CoordinateFrameId` policy
 *   (scale 1.0, origin [0, 0, 0] for native Marrow male/female and DU regional frames).
 * - Applies the Clinical Tissue Material Registry ONLY when `config.useClinicalMaterialRegistry === true`.
 * - Registers every mesh into shared `objectLookupRef` and `pickablesRef` for O(1)
 *   hover/selection highlighting, isolation, hiding, opacity, and wireframe controls.
 * - Disposes all cloned/created Three.js materials immediately on unmount.
 */
export function MarrowSystemLayerStage({
  config,
  sourceUrlOverride,
  overlayTargetFrame = null,
  supersededNodeNames,
  layerOpacityOverride,
  releaseOnUnmount = false,
  layers,
  wireframeMode,
  selectedMeshName,
  hoveredIdRef,
  isolatedMeshName,
  hiddenMeshNames,
  objectLookupRef,
  pickablesRef,
  onModelLoaded,
}: MarrowSystemLayerStageProps) {
  const effectiveUrl = sourceUrlOverride ?? config.assetPath;
  if (!effectiveUrl) {
    return null;
  }

  const coordinateFrame = resolveAssetCoordinateFrame(
    config,
    'standalone-normalized-175',
  );

  // Guard against invalid cross-frame overlays before mounting the GLB stage.
  if (
    overlayTargetFrame &&
    !canOverlayCoordinateFrames(coordinateFrame, overlayTargetFrame)
  ) {
    return null;
  }

  return (
    <MarrowSystemLayerStageInner
      config={config}
      sourceUrl={effectiveUrl}
      coordinateFrame={coordinateFrame}
      overlayTargetFrame={overlayTargetFrame}
      supersededNodeNames={supersededNodeNames}
      layerOpacityOverride={layerOpacityOverride}
      releaseOnUnmount={releaseOnUnmount}
      layers={layers}
      wireframeMode={wireframeMode}
      selectedMeshName={selectedMeshName}
      hoveredIdRef={hoveredIdRef}
      isolatedMeshName={isolatedMeshName}
      hiddenMeshNames={hiddenMeshNames}
      objectLookupRef={objectLookupRef}
      pickablesRef={pickablesRef}
      onModelLoaded={onModelLoaded}
    />
  );
}

interface MarrowSystemLayerStageInnerProps
  extends Omit<MarrowSystemLayerStageProps, 'sourceUrlOverride'> {
  readonly sourceUrl: string;
  readonly coordinateFrame: CoordinateFrameId;
}

function MarrowSystemLayerStageInner({
  config,
  sourceUrl,
  coordinateFrame,
  overlayTargetFrame = null,
  supersededNodeNames,
  layerOpacityOverride,
  layers,
  wireframeMode,
  selectedMeshName,
  hoveredIdRef,
  isolatedMeshName,
  hiddenMeshNames,
  objectLookupRef,
  pickablesRef,
  onModelLoaded,
}: MarrowSystemLayerStageInnerProps) {
  const gltf = useGLTF(sourceUrl, DRACO_DECODER_PATH, USE_MESHOPT_DECODER);
  const { invalidate } = useThree();
  const prevSelectedRef = useRef<string | null>(null);
  const layersRef = useRef(layers);
  layersRef.current = layers;
  const useClinicalMaterials = shouldApplyClinicalMaterialRegistry(config);

  const {
    stagedScene,
    meshCount,
    managedMaterials,
    localMap,
    localPickables,
  } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const materials: THREE.Material[] = [];
    const lookup = new Map<string, THREE.Object3D>();
    const pickables = new Map<string, PickableEntry>();
    const meshIdentities: {
      mesh: THREE.Mesh;
      identity: ReturnType<typeof resolveMeshIdentity>;
    }[] = [];

    clone.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) {
        return;
      }
      const identity = resolveMeshIdentity(node.name, node.userData);
      node.userData.__valNodeName = identity.meshNodeName;
      node.userData.__valCanonicalId = identity.canonicalId;
      lookup.set(identity.meshNodeName, node);
      meshIdentities.push({ mesh: node, identity });

      if (useClinicalMaterials) {
        const clinicalMat = createClinicalTissueMaterial(
          config.systemId,
          identity.canonicalId,
        );
        materials.push(clinicalMat);
        node.material = clinicalMat;
      } else {
        const cloneMat = (mat: THREE.Material) => {
          const cloned = mat.clone();
          if ('color' in cloned && cloned.color instanceof THREE.Color) {
            cloned.userData.__valBaseColor = cloned.color.clone();
          }
          if ('opacity' in cloned) {
            cloned.userData.__valBaseOpacity =
              (cloned as THREE.MeshStandardMaterial).opacity ?? 1;
          }
          materials.push(cloned);
          return cloned;
        };

        if (Array.isArray(node.material)) {
          node.material = node.material.map(cloneMat);
        } else if (node.material) {
          node.material = cloneMat(node.material);
        }
      }
    });

    applyCoordinateFrameTransform(clone, coordinateFrame, {
      overlayTargetFrame,
    });

    const systemBadgeLabel = getHoverSystemBadgeLabel(config.systemId);
    const isSkinLayer = config.systemId === 'integumentary';

    for (const { mesh, identity } of meshIdentities) {
      if (isSkinLayer) {
        // Render translucent outer skin cleanly AFTER opaque internal anatomy
        mesh.renderOrder = 20;
      }

      const worldBox = new THREE.Box3().setFromObject(mesh);
      const size = new THREE.Vector3();
      worldBox.getSize(size);
      const positionAttr = mesh.geometry.getAttribute('position');
      const primaryMaterial = Array.isArray(mesh.material)
        ? mesh.material[0]
        : mesh.material;
      const singleMeshList = [mesh] as const;
      const indexed = resolveMarrowStructure(identity.meshNodeName);
      const displayLabel = indexed?.displayNameWithSide ?? identity.displayLabel;

      pickables.set(identity.meshNodeName, {
        id: identity.meshNodeName,
        displayLabel,
        systemLabel: systemBadgeLabel,
        owner: mesh,
        meshes: singleMeshList,
        worldBox,
        isTranslucentEnvelope: () => {
          const mat = Array.isArray(mesh.material)
            ? mesh.material[0]
            : mesh.material;
          if (!mat || !('opacity' in mat)) return false;
          const op = (mat as THREE.MeshStandardMaterial).opacity;
          return isSkinLayer ? op < 0.85 : op < 0.45;
        },
        applyHighlight: (sel, hov) =>
          applyHighlightToMeshes(singleMeshList, sel, hov, 0.35, 0.6),
        buildTelemetry: () => ({
          meshNodeName: identity.meshNodeName,
          threeObjectName: identity.threeObjectName,
          displayLabel,
          glbId: identity.glbId ?? identity.canonicalId,
          glbSide: identity.glbSide,
          glbBody: identity.glbBody,
          materialName: primaryMaterial?.name || null,
          matchedSystemId: config.systemId,
          matchedLayerId:
            matchLayerForMesh(
              identity.meshNodeName,
              layersRef.current,
              config.systemId,
            )?.id ?? `overlay-${config.id}`,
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
      meshCount: meshIdentities.length,
      managedMaterials: materials,
      localMap: lookup,
      localPickables: pickables,
    };
  }, [
    config.id,
    config.systemId,
    coordinateFrame,
    gltf.scene,
    overlayTargetFrame,
    useClinicalMaterials,
  ]);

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
    onModelLoaded?.(meshCount);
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
    meshCount,
    objectLookupRef,
    onModelLoaded,
    pickablesRef,
  ]);

  useEffect(() => {
    return () => {
      managedMaterials.forEach((mat) => mat.dispose());
    };
  }, [managedMaterials]);

  useEffect(() => {
    const isSkinLayer = config.systemId === 'integumentary';
    localPickables.forEach((entry) => {
      const matchedLayer = matchLayerForMesh(
        entry.id,
        layers,
        config.systemId,
      );

      if (supersededNodeNames?.has(entry.id)) {
        entry.owner.visible = false;
      } else if (isolatedMeshName !== null) {
        entry.owner.visible = entry.id === isolatedMeshName;
      } else if (hiddenMeshSet.has(entry.id)) {
        entry.owner.visible = false;
      } else if (layerOpacityOverride !== undefined) {
        entry.owner.visible = true;
      } else {
        entry.owner.visible = matchedLayer ? matchedLayer.visible : true;
      }

      const layerOpacity = layerOpacityOverride ?? matchedLayer?.opacity ?? 1;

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
            const baseOpacity =
              typeof std.userData.__valBaseOpacity === 'number'
                ? std.userData.__valBaseOpacity
                : 1;
            const effectiveOpacity =
              layerOpacityOverride !== undefined
                ? layerOpacity
                : baseOpacity * layerOpacity;
            const nextTransparent = effectiveOpacity < 0.99;
            const prevTransparent = std.transparent;
            std.transparent = nextTransparent;
            std.opacity = effectiveOpacity;
            std.depthWrite = !nextTransparent;
            std.depthTest = true;
            if (isSkinLayer) {
              mesh.renderOrder = nextTransparent ? 20 : 0;
            }
            if (prevTransparent !== nextTransparent) {
              std.needsUpdate = true;
            }
          }
        }
      }
    });
    invalidate();
  }, [
    config.systemId,
    hiddenMeshSet,
    invalidate,
    isolatedMeshName,
    layerOpacityOverride,
    layers,
    localPickables,
    supersededNodeNames,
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
