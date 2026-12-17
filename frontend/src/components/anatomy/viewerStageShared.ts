import * as THREE from 'three';
import type {
  AnatomicalSystemId,
  SelectedMeshTelemetry,
} from '@/features/anatomy/types';

export const SELECTED_TINT_COLOR = new THREE.Color('#60A5FA');
export const SELECTED_EMISSIVE_COLOR = new THREE.Color('#2563EB');
export const HOVER_TINT_COLOR = new THREE.Color('#93C5FD');
export const HOVER_EMISSIVE_COLOR = new THREE.Color('#3B82F6');
export const ZERO_EMISSIVE_COLOR = new THREE.Color('#000000');
export const CLINICAL_BONE_IVORY = new THREE.Color('#EAE4D7');

export type HoverSystemBadgeLabel =
  | 'Bone'
  | 'Muscle'
  | 'Organ'
  | 'Vessel'
  | 'Nerve'
  | 'Ligament'
  | 'Skin'
  | 'Structure';

export interface PickableEntry {
  readonly id: string;
  readonly displayLabel: string;
  readonly systemLabel: HoverSystemBadgeLabel;
  readonly owner: THREE.Object3D;
  readonly meshes: readonly THREE.Mesh[];
  readonly worldBox: THREE.Box3;
  /**
   * True for translucent surface envelopes (such as Skin at < 85% opacity).
   * Allows pointer raycasting to select underlying internal structures through
   * the envelope while still selecting the envelope when nothing lies behind it.
   */
  readonly isTranslucentEnvelope?: () => boolean;
  readonly applyHighlight: (selected: boolean, hovered: boolean) => void;
  readonly buildTelemetry: () => SelectedMeshTelemetry;
}

export interface HoverBadgeInfo {
  readonly label: string;
  readonly systemLabel: HoverSystemBadgeLabel;
}

export function getHoverSystemBadgeLabel(
  systemId: AnatomicalSystemId | null | undefined,
): HoverSystemBadgeLabel {
  switch (systemId) {
    case 'skeletal':
      return 'Bone';
    case 'muscular':
      return 'Muscle';
    case 'cardiovascular':
      return 'Vessel';
    case 'nervous':
      return 'Nerve';
    case 'ligaments':
      return 'Ligament';
    case 'integumentary':
      return 'Skin';
    case 'organs':
    case 'respiratory':
    case 'digestive':
    case 'urinary':
    case 'endocrine':
    case 'lymphatic':
      return 'Organ';
    default:
      return 'Structure';
  }
}

/**
 * Imperatively updates highlight tint & emissive on a single structure's materials
 * in O(1) without setting `material.needsUpdate = true` (zero shader recompilation).
 */
export function applyHighlightToMeshes(
  meshes: readonly THREE.Mesh[],
  isSelected: boolean,
  isHovered: boolean,
  hoverBlend: number,
  selectedEmissiveIntensity: number,
): void {
  for (let i = 0; i < meshes.length; i += 1) {
    const mesh = meshes[i];
    if (!mesh) continue;
    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : [mesh.material];

    for (let m = 0; m < materials.length; m += 1) {
      const material = materials[m];
      if (!material) continue;

      if ('color' in material && material.color instanceof THREE.Color) {
        const baseColor = material.userData.__valBaseColor as
          | THREE.Color
          | undefined;
        if (isSelected) {
          material.color.copy(SELECTED_TINT_COLOR);
        } else if (isHovered && baseColor) {
          material.color.copy(baseColor).lerp(HOVER_TINT_COLOR, hoverBlend);
        } else if (baseColor) {
          material.color.copy(baseColor);
        }
      }

      if ('emissive' in material) {
        const std = material as THREE.MeshStandardMaterial;
        if (isSelected) {
          std.emissive.copy(SELECTED_EMISSIVE_COLOR);
          std.emissiveIntensity = selectedEmissiveIntensity;
        } else if (isHovered) {
          std.emissive.copy(HOVER_EMISSIVE_COLOR);
          std.emissiveIntensity = 0.28;
        } else {
          std.emissive.copy(ZERO_EMISSIVE_COLOR);
          std.emissiveIntensity = 0;
        }
      }
    }
  }
}
