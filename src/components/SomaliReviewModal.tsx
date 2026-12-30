import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ClipboardCheck,
  FileText,
  Filter,
  GitBranch,
  Library,
  Search,
  ShieldAlert,
  Tag,
  Users,
} from 'lucide-react';
import type { SourceCitation } from '../types/terminology';
import {
  REVIEW_DOMAIN_GROUP_LABELS,
  type ReviewDomainGroup,
  type SomaliPilotRecord,
  type SomaliPilotResearchStatus,
  type SomaliReviewQueueRecord,
  type SomaliReviewStatus,
  type SomaliTerminologyExpansionDatabase,
  type SomaliTerminologyPilotDatabase,
  type SomaliTerminologyReviewQueueDatabase,
  type SomaliTerminologySourcesDatabase,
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

let cachedSourcesPromise: Promise<SomaliTerminologySourcesDatabase> | null = null;
function loadSourcesRegistryOnce(): Promise<SomaliTerminologySourcesDatabase> {
  if (!cachedSourcesPromise) {
    cachedSourcesPromise = fetch('/data/somali_terminology_sources.json').then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<SomaliTerminologySourcesDatabase>;
    });
  }
  return cachedSourcesPromise;
}

let cachedPilotPromise: Promise<SomaliTerminologyPilotDatabase> | null = null;
function loadPilotResearchOnce(): Promise<SomaliTerminologyPilotDatabase> {
  if (!cachedPilotPromise) {
    cachedPilotPromise = fetch('/data/somali_terminology_pilot.json').then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<SomaliTerminologyPilotDatabase>;
    });
  }
  return cachedPilotPromise;
}

let cachedExpansionPromise: Promise<SomaliTerminologyExpansionDatabase> | null = null;
function loadExpansionResearchOnce(): Promise<SomaliTerminologyExpansionDatabase> {
  if (!cachedExpansionPromise) {
    cachedExpansionPromise = fetch('/data/somali_terminology_expansion.json').then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<SomaliTerminologyExpansionDatabase>;
    });
  }
  return cachedExpansionPromise;
}

const PILOT_STATUS_META: Record<SomaliPilotResearchStatus, { label: string; cls: string }> = {
  not_researched: { label: 'Not Researched', cls: 'border-slate-700 bg-slate-800 text-slate-300' },
  research_in_progress: { label: 'Research In Progress', cls: 'border-sky-500/40 bg-sky-500/15 text-sky-200' },
  evidence_found: { label: 'Evidence Found', cls: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200' },
  proposal_pending_review: { label: 'Proposal Pending Review (Unapproved)', cls: 'border-amber-500/40 bg-amber-500/15 text-amber-200' },
  insufficient_evidence: { label: 'Insufficient Evidence', cls: 'border-slate-600 bg-slate-800/90 text-slate-300' },
  medical_review_pending: { label: 'Medical Review Pending', cls: 'border-sky-500/40 bg-sky-500/15 text-sky-200' },
  language_review_pending: { label: 'Language Review Pending', cls: 'border-violet-500/40 bg-violet-500/15 text-violet-200' },
  reviewed_somali: { label: 'Reviewed (Approved SO)', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200' },
};

const REVIEWER_ROLES = [
  {
    roleId: 'somali_medical_reviewer',
    title: '1. Somali Medical Reviewer',
    qualifications:
      'Accredited medical, dental, nursing, or anatomical sciences degree (MD/MBBS/MSc/PhD) with professional fluency in Somali and English medical terminology and clinical/teaching experience.',
    responsibilities:
      'Verifies exact anatomical alignment against English preferred term and TA2/FMA context; prevents lay conflation; signs off pending_medical_review → pending_language_review.',
  },
  {
    roleId: 'somali_language_reviewer',
    title: '2. Somali Language Reviewer',
    qualifications:
      'Qualification in Somali linguistics, education, or certified Somali medical translation/interpretation with mastery of standard 1972 Somali Latin orthography.',
    responsibilities:
      'Verifies spelling, vowel length, grammar, readability, and separation of regional alternatives; rejects literal machine calques.',
  },
  {
    roleId: 'regional_terminology_contributor',
    title: '3. Regional Terminology Contributor',
    qualifications:
      'Healthcare worker, educator, student, or bilingual Somali linguist with verified regional clinical vocabulary knowledge.',
    responsibilities:
      'Submits draft_community proposals and regionalAlternatives with region notes. Cannot approve terms or bypass medical/linguistic review.',
  },
  {
    roleId: 'final_terminology_approver',
    title: '4. Final Terminology Approver',
    qualifications:
      'Senior Somali medical educator or designated clinical terminology governance lead meeting Medical Reviewer qualifications with editorial sign-off authority.',
    responsibilities:
      'Verifies completion of Medical + Language reviews, inspectable evidence, real reviewer identity/date, and independent track safety before approving reviewed_somali.',
  },
] as const;

const WORKFLOW_STAGES = [
  { stage: '1. untranslated', desc: 'Initial baseline state. Displays English preferred term + "Translation under review".' },
  { stage: '2. draft_community', desc: 'Optional contributor proposal or regional variant. Excluded from student Somali search.' },
  { stage: '3. pending_medical_review', desc: 'Assigned to Role 1 (Somali Medical Reviewer) for anatomical & clinical accuracy check.' },
  { stage: '4. pending_language_review', desc: 'Assigned to Role 2 (Somali Language Reviewer) for orthography, grammar & regional check.' },
  { stage: '5. reviewed_somali', desc: 'Final approval by Role 4 with verified evidence, reviewer identity, qualification & date.' },
  { stage: '6. rejected', desc: 'Declined with mandatory rejectionReason and preserved in append-only reviewHistory.' },
] as const;

const ONBOARDING_DOCS = [
  {
    file: 'docs/somali_terminology/REVIEWER_QUALIFICATION_POLICY.md',
    title: 'Reviewer Qualification Policy',
    summary: 'Defines the four formal roles, minimum credentials, separation of duties, and independent verification tracks.',
  },
  {
    file: 'docs/somali_terminology/REVIEWER_ONBOARDING_GUIDE.md',
    title: 'Reviewer Onboarding Guide',
    summary: 'Covers invitation-based onboarding, Git/PR proposal workflow, evidence tiers, version control, and reviewer privacy.',
  },
  {
    file: 'docs/somali_terminology/TERMINOLOGY_REVIEW_PROTOCOL.md',
    title: 'Terminology Review Protocol',
    summary: 'Specifies medical review, linguistic review, regional alternatives, disagreement escalation, rejection handling, and laterality gating.',
  },
] as const;

const ACCESS_STATUS_BADGE: Record<string, string> = {
  accessible_online: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
  print_library_only: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  institutional_outreach_required: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
  not_available_in_somali: 'border-slate-600 bg-slate-800 text-slate-300',
  excluded_by_policy: 'border-rose-500/40 bg-rose-500/15 text-rose-200',
};

export const SomaliReviewModal: React.FC<SomaliReviewModalProps> = ({
  citations,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'queue' | 'pilot' | 'preparation'>('queue');
  const [queue, setQueue] = useState<SomaliTerminologyReviewQueueDatabase | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sourcesDb, setSourcesDb] = useState<SomaliTerminologySourcesDatabase | null>(null);
  const [sourcesError, setSourcesError] = useState<string | null>(null);
  const [pilotDb, setPilotDb] = useState<SomaliTerminologyPilotDatabase | null>(null);
  const [pilotError, setPilotError] = useState<string | null>(null);
  const [expansionDb, setExpansionDb] = useState<SomaliTerminologyExpansionDatabase | null>(null);
  const [expansionError, setExpansionError] = useState<string | null>(null);
  const [pilotFilter, setPilotFilter] = useState<'all' | 'proposal_pending_review' | 'insufficient_evidence'>('all');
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

  // Lazy-load Somali terminology source registry only when Reviewer Preparation tab is opened
  useEffect(() => {
    if (activeTab !== 'preparation' || sourcesDb) return;
    let active = true;
    loadSourcesRegistryOnce()
      .then((data) => {
        if (active) setSourcesDb(data);
      })
      .catch((err) => {
        cachedSourcesPromise = null;
        if (active) {
          setSourcesError(err instanceof Error ? err.message : 'Failed to load source registry');
        }
      });
    return () => {
      active = false;
    };
  }, [activeTab, sourcesDb]);

  // Lazy-load Phase 5B-7 20-concept pilot research dataset only when Pilot Research tab is opened
  useEffect(() => {
    if (activeTab !== 'pilot' || pilotDb) return;
    let active = true;
    loadPilotResearchOnce()
      .then((data) => {
        if (active) setPilotDb(data);
      })
      .catch((err) => {
        cachedPilotPromise = null;
        if (active) {
          setPilotError(err instanceof Error ? err.message : 'Failed to load pilot research data');
        }
      });
    return () => {
      active = false;
    };
  }, [activeTab, pilotDb]);

  // Lazy-load Phase 5B-8 80-concept expansion + combined 100-concept dashboard dataset only when Dashboard tab is opened
  useEffect(() => {
    if (activeTab !== 'dashboard' || expansionDb) return;
    let active = true;
    loadExpansionResearchOnce()
      .then((data) => {
        if (active) setExpansionDb(data);
      })
      .catch((err) => {
        cachedExpansionPromise = null;
        if (active) {
          setExpansionError(err instanceof Error ? err.message : 'Failed to load expansion research data');
        }
      });
    return () => {
      active = false;
    };
  }, [activeTab, expansionDb]);

  const filteredPilotRecords: SomaliPilotRecord[] = useMemo(() => {
    if (!pilotDb) return [];
    if (pilotFilter === 'all') return pilotDb.records;
    return pilotDb.records.filter((r) => r.researchStatus === pilotFilter);
  }, [pilotDb, pilotFilter]);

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
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/98 text-slate-100 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]"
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-xs" role="tablist" aria-label="Review Console Sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'dashboard'}
              onClick={() => setActiveTab('dashboard')}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                activeTab === 'dashboard'
                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Research Dashboard
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'queue'}
              onClick={() => setActiveTab('queue')}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                activeTab === 'queue'
                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Review Queue ({queue?.totalCanonicalConcepts ?? 1367})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'pilot'}
              onClick={() => setActiveTab('pilot')}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                activeTab === 'pilot'
                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Pilot Research (20)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'preparation'}
              onClick={() => setActiveTab('preparation')}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                activeTab === 'preparation'
                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Reviewer Preparation &amp; Sources
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-100 transition hover:border-cyan-500/50 hover:bg-slate-800 hover:text-cyan-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to 3D Viewer
          </button>
        </div>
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

      {activeTab === 'dashboard' ? (
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Somali Terminology Research &amp; Review Dashboard
              </h2>
              <p className="text-[11px] text-slate-400">
                Internal read-only progress metrics derived directly from Priority 100 (20 pilot + 80 expansion). Research status, medical review, and language review remain strictly independent.
              </p>
            </div>
            <span className="rounded-full border border-amber-500/35 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-medium text-amber-200">
              Approved Somali: {expansionDb?.combinedPriority100Summary.byResearchStatus.reviewed_somali ?? 0} · Reviewers Enrolled: {expansionDb?.humanReviewersEnrolled ?? 0}
            </span>
          </div>

          {expansionError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 p-3 text-xs text-rose-200">
              Failed to load expansion dashboard dataset: {expansionError}
            </div>
          )}

          {!expansionDb && !expansionError && (
            <div className="text-xs text-slate-400">Loading research dashboard metrics…</div>
          )}

          {expansionDb && (
            <>
              {/* Top KPI Cards — Data-Derived Counts */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-[10px] uppercase text-slate-500">Active Concepts</div>
                  <div className="mt-1 text-lg font-semibold text-slate-100">
                    {expansionDb.totalActiveCanonicalConcepts}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {expansionDb.excludedArchivedRollbackConcepts} archived excl.
                  </div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-[10px] uppercase text-slate-500">Researched</div>
                  <div className="mt-1 text-lg font-semibold text-cyan-200">
                    {expansionDb.totalResearchedConcepts}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {expansionDb.pilotConceptCount} pilot + {expansionDb.expansionConceptCount} exp.
                  </div>
                </div>
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                  <div className="text-[10px] uppercase text-amber-300/80">With Evidence</div>
                  <div className="mt-1 text-lg font-semibold text-amber-200">
                    {expansionDb.combinedPriority100Summary.byResearchStatus.proposal_pending_review}
                  </div>
                  <div className="text-[10px] text-amber-200/80">Unapproved proposals</div>
                </div>
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="text-[10px] uppercase text-slate-500">Insufficient Evid.</div>
                  <div className="mt-1 text-lg font-semibold text-slate-200">
                    {expansionDb.combinedPriority100Summary.byResearchStatus.insufficient_evidence}
                  </div>
                  <div className="text-[10px] text-slate-400">Evidence gaps</div>
                </div>
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3">
                  <div className="text-[10px] uppercase text-sky-300/80">Pending Medical</div>
                  <div className="mt-1 text-lg font-semibold text-sky-200">
                    {expansionDb.combinedPriority100Summary.byMedicalReviewStatus.medical_review_pending}
                  </div>
                  <div className="text-[10px] text-sky-200/80">Role 1 queue</div>
                </div>
                <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 p-3">
                  <div className="text-[10px] uppercase text-violet-300/80">Pending Language</div>
                  <div className="mt-1 text-lg font-semibold text-violet-200">
                    {expansionDb.combinedPriority100Summary.byLanguageReviewStatus.language_review_pending}
                  </div>
                  <div className="text-[10px] text-violet-200/80">Role 2 queue</div>
                </div>
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                  <div className="text-[10px] uppercase text-emerald-300/80">Approved SO</div>
                  <div className="mt-1 text-lg font-semibold text-emerald-200">
                    {expansionDb.combinedPriority100Summary.byResearchStatus.reviewed_somali}
                  </div>
                  <div className="text-[10px] text-emerald-200/80">Student-facing</div>
                </div>
              </div>

              {/* Progress by Anatomical System */}
              <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Research Progress by Anatomical System (Priority 100)
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-800 text-[10px] uppercase text-slate-400">
                        <th className="py-1.5 pr-3">System</th>
                        <th className="py-1.5 pr-3">Researched</th>
                        <th className="py-1.5 pr-3">With Evidence (Unapproved)</th>
                        <th className="py-1.5 pr-3">Insufficient Evidence</th>
                        <th className="py-1.5">Approved</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/70">
                      {Object.entries(expansionDb.combinedPriority100Summary.progressBySystem).map(([sys, st]) => (
                        <tr key={sys} className="text-slate-200">
                          <td className="py-1.5 pr-3 font-medium capitalize">{sys}</td>
                          <td className="py-1.5 pr-3">{st.researched}</td>
                          <td className="py-1.5 pr-3 text-amber-200">{st.withEvidence}</td>
                          <td className="py-1.5 pr-3 text-slate-400">{st.insufficientEvidence}</td>
                          <td className="py-1.5 text-emerald-300">{st.approved}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Expansion Proposals & Outstanding Gaps */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    New Expansion Proposals (Unapproved · {expansionDb.expansionCounts.byResearchStatus.proposal_pending_review})
                  </h3>
                  <div className="space-y-2">
                    {expansionDb.records
                      .filter((r) => r.researchStatus === 'proposal_pending_review')
                      .map((r) => (
                        <div key={r.canonicalConceptId} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-100">{r.englishPreferredTerm}</span>
                            <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[9px] text-amber-200">
                              Unapproved Proposal
                            </span>
                          </div>
                          <div className="mt-0.5 text-amber-200">Proposed: {r.somaliProposedTerm}</div>
                          <div className="mt-0.5 text-[10px] text-slate-400">
                            Medical: {r.medicalReviewStatus.replace(/_/g, ' ')} · Language: {r.languageReviewStatus.replace(/_/g, ' ')}
                          </div>
                        </div>
                      ))}
                  </div>
                </section>

                <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Outstanding Evidence Gaps &amp; Recruitment Readiness
                  </h3>
                  <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-300">
                    <li>
                      <strong>93 / 100</strong> researched Priority concepts lack verified online clinical Somali equivalents (primarily specific bones, individual muscles, named vessels, nerves, and ligaments).
                    </li>
                    <li>
                      Physical inspection of <strong>Anwar Maxamed Diiriye&apos;s print Medical Dictionary</strong> and qualified Somali medical/language reviewers are required before any term can be approved.
                    </li>
                    <li>
                      Recruitment plan &amp; invitation templates prepared in <code className="text-cyan-300">docs/somali_terminology/</code> (<code className="text-slate-200">REVIEWER_RECRUITMENT_PLAN.md</code>, <code className="text-slate-200">MEDICAL_REVIEWER_INVITATION.md</code>, <code className="text-slate-200">LANGUAGE_REVIEWER_INVITATION.md</code>). Zero outreach sent; zero reviewers enrolled.
                    </li>
                  </ul>
                </section>
              </div>
            </>
          )}
        </div>
      ) : null}

      {activeTab === 'pilot' ? (
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                Phase 5B-7 — Somali Terminology Pilot Research (20 Active Concepts)
              </h2>
              <p className="text-[11px] text-slate-400">
                Internal read-only research log · Proposals are unapproved and excluded from student-facing Somali modes until qualified Medical &amp; Language review completes.
              </p>
            </div>
            {pilotDb && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPilotFilter('all')}
                  className={`rounded-md border px-2 py-1 ${
                    pilotFilter === 'all'
                      ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  All ({pilotDb.totalPilotConcepts})
                </button>
                <button
                  type="button"
                  onClick={() => setPilotFilter('proposal_pending_review')}
                  className={`rounded-md border px-2 py-1 ${
                    pilotFilter === 'proposal_pending_review'
                      ? 'border-amber-500/50 bg-amber-500/15 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  Proposals Pending Review ({pilotDb.proposalsPendingReviewCount})
                </button>
                <button
                  type="button"
                  onClick={() => setPilotFilter('insufficient_evidence')}
                  className={`rounded-md border px-2 py-1 ${
                    pilotFilter === 'insufficient_evidence'
                      ? 'border-slate-500 bg-slate-800 text-slate-100'
                      : 'border-slate-700 bg-slate-900 text-slate-300'
                  }`}
                >
                  Insufficient Evidence ({pilotDb.insufficientEvidenceCount})
                </button>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-200">
                  Approved: {pilotDb.approvedCount}
                </span>
              </div>
            )}
          </div>

          {pilotError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 p-3 text-xs text-rose-200">
              Failed to load pilot research dataset: {pilotError}
            </div>
          )}

          {!pilotDb && !pilotError && (
            <div className="text-xs text-slate-400">Loading 20 pilot research concepts…</div>
          )}

          {pilotDb && (
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {filteredPilotRecords.map((rec) => {
                const st = PILOT_STATUS_META[rec.researchStatus];
                return (
                  <div
                    key={rec.canonicalConceptId}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-100">
                          {rec.englishPreferredTerm}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400">
                          {rec.canonicalConceptId} · {REVIEW_DOMAIN_GROUP_LABELS[rec.anatomicalContext.domainGroup]}
                        </div>
                        <div className="text-[11px] italic text-slate-400">
                          Latin: {rec.verifiedLatinTerm ?? 'Latin terminology under review'}
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${st.cls}`}>
                        {st.label}
                      </span>
                    </div>

                    <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5 text-xs">
                      <div className="text-[10px] uppercase tracking-wider text-slate-500">
                        Proposed Somali Term (Unapproved Research Proposal)
                      </div>
                      <div className="mt-0.5 font-medium text-amber-200">
                        {rec.somaliProposedTerm ?? 'None — Insufficient inspected evidence (null)'}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="rounded border border-slate-800 bg-slate-950/50 p-2">
                        <div className="text-[10px] uppercase text-slate-500">Medical Review</div>
                        <div className="text-sky-200">{rec.medicalReviewStatus.replace(/_/g, ' ')}</div>
                      </div>
                      <div className="rounded border border-slate-800 bg-slate-950/50 p-2">
                        <div className="text-[10px] uppercase text-slate-500">Language Review</div>
                        <div className="text-violet-200">{rec.languageReviewStatus.replace(/_/g, ' ')}</div>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-300">{rec.reviewNotes}</div>

                    {rec.clinicalAmbiguity?.hasAmbiguity && (
                      <div className="rounded-lg border border-amber-500/35 bg-amber-500/10 p-2 text-[10px] text-amber-200">
                        <span className="font-semibold uppercase">Clinical Ambiguity Flag: </span>
                        {rec.clinicalAmbiguity.summary}
                      </div>
                    )}

                    {rec.anatomicalContext.anatomicalAudit && (
                      <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 p-2 text-[10px] text-cyan-100">
                        <div className="font-semibold uppercase text-cyan-300">
                          Anatomical Context Audit ({rec.anatomicalContext.laterality})
                        </div>
                        <div className="mt-0.5 text-slate-300">
                          {rec.anatomicalContext.anatomicalAudit.authoritativeSystemNote}
                        </div>
                      </div>
                    )}

                    {rec.sourceEvidence.length > 0 && (
                      <div className="space-y-1 border-t border-slate-800 pt-2 text-[10px] text-slate-400">
                        <div className="uppercase tracking-wider text-slate-500">
                          Inspected Source Evidence ({rec.sourceEvidence.length})
                        </div>
                        {rec.sourceEvidence.map((ev, i) => (
                          <div key={i} className="rounded border border-slate-800/80 bg-slate-950/50 p-2 space-y-0.5">
                            <div className="font-medium text-slate-200">{ev.documentTitle}</div>
                            <div className="font-mono text-cyan-300/90">
                              {ev.sourceId} · Accessed {ev.accessDate}
                            </div>
                            <div className="text-slate-300">{ev.originalContext}</div>
                            <div className="text-slate-400">
                              Section/Page: {ev.pageOrSectionReference}
                            </div>
                            <div className="text-slate-500">
                              URL: {ev.directUrl} ({ev.directUrlStatus.replace(/_/g, ' ')})
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {rec.regionalAlternatives.length > 0 && (
                      <div className="space-y-1 border-t border-slate-800 pt-2 text-[10px] text-slate-400">
                        <div className="uppercase tracking-wider text-slate-500">
                          Regional / Orthographic Alternatives ({rec.regionalAlternatives.length})
                        </div>
                        {rec.regionalAlternatives.map((alt, i) => (
                          <div key={i} className="text-slate-300">
                            <span className="font-medium text-slate-100">{alt.term}</span> — {alt.regionOrVariety} ({alt.sourceId}, {alt.reviewStatus})
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="text-[10px] text-slate-500">
                      Source refs: <span className="font-mono">{rec.sourceReferences.join(', ')}</span> · Reviewer: {rec.reviewerIdentity ?? 'Unassigned'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}

      {activeTab === 'preparation' ? (
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Reviewer Roles & Qualifications */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Users className="h-4 w-4 text-cyan-400" />
                Reviewer Roles &amp; Qualification Requirements
              </h2>
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[10px] text-slate-300">
                0 reviewers enrolled · Read-only preparation mode
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              {REVIEWER_ROLES.map((role) => (
                <div key={role.roleId} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
                  <div className="text-xs font-semibold text-cyan-200">{role.title}</div>
                  <div className="text-[11px] text-slate-300">
                    <span className="font-medium text-slate-400">Qualifications: </span>
                    {role.qualifications}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    <span className="font-medium text-slate-400">Responsibilities: </span>
                    {role.responsibilities}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Review Stages & Evidence Requirements */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2.5">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <GitBranch className="h-3.5 w-3.5 text-cyan-400" />
                Review Workflow Stages (Strict Ordering)
              </h2>
              <ol className="space-y-2 text-xs">
                {WORKFLOW_STAGES.map((st) => (
                  <li key={st.stage} className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5">
                    <div className="font-mono text-[11px] font-semibold text-slate-100">{st.stage}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{st.desc}</div>
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <FileText className="h-3.5 w-3.5 text-cyan-400" />
                Evidence Requirements &amp; Onboarding Documentation
              </h2>
              <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
                <li>Anchor every Somali term to its exact <code className="text-cyan-300">canonicalConceptId</code> and TA2/FMA anatomical identity.</li>
                <li>Cite at least one inspectable published Somali dictionary, clinical patient-education publication, medical textbook, or qualified Somali clinician consensus.</li>
                <li>Never cite unverified internet wordlists (Scribd/Reddit/Preply) or literal machine translations as approval evidence.</li>
                <li>Keep Somali laterality labels gated (<code className="text-amber-300">lateralityLabelsReviewed: false</code>) until separately reviewed.</li>
              </ul>
              <div className="border-t border-slate-800 pt-3 space-y-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Governance &amp; Onboarding Documents
                </div>
                {ONBOARDING_DOCS.map((doc) => (
                  <div key={doc.file} className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5">
                    <div className="text-xs font-medium text-slate-100">{doc.title}</div>
                    <div className="font-mono text-[10px] text-cyan-300/90">{doc.file}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{doc.summary}</div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Source Registry */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
                <Library className="h-4 w-4 text-cyan-400" />
                Somali Medical Terminology Source Registry
              </h2>
              {sourcesDb && (
                <span className="text-[11px] text-slate-400">
                  {sourcesDb.summary.totalCatalogedSources} cataloged · {sourcesDb.summary.accessibleOnlineCount} accessible online · {sourcesDb.summary.inaccessibleOrAcquisitionRequiredCount} print/outreach/unavailable · {sourcesDb.summary.excludedUnverifiedCount} excluded
                </span>
              )}
            </div>

            {sourcesError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 p-3 text-xs text-rose-200">
                Failed to load source registry: {sourcesError}
              </div>
            )}

            {!sourcesDb && !sourcesError && (
              <div className="text-xs text-slate-400">Loading source registry…</div>
            )}

            {sourcesDb && (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {sourcesDb.sources.map((src) => (
                  <div key={src.sourceId} className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-slate-100">{src.name}</div>
                        <div className="text-[11px] text-slate-400">{src.institution}</div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                          ACCESS_STATUS_BADGE[src.accessStatus] ?? 'border-slate-700 bg-slate-800 text-slate-300'
                        }`}
                      >
                        {src.accessStatus.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-300">{src.terminologyCoverage}</div>
                    <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400">
                      <div>
                        <span className="uppercase text-slate-500">Licence: </span>
                        <span className="text-slate-300">{src.licenceClassification}</span>
                      </div>
                      <div>
                        <span className="uppercase text-slate-500">Citation Link: </span>
                        <span className="font-mono text-cyan-300/90">{src.linkedCitationId ?? 'none'}</span>
                      </div>
                    </div>
                    <div className="text-[10px] text-slate-400">
                      <span className="font-medium text-slate-300">Permitted use: </span>
                      {src.permittedUse}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {activeTab === 'queue' && loadError && (
        <div className="m-5 rounded-lg border border-rose-500/40 bg-rose-950/60 p-4 text-xs text-rose-200">
          Failed to load Somali terminology review queue: {loadError}
        </div>
      )}

      {activeTab === 'queue' && !queue && !loadError && (
        <div className="flex flex-1 items-center justify-center text-xs text-slate-400">
          Loading 1,367 canonical concepts…
        </div>
      )}

      {activeTab === 'queue' && queue && (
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
