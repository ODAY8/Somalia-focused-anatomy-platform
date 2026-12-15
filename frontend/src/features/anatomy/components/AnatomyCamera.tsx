import { useEffect, useRef, type ComponentRef } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type { CameraFocusTarget, CameraViewPreset, Vector3Tuple } from '@/types';

const CAMERA_PRESET_POSITIONS: Record<CameraViewPreset, Vector3Tuple> = {
  anterior: [0, 1.35, 3.4],
  posterior: [0, 1.35, -3.4],
  'lateral-left': [-3.4, 1.35, 0],
  'lateral-right': [3.4, 1.35, 0],
  superior: [0, 4.2, 0.35],
  inferior: [0, -1.8, 1.6],
  isometric: [2.4, 2.1, 2.6],
};

export interface AnatomyCameraProps {
  readonly preset: CameraViewPreset;
  readonly resetVersion: number;
  readonly defaultFocus: CameraFocusTarget;
}

/**
 * Interactive orbital camera controller supporting clinical anatomical view presets
 * (anterior, posterior, lateral, superior, inferior, isometric) with smooth damping.
 */
export function AnatomyCamera({
  preset,
  resetVersion,
  defaultFocus,
}: AnatomyCameraProps) {
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera } = useThree();

  useEffect(() => {
    const position = CAMERA_PRESET_POSITIONS[preset] ?? defaultFocus.position;
    const target = defaultFocus.target;

    camera.position.set(position[0], position[1], position[2]);
    camera.lookAt(target[0], target[1], target[2]);
    camera.updateProjectionMatrix();

    if (controlsRef.current) {
      controlsRef.current.target.set(target[0], target[1], target[2]);
      controlsRef.current.update();
    }
  }, [camera, defaultFocus, preset, resetVersion]);

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.75}
      zoomSpeed={0.9}
      panSpeed={0.75}
      minDistance={defaultFocus.minDistance ?? 0.45}
      maxDistance={defaultFocus.maxDistance ?? 8.5}
      maxPolarAngle={Math.PI * 0.96}
    />
  );
}
