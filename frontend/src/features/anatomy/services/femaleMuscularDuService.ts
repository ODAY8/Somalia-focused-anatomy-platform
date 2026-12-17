import {
  DU_FEMALE_STRUCTURE_BY_NODE,
  DU_FEMALE_STRUCTURE_REGISTRY,
  type DuFemaleLayerDepth,
  type DuFemaleLowerExtremityRegion,
  type DuFemaleStructureEntry,
  type DuFemaleTissueCategory,
} from '../data';

export interface DuFemaleSearchFilters {
  readonly query?: string;
  readonly category?: DuFemaleTissueCategory | 'all';
  readonly region?: DuFemaleLowerExtremityRegion | 'all';
  readonly laterality?: 'left' | 'right' | 'midline' | 'all';
  readonly layerDepth?: Exclude<DuFemaleLayerDepth, 'contextual'> | 'all';
}

export interface DuFemaleAuditSummary {
  readonly totalNodes: number;
  readonly muscleCount: number;
  readonly boneCount: number;
  readonly cartilageCount: number;
  readonly ligamentCount: number;
  readonly contextualCount: number;
}

export function isDuFemaleLowerExtremityNode(glbNodeName: string): boolean {
  return Boolean(DU_FEMALE_STRUCTURE_BY_NODE[glbNodeName]);
}

export function isDuFemaleMuscleNode(glbNodeName: string): boolean {
  return DU_FEMALE_STRUCTURE_BY_NODE[glbNodeName]?.tissueCategory === 'muscle';
}

export function resolveDuFemaleStructure(
  glbNodeName: string,
): DuFemaleStructureEntry | null {
  return DU_FEMALE_STRUCTURE_BY_NODE[glbNodeName] ?? null;
}

export function searchDuFemaleStructures(
  filters: DuFemaleSearchFilters = {},
): readonly DuFemaleStructureEntry[] {
  const normalizedQuery = (filters.query ?? '').trim().toLowerCase();
  const category = filters.category ?? 'muscle';
  const region = filters.region ?? 'all';
  const laterality = filters.laterality ?? 'all';
  const layerDepth = filters.layerDepth ?? 'all';

  return DU_FEMALE_STRUCTURE_REGISTRY.filter((entry) => {
    if (category !== 'all' && entry.tissueCategory !== category) {
      return false;
    }
    if (region !== 'all' && entry.region !== region) {
      return false;
    }
    if (laterality !== 'all' && entry.laterality !== laterality) {
      return false;
    }
    if (
      layerDepth !== 'all' &&
      (entry.tissueCategory !== 'muscle' || entry.layerDepth !== layerDepth)
    ) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      entry.displayNameWithSide.toLowerCase().includes(normalizedQuery) ||
      entry.displayName.toLowerCase().includes(normalizedQuery) ||
      entry.canonicalName.toLowerCase().includes(normalizedQuery) ||
      entry.canonicalId.toLowerCase().includes(normalizedQuery) ||
      entry.glbNodeName.toLowerCase().includes(normalizedQuery) ||
      entry.sourceFile.toLowerCase().includes(normalizedQuery)
    );
  });
}

export function getDuFemaleAuditSummary(): DuFemaleAuditSummary {
  let muscleCount = 0;
  let boneCount = 0;
  let cartilageCount = 0;
  let ligamentCount = 0;

  for (const entry of DU_FEMALE_STRUCTURE_REGISTRY) {
    if (entry.tissueCategory === 'muscle') muscleCount += 1;
    else if (entry.tissueCategory === 'bone') boneCount += 1;
    else if (entry.tissueCategory === 'cartilage') cartilageCount += 1;
    else if (entry.tissueCategory === 'ligament') ligamentCount += 1;
  }

  return {
    totalNodes: DU_FEMALE_STRUCTURE_REGISTRY.length,
    muscleCount,
    boneCount,
    cartilageCount,
    ligamentCount,
    contextualCount: boneCount + cartilageCount + ligamentCount,
  };
}
