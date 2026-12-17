import {
  ANATOMICAL_REFERENCE_SOURCES,
  MUSCLE_GROUP_LABELS,
  MUSCULAR_CONTEXT_MESH_SET,
  MUSCULAR_MESH_BY_NODE,
  MUSCULAR_MESH_REGISTRY,
  MUSCULAR_METADATA_RECORDS,
  MUSCULAR_REGION_LABELS,
  SKELETAL_MESH_BY_NODE,
} from '../data';
import type {
  AnatomicalAspect,
  AnatomicalReferenceSource,
  MuscleActionCategory,
  MuscleGroupId,
  MuscleLaterality,
  MuscleLayerDepth,
  MuscularGlbMeshMappingEntry,
  MuscularRegion,
  QuizDifficulty,
  RelatedBoneLink,
  ResolvedMuscularStructure,
  SupportedLocale,
} from '../types';
import { resolveLocalizedText } from '../types';
import { resolveSkeletalStructure } from './skeletalMetadataService';

function applyLateralityPrefix(
  baseName: string,
  laterality: MuscleLaterality,
): string {
  if (laterality === 'left') {
    return `Left ${baseName}`;
  }
  if (laterality === 'right') {
    return `Right ${baseName}`;
  }
  return baseName;
}

function resolveReferences(
  ids: readonly string[],
): readonly AnatomicalReferenceSource[] {
  return ids
    .map((id) => ANATOMICAL_REFERENCE_SOURCES[id])
    .filter(
      (ref): ref is AnatomicalReferenceSource => ref !== undefined,
    );
}

/**
 * Resolves canonical `relatedBoneIds` (e.g. `['clavicle', 'humerus', 'sternum']`)
 * into exact `skeletal.glb` node identifiers matching the selected muscle's laterality
 * (e.g. Left Pectoralis Major -> `clavicle.l`, `humerus.l`, `sternum`).
 */
export function resolveRelatedBoneLinks(
  relatedBoneIds: readonly string[],
  laterality: MuscleLaterality,
  locale: SupportedLocale = 'en',
): readonly RelatedBoneLink[] {
  const suffix =
    laterality === 'left' ? '.l' : laterality === 'right' ? '.r' : '';

  const links: RelatedBoneLink[] = [];
  for (const boneId of relatedBoneIds) {
    const sidedCandidate = suffix ? `${boneId}${suffix}` : boneId;
    const matchedNode =
      sidedCandidate in SKELETAL_MESH_BY_NODE
        ? sidedCandidate
        : boneId in SKELETAL_MESH_BY_NODE
          ? boneId
          : null;

    if (!matchedNode) {
      continue;
    }

    const resolvedBone = resolveSkeletalStructure(matchedNode, locale);
    links.push({
      skeletalGlbNodeName: matchedNode,
      label: resolvedBone.officialNameWithSide,
    });
  }

  return links;
}

function buildResolvedMuscularEntry(
  entry: MuscularGlbMeshMappingEntry,
  locale: SupportedLocale = 'en',
): ResolvedMuscularStructure {
  const record = entry.metadataId
    ? (MUSCULAR_METADATA_RECORDS[entry.metadataId] ?? null)
    : null;

  if (record) {
    const baseOfficial = resolveLocalizedText(record.officialName, locale);
    const officialNameWithSide = applyLateralityPrefix(
      baseOfficial,
      entry.laterality,
    );

    return {
      glbMeshName: entry.glbMeshName,
      regionKey: entry.regionKey,
      sourceName: entry.sourceName,
      laterality: entry.laterality,
      displayName: officialNameWithSide,
      officialNameWithSide,
      commonName: resolveLocalizedText(record.commonName, locale),
      latinName: record.latinName,
      region: record.region,
      muscleGroup: record.muscleGroup,
      aspect: record.aspect,
      layerDepth: record.layerDepth,
      verificationStatus: record.verificationStatus,
      record,
      relatedBoneLinks: resolveRelatedBoneLinks(
        record.relatedBoneIds,
        entry.laterality,
        locale,
      ),
      references: resolveReferences(record.referenceIds),
    };
  }

  const labelWithSide = applyLateralityPrefix(entry.label, entry.laterality);

  return {
    glbMeshName: entry.glbMeshName,
    regionKey: entry.regionKey,
    sourceName: entry.sourceName,
    laterality: entry.laterality,
    displayName: labelWithSide,
    officialNameWithSide: labelWithSide,
    commonName: null,
    latinName: null,
    region: entry.region,
    muscleGroup: entry.muscleGroup,
    aspect: entry.aspect,
    layerDepth: entry.layerDepth,
    verificationStatus: 'indexed-pending-review',
    record: null,
    relatedBoneLinks: [],
    references: resolveReferences(['z-anatomy-bp3d']),
  };
}

export function isMuscularContextMesh(meshNodeName: string): boolean {
  return MUSCULAR_CONTEXT_MESH_SET.has(meshNodeName);
}

export function isRegisteredMuscularMesh(meshNodeName: string): boolean {
  return meshNodeName in MUSCULAR_MESH_BY_NODE;
}

export function resolveMuscularStructure(
  glbMeshName: string,
  locale: SupportedLocale = 'en',
): ResolvedMuscularStructure | null {
  const entry = MUSCULAR_MESH_BY_NODE[glbMeshName];
  if (!entry) {
    return null;
  }
  return buildResolvedMuscularEntry(entry, locale);
}

export function getAllResolvedMuscularStructures(
  locale: SupportedLocale = 'en',
): readonly ResolvedMuscularStructure[] {
  return MUSCULAR_MESH_REGISTRY.map((entry) =>
    buildResolvedMuscularEntry(entry, locale),
  );
}

export interface MuscularSearchFilters {
  readonly query?: string;
  readonly region?: MuscularRegion | 'all';
  readonly muscleGroup?: MuscleGroupId | 'all';
  readonly laterality?: MuscleLaterality | 'all';
  readonly aspect?: AnatomicalAspect | 'all';
  readonly layerDepth?: Exclude<MuscleLayerDepth, 'context'> | 'all';
}

export function searchMuscularStructures(
  filters: MuscularSearchFilters = {},
  locale: SupportedLocale = 'en',
): readonly ResolvedMuscularStructure[] {
  const all = getAllResolvedMuscularStructures(locale);
  const trimmed = (filters.query ?? '').trim().toLowerCase();
  const tokens = trimmed.length > 0 ? trimmed.split(/\s+/) : [];

  return all
    .filter((item) => {
      if (
        filters.region &&
        filters.region !== 'all' &&
        item.region !== filters.region
      ) {
        return false;
      }
      if (
        filters.muscleGroup &&
        filters.muscleGroup !== 'all' &&
        item.muscleGroup !== filters.muscleGroup
      ) {
        return false;
      }
      if (
        filters.laterality &&
        filters.laterality !== 'all' &&
        item.laterality !== filters.laterality
      ) {
        return false;
      }
      if (
        filters.aspect &&
        filters.aspect !== 'all' &&
        item.aspect !== filters.aspect
      ) {
        return false;
      }
      if (
        filters.layerDepth &&
        filters.layerDepth !== 'all' &&
        item.layerDepth !== filters.layerDepth
      ) {
        return false;
      }
      if (tokens.length === 0) {
        return true;
      }

      const haystack = [
        item.officialNameWithSide,
        item.displayName,
        item.commonName ?? '',
        item.latinName ?? '',
        item.sourceName,
        item.regionKey,
        item.glbMeshName,
        item.laterality,
        MUSCULAR_REGION_LABELS[item.region],
        MUSCLE_GROUP_LABELS[item.muscleGroup],
        item.aspect,
        item.layerDepth,
      ]
        .join(' ')
        .toLowerCase();

      return tokens.every((token) => haystack.includes(token));
    })
    .sort((a, b) => {
      if (
        a.verificationStatus === 'verified-reference' &&
        b.verificationStatus !== 'verified-reference'
      ) {
        return -1;
      }
      if (
        a.verificationStatus !== 'verified-reference' &&
        b.verificationStatus === 'verified-reference'
      ) {
        return 1;
      }
      return a.displayName.localeCompare(b.displayName);
    });
}

export function getVerifiedMuscularQuizCandidates(
  difficulty: QuizDifficulty | 'all' = 'all',
  locale: SupportedLocale = 'en',
): readonly ResolvedMuscularStructure[] {
  return getAllResolvedMuscularStructures(locale).filter((item) => {
    if (item.verificationStatus !== 'verified-reference' || !item.record) {
      return false;
    }
    if (difficulty === 'all') {
      return true;
    }
    return item.record.difficulty === difficulty;
  });
}

export function getVerifiedMusclesForAction(
  action: MuscleActionCategory,
  laterality: MuscleLaterality = 'left',
  locale: SupportedLocale = 'en',
): readonly ResolvedMuscularStructure[] {
  return getAllResolvedMuscularStructures(locale).filter(
    (item) =>
      item.laterality === laterality &&
      item.verificationStatus === 'verified-reference' &&
      item.record !== null &&
      item.record.actionCategories.includes(action),
  );
}

export function findMuscularMeshByRegionAndSide(
  regionKey: string,
  laterality: MuscleLaterality = 'left',
): string | null {
  const entry = MUSCULAR_MESH_REGISTRY.find(
    (item) => item.regionKey === regionKey && item.laterality === laterality,
  );
  return entry?.glbMeshName ?? null;
}

export interface MuscularMappingAuditSummary {
  readonly totalRegisteredMeshes: number;
  readonly contextMeshCount: number;
  readonly uniqueAnatomicalRegions: number;
  readonly verifiedCanonicalRecords: number;
  readonly verifiedMeshCount: number;
  readonly indexedPendingMeshCount: number;
  readonly superficialMeshCount: number;
  readonly deepMeshCount: number;
  readonly tendonMeshCount: number;
}

export function getMuscularMappingAuditSummary(): MuscularMappingAuditSummary {
  const uniqueRegions = new Set<string>();
  let verifiedMeshCount = 0;
  let indexedPendingMeshCount = 0;
  let superficialMeshCount = 0;
  let deepMeshCount = 0;
  let tendonMeshCount = 0;

  for (const entry of MUSCULAR_MESH_REGISTRY) {
    uniqueRegions.add(entry.regionKey);
    if (entry.metadataId && entry.metadataId in MUSCULAR_METADATA_RECORDS) {
      verifiedMeshCount += 1;
    } else {
      indexedPendingMeshCount += 1;
    }
    if (entry.layerDepth === 'superficial') superficialMeshCount += 1;
    else if (entry.layerDepth === 'deep') deepMeshCount += 1;
    else if (entry.layerDepth === 'tendon') tendonMeshCount += 1;
  }

  return {
    totalRegisteredMeshes: MUSCULAR_MESH_REGISTRY.length,
    contextMeshCount: MUSCULAR_CONTEXT_MESH_SET.size,
    uniqueAnatomicalRegions: uniqueRegions.size,
    verifiedCanonicalRecords: Object.keys(MUSCULAR_METADATA_RECORDS).length,
    verifiedMeshCount,
    indexedPendingMeshCount,
    superficialMeshCount,
    deepMeshCount,
    tendonMeshCount,
  };
}
