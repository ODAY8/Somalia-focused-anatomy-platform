/**
 * PR-12B — System-Aware 3D Layer Focus Helper
 *
 * Pure, deterministic visibility and opacity rules for focusing the 3D viewport
 * on the anatomical system corresponding to a selected structure or spatial preset.
 *
 * Reuses the verified model-layer mappings (`skin`, `skeleton`, `muscles`,
 * `organs`, `nerves`, `vessels`) and educational-domain mappings without
 * inventing layer names or modifying canonical anatomical identities.
 */

import { SYSTEM_CONFIGS, type SystemKey } from '../types/anatomy';
import type { EducationalDomainKey } from './anatomicalContextResolver';

export type SystemFocusTarget = SystemKey | EducationalDomainKey;

export interface SystemFocusLayerState {
  resolvedLayer: SystemKey | null;
  visibility: Record<SystemKey, boolean>;
  opacity: Record<SystemKey, number>;
}

export const DEFAULT_LAYER_VISIBILITY: Record<SystemKey, boolean> = SYSTEM_CONFIGS.reduce(
  (acc, cfg) => {
    acc[cfg.key] = cfg.defaultVisible;
    return acc;
  },
  {} as Record<SystemKey, boolean>
);

export const DEFAULT_LAYER_OPACITY: Record<SystemKey, number> = SYSTEM_CONFIGS.reduce(
  (acc, cfg) => {
    acc[cfg.key] = cfg.defaultOpacity;
    return acc;
  },
  {} as Record<SystemKey, number>
);

/**
 * Subtle translucent skeletal opacity used to preserve anatomical orientation
 * when focusing deep visceral, cardiovascular, or nervous structures.
 */
export const DEEP_SYSTEM_SKELETON_CONTEXT_OPACITY = 0.22;

/**
 * Maps a verified 3D `SystemKey` or `EducationalDomainKey` to its primary 3D
 * model layer using the authoritative mapping. Returns `null` for `multi_system`
 * or any unrecognised value so no layer name is ever invented.
 */
export function resolvePrimaryLayerForTarget(
  targetSystem: SystemFocusTarget | null | undefined
): SystemKey | null {
  switch (targetSystem) {
    case 'skeleton':
    case 'skeletal':
      return 'skeleton';
    case 'muscles':
    case 'muscular':
      return 'muscles';
    case 'organs':
    case 'digestive':
    case 'respiratory':
    case 'urinary':
    case 'reproductive':
      return 'organs';
    case 'vessels':
    case 'cardiovascular':
      return 'vessels';
    case 'nerves':
    case 'nervous':
      return 'nerves';
    case 'skin':
      return 'skin';
    case 'multi_system':
    default:
      return null;
  }
}

/**
 * Computes the deterministic 3D layer visibility and opacity state required to
 * focus the viewport on `targetSystem` without outer-layer occlusion.
 */
export function buildSystemFocusLayerState(
  targetSystem: SystemFocusTarget | null | undefined
): SystemFocusLayerState {
  const resolvedLayer = resolvePrimaryLayerForTarget(targetSystem);

  if (!resolvedLayer) {
    return {
      resolvedLayer: null,
      visibility: { ...DEFAULT_LAYER_VISIBILITY },
      opacity: { ...DEFAULT_LAYER_OPACITY },
    };
  }

  const needsSkeletonOrientationContext =
    resolvedLayer === 'organs' ||
    resolvedLayer === 'vessels' ||
    resolvedLayer === 'nerves';

  const visibility: Record<SystemKey, boolean> = {
    skin: resolvedLayer === 'skin',
    skeleton: resolvedLayer === 'skeleton' || needsSkeletonOrientationContext,
    muscles: resolvedLayer === 'muscles',
    organs: resolvedLayer === 'organs',
    vessels: resolvedLayer === 'vessels',
    nerves: resolvedLayer === 'nerves',
  };

  const opacity: Record<SystemKey, number> = {
    ...DEFAULT_LAYER_OPACITY,
    skin: resolvedLayer === 'skin' ? 1 : DEFAULT_LAYER_OPACITY.skin,
    skeleton:
      resolvedLayer === 'skeleton'
        ? 1
        : needsSkeletonOrientationContext
          ? DEEP_SYSTEM_SKELETON_CONTEXT_OPACITY
          : DEFAULT_LAYER_OPACITY.skeleton,
    muscles: resolvedLayer === 'muscles' ? 1 : DEFAULT_LAYER_OPACITY.muscles,
    organs: 1,
    vessels: 1,
    nerves: 1,
  };

  return {
    resolvedLayer,
    visibility,
    opacity,
  };
}
