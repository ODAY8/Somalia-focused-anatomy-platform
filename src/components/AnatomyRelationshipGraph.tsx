import React, { useMemo, useState } from 'react';
import { GitFork, PlusCircle } from 'lucide-react';
import {
  formatRelationshipTypeLabel,
  getRelationshipsForConcept,
  type DirectedRelationshipEdge,
  type IndexedRelationshipGraph,
} from '../utils/anatomyRelationshipGraph';

interface AnatomyRelationshipGraphProps {
  centerConceptId: string;
  centerLabel: string;
  edges: DirectedRelationshipEdge[];
  graph: IndexedRelationshipGraph;
  resolveConceptLabel: (cid: string) => string;
  availableCanonicalIdsForGender: Set<string>;
  onSelectRelatedConcept: (cid: string) => void;
}

const MAX_LEVEL1_NODES = 8;

export const AnatomyRelationshipGraph: React.FC<AnatomyRelationshipGraphProps> = React.memo(
  ({
    centerConceptId,
    centerLabel,
    edges,
    graph,
    resolveConceptLabel,
    availableCanonicalIdsForGender,
    onSelectRelatedConcept,
  }) => {
    const [expandedNodeId, setExpandedNodeId] = useState<string | null>(null);

    // Deduplicate related nodes for clean 1-hop radial layout (clamped to prevent clutter)
    const uniqueEdges = useMemo(() => {
      const seen = new Set<string>();
      const out: DirectedRelationshipEdge[] = [];
      for (const e of edges) {
        if (seen.has(e.relatedConceptId)) continue;
        seen.add(e.relatedConceptId);
        out.push(e);
        if (out.length >= MAX_LEVEL1_NODES) break;
      }
      return out;
    }, [edges]);

    // Optional single-node 2nd-hop expansion (strictly 1 level at a time, max 4 nodes)
    const level2Edges = useMemo(() => {
      if (!expandedNodeId) return [];
      return getRelationshipsForConcept(graph, expandedNodeId)
        .filter((e) => e.relatedConceptId !== centerConceptId)
        .slice(0, 4);
    }, [expandedNodeId, graph, centerConceptId]);

    if (uniqueEdges.length === 0) return null;

    const width = 340;
    const height = 210;
    const cx = width / 2;
    const cy = height / 2;
    const rx = 122;
    const ry = 76;

    return (
      <div
        data-testid="anatomy-relationship-graph"
        className="rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
          <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-cyan-300">
            <GitFork className="h-3 w-3" />
            Relationship Map (1-Hop)
          </span>
          <span className="text-slate-400">
            Solid = direct · Dashed = spatial proximity
          </span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full rounded-lg border border-slate-800/80 bg-slate-950/80"
          role="img"
          aria-label={`Anatomical relationship diagram for ${centerLabel}`}
        >
          {/* Edges */}
          {uniqueEdges.map((edge, idx) => {
            const angle = (idx / uniqueEdges.length) * Math.PI * 2 - Math.PI / 2;
            const nx = cx + Math.cos(angle) * rx;
            const ny = cy + Math.sin(angle) * ry;
            const isDirect = edge.relationship.isDirectConnection;
            return (
              <line
                key={edge.relationship.relationshipId}
                x1={cx}
                y1={cy}
                x2={nx}
                y2={ny}
                stroke={isDirect ? '#22d3ee' : '#64748b'}
                strokeWidth={isDirect ? 1.5 : 1.1}
                strokeDasharray={isDirect ? undefined : '4 3'}
                strokeOpacity={0.8}
              />
            );
          })}

          {/* Center Selected Structure Node */}
          <g>
            <rect
              x={cx - 56}
              y={cy - 14}
              width={112}
              height={28}
              rx={8}
              fill="#083344"
              stroke="#22d3ee"
              strokeWidth={1.5}
            />
            <text
              x={cx}
              y={cy + 3}
              textAnchor="middle"
              fill="#f8fafc"
              fontSize={9}
              fontWeight={600}
            >
              {centerLabel.length > 18 ? `${centerLabel.slice(0, 17)}…` : centerLabel}
            </text>
          </g>

          {/* 1-Hop Related Nodes */}
          {uniqueEdges.map((edge, idx) => {
            const angle = (idx / uniqueEdges.length) * Math.PI * 2 - Math.PI / 2;
            const nx = cx + Math.cos(angle) * rx;
            const ny = cy + Math.sin(angle) * ry;
            const label = resolveConceptLabel(edge.relatedConceptId);
            const inGender = availableCanonicalIdsForGender.has(edge.relatedConceptId);
            const dirArrow = edge.direction === 'outgoing' ? '→' : '←';

            return (
              <g
                key={edge.relatedConceptId}
                data-testid={`graph-node-${edge.relatedConceptId}`}
                style={{ cursor: inGender ? 'pointer' : 'default' }}
                onClick={() => {
                  if (inGender) onSelectRelatedConcept(edge.relatedConceptId);
                }}
              >
                <rect
                  x={nx - 46}
                  y={ny - 12}
                  width={92}
                  height={24}
                  rx={6}
                  fill={inGender ? '#0f172a' : '#1e293b'}
                  stroke={inGender ? '#f59e0b' : '#475569'}
                  strokeWidth={1}
                />
                <text
                  x={nx}
                  y={ny + 3}
                  textAnchor="middle"
                  fill={inGender ? '#fef3c7' : '#94a3b8'}
                  fontSize={8}
                >
                  {dirArrow} {label.length > 13 ? `${label.slice(0, 12)}…` : label}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Controlled 1-Level Expansion Picker */}
        <div className="flex flex-wrap items-center gap-1 text-[10px]">
          <span className="inline-flex items-center gap-1 text-slate-400">
            <PlusCircle className="h-3 w-3 text-cyan-400" />
            Expand +1 level:
          </span>
          {uniqueEdges.slice(0, 4).map((edge) => (
            <button
              key={edge.relatedConceptId}
              type="button"
              data-testid={`expand-node-${edge.relatedConceptId}`}
              onClick={() =>
                setExpandedNodeId((prev) =>
                  prev === edge.relatedConceptId ? null : edge.relatedConceptId
                )
              }
              className={`rounded border px-1.5 py-0.5 transition ${
                expandedNodeId === edge.relatedConceptId
                  ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
              }`}
            >
              {resolveConceptLabel(edge.relatedConceptId)}
            </button>
          ))}
        </div>

        {expandedNodeId && level2Edges.length > 0 && (
          <div
            data-testid="graph-level2-panel"
            className="rounded-lg border border-slate-800 bg-slate-950/70 p-2 text-[10px] space-y-1"
          >
            <div className="font-semibold text-cyan-200">
              Level 2 from {resolveConceptLabel(expandedNodeId)}:
            </div>
            <div className="flex flex-wrap gap-1">
              {level2Edges.map((e) => (
                <button
                  key={e.relationship.relationshipId}
                  type="button"
                  disabled={!availableCanonicalIdsForGender.has(e.relatedConceptId)}
                  onClick={() => onSelectRelatedConcept(e.relatedConceptId)}
                  className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-200 hover:border-cyan-500/50 disabled:opacity-45"
                >
                  {formatRelationshipTypeLabel(e.relationship.relationshipType)} →{' '}
                  {resolveConceptLabel(e.relatedConceptId)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }
);

AnatomyRelationshipGraph.displayName = 'AnatomyRelationshipGraph';
