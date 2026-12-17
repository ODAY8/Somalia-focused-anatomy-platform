export * from '@/types/anatomy';
export * from '@/types/localization';
export * from './muscularMetadata';
export * from './representation';
export * from './skeletalMetadata';

export type CameraActionType =
  | 'zoom-in'
  | 'zoom-out'
  | 'rotate-left'
  | 'rotate-right'
  | 'reset'
  | 'focus-selected';

export interface CameraActionCommand {
  readonly type: CameraActionType;
  readonly sequence: number;
  readonly targetMeshName?: string | null;
}

export type GlbSideCode = 'l' | 'r' | 'm';

export interface SelectedMeshTelemetry {
  /** Exact original GLB node name (e.g., "femur.l", "atlas", "frontal-bone"). */
  readonly meshNodeName: string;
  /** Runtime Three.js Object3D.name (which strips reserved punctuation like "."). */
  readonly threeObjectName: string;
  /** Clean display label derived strictly from the raw mesh/node identifier. */
  readonly displayLabel: string;
  /** Raw GLB extras.id when embedded in the asset. */
  readonly glbId: string | null;
  /** Raw GLB extras.side when embedded in the asset ('l' | 'r' | 'm'). */
  readonly glbSide: GlbSideCode | null;
  /** Raw GLB extras.body when embedded in Marrow multi-sex assets ('m' | 'f'). */
  readonly glbBody?: 'm' | 'f' | null;
  /** Material name from the GLB scene graph. */
  readonly materialName: string | null;
  readonly matchedSystemId: string | null;
  readonly matchedLayerId: string | null;
  readonly vertexCount: number;
  readonly dimensionsMeters: readonly [number, number, number];
}

export type AnatomyModelSourceMode =
  | 'none'
  | 'configured-url'
  | 'local-upload';

export interface ActiveAnatomyModelSource {
  readonly mode: AnatomyModelSourceMode;
  readonly url: string | null;
  readonly fileName: string | null;
}
