import {
  memo,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type MutableRefObject,
} from 'react';
import { Grid, OrbitControls, useGLTF } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { FileUp, Layers, ShieldCheck } from 'lucide-react';
import * as THREE from 'three';
import { ErrorBoundary } from '@/components/ui';
import { MUSCULAR_MESH_BY_NODE } from '@/features/anatomy/data';
import {
  applyCoordinateFrameTransform,
  canOverlayCoordinateFrames,
  DRACO_DECODER_PATH,
  isMuscularContextMesh,
  matchLayerForMesh,
  preloadInitialAnatomyAsset,
  resolveAssetCoordinateFrame,
  resolveMeshIdentity,
  resolveMuscularStructure,
  resolveSkeletalStructure,
  USE_MESHOPT_DECODER,
} from '@/features/anatomy/services';
import type {
  ActiveAnatomyModelSource,
  AnatomicalAssetConfig,
  AnatomicalLayer,
  AnatomicalSystemId,
  CameraActionCommand,
  CameraFocusTarget,
  CameraViewPreset,
  CoordinateFrameId,
  MuscleGroupId,
  SelectedMeshTelemetry,
  Vector3Tuple,
} from '@/features/anatomy/types';
import {
  DEFAULT_DU_CATEGORY_STATE,
  DuFemaleMuscularStage,
  type DuCategoryDisplayState,
} from './DuFemaleMuscularStage';
import { MarrowSystemLayerStage } from './MarrowSystemLayerStage';
import {
  applyHighlightToMeshes,
  CLINICAL_BONE_IVORY,
  type HoverBadgeInfo,
  type PickableEntry,
} from './viewerStageShared';

// Preload ONLY the lightweight male skeletal.glb (1.57 MB).
// Female skeletal (1.36 MB), Muscular (20.6 MB), and multi-system layers load lazily on demand.
// Local offline Draco decoders live in /draco/ (no external CDN requests).
preloadInitialAnatomyAsset();

/**
 * Calibrated clinical camera presets for a normalized 1.75 m human figure
 * facing +Z (anterior = +Z, anatomical left = +X, anatomical right = -X).
 */
const CAMERA_PRESET_POSITIONS: Record<CameraViewPreset, Vector3Tuple> = {
  anterior: [0, 0.96, 3.15],
  posterior: [0, 0.96, -3.15],
  'lateral-left': [3.15, 0.96, 0],
  'lateral-right': [-3.15, 0.96, 0],
  superior: [0, 3.45, 0.35],
  inferior: [0, -1.25, 1.5],
  isometric: [2.1, 1.65, 2.35],
};

function resolveCameraPresetPosition(
  preset: CameraViewPreset,
  defaultFocus: CameraFocusTarget,
): Vector3Tuple {
  // Preserve exact calibrated presets for standard 1.75 m standing views.
  if (Math.abs(defaultFocus.target[1] - 0.88) < 0.01) {
    return CAMERA_PRESET_POSITIONS[preset] ?? defaultFocus.position;
  }

  // Regional framing (e.g., DU lower extremity Y: 0..1.1666 m): derive presets from defaultFocus.
  const [px, py, pz] = defaultFocus.position;
  const [tx, ty, tz] = defaultFocus.target;
  const dist = Math.max(0.8, Math.hypot(px - tx, pz - tz));
  const dy = py - ty;

  switch (preset) {
    case 'anterior':
      return [tx, ty + dy, tz + dist];
    case 'posterior':
      return [tx, ty + dy, tz - dist];
    case 'lateral-left':
      return [tx + dist, ty + dy, tz];
    case 'lateral-right':
      return [tx - dist, ty + dy, tz];
    case 'superior':
      return [tx, ty + dist * 1.15, tz + 0.25];
    case 'inferior':
      return [tx, ty - dist * 0.85, tz + dist * 0.45];
    case 'isometric':
      return [tx + dist * 0.68, ty + dist * 0.42, tz + dist * 0.72];
  }
}

const HOVER_RAYCAST_INTERVAL_MS = 75;
const CLICK_MAX_DRAG_PX = 5;

interface CameraTransitionGoal {
  readonly position: THREE.Vector3;
  readonly target: THREE.Vector3;
}

interface InteractiveCameraRigProps {
  readonly preset: CameraViewPreset;
  readonly presetVersion: number;
  readonly cameraCommand: CameraActionCommand | null;
  readonly defaultFocus: CameraFocusTarget;
  readonly autoRotate: boolean;
  readonly objectLookupRef: MutableRefObject<Map<string, THREE.Object3D>>;
  readonly isOrbitingRef: MutableRefObject<boolean>;
}

function InteractiveCameraRig({
  preset,
  presetVersion,
  cameraCommand,
  defaultFocus,
  autoRotate,
  objectLookupRef,
  isOrbitingRef,
}: InteractiveCameraRigProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const transitionGoalRef = useRef<CameraTransitionGoal | null>(null);
  const { camera, invalidate } = useThree();

  useEffect(() => {
    transitionGoalRef.current = null;
    const position = resolveCameraPresetPosition(preset, defaultFocus);
    const target = defaultFocus.target;

    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();

    if (controlsRef.current) {
      controlsRef.current.target.set(target[0], target[1], target[2]);
      controlsRef.current.update();
    }
    invalidate();
  }, [camera, defaultFocus, invalidate, preset, presetVersion]);

  useEffect(() => {
    if (autoRotate) {
      invalidate();
    }
  }, [autoRotate, invalidate]);

  useEffect(() => {
    if (!cameraCommand || !controlsRef.current) {
      return;
    }

    const controls = controlsRef.current;
    const target = controls.target;
    const offset = camera.position.clone().sub(target);
    const minDist = defaultFocus.minDistance ?? 0.35;
    const maxDist = defaultFocus.maxDistance ?? 7.5;

    if (cameraCommand.type === 'focus-selected') {
      const targetName = cameraCommand.targetMeshName;
      const obj = targetName ? objectLookupRef.current.get(targetName) : null;
      if (!obj) {
        return;
      }

      obj.updateWorldMatrix(true, true);
      const box = new THREE.Box3().setFromObject(obj);
      const center = new THREE.Vector3();
      const sphere = new THREE.Sphere();
      box.getCenter(center);
      box.getBoundingSphere(sphere);

      const radius = Math.max(sphere.radius, 0.04);
      const desiredDistance = THREE.MathUtils.clamp(radius * 3.4, 0.45, 2.4);

      const muscleMeta = targetName ? MUSCULAR_MESH_BY_NODE[targetName] : null;
      let viewDir: THREE.Vector3;

      if (muscleMeta?.focusDirection) {
        viewDir = new THREE.Vector3(
          muscleMeta.focusDirection[0],
          muscleMeta.focusDirection[1],
          muscleMeta.focusDirection[2],
        ).normalize();
      } else if (offset.lengthSq() > 0.0001) {
        viewDir = offset.clone().normalize();
        viewDir.y = THREE.MathUtils.clamp(viewDir.y, -0.35, 0.45);
        viewDir.normalize();
      } else {
        viewDir = new THREE.Vector3(0, 0.12, 1).normalize();
      }

      const desiredPosition = center
        .clone()
        .addScaledVector(viewDir, desiredDistance);

      transitionGoalRef.current = {
        position: desiredPosition,
        target: center,
      };
      invalidate();
      return;
    }

    transitionGoalRef.current = null;

    switch (cameraCommand.type) {
      case 'zoom-in': {
        const nextLength = Math.max(minDist, offset.length() * 0.8);
        offset.setLength(nextLength);
        camera.position.copy(target).add(offset);
        break;
      }
      case 'zoom-out': {
        const nextLength = Math.min(maxDist, offset.length() * 1.25);
        offset.setLength(nextLength);
        camera.position.copy(target).add(offset);
        break;
      }
      case 'rotate-left': {
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 6);
        camera.position.copy(target).add(offset);
        break;
      }
      case 'rotate-right': {
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 6);
        camera.position.copy(target).add(offset);
        break;
      }
      case 'reset': {
        const [px, py, pz] = defaultFocus.position;
        const [tx, ty, tz] = defaultFocus.target;
        transitionGoalRef.current = {
          position: new THREE.Vector3(px, py, pz),
          target: new THREE.Vector3(tx, ty, tz),
        };
        invalidate();
        return;
      }
    }

    camera.lookAt(controls.target);
    camera.updateProjectionMatrix();
    controls.update();
    invalidate();
  }, [camera, cameraCommand, defaultFocus, invalidate, objectLookupRef]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (autoRotate && controls) {
      controls.update();
      invalidate();
    }

    const goal = transitionGoalRef.current;
    if (!goal || !controls) {
      return;
    }

    const alpha = 1 - Math.exp(-7.5 * Math.min(delta, 0.1));
    camera.position.lerp(goal.position, alpha);
    controls.target.lerp(goal.target, alpha);
    controls.update();

    if (
      camera.position.distanceTo(goal.position) < 0.004 &&
      controls.target.distanceTo(goal.target) < 0.004
    ) {
      camera.position.copy(goal.position);
      controls.target.copy(goal.target);
      controls.update();
      transitionGoalRef.current = null;
    } else {
      invalidate();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      autoRotate={autoRotate}
      autoRotateSpeed={1.1}
      rotateSpeed={0.75}
      zoomSpeed={0.9}
      panSpeed={0.75}
      minDistance={defaultFocus.minDistance ?? 0.35}
      maxDistance={defaultFocus.maxDistance ?? 7.5}
      maxPolarAngle={Math.PI * 0.96}
      onStart={() => {
        isOrbitingRef.current = true;
        transitionGoalRef.current = null;
      }}
      onEnd={() => {
        isOrbitingRef.current = false;
      }}
    />
  );
}

interface StagePointerControllerProps {
  readonly pickablesRef: MutableRefObject<Map<string, PickableEntry>>;
  readonly selectedMeshNameRef: MutableRefObject<string | null>;
  readonly hoveredIdRef: MutableRefObject<string | null>;
  readonly isOrbitingRef: MutableRefObject<boolean>;
  readonly onSelectMesh: (telemetry: SelectedMeshTelemetry) => void;
  readonly onClearSelection: () => void;
  readonly onHoverBadgeChange: (badge: HoverBadgeInfo | null) => void;
}

/**
 * High-performance sorted-AABB front-to-back raycaster for dense medical GLB scenes.
 * - Zero raycasts during camera orbiting/zooming/panning.
 * - Completely skips hidden/isolated meshes.
 * - Throttled hover (~75 ms) with O(1) imperative highlight + demand invalidation.
 * - Exact triangle-level click selection with early front-to-back termination.
 */
function StagePointerController({
  pickablesRef,
  selectedMeshNameRef,
  hoveredIdRef,
  isOrbitingRef,
  onSelectMesh,
  onClearSelection,
  onHoverBadgeChange,
}: StagePointerControllerProps) {
  const { camera, gl, invalidate } = useThree();
  const raycasterRef = useRef(new THREE.Raycaster());
  const pointerNdcRef = useRef(new THREE.Vector2());
  const tmpHitPointRef = useRef(new THREE.Vector3());
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const lastHoverCheckRef = useRef(0);

  const pickAtClientCoords = useCallback(
    (clientX: number, clientY: number): PickableEntry | null => {
      const dom = gl.domElement;
      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return null;
      }

      const ndc = pointerNdcRef.current;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

      const raycaster = raycasterRef.current;
      raycaster.setFromCamera(ndc, camera);
      const ray = raycaster.ray;
      const tmpPoint = tmpHitPointRef.current;

      // Phase 1: Ultra-fast world AABB rejection across visible structures only.
      const candidates: { entry: PickableEntry; boxDistSq: number }[] = [];
      pickablesRef.current.forEach((entry) => {
        if (!entry.owner.visible) {
          return;
        }
        const hit = ray.intersectBox(entry.worldBox, tmpPoint);
        if (hit) {
          candidates.push({
            entry,
            boxDistSq: ray.origin.distanceToSquared(tmpPoint),
          });
        }
      });

      if (candidates.length === 0) {
        return null;
      }

      candidates.sort((a, b) => a.boxDistSq - b.boxDistSq);

      // Phase 2: Exact triangle raycast in front-to-back order.
      // Prefer opaque/internal anatomical structures over translucent surface
      // envelopes (e.g. 22% translucent skin) so users can inspect underlying
      // bones, organs, nerves, and ligaments right through the skin shell.
      let bestInternalEntry: PickableEntry | null = null;
      let bestInternalDistance = Infinity;
      let bestEnvelopeEntry: PickableEntry | null = null;
      let bestEnvelopeDistance = Infinity;
      const hitBuffer: THREE.Intersection[] = [];

      for (let i = 0; i < candidates.length; i += 1) {
        const candidate = candidates[i];
        if (!candidate) continue;

        if (
          bestInternalDistance < Infinity &&
          candidate.boxDistSq > bestInternalDistance * bestInternalDistance
        ) {
          break;
        }

        const isEnvelope = Boolean(candidate.entry.isTranslucentEnvelope?.());
        const meshes = candidate.entry.meshes;
        for (let m = 0; m < meshes.length; m += 1) {
          const mesh = meshes[m];
          if (!mesh || !mesh.visible) continue;
          hitBuffer.length = 0;
          mesh.raycast(raycaster, hitBuffer);
          for (let h = 0; h < hitBuffer.length; h += 1) {
            const intersection = hitBuffer[h];
            if (!intersection) continue;
            if (isEnvelope) {
              if (intersection.distance < bestEnvelopeDistance) {
                bestEnvelopeDistance = intersection.distance;
                bestEnvelopeEntry = candidate.entry;
              }
            } else if (intersection.distance < bestInternalDistance) {
              bestInternalDistance = intersection.distance;
              bestInternalEntry = candidate.entry;
            }
          }
        }
      }

      return bestInternalEntry ?? bestEnvelopeEntry;
    },
    [camera, gl, pickablesRef],
  );

  const setHoveredEntry = useCallback(
    (nextEntry: PickableEntry | null) => {
      const prevId = hoveredIdRef.current;
      const nextId = nextEntry?.id ?? null;
      if (prevId === nextId) {
        return;
      }

      const selectedId = selectedMeshNameRef.current;
      if (prevId) {
        const prevEntry = pickablesRef.current.get(prevId);
        prevEntry?.applyHighlight(prevId === selectedId, false);
      }

      hoveredIdRef.current = nextId;

      if (nextEntry) {
        nextEntry.applyHighlight(nextId === selectedId, true);
        gl.domElement.style.cursor = 'pointer';
        onHoverBadgeChange({
          label: nextEntry.displayLabel,
          systemLabel: nextEntry.systemLabel,
        });
      } else {
        gl.domElement.style.cursor = 'grab';
        onHoverBadgeChange(null);
      }

      invalidate();
    },
    [gl, hoveredIdRef, invalidate, onHoverBadgeChange, pickablesRef, selectedMeshNameRef],
  );

  useEffect(() => {
    const dom = gl.domElement;
    dom.style.cursor = 'grab';

    const handlePointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      pointerDownPosRef.current = { x: event.clientX, y: event.clientY };
    };

    const handlePointerMove = (event: PointerEvent) => {
      // Skip raycasting while orbiting/panning or dragging
      if (isOrbitingRef.current || event.buttons !== 0) {
        if (hoveredIdRef.current !== null) {
          setHoveredEntry(null);
        }
        return;
      }

      const now = performance.now();
      if (now - lastHoverCheckRef.current < HOVER_RAYCAST_INTERVAL_MS) {
        return;
      }
      lastHoverCheckRef.current = now;

      const hit = pickAtClientCoords(event.clientX, event.clientY);
      setHoveredEntry(hit);
    };

    const handlePointerUp = (event: PointerEvent) => {
      if (event.button !== 0 || !pointerDownPosRef.current) {
        pointerDownPosRef.current = null;
        return;
      }

      const dx = event.clientX - pointerDownPosRef.current.x;
      const dy = event.clientY - pointerDownPosRef.current.y;
      pointerDownPosRef.current = null;

      if (Math.hypot(dx, dy) > CLICK_MAX_DRAG_PX) {
        return;
      }

      const hit = pickAtClientCoords(event.clientX, event.clientY);
      if (hit) {
        onSelectMesh(hit.buildTelemetry());
      } else {
        onClearSelection();
      }
    };

    const handlePointerLeave = () => {
      pointerDownPosRef.current = null;
      setHoveredEntry(null);
    };

    dom.addEventListener('pointerdown', handlePointerDown, { passive: true });
    dom.addEventListener('pointermove', handlePointerMove, { passive: true });
    dom.addEventListener('pointerup', handlePointerUp, { passive: true });
    dom.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    return () => {
      dom.style.cursor = 'auto';
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('pointermove', handlePointerMove);
      dom.removeEventListener('pointerup', handlePointerUp);
      dom.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [
    gl,
    hoveredIdRef,
    isOrbitingRef,
    onClearSelection,
    onSelectMesh,
    pickAtClientCoords,
    setHoveredEntry,
  ]);

  return null;
}

interface SkeletalGltfStageProps {
  readonly sourceUrl: string;
  readonly coordinateFrame: CoordinateFrameId;
  readonly defaultSystemId: AnatomicalSystemId | null;
  readonly layers: readonly AnatomicalLayer[];
  readonly wireframeMode: boolean;
  readonly selectedMeshName: string | null;
  readonly hoveredIdRef: MutableRefObject<string | null>;
  readonly isolatedMeshName: string | null;
  readonly hiddenMeshNames: readonly string[];
  readonly objectLookupRef: MutableRefObject<Map<string, THREE.Object3D>>;
  readonly pickablesRef: MutableRefObject<Map<string, PickableEntry>>;
  readonly onModelLoaded: (meshCount: number) => void;
}

function SkeletalGltfStage({
  sourceUrl,
  coordinateFrame,
  defaultSystemId,
  layers,
  wireframeMode,
  selectedMeshName,
  hoveredIdRef,
  isolatedMeshName,
  hiddenMeshNames,
  objectLookupRef,
  pickablesRef,
  onModelLoaded,
}: SkeletalGltfStageProps) {
  const gltf = useGLTF(sourceUrl, DRACO_DECODER_PATH, USE_MESHOPT_DECODER);
  const { invalidate } = useThree();
  const prevSelectedRef = useRef<string | null>(null);

  const { normalizedScene, meshCount, clonedMaterials, localMap, localPickables } =
    useMemo(() => {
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
        lookup.set(identity.meshNodeName, node);
        meshIdentities.push({ mesh: node, identity });

        const cloneMat = (mat: THREE.Material) => {
          const isUnnamedUntexturedDefault =
            !mat.name &&
            !('map' in mat && Boolean((mat as THREE.MeshStandardMaterial).map));

          const cloned = isUnnamedUntexturedDefault
            ? new THREE.MeshStandardMaterial({
                name: 'Clinical Bone Ivory',
                color: CLINICAL_BONE_IVORY.clone(),
                roughness: 0.68,
                metalness: 0.02,
              })
            : mat.clone();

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
        } else {
          const ivory = new THREE.MeshStandardMaterial({
            name: 'Clinical Bone Ivory',
            color: CLINICAL_BONE_IVORY.clone(),
            roughness: 0.68,
            metalness: 0.02,
          });
          ivory.userData.__valBaseColor = ivory.color.clone();
          materials.push(ivory);
          node.material = ivory;
        }
      });

      applyCoordinateFrameTransform(clone, coordinateFrame);

      for (const { mesh, identity } of meshIdentities) {
        const worldBox = new THREE.Box3().setFromObject(mesh);
        const size = new THREE.Vector3();
        worldBox.getSize(size);
        const positionAttr = mesh.geometry.getAttribute('position');
        const primaryMaterial = Array.isArray(mesh.material)
          ? mesh.material[0]
          : mesh.material;
        const resolved = resolveSkeletalStructure(identity.meshNodeName, 'en');
        const singleMeshList = [mesh] as const;

        pickables.set(identity.meshNodeName, {
          id: identity.meshNodeName,
          displayLabel: resolved.officialNameWithSide,
          systemLabel: 'Bone',
          owner: mesh,
          meshes: singleMeshList,
          worldBox,
          applyHighlight: (sel, hov) =>
            applyHighlightToMeshes(singleMeshList, sel, hov, 0.35, 0.65),
          buildTelemetry: () => ({
            meshNodeName: identity.meshNodeName,
            threeObjectName: identity.threeObjectName,
            displayLabel: resolved.officialNameWithSide,
            glbId: identity.glbId ?? resolved.glbId,
            glbSide:
              identity.glbSide ??
              (resolved.laterality === 'left'
                ? 'l'
                : resolved.laterality === 'right'
                  ? 'r'
                  : 'm'),
            glbBody: identity.glbBody,
            materialName: primaryMaterial?.name || null,
            matchedSystemId: 'skeletal',
            matchedLayerId: 'layer-skeletal-complete',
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
        normalizedScene: clone,
        meshCount: meshIdentities.length,
        clonedMaterials: materials,
        localMap: lookup,
        localPickables: pickables,
      };
    }, [coordinateFrame, gltf.scene]);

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
    onModelLoaded(meshCount);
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
      clonedMaterials.forEach((mat) => mat.dispose());
    };
  }, [clonedMaterials]);

  // Visibility, opacity & wireframe effect (runs only when layers/isolation/hide/wireframe change)
  useEffect(() => {
    localPickables.forEach((entry) => {
      const matchedLayer = matchLayerForMesh(
        entry.id,
        layers,
        defaultSystemId,
      );

      if (isolatedMeshName !== null) {
        entry.owner.visible = entry.id === isolatedMeshName;
      } else if (hiddenMeshSet.has(entry.id)) {
        entry.owner.visible = false;
      } else {
        entry.owner.visible = matchedLayer ? matchedLayer.visible : true;
      }

      const opacity = matchedLayer?.opacity ?? 1;
      const nextTransparent = opacity < 1;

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
            std.depthWrite = opacity >= 0.99;
            if (prevTransparent !== nextTransparent) {
              std.needsUpdate = true;
            }
          }
        }
      }
    });
    invalidate();
  }, [
    defaultSystemId,
    hiddenMeshSet,
    invalidate,
    isolatedMeshName,
    layers,
    localPickables,
    wireframeMode,
  ]);

  // O(1) Selection highlight effect (updates ONLY previous & new selected mesh!)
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

  return <primitive object={normalizedScene} />;
}

interface MuscularGltfStageProps {
  readonly sourceUrl: string;
  readonly coordinateFrame: CoordinateFrameId;
  readonly overlayTargetFrame?: CoordinateFrameId | null;
  readonly isCombinedWithSkeleton: boolean;
  readonly layers: readonly AnatomicalLayer[];
  readonly hiddenMuscleGroups: readonly MuscleGroupId[];
  readonly wireframeMode: boolean;
  readonly selectedMeshName: string | null;
  readonly hoveredIdRef: MutableRefObject<string | null>;
  readonly isolatedMeshName: string | null;
  readonly hiddenMeshNames: readonly string[];
  readonly objectLookupRef: MutableRefObject<Map<string, THREE.Object3D>>;
  readonly pickablesRef: MutableRefObject<Map<string, PickableEntry>>;
  readonly onModelLoaded: (meshCount: number) => void;
}

function MuscularGltfStage({
  sourceUrl,
  coordinateFrame,
  overlayTargetFrame = null,
  isCombinedWithSkeleton,
  layers,
  hiddenMuscleGroups,
  wireframeMode,
  selectedMeshName,
  hoveredIdRef,
  isolatedMeshName,
  hiddenMeshNames,
  objectLookupRef,
  pickablesRef,
  onModelLoaded,
}: MuscularGltfStageProps) {
  const gltf = useGLTF(sourceUrl, DRACO_DECODER_PATH, USE_MESHOPT_DECODER);
  const { invalidate } = useThree();
  const prevSelectedRef = useRef<string | null>(null);

  const {
    normalizedScene,
    selectableCount,
    clonedMaterials,
    localMap,
    localPickables,
    topNodeMeshes,
  } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    const materials: THREE.Material[] = [];
    const lookup = new Map<string, THREE.Object3D>();
    const pickables = new Map<string, PickableEntry>();
    const nodeMeshMap = new Map<string, THREE.Mesh[]>();
    let count = 0;

    clone.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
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

    applyCoordinateFrameTransform(clone, coordinateFrame, {
      overlayTargetFrame: isCombinedWithSkeleton ? overlayTargetFrame : null,
    });

    for (const topNode of clone.children) {
      if (!topNode.name) continue;
      lookup.set(topNode.name, topNode);

      const childMeshes: THREE.Mesh[] = [];
      let totalVertices = 0;
      let firstMatName: string | null = null;

      topNode.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          childMeshes.push(child);
          const attr = child.geometry.getAttribute('position');
          if (attr) totalVertices += attr.count;
          if (!firstMatName) {
            const mat = Array.isArray(child.material)
              ? child.material[0]
              : child.material;
            firstMatName = mat?.name || null;
          }
        }
      });

      nodeMeshMap.set(topNode.name, childMeshes);

      if (isMuscularContextMesh(topNode.name)) {
        continue;
      }

      count += 1;
      const worldBox = new THREE.Box3().setFromObject(topNode);
      const size = new THREE.Vector3();
      worldBox.getSize(size);
      const resolved = resolveMuscularStructure(topNode.name, 'en');
      const sideCode =
        resolved?.laterality === 'left'
          ? 'l'
          : resolved?.laterality === 'right'
            ? 'r'
            : 'm';

      pickables.set(topNode.name, {
        id: topNode.name,
        displayLabel: resolved?.officialNameWithSide ?? topNode.name,
        systemLabel: 'Muscle',
        owner: topNode,
        meshes: childMeshes,
        worldBox,
        applyHighlight: (sel, hov) =>
          applyHighlightToMeshes(childMeshes, sel, hov, 0.4, 0.6),
        buildTelemetry: () => ({
          meshNodeName: topNode.name,
          threeObjectName: topNode.name,
          displayLabel: resolved?.officialNameWithSide ?? topNode.name,
          glbId: resolved?.regionKey ?? topNode.name,
          glbSide: sideCode,
          materialName: firstMatName,
          matchedSystemId: 'muscular',
          matchedLayerId:
            resolved?.layerDepth === 'deep'
              ? 'layer-muscular-deep'
              : resolved?.layerDepth === 'tendon'
                ? 'layer-muscular-tendons'
                : 'layer-muscular-superficial',
          vertexCount: totalVertices,
          dimensionsMeters: [
            Number(size.x.toFixed(3)),
            Number(size.y.toFixed(3)),
            Number(size.z.toFixed(3)),
          ],
        }),
      });
    }

    return {
      normalizedScene: clone,
      selectableCount: count,
      clonedMaterials: materials,
      localMap: lookup,
      localPickables: pickables,
      topNodeMeshes: nodeMeshMap,
    };
  }, [coordinateFrame, gltf.scene, isCombinedWithSkeleton, overlayTargetFrame]);

  const hiddenMeshSet = useMemo(
    () => new Set(hiddenMeshNames),
    [hiddenMeshNames],
  );
  const hiddenGroupSet = useMemo(
    () => new Set(hiddenMuscleGroups),
    [hiddenMuscleGroups],
  );

  useEffect(() => {
    localMap.forEach((obj, key) => {
      objectLookupRef.current.set(key, obj);
    });
    localPickables.forEach((entry, key) => {
      pickablesRef.current.set(key, entry);
    });
    onModelLoaded(selectableCount);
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
    selectableCount,
  ]);

  useEffect(() => {
    return () => {
      clonedMaterials.forEach((mat) => mat.dispose());
    };
  }, [clonedMaterials]);

  // Layer visibility, muscle groups, opacity & wireframe effect
  useEffect(() => {
    const superficialLayer = layers.find(
      (l) => l.id === 'layer-muscular-superficial',
    );
    const deepLayer = layers.find((l) => l.id === 'layer-muscular-deep');
    const tendonLayer = layers.find((l) => l.id === 'layer-muscular-tendons');

    for (const topNode of normalizedScene.children) {
      const ownerName = topNode.name;
      const isContext = isMuscularContextMesh(ownerName);
      const mapping = MUSCULAR_MESH_BY_NODE[ownerName];

      let targetLayer: AnatomicalLayer | undefined;
      if (isContext) {
        targetLayer = tendonLayer;
      } else if (mapping?.layerDepth === 'deep') {
        targetLayer = deepLayer;
      } else if (mapping?.layerDepth === 'tendon') {
        targetLayer = tendonLayer;
      } else {
        targetLayer = superficialLayer;
      }

      const isRedundantBoneContext =
        isCombinedWithSkeleton &&
        (ownerName === 'context-atlas-c1' ||
          ownerName === 'context-body-of-sternum');

      let visible = true;
      if (isRedundantBoneContext) {
        visible = false;
      } else if (isolatedMeshName !== null) {
        visible = ownerName === isolatedMeshName;
      } else if (hiddenMeshSet.has(ownerName)) {
        visible = false;
      } else if (mapping && hiddenGroupSet.has(mapping.muscleGroup)) {
        visible = false;
      } else if (targetLayer) {
        visible = targetLayer.visible;
      }

      topNode.visible = visible;

      const opacity = targetLayer?.opacity ?? 1;
      const nextTransparent = opacity < 1;
      const meshes = topNodeMeshes.get(ownerName) ?? [];

      for (const child of meshes) {
        const materials = Array.isArray(child.material)
          ? child.material
          : [child.material];
        for (const material of materials) {
          if ('wireframe' in material) {
            (material as THREE.MeshStandardMaterial).wireframe = wireframeMode;
          }
          if ('opacity' in material) {
            const std = material as THREE.MeshStandardMaterial;
            const prevTransparent = std.transparent;
            std.transparent = nextTransparent;
            std.opacity = opacity;
            std.depthWrite = opacity >= 0.99;
            if (prevTransparent !== nextTransparent) {
              std.needsUpdate = true;
            }
          }
        }
      }
    }
    invalidate();
  }, [
    hiddenGroupSet,
    hiddenMeshSet,
    invalidate,
    isCombinedWithSkeleton,
    isolatedMeshName,
    layers,
    normalizedScene,
    topNodeMeshes,
    wireframeMode,
  ]);

  // O(1) Selection highlight effect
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

  return <primitive object={normalizedScene} />;
}

export interface ExtraSystemLayerMount {
  readonly id: string;
  readonly config: AnatomicalAssetConfig;
  readonly sourceUrlOverride?: string;
  readonly opacity: number;
  readonly releaseOnUnmount?: boolean;
}

export interface AnatomyViewerProps {
  readonly modelSource: ActiveAnatomyModelSource;
  readonly skeletalUrl: string | null;
  readonly muscularUrl: string | null;
  readonly skeletalCoordinateFrame?: CoordinateFrameId;
  readonly muscularCoordinateFrame?: CoordinateFrameId;
  readonly extraSystemConfigs?: readonly AnatomicalAssetConfig[];
  readonly extraSystemMounts?: readonly ExtraSystemLayerMount[];
  readonly duCategoryState?: DuCategoryDisplayState;
  readonly duLateralityFilter?: 'all' | 'left' | 'right';
  readonly duDepthFilter?: 'all' | 'superficial' | 'deep';
  readonly shouldRenderSkeletal: boolean;
  readonly shouldRenderMuscular: boolean;
  readonly localUploadUrl: string | null;
  readonly activeSystemLabel: string | null;
  readonly isActiveSystemAvailable: boolean;
  readonly isModelLoading: boolean;
  readonly pendingRepresentationNotice?: {
    readonly title: string;
    readonly reason: string;
    readonly candidateNote?: string;
    readonly onSwitchToMale: () => void;
  } | null;
  readonly defaultFocus: CameraFocusTarget;
  readonly layers: readonly AnatomicalLayer[];
  readonly hiddenMuscleGroups: readonly MuscleGroupId[];
  readonly cameraPreset: CameraViewPreset;
  readonly presetVersion: number;
  readonly cameraCommand: CameraActionCommand | null;
  readonly autoRotate: boolean;
  readonly showReferenceGrid: boolean;
  readonly showAnatomicalAxes: boolean;
  readonly wireframeMode: boolean;
  readonly selectedMeshName: string | null;
  readonly isolatedMeshName: string | null;
  readonly hiddenMeshNames: readonly string[];
  readonly onSelectMesh: (telemetry: SelectedMeshTelemetry) => void;
  readonly onClearSelection: () => void;
  readonly onSkeletalLoaded: (meshCount: number) => void;
  readonly onMuscularLoaded: (meshCount: number) => void;
  readonly onExtraSystemLoaded?: (assetId: string, meshCount: number) => void;
  readonly onModelError?: (error: Error) => void;
  readonly onRequestLocalUpload: () => void;
  readonly onShowSkeletalSystem: () => void;
  readonly onRestoreAllMeshes: () => void;
}

export const AnatomyViewer = memo(function AnatomyViewer({
  modelSource,
  skeletalUrl,
  muscularUrl,
  skeletalCoordinateFrame = 'marrow-male-standing-v1',
  muscularCoordinateFrame = 'legacy-anatomy-atlas-male-v1',
  extraSystemConfigs,
  extraSystemMounts,
  duCategoryState = DEFAULT_DU_CATEGORY_STATE,
  duLateralityFilter = 'all',
  duDepthFilter = 'all',
  shouldRenderSkeletal,
  shouldRenderMuscular,
  localUploadUrl,
  activeSystemLabel,
  isActiveSystemAvailable,
  isModelLoading,
  pendingRepresentationNotice,
  defaultFocus,
  layers,
  hiddenMuscleGroups,
  cameraPreset,
  presetVersion,
  cameraCommand,
  autoRotate,
  showReferenceGrid,
  showAnatomicalAxes,
  wireframeMode,
  selectedMeshName,
  isolatedMeshName,
  hiddenMeshNames,
  onSelectMesh,
  onClearSelection,
  onSkeletalLoaded,
  onMuscularLoaded,
  onExtraSystemLoaded,
  onModelError,
  onRequestLocalUpload,
  onShowSkeletalSystem,
  onRestoreAllMeshes,
}: AnatomyViewerProps) {
  const objectLookupRef = useRef<Map<string, THREE.Object3D>>(new Map());
  const pickablesRef = useRef<Map<string, PickableEntry>>(new Map());
  const hoveredIdRef = useRef<string | null>(null);
  const isOrbitingRef = useRef<boolean>(false);
  const selectedMeshNameRef = useRef<string | null>(selectedMeshName);
  selectedMeshNameRef.current = selectedMeshName;

  // Isolated lightweight hover badge state (never triggers parent/controls re-renders)
  const [hoverBadge, setHoverBadge] = useState<HoverBadgeInfo | null>(null);

  const canCombineSkeletalAndMuscular =
    shouldRenderSkeletal &&
    shouldRenderMuscular &&
    Boolean(skeletalUrl) &&
    Boolean(muscularUrl) &&
    canOverlayCoordinateFrames(skeletalCoordinateFrame, muscularCoordinateFrame);

  // If both skeletal and muscular are requested for incompatible coordinate frames,
  // prevent an invalid cross-frame overlay by mounting only the compatible primary stage.
  const safeRenderSkeletal =
    shouldRenderSkeletal &&
    Boolean(skeletalUrl) &&
    (!shouldRenderMuscular || !muscularUrl || canCombineSkeletalAndMuscular);
  const safeRenderMuscular = shouldRenderMuscular && Boolean(muscularUrl);

  const primaryStageFrame: CoordinateFrameId | null = safeRenderSkeletal
    ? skeletalCoordinateFrame
    : safeRenderMuscular
      ? muscularCoordinateFrame
      : null;

  const compatibleExtraSystemMounts = useMemo(() => {
    const normalized: ExtraSystemLayerMount[] = [];
    if (extraSystemMounts && extraSystemMounts.length > 0) {
      normalized.push(...extraSystemMounts);
    }
    if (extraSystemConfigs && extraSystemConfigs.length > 0) {
      for (const cfg of extraSystemConfigs) {
        normalized.push({
          id: cfg.id,
          config: cfg,
          opacity: cfg.systemId === 'integumentary' ? 0.22 : 1,
          releaseOnUnmount: true,
        });
      }
    }
    return normalized.filter((mount) => {
      const effectiveUrl = mount.sourceUrlOverride ?? mount.config.assetPath;
      if (!effectiveUrl) return false;
      if (!primaryStageFrame) return true;
      const cfgFrame = resolveAssetCoordinateFrame(
        mount.config,
        'standalone-normalized-175',
      );
      return canOverlayCoordinateFrames(cfgFrame, primaryStageFrame);
    });
  }, [extraSystemConfigs, extraSystemMounts, primaryStageFrame]);

  // Clear stale hover badge whenever mounted stages, URLs, selection, or isolation change
  useEffect(() => {
    setHoverBadge(null);
    hoveredIdRef.current = null;
  }, [
    compatibleExtraSystemMounts,
    isolatedMeshName,
    modelSource.url,
    muscularUrl,
    selectedMeshName,
    skeletalUrl,
  ]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#101C2C]">
      <ErrorBoundary
        title="3D WebGL stage unavailable"
        description="Unable to initialize the WebGL rendering context or parse the provided 3D file."
        onError={onModelError}
      >
        <Canvas
          frameloop="demand"
          dpr={[1, 1.5]}
          camera={{
            position: [...defaultFocus.position],
            fov: 40,
            near: 0.05,
            far: 100,
          }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          className="h-full w-full"
        >
          <color attach="background" args={['#101C2C']} />
          <fog attach="fog" args={['#101C2C', 7, 18]} />

          {/* Calibrated three-point clinical lighting for bone & PBR fibre muscle materials */}
          <ambientLight intensity={0.44} />
          <hemisphereLight args={['#F3F7FF', '#142338', 0.7]} />
          <directionalLight
            position={[3.5, 5.5, 4.5]}
            intensity={1.38}
            color="#FFFDF8"
          />
          <directionalLight
            position={[-4.0, 2.5, 2.0]}
            intensity={0.58}
            color="#C7DCFF"
          />
          <directionalLight
            position={[0, 3.5, -4.5]}
            intensity={0.75}
            color="#93C5FD"
          />

          {showReferenceGrid ? (
            <Grid
              position={[0, 0, 0]}
              args={[8, 8]}
              cellSize={0.25}
              cellThickness={0.5}
              cellColor="#1E324B"
              sectionSize={1}
              sectionThickness={1}
              sectionColor="#2E4C73"
              fadeDistance={10}
              fadeStrength={1.3}
              infiniteGrid
            />
          ) : null}

          {showAnatomicalAxes ? (
            <axesHelper args={[0.8]} position={[0, 0.01, 0]} />
          ) : null}

          {/* User-uploaded local GLB/glTF inspection override */}
          {localUploadUrl ? (
            <Suspense fallback={null}>
              <SkeletalGltfStage
                key={localUploadUrl}
                sourceUrl={localUploadUrl}
                coordinateFrame="standalone-normalized-175"
                defaultSystemId={null}
                layers={layers}
                wireframeMode={wireframeMode}
                selectedMeshName={selectedMeshName}
                hoveredIdRef={hoveredIdRef}
                isolatedMeshName={isolatedMeshName}
                hiddenMeshNames={hiddenMeshNames}
                objectLookupRef={objectLookupRef}
                pickablesRef={pickablesRef}
                onModelLoaded={onSkeletalLoaded}
              />
            </Suspense>
          ) : (
            <>
              {safeRenderSkeletal && skeletalUrl ? (
                <Suspense fallback={null}>
                  <SkeletalGltfStage
                    key={skeletalUrl}
                    sourceUrl={skeletalUrl}
                    coordinateFrame={skeletalCoordinateFrame}
                    defaultSystemId="skeletal"
                    layers={layers}
                    wireframeMode={wireframeMode}
                    selectedMeshName={selectedMeshName}
                    hoveredIdRef={hoveredIdRef}
                    isolatedMeshName={isolatedMeshName}
                    hiddenMeshNames={hiddenMeshNames}
                    objectLookupRef={objectLookupRef}
                    pickablesRef={pickablesRef}
                    onModelLoaded={onSkeletalLoaded}
                  />
                </Suspense>
              ) : null}

              {safeRenderMuscular && muscularUrl ? (
                <Suspense fallback={null}>
                  {muscularCoordinateFrame === 'du-vhf-lower-extremity-v1' ? (
                    <DuFemaleMuscularStage
                      key={muscularUrl}
                      sourceUrl={muscularUrl}
                      categoryState={duCategoryState}
                      lateralityFilter={duLateralityFilter}
                      depthFilter={duDepthFilter}
                      wireframeMode={wireframeMode}
                      selectedMeshName={selectedMeshName}
                      hoveredIdRef={hoveredIdRef}
                      isolatedMeshName={isolatedMeshName}
                      hiddenMeshNames={hiddenMeshNames}
                      objectLookupRef={objectLookupRef}
                      pickablesRef={pickablesRef}
                      onModelLoaded={onMuscularLoaded}
                    />
                  ) : (
                    <MuscularGltfStage
                      key={muscularUrl}
                      sourceUrl={muscularUrl}
                      coordinateFrame={muscularCoordinateFrame}
                      overlayTargetFrame={
                        canCombineSkeletalAndMuscular
                          ? skeletalCoordinateFrame
                          : null
                      }
                      isCombinedWithSkeleton={canCombineSkeletalAndMuscular}
                      layers={layers}
                      hiddenMuscleGroups={hiddenMuscleGroups}
                      wireframeMode={wireframeMode}
                      selectedMeshName={selectedMeshName}
                      hoveredIdRef={hoveredIdRef}
                      isolatedMeshName={isolatedMeshName}
                      hiddenMeshNames={hiddenMeshNames}
                      objectLookupRef={objectLookupRef}
                      pickablesRef={pickablesRef}
                      onModelLoaded={onMuscularLoaded}
                    />
                  )}
                </Suspense>
              ) : null}

              {compatibleExtraSystemMounts.map((mount) => (
                <Suspense key={mount.id} fallback={null}>
                  <MarrowSystemLayerStage
                    config={mount.config}
                    sourceUrlOverride={mount.sourceUrlOverride}
                    overlayTargetFrame={primaryStageFrame}
                    layerOpacityOverride={mount.opacity}
                    releaseOnUnmount={mount.releaseOnUnmount ?? true}
                    layers={layers}
                    wireframeMode={wireframeMode}
                    selectedMeshName={selectedMeshName}
                    hoveredIdRef={hoveredIdRef}
                    isolatedMeshName={isolatedMeshName}
                    hiddenMeshNames={hiddenMeshNames}
                    objectLookupRef={objectLookupRef}
                    pickablesRef={pickablesRef}
                    onModelLoaded={
                      onExtraSystemLoaded
                        ? (count) => onExtraSystemLoaded(mount.id, count)
                        : undefined
                    }
                  />
                </Suspense>
              ))}
            </>
          )}

          <StagePointerController
            pickablesRef={pickablesRef}
            selectedMeshNameRef={selectedMeshNameRef}
            hoveredIdRef={hoveredIdRef}
            isOrbitingRef={isOrbitingRef}
            onSelectMesh={onSelectMesh}
            onClearSelection={onClearSelection}
            onHoverBadgeChange={setHoverBadge}
          />

          <InteractiveCameraRig
            preset={cameraPreset}
            presetVersion={presetVersion}
            cameraCommand={cameraCommand}
            defaultFocus={defaultFocus}
            autoRotate={autoRotate}
            objectLookupRef={objectLookupRef}
            isOrbitingRef={isOrbitingRef}
          />
        </Canvas>
      </ErrorBoundary>

      {/* Lightweight Canvas Hover Readout (isolated state, zero page re-renders) */}
      {hoverBadge && modelSource.url && !isModelLoading ? (
        <div className="pointer-events-none absolute top-14 inset-x-0 z-10 flex justify-center px-4">
          <div className="flex items-center gap-2 rounded-full border border-[#BAC7DF]/25 bg-[#253142]/92 px-3.5 py-1 text-[12px] text-[#EBF1FF] shadow-[0_10px_28px_rgba(8,14,26,0.4)] backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#2563EB] ring-4 ring-[#2563EB]/30" />
            <span className="max-w-[16rem] truncate font-semibold">
              {hoverBadge.label}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#BAC7DF]">
              {hoverBadge.systemLabel}
            </span>
          </div>
        </div>
      ) : null}

      {/* Active isolation / hidden status pill */}
      {(isolatedMeshName ||
        hiddenMeshNames.length > 0 ||
        hiddenMuscleGroups.length > 0) &&
      modelSource.url &&
      !isModelLoading ? (
        <div className="pointer-events-none absolute top-24 inset-x-0 z-10 flex justify-center px-4">
          <div className="pointer-events-auto flex items-center gap-2.5 rounded-full border border-[#BAC7DF]/25 bg-[#253142]/92 px-3.5 py-1.5 text-[12px] text-[#EBF1FF] shadow-[0_10px_28px_rgba(8,14,26,0.4)] backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
            <span className="font-medium">
              {isolatedMeshName
                ? 'Isolated structure active'
                : hiddenMeshNames.length > 0
                  ? `${hiddenMeshNames.length} structure${hiddenMeshNames.length === 1 ? '' : 's'} hidden`
                  : `${hiddenMuscleGroups.length} muscle group${hiddenMuscleGroups.length === 1 ? '' : 's'} hidden`}
            </span>
            <button
              type="button"
              onClick={onRestoreAllMeshes}
              className="rounded-full bg-[#2563EB] px-2.5 py-0.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#1D4ED8]"
            >
              Restore All
            </button>
          </div>
        </div>
      ) : null}

      {/* Decoding / loading indicator */}
      {modelSource.url && isModelLoading ? (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute inset-0 flex items-center justify-center p-6"
        >
          <div className="flex items-center gap-3 rounded-full border border-[#BAC7DF]/25 bg-[#253142]/92 px-4 py-2.5 text-xs font-medium text-[#EBF1FF] shadow-[0_14px_34px_rgba(8,14,26,0.45)] backdrop-blur-md">
            <div className="h-4 w-4 animate-spin rounded-full border-2 border-[#BAC7DF]/30 border-t-[#2563EB]" />
            <span>Loading {modelSource.fileName ?? '3D anatomy model'}…</span>
          </div>
        </div>
      ) : null}

      {/* Honest banner if user selects a system not yet integrated */}
      {modelSource.url && !isModelLoading && !isActiveSystemAvailable ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="pointer-events-auto max-w-sm rounded-2xl border border-white/12 bg-[#101820]/88 p-5 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-md">
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-[#93C5FD]">
              <Layers className="h-4 w-4" aria-hidden="true" />
            </div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#93C5FD]">
              Asset Pending
            </p>
            <h2 className="mt-1 font-display text-base font-semibold text-white">
              {activeSystemLabel ?? 'Selected System'} Not Yet Integrated
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-white/65">
              Verified 3D models are currently live for the Skeletal (Male 108 /
              Female 39 meshes) and Muscular (Male 126 meshes) systems.
            </p>
            <button
              type="button"
              onClick={onShowSkeletalSystem}
              className="mt-4 inline-flex items-center rounded-full bg-white px-4 py-2 text-xs font-medium text-[#101820] transition-colors hover:bg-[#EAF2FF]"
            >
              Return to Skeletal System
            </button>
          </div>
        </div>
      ) : null}

      {/* Standby overlay if no model URL is configured (e.g., pending Female Muscular) */}
      {!modelSource.url ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
          <div className="pointer-events-auto max-w-md rounded-2xl border border-white/12 bg-[#101820]/88 p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] backdrop-blur-md">
            <div
              className={`mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-xl border ${
                pendingRepresentationNotice
                  ? 'border-amber-400/35 bg-amber-500/15 text-amber-200'
                  : 'border-[#2563EB]/40 bg-[#2563EB]/15 text-[#93C5FD]'
              }`}
            >
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <p
              className={`font-mono text-[10.5px] uppercase tracking-[0.18em] ${
                pendingRepresentationNotice ? 'text-amber-200' : 'text-[#93C5FD]'
              }`}
            >
              {pendingRepresentationNotice
                ? 'Female Asset Pending'
                : 'Interactive 3D Stage Ready'}
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold text-white">
              {pendingRepresentationNotice?.title ??
                'No 3D Anatomy Model Attached'}
            </h2>
            {pendingRepresentationNotice ? (
              <>
                <p className="mt-2 text-xs leading-relaxed text-white/70">
                  {pendingRepresentationNotice.reason}
                </p>
                {pendingRepresentationNotice.candidateNote ? (
                  <p className="mt-2.5 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2 text-[11px] text-white/60">
                    {pendingRepresentationNotice.candidateNote}
                  </p>
                ) : null}
              </>
            ) : null}
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={onRequestLocalUpload}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-medium text-[#101820] transition-colors duration-200 hover:bg-[#EAF2FF]"
              >
                <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {pendingRepresentationNotice
                    ? 'Load Local Female GLB'
                    : 'Load Local GLB / glTF Model'}
                </span>
              </button>
              {pendingRepresentationNotice ? (
                <button
                  type="button"
                  onClick={pendingRepresentationNotice.onSwitchToMale}
                  className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-white/14"
                >
                  Switch to Male Anatomy
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
});
