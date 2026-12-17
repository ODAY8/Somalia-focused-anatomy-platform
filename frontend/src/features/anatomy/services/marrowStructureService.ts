import {
  MARROW_STRUCTURE_BY_NODE,
  MARROW_STRUCTURE_INDEX,
  type MarrowStructureEntry,
  type MarrowStructureSubcategory,
  type MarrowSystemKey,
} from '../data';
import type {
  AnatomicalRepresentation,
  AnatomicalSystemId,
} from '../types';

export interface MarrowStructureSearchFilters {
  readonly query?: string;
  readonly systemId?: AnatomicalSystemId | 'all';
  readonly marrowSystemKey?: MarrowSystemKey | 'all';
  readonly subcategory?: MarrowStructureSubcategory | 'all';
  readonly representation?: AnatomicalRepresentation | 'all';
  readonly laterality?: 'left' | 'right' | 'midline' | 'all';
}

export interface MarrowAuditSummary {
  readonly totalNodes: number;
  readonly maleNodes: number;
  readonly femaleNodes: number;
  readonly perFileCounts: Readonly<Record<string, number>>;
  readonly uniqueCanonicalIds: number;
}

export function isMarrowIndexedNode(glbNodeName: string): boolean {
  return Boolean(MARROW_STRUCTURE_BY_NODE[glbNodeName]);
}

export function resolveMarrowStructure(
  glbNodeName: string,
): MarrowStructureEntry | null {
  return MARROW_STRUCTURE_BY_NODE[glbNodeName] ?? null;
}

export function searchMarrowStructures(
  filters: MarrowStructureSearchFilters = {},
): readonly MarrowStructureEntry[] {
  const normalizedQuery = (filters.query ?? '').trim().toLowerCase();
  const systemId = filters.systemId ?? 'all';
  const marrowSystemKey = filters.marrowSystemKey ?? 'all';
  const subcategory = filters.subcategory ?? 'all';
  const representation = filters.representation ?? 'all';
  const laterality = filters.laterality ?? 'all';

  return MARROW_STRUCTURE_INDEX.filter((entry) => {
    if (systemId !== 'all' && entry.systemId !== systemId) {
      return false;
    }
    if (
      marrowSystemKey !== 'all' &&
      entry.marrowSystemKey !== marrowSystemKey
    ) {
      return false;
    }
    if (subcategory !== 'all' && entry.subcategory !== subcategory) {
      return false;
    }
    if (representation !== 'all' && entry.representation !== representation) {
      return false;
    }
    if (laterality !== 'all' && entry.laterality !== laterality) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      entry.displayNameWithSide.toLowerCase().includes(normalizedQuery) ||
      entry.displayName.toLowerCase().includes(normalizedQuery) ||
      entry.canonicalId.toLowerCase().includes(normalizedQuery) ||
      entry.glbNodeName.toLowerCase().includes(normalizedQuery)
    );
  });
}

/**
 * Returns the sorted canonical IDs present in BOTH Male and Female Marrow .lo
 * assets for a given anatomical system (for cross-sex Compare Mode matching).
 */
export function getMarrowSharedCanonicalIds(
  systemId: AnatomicalSystemId,
): readonly string[] {
  const maleIds = new Set<string>();
  const femaleIds = new Set<string>();

  for (const entry of MARROW_STRUCTURE_INDEX) {
    if (entry.systemId !== systemId) continue;
    if (entry.representation === 'male') maleIds.add(entry.canonicalId);
    else femaleIds.add(entry.canonicalId);
  }

  return Array.from(femaleIds)
    .filter((id) => maleIds.has(id))
    .sort();
}

export function getMarrowAuditSummary(): MarrowAuditSummary {
  let maleNodes = 0;
  let femaleNodes = 0;
  const perFileCounts: Record<string, number> = {};
  const uniqueIds = new Set<string>();

  for (const entry of MARROW_STRUCTURE_INDEX) {
    if (entry.representation === 'male') maleNodes += 1;
    else femaleNodes += 1;
    perFileCounts[entry.sourceGlb] = (perFileCounts[entry.sourceGlb] ?? 0) + 1;
    uniqueIds.add(entry.canonicalId);
  }

  return {
    totalNodes: MARROW_STRUCTURE_INDEX.length,
    maleNodes,
    femaleNodes,
    perFileCounts,
    uniqueCanonicalIds: uniqueIds.size,
  };
}
