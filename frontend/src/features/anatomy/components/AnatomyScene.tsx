import { Suspense } from 'react';
import { Grid } from '@react-three/drei';
import type {
  AnatomicalLayer,
  AnatomyModel,
  CameraViewPreset,
} from '@/types';
import { AnatomyCamera } from './AnatomyCamera';
import { AnatomyModelLoader } from './AnatomyModelLoader';

export interface AnatomySceneProps {
  readonly model: AnatomyModel;
  readonly layers: readonly AnatomicalLayer[];
  readonly cameraPreset: CameraViewPreset;
  readonly cameraResetVersion: number;
  readonly showReferenceGrid: boolean;
  readonly showAnatomicalAxes: boolean;
  readonly wireframeMode: boolean;
  readonly onSelectMesh?: (meshNodeName: string) => void;
  readonly onHoverMesh?: (meshNodeName: string | null) => void;
}

/**
 * Core React Three Fiber scene for Virtual Anatomy Lab.
 *
 * Renders calibrated clinical lighting, metric spatial reference instrumentation,
 * orbital camera controls, and the Suspense-wrapped GLB/glTF model pipeline.
 *
 * Intentionally contains zero placeholder anatomical geometry until licensed,
 * scientifically reviewed human anatomy assets are integrated.
 */
export function AnatomyScene({
  model,
  layers,
  cameraPreset,
  cameraResetVersion,
  showReferenceGrid,
  showAnatomicalAxes,
  wireframeMode,
  onSelectMesh,
  onHoverMesh,
}: AnatomySceneProps) {
  return (
    <>
      <color attach="background" args={['#0d1624']} />

      {/* Neutral clinical lighting rig calibrated for future PBR medical materials */}
      <ambientLight intensity={0.45} />
      <hemisphereLight args={['#eaf2ff', '#101c2c', 0.65]} />
      <directionalLight position={[4, 6, 5]} intensity={1.15} color="#ffffff" />
      <directionalLight
        position={[-4, 3, -4]}
        intensity={0.55}
        color="#c7dcff"
      />

      {/* Metric spatial calibration floor (1 unit = 1 meter) */}
      {showReferenceGrid ? (
        <Grid
          position={[0, 0, 0]}
          args={[8, 8]}
          cellSize={0.25}
          cellThickness={0.5}
          cellColor="#1e314d"
          sectionSize={1}
          sectionThickness={1}
          sectionColor="#2b4c7e"
          fadeDistance={11}
          fadeStrength={1.2}
          infiniteGrid
        />
      ) : null}

      {/* Standard anatomical coordinate orientation helper (X: Lateral, Y: Superior, Z: Anterior) */}
      {showAnatomicalAxes ? (
        <axesHelper args={[0.85]} position={[0, 0.01, 0]} />
      ) : null}

      {/* Licensed GLB/glTF integration boundary */}
      {model.sourceUrl ? (
        <Suspense fallback={null}>
          <AnatomyModelLoader
            sourceUrl={model.sourceUrl}
            layers={layers}
            wireframeMode={wireframeMode}
            onSelectMesh={onSelectMesh}
            onHoverMesh={onHoverMesh}
          />
        </Suspense>
      ) : null}

      <AnatomyCamera
        preset={cameraPreset}
        resetVersion={cameraResetVersion}
        defaultFocus={model.defaultCamera}
      />
    </>
  );
}
