import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AnatomyBounds, AnatomyStructure, Gender, SYSTEM_CONFIGS, SYSTEM_MAP, SystemKey } from '../types/anatomy';
import { MuscleSubcategory } from '../utils/muscleCategories';
import { createHoverStore, HoverStore } from '../utils/hoverStore';
import { LayerModel } from './LayerModel';
import { AnatomyCalloutLayer, ProjectedCalloutPoint } from './AnatomyCalloutLayer';
import {
  type ClippingState,
  INITIAL_CLIPPING_STATE,
  updateClippingPlaneInPlace,
} from '../utils/anatomyClipping';

interface AnatomyCanvasProps {
  gender: Gender;
  layerVisibility: Record<SystemKey, boolean>;
  layerOpacity: Record<SystemKey, number>;
  muscleSubcategoryVisibility: Record<MuscleSubcategory, boolean>;
  selectedId: string | null;
  selectedSystem: SystemKey | null;
  selectedAnchorWorld: [number, number, number] | null;
  calloutDisplayName: string;
  showCallout: boolean;
  hideNamesForExam?: boolean;
  clippingState?: ClippingState;
  dimSurrounding?: boolean;
  relatedHighlightIds?: Set<string>;
  hiddenIds: Set<string>;
  isolatedId: string | null;
  structures: Record<string, AnatomyStructure>;
  bounds: AnatomyBounds | null;
  cameraFocusTarget: {
    target: [number, number, number];
    distance?: number;
    direction?: [number, number, number];
    nonce: number;
  } | null;
  onSelect: (id: string, system: SystemKey, worldPoint?: [number, number, number]) => void;
  onBackgroundClick: () => void;
  onLayerLoadError?: (gender: Gender, system: SystemKey, label: string) => void;
}

class LayerErrorBoundary extends React.Component<
  {
    gender: Gender;
    system: SystemKey;
    label: string;
    onError?: (gender: Gender, system: SystemKey, label: string) => void;
    children: React.ReactNode;
  },
  { hasError: boolean }
> {
  constructor(props: {
    gender: Gender;
    system: SystemKey;
    label: string;
    onError?: (gender: Gender, system: SystemKey, label: string) => void;
    children: React.ReactNode;
  }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    this.props.onError?.(this.props.gender, this.props.system, this.props.label);
  }
  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

const CameraRig: React.FC<{
  bounds: AnatomyBounds | null;
  focusTarget: {
    target: [number, number, number];
    distance?: number;
    direction?: [number, number, number];
    nonce: number;
  } | null;
  isOrbitingRef: React.MutableRefObject<boolean>;
  hoverStore: HoverStore;
  onCameraMoved: () => void;
}> = ({ bounds, focusTarget, isOrbitingRef, hoverStore, onCameraMoved }) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate, setEvents } = useThree();
  const initializedRef = useRef(false);
  const desiredTarget = useRef<THREE.Vector3 | null>(null);
  const desiredPos = useRef<THREE.Vector3 | null>(null);

  // Set initial framing once bounds load
  useEffect(() => {
    if (!bounds || initializedRef.current) return;
    initializedRef.current = true;
    const [cx, cy, cz] = bounds.center;
    const height = Math.max(bounds.size[1], 1.2);
    const dist = height * 1.62;
    camera.position.set(cx, cy + height * 0.02, cz + dist);
    camera.lookAt(cx, cy, cz);
    if (controlsRef.current) {
      controlsRef.current.target.set(cx, cy, cz);
      controlsRef.current.update();
    }
    invalidate();
    onCameraMoved();
  }, [bounds, camera, invalidate, onCameraMoved]);

  // Smoothly animate camera when focusing on a selected structure, applying a view preset, or resetting view
  useEffect(() => {
    if (!focusTarget) return;
    const [tx, ty, tz] = focusTarget.target;
    const nextTarget = new THREE.Vector3(tx, ty, tz);
    const currentDir = focusTarget.direction
      ? new THREE.Vector3(
          focusTarget.direction[0],
          focusTarget.direction[1],
          focusTarget.direction[2]
        ).normalize()
      : new THREE.Vector3()
          .subVectors(camera.position, controlsRef.current ? controlsRef.current.target : nextTarget)
          .normalize();

    if (currentDir.lengthSq() < 0.001) {
      currentDir.set(0, 0, 1);
    }

    const dist = focusTarget.distance ?? (bounds ? Math.max(bounds.size[1] * 0.45, 0.5) : 1.0);
    desiredTarget.current = nextTarget;
    desiredPos.current = nextTarget.clone().add(currentDir.multiplyScalar(dist));
    invalidate();
  }, [focusTarget, bounds, camera, invalidate]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    if (desiredTarget.current && desiredPos.current) {
      const alpha = Math.min(1, delta * 5.5);
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
      camera.position.lerp(desiredPos.current, alpha);
      controlsRef.current.update();
      onCameraMoved();

      if (
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.004 &&
        camera.position.distanceTo(desiredPos.current) < 0.008
      ) {
        desiredTarget.current = null;
        desiredPos.current = null;
      } else {
        invalidate();
      }
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.07}
      rotateSpeed={0.8}
      zoomSpeed={0.9}
      panSpeed={0.8}
      minDistance={0.12}
      maxDistance={8}
      onChange={() => {
        invalidate();
        onCameraMoved();
      }}
      onStart={() => {
        isOrbitingRef.current = true;
        setEvents({ enabled: false });
        hoverStore.set(null);
        document.body.style.cursor = 'grabbing';
        desiredTarget.current = null;
        desiredPos.current = null;
        invalidate();
      }}
      onEnd={() => {
        isOrbitingRef.current = false;
        setEvents({ enabled: true });
        document.body.style.cursor = 'auto';
        invalidate();
      }}
    />
  );
};

const LayerLoaderFallback: React.FC<{ label: string }> = ({ label }) => (
  <Html center>
    <div className="flex items-center gap-2.5 rounded-full border border-cyan-500/30 bg-slate-900/90 px-4 py-2 text-xs font-medium text-cyan-200 shadow-lg backdrop-blur-md">
      <span className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-cyan-400 border-t-transparent" />
      <span>Loading {label}…</span>
    </div>
  </Html>
);

const HoverHud: React.FC<{
  hoverStore: HoverStore;
  structures: Record<string, AnatomyStructure>;
}> = React.memo(({ hoverStore, structures }) => {
  const [hoveredId, setHoveredId] = useState<string | null>(() => hoverStore.get());

  useEffect(() => hoverStore.subscribe(setHoveredId), [hoverStore]);

  if (!hoveredId) return null;
  const hoveredStructure = structures[hoveredId] ?? null;
  const hoveredSys = hoveredStructure ? SYSTEM_MAP[hoveredStructure.system] : null;

  return (
    <div className="pointer-events-none absolute bottom-5 left-1/2 z-20 -translate-x-1/2">
      <div className="flex items-center gap-2.5 rounded-full border border-slate-700/80 bg-slate-900/90 px-4 py-1.5 shadow-xl backdrop-blur-md">
        <span
          className="h-2.5 w-2.5 rounded-full"
          style={{ backgroundColor: hoveredSys?.color ?? '#22d3ee' }}
        />
        <span className="text-sm font-medium text-slate-100">
          {hoveredStructure ? hoveredStructure.name : hoveredId}
        </span>
        {hoveredSys && (
          <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] font-medium text-slate-400">
            {hoveredSys.shortLabel}
          </span>
        )}
      </div>
    </div>
  );
});

HoverHud.displayName = 'HoverHud';

/**
 * Demand-driven 3D-to-2D screen projection for the single selected anatomical callout.
 * Recomputes ONLY when selectedId, anchor, viewport size, or camera movement occurs
 * (never triggers continuous useFrame rendering).
 */
const CalloutProjector: React.FC<{
  selectedId: string | null;
  selectedAnchorWorld: [number, number, number] | null;
  structures: Record<string, AnatomyStructure>;
  showCallout: boolean;
  cameraRevision: number;
  onProjected: (pt: ProjectedCalloutPoint | null) => void;
}> = ({ selectedId, selectedAnchorWorld, structures, showCallout, cameraRevision, onProjected }) => {
  const { camera, scene, size } = useThree();
  const vecRef = useRef(new THREE.Vector3());
  const boxRef = useRef(new THREE.Box3());
  const tmpBoxRef = useRef(new THREE.Box3());
  const lastRef = useRef<ProjectedCalloutPoint | null>(null);

  useEffect(() => {
    if (!selectedId || !showCallout) {
      if (lastRef.current !== null) {
        lastRef.current = null;
        onProjected(null);
      }
      return;
    }

    const anchor = vecRef.current;
    if (selectedAnchorWorld) {
      anchor.set(selectedAnchorWorld[0], selectedAnchorWorld[1], selectedAnchorWorld[2]);
    } else {
      // Resolve live world-space bounding center of the selected 3D mesh(es)
      const combined = boxRef.current;
      combined.makeEmpty();
      let foundMesh = false;
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh && obj.visible && obj.userData?.structureId === selectedId) {
          tmpBoxRef.current.setFromObject(obj);
          if (!tmpBoxRef.current.isEmpty()) {
            combined.union(tmpBoxRef.current);
            foundMesh = true;
          }
        }
      });

      if (foundMesh) {
        combined.getCenter(anchor);
      } else {
        const st = structures[selectedId];
        if (!st?.center) {
          if (lastRef.current !== null) {
            lastRef.current = null;
            onProjected(null);
          }
          return;
        }
        anchor.set(st.center[0], st.center[1], st.center[2]);
      }
    }

    camera.updateMatrixWorld();
    anchor.project(camera);

    const visible = anchor.z >= -1 && anchor.z <= 1;
    const x = (anchor.x * 0.5 + 0.5) * size.width;
    const y = (-anchor.y * 0.5 + 0.5) * size.height;

    const prev = lastRef.current;
    if (
      prev &&
      prev.visible === visible &&
      prev.viewportWidth === size.width &&
      prev.viewportHeight === size.height &&
      Math.abs(prev.x - x) < 0.5 &&
      Math.abs(prev.y - y) < 0.5
    ) {
      return;
    }

    const next: ProjectedCalloutPoint = {
      x,
      y,
      visible,
      viewportWidth: size.width,
      viewportHeight: size.height,
    };
    lastRef.current = next;
    onProjected(next);
  }, [selectedId, selectedAnchorWorld, structures, showCallout, cameraRevision, camera, scene, size.width, size.height, onProjected]);

  return null;
};

export const AnatomyCanvas: React.FC<AnatomyCanvasProps> = ({
  gender,
  layerVisibility,
  layerOpacity,
  muscleSubcategoryVisibility,
  selectedId,
  selectedSystem,
  selectedAnchorWorld,
  calloutDisplayName,
  showCallout,
  hideNamesForExam = false,
  clippingState = INITIAL_CLIPPING_STATE,
  dimSurrounding = false,
  relatedHighlightIds,
  hiddenIds,
  isolatedId,
  structures,
  bounds,
  cameraFocusTarget,
  onSelect,
  onBackgroundClick,
  onLayerLoadError,
}) => {
  const hoverStore = useMemo(() => createHoverStore(), []);
  const isOrbitingRef = useRef(false);
  const [cameraRevision, setCameraRevision] = useState(0);
  const [projectedCallout, setProjectedCallout] = useState<ProjectedCalloutPoint | null>(null);
  const handleCameraMoved = React.useCallback(() => {
    setCameraRevision((r) => r + 1);
  }, []);

  // Single reusable THREE.Plane updated in place for zero-allocation clipping
  const sharedClippingPlane = useMemo(() => new THREE.Plane(), []);
  const [clippingRevision, setClippingRevision] = useState(0);
  useEffect(() => {
    if (clippingState.enabled) {
      updateClippingPlaneInPlace(clippingState, bounds, sharedClippingPlane);
      setClippingRevision((r) => r + 1);
    }
  }, [clippingState, bounds, sharedClippingPlane]);
  const activeClippingPlane = clippingState.enabled ? sharedClippingPlane : null;

  // Retain mounted layers within the active gender so toggling visibility OFF/ON
  // hides via mesh.visible instead of unmounting and re-cloning 659+ meshes/materials.
  // Switching Male <-> Female resets the set so the previous gender disposes cleanly.
  const [mountedByGender, setMountedByGender] = useState<{
    gender: Gender;
    keys: Set<SystemKey>;
  }>(() => ({
    gender,
    keys: new Set(SYSTEM_CONFIGS.filter((c) => layerVisibility[c.key]).map((c) => c.key)),
  }));

  useEffect(() => {
    hoverStore.set(null);
    setMountedByGender((prev) => {
      if (prev.gender !== gender) {
        return {
          gender,
          keys: new Set(SYSTEM_CONFIGS.filter((c) => layerVisibility[c.key]).map((c) => c.key)),
        };
      }
      let changed = false;
      const next = new Set(prev.keys);
      for (let i = 0; i < SYSTEM_CONFIGS.length; i++) {
        const k = SYSTEM_CONFIGS[i].key;
        if (layerVisibility[k] && !next.has(k)) {
          next.add(k);
          changed = true;
        }
      }
      return changed ? { gender, keys: next } : prev;
    });
  }, [gender, layerVisibility, hoverStore]);

  const sortedConfigs = useMemo(
    () =>
      [...SYSTEM_CONFIGS].sort((a, b) =>
        a.key === 'skin' ? 1 : b.key === 'skin' ? -1 : 0
      ),
    []
  );

  const canvasDpr = useMemo<[number, number]>(
    () => (typeof window !== 'undefined' && window.innerWidth < 768 ? [1, 1.5] : [1, 2]),
    []
  );

  return (
    <div className="relative h-full w-full bg-[radial-gradient(ellipse_at_center,_#0f172a_0%,_#020617_75%)]">
      <Canvas
        frameloop="demand"
        dpr={canvasDpr}
        camera={{ fov: 38, near: 0.01, far: 100, position: [0, 0.9, 2.5] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
        onCreated={({ gl }) => {
          gl.localClippingEnabled = true;
        }}
        onPointerMissed={() => onBackgroundClick()}
      >
        <color attach="background" args={['#060d1f']} />

        {/* Studio Medical Lighting (100% offline procedural IBL + key/fill/rim) */}
        <ambientLight intensity={0.45} />
        <hemisphereLight args={['#dbeafe', '#1e293b', 0.55]} />
        <directionalLight position={[3, 5, 4]} intensity={1.35} color="#ffffff" />
        <directionalLight position={[-4, 2, -3]} intensity={0.75} color="#93c5fd" />
        <directionalLight position={[0, -3, 2]} intensity={0.35} color="#cbd5e1" />

        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={1.6}
            position={[0, 4, 3]}
            scale={[6, 4, 1]}
            target={[0, 0, 0]}
            color="#f8fafc"
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            position={[-4, 1, 2]}
            scale={[4, 6, 1]}
            target={[0, 0, 0]}
            color="#bae6fd"
          />
          <Lightformer
            form="rect"
            intensity={0.8}
            position={[4, 1, -2]}
            scale={[4, 6, 1]}
            target={[0, 0, 0]}
            color="#e2e8f0"
          />
        </Environment>

        {/* Subtle reference floor ring */}
        {bounds && (
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bounds.center[0], bounds.min[1] - 0.01, bounds.center[2]]}>
            <ringGeometry args={[0.38, 0.4, 64]} />
            <meshBasicMaterial color="#1e293b" transparent opacity={0.6} side={THREE.DoubleSide} />
          </mesh>
        )}

        {/* Dynamic GLB Anatomy Layers mounted at world origin (0, 0, 0).
            Already-loaded layers stay mounted within the active gender so toggling visibility
            does not re-clone geometries/materials or rebuild BVHs. */}
        <group position={[0, 0, 0]}>
          {sortedConfigs.map((cfg) => {
            const isMounted =
              mountedByGender.gender === gender
                ? mountedByGender.keys.has(cfg.key) || layerVisibility[cfg.key]
                : layerVisibility[cfg.key];
            if (!isMounted) return null;

            const isSkinFullyOpaque =
              layerVisibility.skin &&
              layerOpacity.skin >= 0.99 &&
              isolatedId === null &&
              hiddenIds.size === 0;
            const isLayerVisible =
              layerVisibility[cfg.key] && (cfg.key === 'skin' || !isSkinFullyOpaque);

            return (
              <LayerErrorBoundary
                key={`${gender}-${cfg.key}`}
                gender={gender}
                system={cfg.key}
                label={`${gender === 'male' ? 'Male' : 'Female'} ${cfg.shortLabel}`}
                onError={onLayerLoadError}
              >
                <Suspense fallback={<LayerLoaderFallback label={cfg.shortLabel} />}>
                  <LayerModel
                    gender={gender}
                    system={cfg.key}
                    visible={isLayerVisible}
                    opacity={layerOpacity[cfg.key]}
                    selectedId={selectedId}
                    hiddenIds={hiddenIds}
                    isolatedId={isolatedId}
                    muscleSubcategoryVisibility={
                      gender === 'male' && cfg.key === 'muscles'
                        ? muscleSubcategoryVisibility
                        : undefined
                    }
                    clippingPlane={activeClippingPlane}
                    clippingRevision={clippingRevision}
                    dimSurrounding={dimSurrounding}
                    relatedHighlightIds={hideNamesForExam ? undefined : relatedHighlightIds}
                    structures={structures}
                    hoverStore={hoverStore}
                    isOrbitingRef={isOrbitingRef}
                    onSelect={onSelect}
                  />
                </Suspense>
              </LayerErrorBoundary>
            );
          })}
        </group>

        <CameraRig
          bounds={bounds}
          focusTarget={cameraFocusTarget}
          isOrbitingRef={isOrbitingRef}
          hoverStore={hoverStore}
          onCameraMoved={handleCameraMoved}
        />

        <CalloutProjector
          selectedId={selectedId}
          selectedAnchorWorld={selectedAnchorWorld}
          structures={structures}
          showCallout={showCallout}
          cameraRevision={cameraRevision}
          onProjected={setProjectedCallout}
        />
      </Canvas>

      {/* Single Active Structure Callout Overlay (pointer-events-none, demand-projected; hidden during exam blindfold) */}
      <AnatomyCalloutLayer
        selectedId={selectedId}
        displayName={calloutDisplayName}
        system={selectedSystem}
        visible={showCallout && !hideNamesForExam}
        projected={projectedCallout}
      />

      {/* Isolated Hover HUD Pill (re-renders only itself on hover; hidden during exam blindfold) */}
      {!hideNamesForExam && <HoverHud hoverStore={hoverStore} structures={structures} />}

      {/* Subtle Controls Hint */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-10 hidden rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-sm md:block">
        Drag to orbit · Right-drag to pan · Scroll to zoom · Click any structure to inspect
      </div>
    </div>
  );
};
