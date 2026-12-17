import {
  ANATOMICAL_REFERENCE_SOURCES,
  FEMALE_SKELETAL_MESH_BY_NODE,
  FEMALE_SKELETAL_MESH_REGISTRY,
  SKELETAL_MESH_BY_NODE,
  SKELETAL_MESH_REGISTRY,
  SKELETAL_METADATA_RECORDS,
  SKELETAL_REGION_LABELS,
  type FemaleSkeletalMeshEntry,
} from '../data';
import type {
  AnatomicalReferenceSource,
  GlbMeshMappingEntry,
  ResolvedSkeletalStructure,
  SkeletalLaterality,
  SkeletalRegion,
  SupportedLocale,
} from '../types';
import { resolveLocalizedText } from '../types';
import { formatMeshDisplayName } from './anatomyAssetService';

function applyLateralityPrefix(
  baseName: string,
  laterality: SkeletalLaterality,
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

function buildResolvedFromEntry(
  entry: GlbMeshMappingEntry,
  locale: SupportedLocale = 'en',
): ResolvedSkeletalStructure {
  const record = entry.metadataId
    ? (SKELETAL_METADATA_RECORDS[entry.metadataId] ?? null)
    : null;

  if (record) {
    const baseOfficial = resolveLocalizedText(record.officialName, locale);
    const officialNameWithSide = applyLateralityPrefix(
      baseOfficial,
      entry.laterality,
    );

    return {
      glbNodeName: entry.glbNodeName,
      glbId: entry.glbId,
      laterality: entry.laterality,
      displayName: officialNameWithSide,
      officialNameWithSide,
      commonName: resolveLocalizedText(record.commonName, locale),
      latinName: record.latinName,
      region: record.region,
      classification: record.classification,
      isCompositeGroup: entry.isCompositeGroup || record.isCompositeGroup,
      verificationStatus: record.verificationStatus,
      mappingNote: entry.mappingNote,
      record,
      references: resolveReferences(record.referenceIds),
    };
  }

  const derivedName = formatMeshDisplayName(
    entry.glbId,
    entry.laterality === 'left'
      ? 'l'
      : entry.laterality === 'right'
        ? 'r'
        : 'm',
  );

  return {
    glbNodeName: entry.glbNodeName,
    glbId: entry.glbId,
    laterality: entry.laterality,
    displayName: derivedName,
    officialNameWithSide: derivedName,
    commonName: null,
    latinName: null,
    region: entry.region,
    classification: entry.classification,
    isCompositeGroup: entry.isCompositeGroup,
    verificationStatus: 'indexed-pending-review',
    mappingNote: entry.mappingNote,
    record: null,
    references: resolveReferences(['z-anatomy-bp3d']),
  };
}

function buildResolvedFromFemaleEntry(
  entry: FemaleSkeletalMeshEntry,
  locale: SupportedLocale = 'en',
): ResolvedSkeletalStructure {
  const record = entry.metadataId
    ? (SKELETAL_METADATA_RECORDS[entry.metadataId] ?? null)
    : null;
  const officialNameWithSide = applyLateralityPrefix(
    entry.displayTitle,
    entry.laterality,
  );

  // Exclude z-anatomy-bp3d from NIH HRA (CC BY 4.0) female references to preserve license separation.
  const textbookRefIds = record
    ? record.referenceIds.filter((id) => id !== 'z-anatomy-bp3d')
    : [];
  const referenceIds = Array.from(new Set([...textbookRefIds, 'nih-hra-v15']));

  if (record) {
    return {
      glbNodeName: entry.glbNodeName,
      glbId: entry.glbId,
      laterality: entry.laterality,
      displayName: officialNameWithSide,
      officialNameWithSide,
      commonName: resolveLocalizedText(record.commonName, locale),
      latinName: record.latinName,
      region: entry.region,
      classification: entry.classification,
      isCompositeGroup: false,
      verificationStatus: record.verificationStatus,
      mappingNote: entry.mappingNote,
      record,
      references: resolveReferences(referenceIds),
    };
  }

  return {
    glbNodeName: entry.glbNodeName,
    glbId: entry.glbId,
    laterality: entry.laterality,
    displayName: officialNameWithSide,
    officialNameWithSide,
    commonName: null,
    latinName: null,
    region: entry.region,
    classification: entry.classification,
    isCompositeGroup: false,
    verificationStatus: 'indexed-pending-review',
    mappingNote: entry.mappingNote,
    record: null,
    references: resolveReferences(['nih-hra-v15']),
  };
}

/**
 * Resolves any GLB node name (Male skeletal.glb or Female skeletal-female.glb)
 * into a structured anatomical record. Never invents medical claims for unmapped meshes.
 */
export function resolveSkeletalStructure(
  glbNodeName: string,
  locale: SupportedLocale = 'en',
): ResolvedSkeletalStructure {
  const entry = SKELETAL_MESH_BY_NODE[glbNodeName];
  if (entry) {
    return buildResolvedFromEntry(entry, locale);
  }

  const femaleEntry = FEMALE_SKELETAL_MESH_BY_NODE[glbNodeName];
  if (femaleEntry) {
    return buildResolvedFromFemaleEntry(femaleEntry, locale);
  }

  const inferredLaterality: SkeletalLaterality = /\.l$/i.test(glbNodeName)
    ? 'left'
    : /\.r$/i.test(glbNodeName)
      ? 'right'
      : 'midline';

  const fallbackName = formatMeshDisplayName(glbNodeName);

  return {
    glbNodeName,
    glbId: glbNodeName.replace(/\.(l|r)$/i, ''),
    laterality: inferredLaterality,
    displayName: fallbackName,
    officialNameWithSide: fallbackName,
    commonName: null,
    latinName: null,
    region: 'cranium',
    classification: 'unclassified',
    isCompositeGroup: false,
    verificationStatus: 'unmapped',
    mappingNote:
      'Mesh node is not in the verified skeletal.glb registry (unmatched structure).',
    record: null,
    references: [],
  };
}

export function getAllResolvedSkeletalStructures(
  locale: SupportedLocale = 'en',
): readonly ResolvedSkeletalStructure[] {
  return SKELETAL_MESH_REGISTRY.map((entry) =>
    buildResolvedFromEntry(entry, locale),
  );
}

export function searchSkeletalStructures(
  query: string,
  regionFilter: SkeletalRegion | 'all' = 'all',
  locale: SupportedLocale = 'en',
): readonly ResolvedSkeletalStructure[] {
  const all = getAllResolvedSkeletalStructures(locale);
  const trimmed = query.trim().toLowerCase();
  const tokens = trimmed.length > 0 ? trimmed.split(/\s+/) : [];

  return all
    .filter((item) => {
      if (regionFilter !== 'all' && item.region !== regionFilter) {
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
        item.glbNodeName,
        item.glbId,
        item.laterality,
        SKELETAL_REGION_LABELS[item.region],
      ]
        .join(' ')
        .toLowerCase();

      return tokens.every((token) => haystack.includes(token));
    })
    .sort((a, b) => {
      // Prioritize verified reference records first, then alphabetical by display name.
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

export function getAllResolvedFemaleSkeletalStructures(
  locale: SupportedLocale = 'en',
): readonly ResolvedSkeletalStructure[] {
  return FEMALE_SKELETAL_MESH_REGISTRY.map((entry) =>
    buildResolvedFromFemaleEntry(entry, locale),
  );
}

export function searchFemaleSkeletalStructures(
  query: string,
  regionFilter: SkeletalRegion | 'all' = 'all',
  locale: SupportedLocale = 'en',
): readonly ResolvedSkeletalStructure[] {
  const all = getAllResolvedFemaleSkeletalStructures(locale);
  const trimmed = query.trim().toLowerCase();
  const tokens = trimmed.length > 0 ? trimmed.split(/\s+/) : [];

  return all
    .filter((item) => {
      if (regionFilter !== 'all' && item.region !== regionFilter) {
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
        item.glbNodeName,
        item.glbId,
        item.laterality,
        SKELETAL_REGION_LABELS[item.region],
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

export function getVerifiedFemaleSkeletalQuizCandidates(
  locale: SupportedLocale = 'en',
): readonly ResolvedSkeletalStructure[] {
  return getAllResolvedFemaleSkeletalStructures(locale).filter(
    (item) => item.verificationStatus === 'verified-reference',
  );
}

export function getFemaleSkeletalMappingAuditSummary(): SkeletalMappingAuditSummary {
  let verifiedReferenceNodes = 0;
  let indexedPendingReviewNodes = 0;

  for (const entry of FEMALE_SKELETAL_MESH_REGISTRY) {
    if (entry.metadataId && entry.metadataId in SKELETAL_METADATA_RECORDS) {
      verifiedReferenceNodes += 1;
    } else {
      indexedPendingReviewNodes += 1;
    }
  }

  return {
    totalRegisteredNodes: FEMALE_SKELETAL_MESH_REGISTRY.length,
    verifiedReferenceNodes,
    indexedPendingReviewNodes,
    compositeGroupNodes: 0,
    nonOsseousNodes: 0,
  };
}

export function getVerifiedQuizCandidates(
  locale: SupportedLocale = 'en',
): readonly ResolvedSkeletalStructure[] {
  return getAllResolvedSkeletalStructures(locale).filter(
    (item) =>
      item.verificationStatus === 'verified-reference' &&
      !item.isCompositeGroup,
  );
}

export interface SkeletalMappingAuditSummary {
  readonly totalRegisteredNodes: number;
  readonly verifiedReferenceNodes: number;
  readonly indexedPendingReviewNodes: number;
  readonly compositeGroupNodes: number;
  readonly nonOsseousNodes: number;
}

export function getSkeletalMappingAuditSummary(): SkeletalMappingAuditSummary {
  let verifiedReferenceNodes = 0;
  let indexedPendingReviewNodes = 0;
  let compositeGroupNodes = 0;
  let nonOsseousNodes = 0;

  for (const entry of SKELETAL_MESH_REGISTRY) {
    if (entry.metadataId && entry.metadataId in SKELETAL_METADATA_RECORDS) {
      verifiedReferenceNodes += 1;
    } else {
      indexedPendingReviewNodes += 1;
    }
    if (entry.isCompositeGroup) {
      compositeGroupNodes += 1;
    }
    if (
      entry.classification === 'cartilage' ||
      entry.classification === 'dentition'
    ) {
      nonOsseousNodes += 1;
    }
  }

  return {
    totalRegisteredNodes: SKELETAL_MESH_REGISTRY.length,
    verifiedReferenceNodes,
    indexedPendingReviewNodes,
    compositeGroupNodes,
    nonOsseousNodes,
  };
}
