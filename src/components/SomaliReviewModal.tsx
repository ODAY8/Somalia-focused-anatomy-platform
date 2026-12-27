import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  FileText,
  Filter,
  Search,
  ShieldAlert,
  Tag,
} from 'lucide-react';
import type { SourceCitation } from '../types/terminology';
import {
  REVIEW_DOMAIN_GROUP_LABELS,
  type ReviewDomainGroup,
  type SomaliReviewQueueRecord,
  type SomaliReviewStatus,
  type SomaliTerminologyReviewQueueDatabase,
} from '../types/terminologyReview';

interface SomaliReviewModalProps {
  citations: Record<string, SourceCitation>;
  onClose: () => void;
}

const STATUS_META: Record<
  SomaliReviewStatus,
  { label: string; badgeCls: string }
> = {
  untranslated: {
    label: 'Untranslated',
    badgeCls: 'border-slate-700 bg-slate-800/80 text-slate-300',
  },
  draft_community: {
    label: 'Draft (Community)',
    badgeCls: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  },
  pending_medical_review: {
    label: 'Pending Medical Review',
    badgeCls: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
  },
  pending_language_review: {
    label: 'Pending Language Review',
    badgeCls: 'border-violet-500/40 bg-violet-500/15 text-violet-200',
  },
  reviewed_somali: {
    label: 'Reviewed (Approved SO)',
    badgeCls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
  },
  rejected: {
    label: 'Rejected',
    badgeCls: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
  },
};

const ALL_STATUSES: SomaliReviewStatus[] = [
  'untranslated',
  'draft_community',
  'pending_medical_review',
  'pending_language_review',
  'reviewed_somali',
  'rejected',
];

const ALL_GROUPS = Object.keys(REVIEW_DOMAIN_GROUP_LABELS) as ReviewDomainGroup[];

let cachedReviewQueuePromise: Promise<SomaliTerminologyReviewQueueDatabase> | null = null;
function loadReviewQueueOnce(): Promise<SomaliTerminologyReviewQueueDatabase> {
  if (!cachedReviewQueuePromise) {
    cachedReviewQueuePromise = fetch('/data/somali_terminology_review_queue.json').then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<SomaliTerminologyReviewQueueDatabase>;
    });
  }
  return cachedReviewQueuePromise;
}

export const SomaliReviewModal: React.FC<SomaliReviewModalProps> = ({
  citations,
  onClose,
}) => {
  const [queue, setQueue] = useState<SomaliTerminologyReviewQueueDatabase | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<ReviewDomainGroup | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<SomaliReviewStatus | 'all'>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [selectedConceptId, setSelectedConceptId] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(60);

  // Lazy-load review queue once only when this internal preparation console is opened
  useEffect(() => {
    let active = true;
    loadReviewQueueOnce()
      .then((data) => {
        if (!active) return;
        setQueue(data);
        if (data.records.length > 0) {
          setSelectedConceptId(data.records[0].canonicalConceptId);
        }
      })
      .catch((err) => {
        cachedReviewQueuePromise = null;
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load review queue');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredRecords = useMemo(() => {
    if (!queue) return [];
    const q = search.trim().toLowerCase();
    return queue.records.filter((r) => {
      if (groupFilter !== 'all' && r.anatomicalContext.domainGroup !== groupFilter) return false;
      if (statusFilter !== 'all' && r.reviewStatus !== statusFilter) return false;
      if (regionFilter !== 'all') {
        const reg = r.bodyRegion ?? 'unassigned';
        if (reg !== regionFilter) return false;
      }
      if (q) {
        return (
          r.englishPreferredTerm.toLowerCase().includes(q) ||
          r.canonicalConceptId.toLowerCase().includes(q) ||
          (r.somaliProposedTerm?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [queue, search, groupFilter, statusFilter, regionFilter]);

  const selectedRecord: SomaliReviewQueueRecord | null = useMemo(() => {
    if (!queue || !selectedConceptId) return null;
    return (
      queue.records.find((r) => r.canonicalConceptId === selectedConceptId) ??
      filteredRecords[0] ??
      null
    );
  }, [queue, selectedConceptId, filteredRecords]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/98 text-slate-100 backdrop-blur-xl"
      role="dialog"
      aria-label="Somali Terminology Review Console"
    >
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-950/95 px-5 py-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400 ring-1 ring-cyan-500/30">
            <ClipboardCheck className="h-4 w-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-slate-100">
              Somali Terminology Review Queue
            </h1>
            <p className="text-[11px] text-slate-400">
              Internal Preparation Console · Read-only audit view (authenticated clinical sign-off required for approval)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:border-cyan-500/50 hover:bg-slate-800 hover:text-cyan-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to 3D Viewer
        </button>
      </header>

      {/* Governance Notice & Laterality Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-900/60 px-5 py-2 text-[11px]">
        <div className="flex items-center gap-2 text-amber-200/90">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>
            No public approval controls active. Only{' '}
            <code className="rounded bg-slate-800 px-1 text-emerald-300">reviewed_somali</code>{' '}
            entries with verified evidence &amp; qualified reviewer sign-off appear in student modes.
          </span>
        </div>
        <div className="flex items-center gap-2 text-slate-300">
          <span>Laterality labels:</span>
          <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
            {queue?.lateralityLabelsReviewed ? 'Reviewed' : 'Not yet reviewed (Left / Right / Midline gated)'}
          </span>
        </div>
      </div>

      {loadError && (
        <div className="m-5 rounded-lg border border-rose-500/40 bg-rose-950/60 p-4 text-xs text-rose-200">
          Failed to load Somali terminology review queue: {loadError}
        </div>
      )}

      {!queue && !loadError && (
        <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
          Loading 1,367 canonical concepts…
        </div>
      )}

      {queue && (
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Left Pane: Filters & Concept List */}
          <div className="flex w-full flex-col border-b border-slate-800/80 md:w-96 md:border-b-0 md:border-r">
            <div className="space-y-2.5 border-b border-slate-800/80 p-3.5">
              {/* Search by English name */}
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setVisibleLimit(60);
                  }}
                  placeholder="Search English anatomical name…"
                  aria-label="Search review queue by English anatomical name"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-500/60"
                />
              </div>

              {/* Domain Group & Body Region Filters */}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label className="space-y-1 text-[10px] text-slate-400">
                  <span className="flex items-center gap-1 uppercase tracking-wider">
                    <Filter className="h-3 w-3" /> Anatomical Group
                  </span>
                  <select
                    value={groupFilter}
                    onChange={(e) => {
                      setGroupFilter(e.target.value as ReviewDomainGroup | 'all');
                      setVisibleLimit(60);
                    }}
                    className="w-full rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none focus:border-cyan-500/60"
                  >
                    <option value="all">All groups ({queue.totalCanonicalConcepts})</option>
                    {ALL_GROUPS.map((g) => (
                      <option key={g} value={g}>
                        {REVIEW_DOMAIN_GROUP_LABELS[g]} ({queue.countsByGroup[g]})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-[10px] text-slate-400">
                  <span className="uppercase tracking-wider">Review Status</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as SomaliReviewStatus | 'all');
                      setVisibleLimit(60);
                    }}
                    className="w-full rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none focus:border-cyan-500/60"
                  >
                    <option value="all">All statuses ({queue.totalCanonicalConcepts})</option>
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_META[st].label} ({queue.countsByStatus[st]})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block space-y-1 text-[10px] text-slate-400">
                <span className="uppercase tracking-wider">Body Region</span>
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  className="w-full rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-xs text-slate-200 outline-none focus:border-cyan-500/60"
                >
                  <option value="all">All regions</option>
                  <option value="unassigned">Unassigned (awaiting region curation)</option>
                  <option value="head_neck">Head &amp; Neck</option>
                  <option value="thorax">Thorax</option>
                  <option value="abdomen">Abdomen</option>
                  <option value="pelvis_perineum">Pelvis &amp; Perineum</option>
                  <option value="back">Back</option>
                  <option value="upper_limb">Upper Limb</option>
                  <option value="lower_limb">Lower Limb</option>
                </select>
              </label>

              <div className="text-[11px] text-slate-400">
                Showing <strong className="text-slate-200">{Math.min(visibleLimit, filteredRecords.length)}</strong> of{' '}
                <strong className="text-slate-200">{filteredRecords.length}</strong> matching concepts
              </div>
            </div>

            {/* Concept List */}
            <div className="flex-1 divide-y divide-slate-800/60 overflow-y-auto">
              {filteredRecords.slice(0, visibleLimit).map((rec) => {
                const active = selectedRecord?.canonicalConceptId === rec.canonicalConceptId;
                const st = STATUS_META[rec.reviewStatus];
                return (
                  <button
                    key={rec.canonicalConceptId}
                    type="button"
                    onClick={() => setSelectedConceptId(rec.canonicalConceptId)}
                    className={`flex w-full flex-col gap-1 px-3.5 py-2.5 text-left transition hover:bg-slate-900/90 ${
                      active ? 'bg-cyan-500/12 ring-1 ring-inset ring-cyan-500/30' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-100">
                        {rec.englishPreferredTerm}
                      </span>
                      <span className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-medium ${st.badgeCls}`}>
                        {st.label}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span className="truncate">{REVIEW_DOMAIN_GROUP_LABELS[rec.anatomicalContext.domainGroup]}</span>
                      <span className="shrink-0">{rec.laterality}</span>
                    </div>
                  </button>
                );
              })}

              {filteredRecords.length > visibleLimit && (
                <div className="p-3 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((n) => n + 100)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-cyan-300 hover:bg-slate-800"
                  >
                    Load more ({filteredRecords.length - visibleLimit} remaining)
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Detailed Concept Audit & Review Preparation */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {selectedRecord ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${STATUS_META[selectedRecord.reviewStatus].badgeCls}`}>
                        {STATUS_META[selectedRecord.reviewStatus].label}
                      </span>
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-300">
                        {selectedRecord.laterality}
                      </span>
                      <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] text-slate-400">
                        {selectedRecord.anatomicalContext.granularity}
                      </span>
                      {selectedRecord.anatomicalContext.lifecycleStatus === 'archived_rollback' && (
                        <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-200">
                          Archived Rollback Concept
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-semibold text-slate-100">
                      {selectedRecord.englishPreferredTerm}
                    </h2>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-400">
                      {selectedRecord.canonicalConceptId} · v{selectedRecord.version}
                    </div>
                  </div>
                </div>

                {/* Anatomical Context & Latin Verification */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <Tag className="h-3.5 w-3.5 text-cyan-400" />
                      Anatomical Context &amp; Latin Terminology
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Domain Group</div>
                        <div className="text-slate-200">
                          {REVIEW_DOMAIN_GROUP_LABELS[selectedRecord.anatomicalContext.domainGroup]}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Body Region</div>
                        <div className="text-slate-300">{selectedRecord.bodyRegion ?? 'Unassigned'}</div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-[10px] uppercase text-slate-500">Verified Latin Terminology</div>
                        <div className="italic text-slate-300">
                          {selectedRecord.verifiedLatinTerm ?? 'Latin terminology under review'}
                        </div>
                        <div className="text-[10px] text-amber-300/80">
                          Terminology status: {selectedRecord.latinVerificationStatus}
                        </div>
                      </div>
                      <div className="col-span-2">
                        <div className="text-[10px] uppercase text-slate-500">Immutable Mesh Bindings</div>
                        <div className="font-mono text-[10px] text-slate-400">
                          Male ({selectedRecord.anatomicalContext.maleMeshIds.length}):{' '}
                          {selectedRecord.anatomicalContext.maleMeshIds.join(', ') || '—'}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          Female ({selectedRecord.anatomicalContext.femaleMeshIds.length}):{' '}
                          {selectedRecord.anatomicalContext.femaleMeshIds.join(', ') || '—'}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Somali Proposal & Regional Alternatives */}
                  <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
                      Somali Terminology Proposal
                    </div>
                    <div className="space-y-2 text-xs">
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Proposed Somali Term</div>
                        <div className="text-slate-200">
                          {selectedRecord.somaliProposedTerm ?? 'None yet — Translation under review'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Somali Explanation</div>
                        <div className="text-slate-300">
                          {selectedRecord.somaliExplanation ?? 'No reviewed Somali explanation yet.'}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Regional Alternatives</div>
                        {selectedRecord.regionalAlternatives.length > 0 ? (
                          <ul className="mt-1 space-y-1">
                            {selectedRecord.regionalAlternatives.map((alt, i) => (
                              <li key={i} className="text-slate-300">
                                {alt.term} {alt.regionNote ? `(${alt.regionNote})` : ''}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <div className="text-slate-400">None documented.</div>
                        )}
                      </div>
                    </div>
                  </section>

                  {/* Evidence References */}
                  <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <FileText className="h-3.5 w-3.5 text-cyan-400" />
                      Evidence References ({selectedRecord.sourceReferences.length})
                    </div>
                    {selectedRecord.sourceReferences.length > 0 ? (
                      <ul className="space-y-1.5 text-xs">
                        {selectedRecord.sourceReferences.map((ref, idx) => (
                          <li key={idx} className="rounded border border-slate-800 bg-slate-950/60 p-2">
                            <div className="font-medium text-slate-200">
                              {citations[ref.citationId]?.title ?? ref.citationId}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Category: {ref.category.replace(/_/g, ' ')} {ref.locator ? `· ${ref.locator}` : ''}
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-slate-400">
                        No Somali evidence references linked yet. Approval requires authoritative nomenclature, textbook, published Somali medical terminology, or qualified clinician evidence.
                      </p>
                    )}
                  </section>

                  {/* Reviewer Information & Review History */}
                  <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Reviewer Information &amp; Review History
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Reviewer Identity</div>
                        <div className="text-slate-300">{selectedRecord.reviewerIdentity ?? 'Unassigned'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Qualification</div>
                        <div className="text-slate-300">{selectedRecord.reviewerQualification ?? '—'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Review Date</div>
                        <div className="text-slate-300">{selectedRecord.reviewDate ?? '—'}</div>
                      </div>
                      <div>
                        <div className="text-[10px] uppercase text-slate-500">Rejection Reason</div>
                        <div className="text-slate-300">{selectedRecord.rejectionReason ?? '—'}</div>
                      </div>
                    </div>
                    <div className="border-t border-slate-800 pt-2">
                      <div className="text-[10px] uppercase text-slate-500">Review History</div>
                      {selectedRecord.reviewHistory.length > 0 ? (
                        <ul className="mt-1 space-y-1 text-[11px] text-slate-300">
                          {selectedRecord.reviewHistory.map((ev, i) => (
                            <li key={i}>
                              {ev.timestamp} · {ev.actor}: {ev.fromStatus ?? 'init'} → {ev.toStatus} ({ev.note})
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-xs text-slate-400">No review transitions recorded yet.</div>
                      )}
                    </div>
                  </section>
                </div>

                {/* Dedicated Somali Laterality Review Panel */}
                <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Separate Somali Laterality Review
                    </div>
                    <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
                      lateralityLabelsReviewed: {String(queue.lateralityLabelsReviewed)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    {(['Left', 'Right', 'Midline'] as const).map((side) => {
                      const lr = queue.lateralityReview[side];
                      return (
                        <div key={side} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-100">{lr.englishLabel}</span>
                            <span className={`rounded-full border px-1.5 py-0.5 text-[9px] ${STATUS_META[lr.reviewStatus].badgeCls}`}>
                              {STATUS_META[lr.reviewStatus].label}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-slate-300">
                            Proposed: {lr.somaliProposedLabel ?? 'None (gated)'}
                          </div>
                          {lr.reviewNotes && (
                            <div className="mt-1 text-[10px] text-slate-400">{lr.reviewNotes}</div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            ) : (
              <div className="text-xs text-slate-400">Select a concept to inspect its review record.</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
