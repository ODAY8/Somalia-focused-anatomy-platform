import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Box,
  ExternalLink,
  Filter,
  Highlighter,
  RotateCcw,
} from 'lucide-react';
import type { Gender } from '../types/anatomy';
import type { EducationalDomainSystem } from '../types/anatomyExplanation';
import type { RelationshipCategory } from '../types/anatomyRelationship';
import {
  formatRelationshipTypeLabel,
  getRelationshipsForConcept,
  RELATIONSHIP_CATEGORY_LABELS,
  type IndexedRelationshipGraph,
  type RelationshipDirection,
} from '../utils/anatomyRelationshipGraph';
import { AnatomyRelationshipGraph } from './AnatomyRelationshipGraph';

interface AnatomyRelationshipsPanelProps {
  canonicalConceptId: string | null;
  selectedLabel: string;
  graph: IndexedRelationshipGraph;
  gender: Gender;
  availableCanonicalIdsForGender: Set<string>;
  highlightedRelatedConceptId: string | null;
  originConceptId: string | null;
  resolveConceptLabel: (cid: string) => string;
  onHighlightRelatedConcept: (cid: string | null) => void;
  onFocusAndInspectRelated: (cid: string) => void;
  onReturnToOriginal: () => void;
}

const CATEGORIES: RelationshipCategory[] = [
  'attachments',
  'blood_supply',
  'nerve_supply',
  'spatial',
  'organ',
  'other',
];

export const AnatomyRelationshipsPanel: React.FC<AnatomyRelationshipsPanelProps> = React.memo(
  ({
    canonicalConceptId,
    selectedLabel,
    graph,
    gender,
    availableCanonicalIdsForGender,
    highlightedRelatedConceptId,
    originConceptId,
    resolveConceptLabel,
    onHighlightRelatedConcept,
    onFocusAndInspectRelated,
    onReturnToOriginal,
  }) => {
    const [systemFilter, setSystemFilter] = useState<EducationalDomainSystem | 'all'>('all');
    const [categoryFilter, setCategoryFilter] = useState<RelationshipCategory | 'all'>('all');
    const [directionFilter, setDirectionFilter] = useState<RelationshipDirection | 'all'>('all');

    const edges = useMemo(
      () =>
        getRelationshipsForConcept(graph, canonicalConceptId, {
          system: systemFilter,
          category: categoryFilter,
          direction: directionFilter,
        }),
      [graph, canonicalConceptId, systemFilter, categoryFilter, directionFilter]
    );

    const grouped = useMemo(() => {
      const map: Partial<Record<RelationshipCategory, typeof edges>> = {};
      for (const e of edges) {
        const list = map[e.relationship.category] ?? [];
        list.push(e);
        map[e.relationship.category] = list;
      }
      return map;
    }, [edges]);

    const hasActiveFilters =
      systemFilter !== 'all' || categoryFilter !== 'all' || directionFilter !== 'all';

    if (!canonicalConceptId) {
      return (
        <div className="text-xs italic text-slate-400">
          Select an anatomical structure to explore its documented relationships.
        </div>
      );
    }

    return (
      <div
        data-testid="anatomy-relationships-panel"
        data-canonical-id={canonicalConceptId}
        className="space-y-3 text-xs"
      >
        {/* Return to Original & Clear Highlight Actions */}
        {(originConceptId && originConceptId !== canonicalConceptId) ||
        highlightedRelatedConceptId ? (
          <div className="flex flex-wrap items-center justify-between gap-1.5">
            {originConceptId && originConceptId !== canonicalConceptId && (
              <button
                type="button"
                data-testid="return-origin-structure-btn"
                onClick={onReturnToOriginal}
                className="inline-flex items-center gap-1 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 text-[10px] font-medium text-cyan-200 hover:bg-cyan-500/25"
              >
                <ArrowLeft className="h-3 w-3" />
                Return to {resolveConceptLabel(originConceptId)}
              </button>
            )}
            {highlightedRelatedConceptId && (
              <button
                type="button"
                data-testid="clear-related-highlight-btn"
                onClick={() => onHighlightRelatedConcept(null)}
                className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/15 px-2 py-1 text-[10px] font-medium text-amber-200 hover:bg-amber-500/25"
              >
                <RotateCcw className="h-3 w-3" />
                Clear Related Highlight
              </button>
            )}
          </div>
        ) : null}

        {/* Interactive Relationship Graph */}
        <AnatomyRelationshipGraph
          centerConceptId={canonicalConceptId}
          centerLabel={selectedLabel}
          edges={edges}
          graph={graph}
          resolveConceptLabel={resolveConceptLabel}
          availableCanonicalIdsForGender={availableCanonicalIdsForGender}
          onSelectRelatedConcept={onFocusAndInspectRelated}
        />

        {/* Compact Filter Bar */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2 space-y-2">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider">
              <Filter className="h-3 w-3 text-cyan-400" />
              Filters ({edges.length})
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                data-testid="reset-relationship-filters-btn"
                onClick={() => {
                  setSystemFilter('all');
                  setCategoryFilter('all');
                  setDirectionFilter('all');
                }}
                className="text-cyan-300 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <select
              data-testid="rel-filter-category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as RelationshipCategory | 'all')}
              className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
            >
              <option value="all">All categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {RELATIONSHIP_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
            <select
              data-testid="rel-filter-system"
              value={systemFilter}
              onChange={(e) => setSystemFilter(e.target.value as EducationalDomainSystem | 'all')}
              className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
            >
              <option value="all">All systems</option>
              <option value="skeletal">Skeletal</option>
              <option value="muscular">Muscular</option>
              <option value="cardiovascular">Cardiovascular</option>
              <option value="nervous">Nervous</option>
              <option value="respiratory">Respiratory</option>
              <option value="digestive">Digestive</option>
              <option value="urinary">Urinary</option>
              <option value="reproductive">Reproductive</option>
            </select>
            <select
              data-testid="rel-filter-direction"
              value={directionFilter}
              onChange={(e) => setDirectionFilter(e.target.value as RelationshipDirection | 'all')}
              className="rounded border border-slate-800 bg-slate-950 px-1.5 py-1 text-[10px] text-slate-200"
            >
              <option value="all">Both directions</option>
              <option value="outgoing">Outgoing →</option>
              <option value="incoming">Incoming ←</option>
            </select>
          </div>
        </div>

        {/* Categorized Relationship List (Only Non-Empty Categories Shown) */}
        {edges.length === 0 ? (
          <div
            data-testid="relationships-empty-notice"
            className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-[11px] italic text-slate-400"
          >
            {hasActiveFilters
              ? 'No documented relationships match the active filters.'
              : 'Anatomical relationships for this structure are not yet documented.'}
          </div>
        ) : (
          <div className="space-y-3">
            {CATEGORIES.map((cat) => {
              const list = grouped[cat];
              if (!list || list.length === 0) return null;
              return (
                <div key={cat} className="space-y-1.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {RELATIONSHIP_CATEGORY_LABELS[cat]} ({list.length})
                  </div>
                  {list.map((edge) => {
                    const rel = edge.relationship;
                    const relatedName = resolveConceptLabel(edge.relatedConceptId);
                    const inGender = availableCanonicalIdsForGender.has(edge.relatedConceptId);
                    const isHighlighted = highlightedRelatedConceptId === edge.relatedConceptId;

                    return (
                      <div
                        key={rel.relationshipId}
                        data-testid={`relationship-card-${rel.relationshipId}`}
                        className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-semibold text-slate-100">{relatedName}</span>
                          <div className="flex items-center gap-1">
                            <span className="rounded-full border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[9px] capitalize text-cyan-200">
                              {edge.direction === 'outgoing' ? '→ ' : '← '}
                              {formatRelationshipTypeLabel(rel.relationshipType)}
                            </span>
                            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[9px] text-amber-200">
                              Pending review
                            </span>
                          </div>
                        </div>

                        <p className="text-[11px] leading-relaxed text-slate-300">
                          {rel.relationshipDescription}
                        </p>

                        <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] text-slate-500">
                          <span>
                            {rel.isDirectConnection ? 'Direct connection' : 'Spatial proximity'} ·{' '}
                            {rel.spatialContext}
                          </span>
                          {rel.evidenceReferences[0] && (
                            <a
                              href={rel.evidenceReferences[0].directUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-cyan-300 hover:underline"
                            >
                              <span>Source</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div>

                        {inGender ? (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              data-testid={`highlight-related-${edge.relatedConceptId}`}
                              onClick={() =>
                                onHighlightRelatedConcept(
                                  isHighlighted ? null : edge.relatedConceptId
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[10px] font-medium transition ${
                                isHighlighted
                                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-100'
                                  : 'border-slate-700 bg-slate-950 text-slate-200 hover:border-amber-400/50 hover:text-amber-200'
                              }`}
                            >
                              <Highlighter className="h-2.5 w-2.5" />
                              {isHighlighted ? 'Highlighted' : 'Highlight in 3D'}
                            </button>
                            <button
                              type="button"
                              data-testid={`inspect-related-${edge.relatedConceptId}`}
                              onClick={() => onFocusAndInspectRelated(edge.relatedConceptId)}
                              className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[10px] font-medium text-cyan-100 hover:bg-cyan-500/25"
                            >
                              <Box className="h-2.5 w-2.5" />
                              Focus &amp; Inspect
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1 text-[10px] text-amber-300/90">
                            <AlertCircle className="h-3 w-3" />
                            Not available in {gender} 3D model
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }
);

AnatomyRelationshipsPanel.displayName = 'AnatomyRelationshipsPanel';
