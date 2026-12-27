import type { EducationalDomainSystem } from '../types/anatomyExplanation';
import type {
  AnatomyRelationshipRecord,
  AnatomyRelationshipsDatabase,
  RelationshipCategory,
  RelationshipEvidenceStatus,
  RelationshipType,
} from '../types/anatomyRelationship';

export type RelationshipDirection = 'outgoing' | 'incoming';

export interface DirectedRelationshipEdge {
  relationship: AnatomyRelationshipRecord;
  direction: RelationshipDirection;
  /** The related structure on the opposite end from the queried canonicalConceptId */
  relatedConceptId: string;
}

export interface RelationshipFilterOptions {
  system?: EducationalDomainSystem | 'all';
  category?: RelationshipCategory | 'all';
  direction?: RelationshipDirection | 'all';
  evidenceStatus?: RelationshipEvidenceStatus | 'all';
  relationshipType?: RelationshipType | 'all';
}

export interface IndexedRelationshipGraph {
  version: string;
  totalRelationships: number;
  outgoingByConcept: Map<string, AnatomyRelationshipRecord[]>;
  incomingByConcept: Map<string, AnatomyRelationshipRecord[]>;
}

/**
 * Builds an O(1) indexed relationship graph once on load, filtering out any
 * duplicate IDs, self-loops, or archived/invalid canonical concepts.
 */
export function buildRelationshipGraphIndex(
  db: AnatomyRelationshipsDatabase | null,
  validActiveConceptIds?: Set<string>
): IndexedRelationshipGraph {
  const outgoingByConcept = new Map<string, AnatomyRelationshipRecord[]>();
  const incomingByConcept = new Map<string, AnatomyRelationshipRecord[]>();
  const seenIds = new Set<string>();
  let totalRelationships = 0;

  if (!db?.relationships) {
    return { version: 'empty', totalRelationships: 0, outgoingByConcept, incomingByConcept };
  }

  for (const rel of db.relationships) {
    if (!rel.relationshipId || seenIds.has(rel.relationshipId)) continue;
    if (rel.sourceConceptId === rel.targetConceptId) continue;
    if (
      rel.sourceConceptId.startsWith('legacy_ecorche:') ||
      rel.targetConceptId.startsWith('legacy_ecorche:')
    ) {
      continue;
    }
    if (
      validActiveConceptIds &&
      validActiveConceptIds.size > 0 &&
      (!validActiveConceptIds.has(rel.sourceConceptId) ||
        !validActiveConceptIds.has(rel.targetConceptId))
    ) {
      continue;
    }

    seenIds.add(rel.relationshipId);
    totalRelationships += 1;

    const outList = outgoingByConcept.get(rel.sourceConceptId);
    if (outList) outList.push(rel);
    else outgoingByConcept.set(rel.sourceConceptId, [rel]);

    const inList = incomingByConcept.get(rel.targetConceptId);
    if (inList) inList.push(rel);
    else incomingByConcept.set(rel.targetConceptId, [rel]);
  }

  return {
    version: db.version,
    totalRelationships,
    outgoingByConcept,
    incomingByConcept,
  };
}

/**
 * Retrieves all incoming & outgoing relationships for a canonical concept in O(1)
 * while preserving the exact original edge direction.
 */
export function getRelationshipsForConcept(
  graph: IndexedRelationshipGraph,
  canonicalConceptId: string | null,
  filters: RelationshipFilterOptions = {}
): DirectedRelationshipEdge[] {
  if (!canonicalConceptId) return [];

  const edges: DirectedRelationshipEdge[] = [];
  const dirFilter = filters.direction ?? 'all';

  if (dirFilter === 'all' || dirFilter === 'outgoing') {
    const outList = graph.outgoingByConcept.get(canonicalConceptId) ?? [];
    for (const rel of outList) {
      edges.push({
        relationship: rel,
        direction: 'outgoing',
        relatedConceptId: rel.targetConceptId,
      });
    }
  }

  if (dirFilter === 'all' || dirFilter === 'incoming') {
    const inList = graph.incomingByConcept.get(canonicalConceptId) ?? [];
    for (const rel of inList) {
      edges.push({
        relationship: rel,
        direction: 'incoming',
        relatedConceptId: rel.sourceConceptId,
      });
    }
  }

  return edges.filter(({ relationship }) => {
    if (filters.system && filters.system !== 'all' && relationship.anatomicalSystem !== filters.system) {
      return false;
    }
    if (filters.category && filters.category !== 'all' && relationship.category !== filters.category) {
      return false;
    }
    if (
      filters.evidenceStatus &&
      filters.evidenceStatus !== 'all' &&
      relationship.evidenceStatus !== filters.evidenceStatus
    ) {
      return false;
    }
    if (
      filters.relationshipType &&
      filters.relationshipType !== 'all' &&
      relationship.relationshipType !== filters.relationshipType
    ) {
      return false;
    }
    return true;
  });
}

export const RELATIONSHIP_CATEGORY_LABELS: Record<RelationshipCategory, string> = {
  attachments: 'Attachments & Articulations',
  blood_supply: 'Blood Supply & Drainage',
  nerve_supply: 'Nerve Supply & Innervation',
  spatial: 'Spatial Relationships',
  organ: 'Organ & Tract Relationships',
  other: 'Other Connections',
};

export function formatRelationshipTypeLabel(rtype: RelationshipType): string {
  return rtype.replace(/_/g, ' ');
}
