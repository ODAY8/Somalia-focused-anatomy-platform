import * as THREE from 'three';
import type { AnatomyBounds } from '../types/anatomy';

export type AnatomicalPlane = 'sagittal' | 'coronal' | 'transverse';

export interface ClippingState {
  enabled: boolean;
  plane: AnatomicalPlane;
  /** Normalized position in [0, 1] across the verified anatomical axis bounds */
  position: number;
  /** Reverses which half of the anatomical model is clipped away */
  reversed: boolean;
}

export const INITIAL_CLIPPING_STATE: ClippingState = {
  enabled: false,
  plane: 'sagittal',
  position: 0.5,
  reversed: false,
};

/**
 * Verified model coordinate system (audited against public/data/anatomy_data.json):
 * - +X = Anatomical Left (Femur.l x=+0.0902, Femur.r x=-0.0902) -> Sagittal plane normal along X
 * - +Y = Superior / Cranial (Frontal bone y=+1.6459, Calcaneus.l y=+0.0370) -> Transverse plane normal along Y
 * - +Z = Anterior / Ventral (Frontal bone z=+0.0526, Occipital bone z=-0.0455) -> Coronal plane normal along Z
 */
export const PLANE_AXIS_SPEC: Record<
  AnatomicalPlane,
  {
    label: string;
    axisIndex: 0 | 1 | 2;
    axisName: 'X' | 'Y' | 'Z';
    baseNormal: [number, number, number];
    anatomicalOrientation: string;
  }
> = {
  sagittal: {
    label: 'Sagittal',
    axisIndex: 0,
    axisName: 'X',
    baseNormal: [-1, 0, 0],
    anatomicalOrientation: 'Left–Right (+X = Left, -X = Right)',
  },
  coronal: {
    label: 'Coronal',
    axisIndex: 2,
    axisName: 'Z',
    baseNormal: [0, 0, -1],
    anatomicalOrientation: 'Anterior–Posterior (+Z = Anterior, -Z = Posterior)',
  },
  transverse: {
    label: 'Transverse',
    axisIndex: 1,
    axisName: 'Y',
    baseNormal: [0, -1, 0],
    anatomicalOrientation: 'Superior–Inferior (+Y = Superior, -Y = Inferior)',
  },
};

const DEFAULT_BOUNDS: AnatomyBounds = {
  min: [-0.33, -0.01, -0.13],
  max: [0.34, 1.65, 0.13],
  center: [0.0, 0.82, 0.0],
  size: [0.67, 1.66, 0.26],
};

/**
 * Updates a reusable THREE.Plane in place without allocating new geometries or cloning materials.
 * Three.js keeps points where `normal.dot(point) + constant >= 0`.
 */
export function updateClippingPlaneInPlace(
  state: ClippingState,
  bounds: AnatomyBounds | null,
  targetPlane: THREE.Plane
): THREE.Plane {
  const b = bounds ?? DEFAULT_BOUNDS;
  const spec = PLANE_AXIS_SPEC[state.plane];
  const minVal = b.min[spec.axisIndex] - 0.01;
  const maxVal = b.max[spec.axisIndex] + 0.01;
  const clampedPos = Math.max(0, Math.min(1, state.position));
  const worldCoord = minVal + (maxVal - minVal) * clampedPos;

  const sign = state.reversed ? -1 : 1;
  const nx = spec.baseNormal[0] * sign;
  const ny = spec.baseNormal[1] * sign;
  const nz = spec.baseNormal[2] * sign;

  // Plane equation: n · p + c = 0 => c = -(n · p_on_plane)
  const constant = -(
    nx * (spec.axisIndex === 0 ? worldCoord : 0) +
    ny * (spec.axisIndex === 1 ? worldCoord : 0) +
    nz * (spec.axisIndex === 2 ? worldCoord : 0)
  );

  targetPlane.normal.set(nx, ny, nz);
  targetPlane.constant = constant;
  return targetPlane;
}

/**
 * Returns true if a world-space point lies on the clipped-away (invisible) side of the plane.
 */
export function isPointClippedByPlane(
  point: THREE.Vector3,
  plane: THREE.Plane | null
): boolean {
  if (!plane) return false;
  return plane.distanceToPoint(point) < 0;
}
