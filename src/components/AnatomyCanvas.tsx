import React, { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AnatomyBounds, AnatomyStructure, Gender, SYSTEM_CONFIGS, SYSTEM_MAP, SystemKey } from '../types/anatomy';
import { MuscleSubcategory } from '../utils/muscleCategories';
import { LayerModel } from './LayerModel';

interface AnatomyCanvasProps {
  gender: Gender;
  layerVisibility: Record<SystemKey, boolean>;
  layerOpacity: Record<SystemKey, number>;
  muscleSubcategoryVisibility: Record<MuscleSubcategory, boolean>;
  selectedId: string | null;
  hoveredId: string | null;
  hiddenIds: Set<string>;
  isolatedId: string | null;
  structures: Record<string, AnatomyStructure>;
  bounds: AnatomyBounds | null;
  cameraFocusTarget: { target: [number, number, number]; distance?: number; nonce: number } | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string, system: SystemKey, worldPoint?: [number, number, number]) => void;
  onBackgroundClick: () => void;
}

const CameraRig: React.FC<{
  bounds: AnatomyBounds | null;
  focusTarget: { target: [number, number, number]; distance?: number; nonce: number } | null;
}> = ({ bounds, focusTarget }) => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera } = useThree();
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
  }, [bounds, camera]);

  // Smoothly animate camera when focusing on a selected structure or resetting view
  useEffect(() => {
    if (!focusTarget) return;
    const [tx, ty, tz] = focusTarget.target;
    const nextTarget = new THREE.Vector3(tx, ty, tz);
    const currentDir = new THREE.Vector3()
      .subVectors(camera.position, controlsRef.current ? controlsRef.current.target : nextTarget)
      .normalize();

    if (currentDir.lengthSq() < 0.001) {
      currentDir.set(0, 0, 1);
    }

    const dist = focusTarget.distance ?? (bounds ? Math.max(bounds.size[1] * 0.45, 0.5) : 1.0);
    desiredTarget.current = nextTarget;
    desiredPos.current = nextTarget.clone().add(currentDir.multiplyScalar(dist));
  }, [focusTarget, bounds, camera]);

  useFrame((_, delta) => {
    if (!controlsRef.current) return;
    if (desiredTarget.current && desiredPos.current) {
      const alpha = Math.min(1, delta * 5.5);
      controlsRef.current.target.lerp(desiredTarget.current, alpha);
      camera.position.lerp(desiredPos.current, alpha);
      controlsRef.current.update();

      if (
        controlsRef.current.target.distanceTo(desiredTarget.current) < 0.004 &&
        camera.position.distanceTo(desiredPos.current) < 0.008
      ) {
        desiredTarget.current = null;
        desiredPos.current = null;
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
      onStart={() => {
        // Cancel animated focus immediately if user grabs the camera
        desiredTarget.current = null;
        desiredPos.current = null;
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

export const AnatomyCanvas: React.FC<AnatomyCanvasProps> = ({
  gender,
  layerVisibility,
  layerOpacity,
  muscleSubcategoryVisibility,
  selectedId,
  hoveredId,
  hiddenIds,
  isolatedId,
  structures,
  bounds,
  cameraFocusTarget,
  onHover,
  onSelect,
  onBackgroundClick,
}) => {
  const hoveredStructure = hoveredId ? structures[hoveredId] : null;
  const hoveredSys = hoveredStructure ? SYSTEM_MAP[hoveredStructure.system] : null;

  return (
    <div className="relative h-full w-full bg-[radial-gradient(ellipse_at_center,_#0f172a_0%,_#020617_75%)]">
      <Canvas
        dpr={[1, 2]}
        camera={{ fov: 38, near: 0.01, far: 100, position: [0, 0.9, 2.5] }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.08 }}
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
            When outer Skin is at 100% opacity (and not isolating an internal part), hide internal layers
            so the outer realistic body is completely clean with zero poke-through.
            When Skin is < 100% (X-Ray) or Off, render all enabled internal layers cleanly underneath. */}
        <group position={[0, 0, 0]}>
          {[...SYSTEM_CONFIGS]
            .sort((a, b) => (a.key === 'skin' ? 1 : b.key === 'skin' ? -1 : 0))
            .map((cfg) => {
              const isSkinFullyOpaque =
                layerVisibility.skin &&
                layerOpacity.skin >= 0.99 &&
                isolatedId === null &&
                hiddenIds.size === 0;
              const isLayerVisible =
                layerVisibility[cfg.key] && (cfg.key === 'skin' || !isSkinFullyOpaque);
              if (!layerVisibility[cfg.key]) return null;
              return (
                <Suspense key={`${gender}-${cfg.key}`} fallback={<LayerLoaderFallback label={cfg.shortLabel} />}>
                  <LayerModel
                    gender={gender}
                    system={cfg.key}
                    visible={isLayerVisible}
                    opacity={layerOpacity[cfg.key]}
                    selectedId={selectedId}
                    hoveredId={hoveredId}
                    hiddenIds={hiddenIds}
                    isolatedId={isolatedId}
                    muscleSubcategoryVisibility={
                      gender === 'male' && cfg.key === 'muscles'
                        ? muscleSubcategoryVisibility
                        : undefined
                    }
                    structures={structures}
                    onHover={onHover}
                    onSelect={onSelect}
                  />
                </Suspense>
              );
            })}
        </group>

        <CameraRig bounds={bounds} focusTarget={cameraFocusTarget} />
      </Canvas>

      {/* Live Hover HUD Pill */}
      {hoveredId && (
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
      )}

      {/* Subtle Controls Hint */}
      <div className="pointer-events-none absolute bottom-4 right-4 z-10 hidden rounded-lg border border-slate-800/80 bg-slate-950/70 px-3 py-1.5 text-[11px] text-slate-400 backdrop-blur-sm md:block">
        Drag to orbit · Right-drag to pan · Scroll to zoom · Click any structure to inspect
      </div>
    </div>
  );
};
