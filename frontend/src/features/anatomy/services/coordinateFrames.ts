import * as THREE from 'three';
import type { AnatomicalAssetConfig, CoordinateFrameId } from '../types';

export type CoordinateTransformMode =
  | 'native-identity'
  | 'standalone-normalized-175'
  | 'legacy-bridge-to-marrow-male';

export interface CoordinateFramePolicy {
  readonly id: CoordinateFrameId;
  readonly label: string;
  readonly mode: CoordinateTransformMode;
  /** True only when co-registered assets sharing this frame can overlay safely. */
  readonly allowMultiSystemOverlay: boolean;
  /** Expected native vertical span in meters (informational metadata). */
  readonly expectedStandingHeightMeters: number | null;
  readonly description: string;
}

/**
 * Verified native glTF Y-up bounding metrics of `skeletal.glb` (Marrow `skeletal.lo`,
 * SHA-256 `b602e2c58d...`) at strict scale = 1.0 and origin = [0, 0, 0].
 * Used exclusively to bridge legacy `muscular.glb` (2.00 m native height) onto
 * `marrow-male-standing-v1` in Male Combined mode without ever mutating `skeletal.glb`.
 */
export const MARROW_MALE_SKELETAL_SPAN = {
  minY: 0.0092,
  maxY: 1.7054,
  height: 1.6962,
  centerX: 0.0,
  centerZ: 0.01225,
} as const;

export const CLINICAL_STANDALONE_TARGET_HEIGHT_METERS = 1.75;

export const COORDINATE_FRAME_POLICIES: Readonly<
  Record<CoordinateFrameId, CoordinateFramePolicy>
> = {
  'marrow-male-standing-v1': {
    id: 'marrow-male-standing-v1',
    label: 'Marrow Male Native Standing Frame',
    mode: 'native-identity',
    allowMultiSystemOverlay: true,
    expectedStandingHeightMeters: 1.744,
    description:
      'Native metric standing frame (scale 1.0, origin [0, 0, 0], Y: 0.00–1.744 m) shared across all Marrow male .lo and .hi GLBs and existing skeletal.glb.',
  },
  'marrow-female-standing-v1': {
    id: 'marrow-female-standing-v1',
    label: 'Marrow Female Native Standing Frame',
    mode: 'native-identity',
    allowMultiSystemOverlay: true,
    expectedStandingHeightMeters: 1.667,
    description:
      'Native metric standing frame (scale 1.0, origin [0, 0, 0], Y: 0.00–1.667 m) shared across all Marrow female .lo GLBs.',
  },
  'du-vhf-lower-extremity-v1': {
    id: 'du-vhf-lower-extremity-v1',
    label: 'DU Visible Human Female Lower-Extremity Frame',
    mode: 'native-identity',
    allowMultiSystemOverlay: true,
    expectedStandingHeightMeters: 1.1666,
    description:
      'Verified University of Denver Visible Human Female regional lower-extremity frame (scale 1.0, origin [0, 0, 0], Y: 0.00–1.1666 m). Co-registers all 76 muscles and 52 contextual structures without independent normalization.',
  },
  'hra-female-pelvis-spine-v1': {
    id: 'hra-female-pelvis-spine-v1',
    label: 'NIH HRA v1.5 Female Pelvis & Spine Specialist Frame',
    mode: 'standalone-normalized-175',
    allowMultiSystemOverlay: false,
    expectedStandingHeightMeters: 0.765,
    description:
      'Specialist standalone frame for skeletal-female.glb (39 pelvic and C1–L6 vertebral meshes, CC BY 4.0). Never assumed to align with Marrow female or DU lower-extremity frames.',
  },
  'legacy-anatomy-atlas-male-v1': {
    id: 'legacy-anatomy-atlas-male-v1',
    label: 'Legacy Anatomy Atlas Male Muscular Frame',
    mode: 'legacy-bridge-to-marrow-male',
    allowMultiSystemOverlay: false,
    expectedStandingHeightMeters: 1.9999,
    description:
      'Existing muscular.glb (2.00 m native height). Uses 1.75 m clinical framing standalone and an explicit bridge transform onto marrow-male-standing-v1 when combined with skeletal.glb.',
  },
  'standalone-normalized-175': {
    id: 'standalone-normalized-175',
    label: 'Standalone Normalized 1.75 m Inspection Frame',
    mode: 'standalone-normalized-175',
    allowMultiSystemOverlay: false,
    expectedStandingHeightMeters: 1.75,
    description:
      'Legacy/local-upload standalone inspection framing (1.75 m max axis, floor Y = 0). Prohibited from overlaying onto any other anatomical asset.',
  },
} as const;

export function getCoordinateFramePolicy(
  frameId: CoordinateFrameId,
): CoordinateFramePolicy {
  return COORDINATE_FRAME_POLICIES[frameId];
}

/**
 * Resolves an asset's explicit coordinate frame with safe backwards-compatible fallback.
 */
export function resolveAssetCoordinateFrame(
  config?: Pick<AnatomicalAssetConfig, 'coordinateFrame'> | null,
  fallback: CoordinateFrameId = 'standalone-normalized-175',
): CoordinateFrameId {
  return config?.coordinateFrame ?? fallback;
}

/**
 * Returns true ONLY when two coordinate frames are scientifically verified to
 * overlay in the same 3D stage without anatomical distortion.
 *
 * - Identical multi-system native frames (`marrow-male-standing-v1`,
 *   `marrow-female-standing-v1`, `du-vhf-lower-extremity-v1`) -> true.
 * - Explicit documented legacy bridge between `marrow-male-standing-v1` and
 *   `legacy-anatomy-atlas-male-v1` (Male Combined mode) -> true.
 * - All cross-frame combinations (e.g. `hra-female-pelvis-spine-v1` +
 *   `marrow-female-standing-v1`, `du-vhf-lower-extremity-v1` +
 *   `hra-female-pelvis-spine-v1`, male + female, or any standalone frame) -> false.
 */
export function canOverlayCoordinateFrames(
  frameA: CoordinateFrameId,
  frameB: CoordinateFrameId,
): boolean {
  if (frameA === frameB) {
    return COORDINATE_FRAME_POLICIES[frameA].allowMultiSystemOverlay;
  }
  const isLegacyMaleBridge =
    (frameA === 'marrow-male-standing-v1' &&
      frameB === 'legacy-anatomy-atlas-male-v1') ||
    (frameA === 'legacy-anatomy-atlas-male-v1' &&
      frameB === 'marrow-male-standing-v1');
  return isLegacyMaleBridge;
}

export interface CoordinateTransformOptions {
  /**
   * When mounting an asset as an overlay onto an already-active primary stage frame,
   * pass the primary frame here so compatibility is verified and any explicit bridge
   * (such as legacy muscular.glb onto marrow-male-standing-v1) is applied cleanly.
   */
  readonly overlayTargetFrame?: CoordinateFrameId | null;
}

export interface AppliedCoordinateTransformResult {
  readonly frame: CoordinateFrameId;
  readonly mode: CoordinateTransformMode;
  readonly scale: number;
  readonly position: readonly [number, number, number];
}

function fitSceneToSpan(
  root: THREE.Object3D,
  targetMaxAxis: number,
  targetFloorY: number,
  targetCenterX: number,
  targetCenterZ: number,
): { scale: number; position: readonly [number, number, number] } {
  root.scale.setScalar(1);
  root.position.set(0, 0, 0);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxAxis = Math.max(size.x, size.y, size.z);
  if (maxAxis <= 0) {
    return { scale: 1, position: [0, 0, 0] };
  }

  const scaleFactor = targetMaxAxis / maxAxis;
  const posX = targetCenterX - center.x * scaleFactor;
  const posY = targetFloorY - box.min.y * scaleFactor;
  const posZ = targetCenterZ - center.z * scaleFactor;

  root.scale.setScalar(scaleFactor);
  root.position.set(posX, posY, posZ);
  root.updateMatrixWorld(true);

  return { scale: scaleFactor, position: [posX, posY, posZ] };
}

/**
 * Applies the explicit CoordinateFrameId transform policy to a cloned Three.js scene root.
 *
 * Critical guarantees:
 * 1. `marrow-male-standing-v1`, `marrow-female-standing-v1`, and
 *    `du-vhf-lower-extremity-v1` ALWAYS keep literal `scale = [1, 1, 1]` and
 *    `position = [0, 0, 0]`. They are NEVER independently normalized.
 * 2. `hra-female-pelvis-spine-v1` and `standalone-normalized-175` frame cleanly
 *    for standalone inspection and throw if an invalid cross-frame overlay is requested.
 * 3. `legacy-anatomy-atlas-male-v1` preserves 1.75 m framing standalone and bridges
 *    into `marrow-male-standing-v1` when overlaid with `skeletal.glb` so `skeletal.glb`
 *    never leaves its native scale 1.0 / origin [0, 0, 0] frame.
 */
export function applyCoordinateFrameTransform(
  root: THREE.Object3D,
  frame: CoordinateFrameId,
  options?: CoordinateTransformOptions,
): AppliedCoordinateTransformResult {
  const overlayTarget = options?.overlayTargetFrame ?? null;

  if (overlayTarget && !canOverlayCoordinateFrames(frame, overlayTarget)) {
    throw new Error(
      `Incompatible coordinate frame overlay blocked: cannot overlay "${frame}" onto "${overlayTarget}".`,
    );
  }

  switch (frame) {
    case 'marrow-male-standing-v1':
    case 'marrow-female-standing-v1':
    case 'du-vhf-lower-extremity-v1': {
      root.scale.set(1, 1, 1);
      root.position.set(0, 0, 0);
      root.updateMatrixWorld(true);
      return {
        frame,
        mode: 'native-identity',
        scale: 1,
        position: [0, 0, 0],
      };
    }

    case 'legacy-anatomy-atlas-male-v1': {
      if (overlayTarget === 'marrow-male-standing-v1') {
        const fitted = fitSceneToSpan(
          root,
          MARROW_MALE_SKELETAL_SPAN.height,
          MARROW_MALE_SKELETAL_SPAN.minY,
          MARROW_MALE_SKELETAL_SPAN.centerX,
          MARROW_MALE_SKELETAL_SPAN.centerZ,
        );
        return {
          frame,
          mode: 'legacy-bridge-to-marrow-male',
          scale: fitted.scale,
          position: fitted.position,
        };
      }

      const fitted = fitSceneToSpan(
        root,
        CLINICAL_STANDALONE_TARGET_HEIGHT_METERS,
        0,
        0,
        0,
      );
      return {
        frame,
        mode: 'standalone-normalized-175',
        scale: fitted.scale,
        position: fitted.position,
      };
    }

    case 'hra-female-pelvis-spine-v1':
    case 'standalone-normalized-175': {
      const fitted = fitSceneToSpan(
        root,
        CLINICAL_STANDALONE_TARGET_HEIGHT_METERS,
        0,
        0,
        0,
      );
      return {
        frame,
        mode: 'standalone-normalized-175',
        scale: fitted.scale,
        position: fitted.position,
      };
    }
  }
}
