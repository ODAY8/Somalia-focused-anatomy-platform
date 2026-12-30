import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GitFork,
  Info,
  ShieldCheck,
  Square,
  X,
} from 'lucide-react';
import { AnatomyStructure, Gender, SYSTEM_MAP, SystemKey } from '../types/anatomy';
import type { IndexedRelationshipGraph } from '../utils/anatomyRelationshipGraph';
import { AnatomyRelationshipsPanel } from './AnatomyRelationshipsPanel';
import type {
  LanguageMode,
  SomaliLocalizationDatabase,
  TerminologyRegistryRecord,
  VerificationStatus,
} from '../types/terminology';
import type {
  AnatomyExplanationRecord,
  ExplanationReviewState,
} from '../types/anatomyExplanation';
import {
  AnatomyKnowledgeCheck,
  type AnatomyKnowledgeCheckQuestion,
} from './AnatomyKnowledgeCheck';
import {
  computeLearningMetrics,
  type AnatomyLearningProgress,
} from '../utils/anatomyLearningProgress';

interface AnatomyLearningPanelProps {
  mode: 'study' | 'relationships' | 'dashboard';
  onModeChange: (mode: 'study' | 'relationships' | 'dashboard') => void;
  visible: boolean;
  onClose: () => void;
  gender: Gender;
  selectedId: string | null;
  selectedSystem: SystemKey | null;
  structure: AnatomyStructure | null;
  registryRecord: TerminologyRegistryRecord | null;
  explanationRecord: AnatomyExplanationRecord | null;
  questionForConcept: AnatomyKnowledgeCheckQuestion | null;
  allExplanations: Record<string, AnatomyExplanationRecord>;
  relationshipGraph: IndexedRelationshipGraph;
  availableCanonicalIdsForGender: Set<string>;
  highlightedRelatedConceptId: string | null;
  originConceptId: string | null;
  resolveConceptLabel: (cid: string) => string;
  onHighlightRelatedConcept: (cid: string | null) => void;
  onFocusAndInspectRelated: (cid: string) => void;
  onReturnToOriginal: () => void;
  totalActiveConcepts: number;
  totalQuestionsCount: number;
  languageMode: LanguageMode;
  somaliDb: SomaliLocalizationDatabase | null;
  progress: AnatomyLearningProgress;
  onToggleSectionCompleted: (canonicalConceptId: string, sectionKey: string) => void;
  onRecordAttempt: (questionId: string, isCorrect: boolean) => void;
  onNavigateToConcept?: (canonicalConceptId: string) => void;
  availableNextConceptId: string | null;
  availableNextConceptName: string | null;
}

const VERIFICATION_LABEL: Record<VerificationStatus, { text: string; cls: string }> = {
  unreviewed_auto: {
    text: 'Unreviewed (auto)',
    cls: 'border-amber-500/35 bg-amber-500/15 text-amber-200',
  },
  needs_review: {
    text: 'Needs review',
    cls: 'border-amber-500/35 bg-amber-500/15 text-amber-200',
  },
  source_verified: {
    text: 'Source verified',
    cls: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-200',
  },
  clinically_reviewed: {
    text: 'Clinically reviewed',
    cls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200',
  },
};

const EXPLANATION_STATE_LABEL: Record<ExplanationReviewState, { text: string; cls: string }> = {
  not_started: {
    text: 'Not started',
    cls: 'border-slate-700 bg-slate-800/80 text-slate-300',
  },
  research_in_progress: {
    text: 'Research in progress',
    cls: 'border-sky-500/35 bg-sky-500/15 text-sky-200',
  },
  evidence_available: {
    text: 'Evidence available',
    cls: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-200',
  },
  pending_clinical_review: {
    text: 'Pending clinical review',
    cls: 'border-amber-500/35 bg-amber-500/15 text-amber-200',
  },
  clinically_reviewed: {
    text: 'Clinically reviewed',
    cls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200',
  },
};

const SECTION_UNDER_DEV = 'Information under development.';
const NO_EXPLANATION_YET = 'Anatomical explanation not yet available.';

function formatCategory(cat?: string): string {
  if (!cat) return 'Anatomical structure';
  return cat.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatBodyRegion(region?: string | null): string {
  if (!region) return 'Not yet curated';
  return region.replace(/_/g, ' & ').replace(/\b\w/g, (c) => c.toUpperCase());
}

export const AnatomyLearningPanel: React.FC<AnatomyLearningPanelProps> = React.memo(
  ({
    mode,
    onModeChange,
    visible,
    onClose,
    gender,
    selectedId,
    selectedSystem,
    structure,
    registryRecord,
    explanationRecord,
    questionForConcept,
    allExplanations,
    relationshipGraph,
    availableCanonicalIdsForGender,
    highlightedRelatedConceptId,
    originConceptId,
    resolveConceptLabel,
    onHighlightRelatedConcept,
    onFocusAndInspectRelated,
    onReturnToOriginal,
    totalActiveConcepts,
    totalQuestionsCount,
    languageMode,
    somaliDb,
    progress,
    onToggleSectionCompleted,
    onRecordAttempt,
    onNavigateToConcept,
    availableNextConceptId,
    availableNextConceptName,
  }) => {
    const [sourcesOpen, setSourcesOpen] = useState(false);

    useEffect(() => {
      setSourcesOpen(false);
    }, [selectedId]);

    const authoredConceptIds = useMemo(
      () => new Set(Object.keys(allExplanations)),
      [allExplanations]
    );

    const metrics = useMemo(
      () => computeLearningMetrics(progress, authoredConceptIds),
      [progress, authoredConceptIds]
    );

    if (!visible) return null;
    if (mode === 'study' && !selectedId) return null;

    const systemKey =
      explanationRecord?.anatomicalSystem ??
      structure?.system ??
      selectedSystem ??
      registryRecord?.system ??
      'skeleton';
    const sysCfg = SYSTEM_MAP[systemKey];
    const displayName =
      explanationRecord?.preferredName ??
      registryRecord?.proposedDisplayName ??
      structure?.name ??
      selectedId ??
      '';
    const categoryLabel =
      explanationRecord?.anatomicalCategory ?? formatCategory(registryRecord?.structureCategory);
    const bodyRegionLabel =
      explanationRecord?.bodyRegion ?? formatBodyRegion(registryRecord?.bodyRegion);

    const canonicalConceptId = registryRecord?.canonicalConceptId ?? null;
    const terminologyStatus: VerificationStatus =
      registryRecord?.terminologyStatus ?? 'needs_review';
    const clinicalBadge = explanationRecord
      ? EXPLANATION_STATE_LABEL[explanationRecord.clinicalReviewStatus]
      : VERIFICATION_LABEL[registryRecord?.clinicalReviewStatus ?? 'unreviewed_auto'];
    const contentBadge = explanationRecord
      ? EXPLANATION_STATE_LABEL[explanationRecord.contentReviewStatus]
      : null;

    // Strict reviewed_somali-only safeguard
    const somaliEntry =
      canonicalConceptId && somaliDb?.entries
        ? somaliDb.entries[canonicalConceptId] ?? null
        : null;
    const isApprovedSomali =
      somaliEntry?.status === 'reviewed_somali' &&
      Boolean(somaliEntry.somaliDisplayName) &&
      Boolean(somaliEntry.reviewedBy) &&
      Boolean(somaliEntry.reviewedAt) &&
      Boolean(somaliEntry.evidenceRef);

    const isOverviewStudied = Boolean(
      canonicalConceptId &&
        (progress.completedSectionsByConcept[canonicalConceptId] ?? []).includes('overview')
    );

    const authoredCount = Object.keys(allExplanations).length;
    const clinicallyReviewedCount = Object.values(allExplanations).filter(
      (e) => e.clinicalReviewStatus === 'clinically_reviewed'
    ).length;
    const notYetAvailableCount = Math.max(0, totalActiveConcepts - authoredCount);

    return (
      <section
        data-testid="anatomy-explanation-panel"
        data-learning-panel="true"
        data-canonical-id={canonicalConceptId ?? selectedId ?? ''}
        data-has-explanation={explanationRecord ? 'true' : 'false'}
        aria-label="Guided Study & Explanation Panel"
        className="pointer-events-auto absolute bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 flex max-h-[calc(100dvh-10rem-env(safe-area-inset-bottom))] flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950/95 text-slate-100 shadow-2xl backdrop-blur-xl sm:left-4 sm:right-auto sm:w-[400px] lg:bottom-4 lg:max-h-[58dvh]"
      >
        {/* Top Mode Tabs & Close (always visible) */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-800/80 px-4 pt-3.5 pb-2.5">
          <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900 p-0.5 text-[11px]" role="tablist">
            {selectedId && (
              <>
                <button
                  type="button"
                  role="tab"
                  data-testid="learning-tab-study"
                  aria-selected={mode === 'study'}
                  onClick={() => onModeChange('study')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                    mode === 'study'
                      ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <BookOpen className="h-3 w-3" />
                  Study Guide
                </button>
                <button
                  type="button"
                  role="tab"
                  data-testid="learning-tab-relationships"
                  aria-selected={mode === 'relationships'}
                  onClick={() => onModeChange('relationships')}
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                    mode === 'relationships'
                      ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <GitFork className="h-3 w-3" />
                  Relationships
                </button>
              </>
            )}
            <button
              type="button"
              role="tab"
              data-testid="learning-tab-dashboard"
              aria-selected={mode === 'dashboard'}
              onClick={() => onModeChange('dashboard')}
              className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium transition ${
                mode === 'dashboard'
                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BarChart3 className="h-3 w-3" />
              Study Dashboard
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close learning panel"
            className="shrink-0 rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-slate-700 hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Dedicated vertical scroll area */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">
        {mode === 'relationships' ? (
          <div className="mt-3">
            <AnatomyRelationshipsPanel
              canonicalConceptId={canonicalConceptId}
              selectedLabel={displayName}
              graph={relationshipGraph}
              gender={gender}
              availableCanonicalIdsForGender={availableCanonicalIdsForGender}
              highlightedRelatedConceptId={highlightedRelatedConceptId}
              originConceptId={originConceptId}
              resolveConceptLabel={resolveConceptLabel}
              onHighlightRelatedConcept={onHighlightRelatedConcept}
              onFocusAndInspectRelated={onFocusAndInspectRelated}
              onReturnToOriginal={onReturnToOriginal}
            />
          </div>
        ) : mode === 'dashboard' ? (
          <div data-testid="learning-dashboard-view" className="mt-3 space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <div className="text-[10px] uppercase text-slate-500">Structures Explored</div>
                <div className="mt-0.5 text-base font-semibold text-cyan-200">
                  {metrics.structuresExploredCount}
                </div>
                <div className="text-[10px] text-slate-400">
                  {metrics.studySessionsCount} study session{metrics.studySessionsCount === 1 ? '' : 's'}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <div className="text-[10px] uppercase text-slate-500">Guided Completion</div>
                <div className="mt-0.5 text-base font-semibold text-slate-100">
                  {metrics.completionPercent}%
                </div>
                <div className="text-[10px] text-slate-400">
                  {metrics.authoredExploredCount} / {authoredCount} authored
                </div>
              </div>
              <div className="col-span-2 rounded-lg border border-slate-800 bg-slate-900/60 p-2.5">
                <div className="flex items-center justify-between text-[10px] uppercase text-slate-500">
                  <span>Knowledge-Check Performance</span>
                  <span className="text-cyan-300">{metrics.quizAccuracyPercent}% last-attempt</span>
                </div>
                <div className="mt-1 text-xs text-slate-200">
                  {metrics.questionsAttemptedCount} / {totalQuestionsCount} pilot checks attempted ·{' '}
                  {metrics.questionsCorrectCount} correct
                </div>
              </div>
            </div>

            {/* Available Learning Content Status Breakdown */}
            <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-2.5 space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Available Learning Content Status
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-amber-200">Content available (pending clinical review)</span>
                <span className="font-mono font-semibold text-amber-200">{authoredCount}</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-emerald-300">Clinically reviewed</span>
                <span className="font-mono font-semibold text-emerald-300">{clinicallyReviewedCount}</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Content not yet available</span>
                <span className="font-mono text-slate-400">{notYetAvailableCount}</span>
              </div>
            </div>

            {/* Recently Studied Structures */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Recently Studied Structures
              </div>
              {progress.recentConceptIds.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {progress.recentConceptIds.map((cid) => {
                    const label = allExplanations[cid]?.preferredName ?? cid.split(':').slice(1).join(' ').replace(/_/g, ' ');
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => onNavigateToConcept?.(cid)}
                        className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[11px] capitalize text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-200"
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] italic text-slate-400">
                  Select any 3D structure to begin tracking your study session locally.
                </p>
              )}
            </div>

            <p className="border-t border-slate-800/80 pt-2 text-[10px] italic text-slate-400">
              Self-study progress is stored locally in this browser only — it does not constitute clinical validation or proof of medical competency.
            </p>
          </div>
        ) : (
          <div className="mt-3 space-y-3">
            {/* Structure Header */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-slate-50">{displayName}</h3>
                {explanationRecord?.alternativeNames && explanationRecord.alternativeNames.length > 0 && (
                  <div className="mt-0.5 text-[10px] text-slate-400">
                    Also known as: {explanationRecord.alternativeNames.join(', ')}
                  </div>
                )}
                {languageMode !== 'en' && (
                  <div className="mt-0.5 text-[11px] text-slate-300">
                    {isApprovedSomali ? (
                      <span className="font-medium text-emerald-300">
                        Somali: {somaliEntry?.somaliDisplayName}
                      </span>
                    ) : (
                      <span className="italic text-amber-200/90">
                        Somali: Translation under review
                      </span>
                    )}
                  </div>
                )}
              </div>

              {canonicalConceptId && (
                <button
                  type="button"
                  data-testid="mark-studied-btn"
                  onClick={() => onToggleSectionCompleted(canonicalConceptId, 'overview')}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-medium transition ${
                    isOverviewStudied
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                      : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-500/50'
                  }`}
                >
                  {isOverviewStudied ? (
                    <CheckSquare className="h-3 w-3" />
                  ) : (
                    <Square className="h-3 w-3" />
                  )}
                  {isOverviewStudied ? 'Studied' : 'Mark studied'}
                </button>
              )}
            </div>

            {/* Classification Grid */}
            <div className="grid grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">Category</div>
                <div className="mt-0.5 font-medium text-slate-200">{categoryLabel}</div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">System</div>
                <div className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-200">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: sysCfg?.color ?? '#22d3ee' }}
                  />
                  <span className="truncate">{sysCfg?.shortLabel ?? systemKey}</span>
                </div>
              </div>
              <div className="rounded-lg border border-slate-800/80 bg-slate-900/60 p-2">
                <div className="text-[9px] uppercase tracking-wider text-slate-500">Body Region</div>
                <div className="mt-0.5 font-medium text-slate-200">{bodyRegionLabel}</div>
              </div>
            </div>

            {/* 8 Ordered Educational Sections (Only Populated Sections Rendered) */}
            {explanationRecord ? (
              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    1. Overview
                  </div>
                  <p className="mt-0.5 leading-relaxed text-slate-200">
                    {explanationRecord.anatomicalDescription || SECTION_UNDER_DEV}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      2. Anatomical Location
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                      {explanationRecord.anatomicalLocation || SECTION_UNDER_DEV}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      3. Primary Function
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                      {explanationRecord.primaryFunction || SECTION_UNDER_DEV}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    4. Anatomical Relationships
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                    {explanationRecord.anatomicalRelationships || SECTION_UNDER_DEV}
                  </p>
                </div>

                {(explanationRecord.bloodSupply || explanationRecord.nerveSupply) && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {explanationRecord.bloodSupply && (
                      <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          5. Blood Supply
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                          {explanationRecord.bloodSupply}
                        </p>
                      </div>
                    )}
                    {explanationRecord.nerveSupply && (
                      <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          6. Nerve Supply
                        </div>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                          {explanationRecord.nerveSupply}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2.5">
                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    <Info className="h-3 w-3 text-cyan-400" />
                    <span>Clinical Relevance</span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                    {explanationRecord.clinicalRelevance || SECTION_UNDER_DEV}
                  </p>
                </div>

                {/* Embedded Knowledge Check (rendered ONLY when supported by explanation data) */}
                {questionForConcept && (
                  <AnatomyKnowledgeCheck
                    question={questionForConcept}
                    attemptRecord={progress.attemptsByQuestionId[questionForConcept.questionId]}
                    onRecordAttempt={onRecordAttempt}
                  />
                )}

                {/* Collapsible Sources & References */}
                {explanationRecord.sourceReferences.length > 0 && (
                  <div className="rounded-lg border border-slate-800/80 bg-slate-900/50">
                    <button
                      type="button"
                      data-testid="explanation-sources-toggle"
                      aria-expanded={sourcesOpen}
                      onClick={() => setSourcesOpen((v) => !v)}
                      className="flex w-full items-center justify-between px-2.5 py-2 text-left text-[11px] font-medium text-cyan-200 transition hover:bg-slate-800/60"
                    >
                      <span>Sources &amp; References ({explanationRecord.sourceReferences.length})</span>
                      {sourcesOpen ? (
                        <ChevronUp className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </button>
                    {sourcesOpen && (
                      <ul
                        data-testid="explanation-sources-list"
                        className="divide-y divide-slate-800/80 border-t border-slate-800/80 px-2.5 py-1.5 text-[11px]"
                      >
                        {explanationRecord.sourceReferences.map((src) => (
                          <li key={src.sourceId} className="py-1.5 space-y-0.5">
                            <div className="font-medium text-slate-100">{src.title}</div>
                            <div className="text-[10px] text-slate-400">
                              {src.authorOrOrganization} · {src.publicationOrEdition}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              Section: {src.relevantSection}
                            </div>
                            <a
                              href={src.directUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[10px] font-medium text-cyan-300 hover:underline"
                            >
                              <span>Inspect source</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div
                data-testid="explanation-not-available"
                className="rounded-lg border border-slate-800/80 bg-slate-900/50 p-3 text-xs text-slate-300"
              >
                <p className="italic text-slate-300">{NO_EXPLANATION_YET}</p>
                <p className="mt-1 text-[11px] text-slate-500">{SECTION_UNDER_DEV}</p>
              </div>
            )}

            {/* Optional Next Study Structure Navigation (only if present in current gender's model) */}
            {availableNextConceptId && availableNextConceptName && onNavigateToConcept && (
              <button
                type="button"
                data-testid="next-study-structure-btn"
                onClick={() => onNavigateToConcept(availableNextConceptId)}
                className="flex w-full items-center justify-between rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-cyan-200"
              >
                <span>Next guided structure: {availableNextConceptName}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </button>
            )}

            {/* Independent Content, Clinical & Terminology Governance Badges */}
            <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2.5 text-[10px]">
              {contentBadge && (
                <span
                  data-testid="explanation-content-badge"
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${contentBadge.cls}`}
                >
                  Content: {contentBadge.text}
                </span>
              )}
              <span
                data-testid="explanation-clinical-badge"
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${clinicalBadge.cls}`}
              >
                Clinical: {clinicalBadge.text}
              </span>
              <span
                data-testid="explanation-terminology-badge"
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${VERIFICATION_LABEL[terminologyStatus].cls}`}
              >
                <ShieldCheck className="h-3 w-3" />
                Terminology: {VERIFICATION_LABEL[terminologyStatus].text}
              </span>
            </div>
          </div>
        )}
        </div>
      </section>
    );
  }
);

AnatomyLearningPanel.displayName = 'AnatomyLearningPanel';
