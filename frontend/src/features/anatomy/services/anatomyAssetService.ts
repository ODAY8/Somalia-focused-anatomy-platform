import {
  REGISTERED_ANATOMY_MODEL,
  REGISTERED_MUSCULAR_MODEL,
} from '@/assets/anatomy';
import { SIX_ANATOMICAL_SYSTEMS, SIX_SYSTEM_LAYERS } from '../data';
import type {
  AnatomicalLayer,
  AnatomicalSystem,
  AnatomicalSystemId,
  AnatomyModel,
  GlbSideCode,
} from '../types';

const ALLOWED_MODEL_EXTENSIONS = ['.glb', '.gltf'] as const;

export type GlbBodyCode = 'm' | 'f';

export interface ResolvedMeshIdentity {
  readonly meshNodeName: string;
  readonly threeObjectName: string;
  readonly displayLabel: string;
  readonly glbId: string | null;
  readonly glbSide: GlbSideCode | null;
  /** Canonical anatomical ID stripped of sex suffixes (e.g. "heart@f" -> "heart"). */
  readonly canonicalId: string;
  /** Raw GLB extras.body when embedded in Marrow multi-sex assets ('m' | 'f'). */
  readonly glbBody: GlbBodyCode | null;
}

function isGlbSideCode(value: unknown): value is GlbSideCode {
  return value === 'l' || value === 'r' || value === 'm';
}

function isGlbBodyCode(value: unknown): value is GlbBodyCode {
  return value === 'm' || value === 'f';
}

/**
 * Strips Marrow female node suffix (`@f`) and laterality suffixes (`.l` / `.r`)
 * to recover a cross-sex canonical identifier for Compare Mode matching.
 */
export function stripMarrowCanonicalSuffixes(rawIdentifier: string): string {
  return rawIdentifier
    .trim()
    .replace(/@(f|m)$/i, '')
    .replace(/\.(l|r)$/i, '');
}

/**
 * Formats a raw GLB node/id string into a readable label without inventing
 * anatomical nomenclature (e.g. "femur.l" -> "Femur (Left)", "atlas" -> "Atlas").
 */
export function formatMeshDisplayName(
  rawMeshName: string,
  glbSide: GlbSideCode | null = null,
): string {
  const withoutSideSuffix = rawMeshName.replace(/\.(l|r)$/i, '');
  const inferredSide: GlbSideCode | null =
    glbSide ??
    (/\.l$/i.test(rawMeshName)
      ? 'l'
      : /\.r$/i.test(rawMeshName)
        ? 'r'
        : null);

  const cleaned = withoutSideSuffix
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    return 'Unnamed Mesh Node';
  }

  const titled = cleaned.replace(/\b\w/g, (character) =>
    character.toUpperCase(),
  );

  if (inferredSide === 'l') {
    return `${titled} (Left)`;
  }
  if (inferredSide === 'r') {
    return `${titled} (Right)`;
  }
  return titled;
}

/**
 * Recovers the exact original GLB node name from Three.js `userData` extras
 * (`{ id, side, body }`) when present, because Three.js `PropertyBinding.sanitizeNodeName`
 * strips "." characters (turning "femur.l" into "femurl" on Object3D.name).
 *
 * Also parses Marrow female metadata (`body: 'f'` / `@f` suffix) into a clean
 * cross-sex `canonicalId` while preserving exact `meshNodeName` values.
 */
export function resolveMeshIdentity(
  threeObjectName: string,
  userData?: Record<string, unknown>,
): ResolvedMeshIdentity {
  const rawUserDataName =
    typeof userData?.name === 'string' && userData.name.trim().length > 0
      ? userData.name.trim()
      : null;
  const rawId =
    typeof userData?.id === 'string' && userData.id.trim().length > 0
      ? userData.id.trim()
      : null;
  const rawSide = isGlbSideCode(userData?.side) ? userData.side : null;
  const explicitBody = isGlbBodyCode(userData?.body) ? userData.body : null;
  const hasFemaleSuffix = /@f$/i.test(rawUserDataName ?? threeObjectName);
  const glbBody: GlbBodyCode | null =
    explicitBody ?? (hasFemaleSuffix ? 'f' : null);

  const meshNodeName =
    rawUserDataName ??
    (rawId
      ? rawSide === 'l' || rawSide === 'r'
        ? `${rawId}.${rawSide}${glbBody === 'f' && hasFemaleSuffix ? '@f' : ''}`
        : `${rawId}${glbBody === 'f' && hasFemaleSuffix ? '@f' : ''}`
      : threeObjectName || 'unnamed_mesh');

  const canonicalId = stripMarrowCanonicalSuffixes(rawId ?? meshNodeName);

  return {
    meshNodeName,
    threeObjectName: threeObjectName || meshNodeName,
    displayLabel: formatMeshDisplayName(canonicalId, rawSide),
    glbId: rawId,
    glbSide: rawSide,
    canonicalId,
    glbBody,
  };
}

export function formatGlbSideLabel(side: GlbSideCode | null): string | null {
  if (side === 'l') return 'Left (.l)';
  if (side === 'r') return 'Right (.r)';
  if (side === 'm') return 'Midline (m)';
  return null;
}

export function matchLayerForMesh(
  meshNodeName: string,
  layers: readonly AnatomicalLayer[],
  defaultSystemId?: AnatomicalSystemId | null,
): AnatomicalLayer | null {
  const normalized = meshNodeName.toLowerCase();
  const explicitMatch =
    layers.find(
      (layer) =>
        normalized.startsWith(layer.meshGroupKey.toLowerCase()) ||
        normalized.includes(layer.systemId.toLowerCase()),
    ) ?? null;

  if (explicitMatch) {
    return explicitMatch;
  }

  if (defaultSystemId) {
    return layers.find((layer) => layer.systemId === defaultSystemId) ?? null;
  }

  return null;
}

export function isSupportedModelFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ALLOWED_MODEL_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export interface LocalModelValidationResult {
  readonly valid: boolean;
  readonly error?: string;
}

const GLB_MAGIC_ASCII = 0x46546c67; // "glTF" little-endian

/**
 * Validates a user-selected local `.glb` or `.gltf` file before handing it
 * to Three.js GLTFLoader, catching empty files and invalid binary headers cleanly.
 */
export async function validateLocalModelFile(
  file: Pick<File, 'name' | 'size' | 'slice'>,
): Promise<LocalModelValidationResult> {
  if (!isSupportedModelFile(file.name)) {
    return {
      valid: false,
      error:
        'Unsupported file format. Please select a verified .glb or .gltf 3D model.',
    };
  }
  if (file.size <= 0) {
    return {
      valid: false,
      error: 'The selected 3D model file is empty (0 bytes).',
    };
  }
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.glb')) {
    if (file.size < 12) {
      return {
        valid: false,
        error: 'Invalid GLB file: file is too small to contain a glTF 2.0 header.',
      };
    }
    try {
      const header = await file.slice(0, 4).arrayBuffer();
      const magic = new DataView(header).getUint32(0, true);
      if (magic !== GLB_MAGIC_ASCII) {
        return {
          valid: false,
          error:
            'Invalid GLB file header. Please verify the file is a valid binary glTF 2.0 (.glb) model.',
        };
      }
    } catch {
      return {
        valid: false,
        error: 'Unable to read the selected GLB file header.',
      };
    }
  }
  return { valid: true };
}

export const anatomyAssetService = {
  getRegisteredModel(): AnatomyModel {
    return REGISTERED_ANATOMY_MODEL;
  },

  getRegisteredMuscularModel(): AnatomyModel {
    return REGISTERED_MUSCULAR_MODEL;
  },

  getSystems(): readonly AnatomicalSystem[] {
    return SIX_ANATOMICAL_SYSTEMS;
  },

  getSystemById(systemId: AnatomicalSystemId): AnatomicalSystem | null {
    return (
      SIX_ANATOMICAL_SYSTEMS.find((system) => system.id === systemId) ?? null
    );
  },

  getDefaultLayers(): readonly AnatomicalLayer[] {
    return SIX_SYSTEM_LAYERS;
  },
};
