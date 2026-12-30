import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Info,
  ShieldCheck,
  X,
} from 'lucide-react';
import { AnatomyStructure, SYSTEM_MAP, SystemKey } from '../types/anatomy';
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

interface AnatomyExplanationPanelProps {
  selectedId: string | null;
  selectedSystem: SystemKey | null;
  structure: AnatomyStructure | null;
  registryRecord: TerminologyRegistryRecord | null;
  explanationRecord: AnatomyExplanationRecord | null;
  languageMode: LanguageMode;
  somaliDb: SomaliLocalizationDatabase | null;
  visible: boolean;
  onClose: () => void;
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
  return cat
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatBodyRegion(region?: string | null): string {
  if (!region) return 'Not yet curated';
  return region
    .replace(/_/g, ' & ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const AnatomyExplanationPanel: React.FC<AnatomyExplanationPanelProps> = React.memo(
  ({
    selectedId,
    selectedSystem,
    structure,
    registryRecord,
    explanationRecord,
    languageMode,
    somaliDb,
    visible,
    onClose,
  }) => {
    const [sourcesOpen, setSourcesOpen] = useState(false);

    // Reset collapsible sources drawer when switching structures
    useEffect(() => {
      setSourcesOpen(false);
    }, [selectedId]);

    if (!selectedId || !visible) return null;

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
      selectedId;
    const categoryLabel =
      explanationRecord?.anatomicalCategory ?? formatCategory(registryRecord?.structureCategory);
    const bodyRegionLabel =
      explanationRecord?.bodyRegion ?? formatBodyRegion(registryRecord?.bodyRegion);

    const terminologyStatus: VerificationStatus =
      registryRecord?.terminologyStatus ?? 'needs_review';
    const clinicalBadge = explanationRecord
      ? EXPLANATION_STATE_LABEL[explanationRecord.clinicalReviewStatus]
      : VERIFICATION_LABEL[registryRecord?.clinicalReviewStatus ?? 'unreviewed_auto'];
    const contentBadge = explanationRecord
      ? EXPLANATION_STATE_LABEL[explanationRecord.contentReviewStatus]
      : null;

    // Strict Somali governance: show Somali ONLY when genuinely reviewed_somali with valid metadata
    const canonicalConceptId = registryRecord?.canonicalConceptId ?? null;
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

    return (
      <section
        data-testid="anatomy-explanation-panel"
        data-canonical-id={canonicalConceptId ?? selectedId}
        data-has-explanation={explanationRecord ? 'true' : 'false'}
        aria-label="Structure Explanation Panel"
        className="pointer-events-auto absolute bottom-[calc(4rem+env(safe-area-inset-bottom))] left-3 right-3 z-30 flex max-h-[calc(100dvh-10rem-env(safe-area-inset-bottom))] flex-col overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950/95 text-slate-100 shadow-2xl backdrop-blur-xl sm:left-4 sm:right-auto sm:w-[390px] lg:bottom-4 lg:max-h-[54dvh]"
      >
        {/* Header (always visible) */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-800/80 px-4 pt-3.5 pb-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>Anatomical Explanation</span>
            </div>
            <h3 className="mt-1 truncate text-sm font-semibold text-slate-50">
              {displayName}
            </h3>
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

          <button
            type="button"
            onClick={onClose}
            aria-label="Close explanation panel"
            className="shrink-0 rounded-lg border border-slate-800 bg-slate-900 p-1.5 text-slate-400 transition hover:border-slate-700 hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Dedicated vertical scroll area */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">
        {/* Classification Grid */}
        <div className="mt-3 grid grid-cols-3 gap-2 text-[11px]">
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

        {/* Structured Educational Body */}
        {explanationRecord ? (
          <div className="mt-3 space-y-2.5 text-xs">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Anatomical Description
              </div>
              <p className="mt-0.5 leading-relaxed text-slate-200">
                {explanationRecord.anatomicalDescription || SECTION_UNDER_DEV}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Primary Function
              </div>
              <p className="mt-0.5 leading-relaxed text-slate-300">
                {explanationRecord.primaryFunction || SECTION_UNDER_DEV}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Anatomical Location
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                  {explanationRecord.anatomicalLocation || SECTION_UNDER_DEV}
                </p>
              </div>
              <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Relationships
                </div>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                  {explanationRecord.anatomicalRelationships || SECTION_UNDER_DEV}
                </p>
              </div>
            </div>

            {(explanationRecord.bloodSupply || explanationRecord.nerveSupply) && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {explanationRecord.bloodSupply && (
                  <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Blood Supply
                    </div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-300">
                      {explanationRecord.bloodSupply}
                    </p>
                  </div>
                )}
                {explanationRecord.nerveSupply && (
                  <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Nerve Supply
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
            className="mt-3 rounded-lg border border-slate-800/80 bg-slate-900/50 p-3 text-xs text-slate-300"
          >
            <p className="italic text-slate-300">{NO_EXPLANATION_YET}</p>
            <p className="mt-1 text-[11px] text-slate-500">{SECTION_UNDER_DEV}</p>
          </div>
        )}

        {/* Independent Content, Clinical & Terminology Governance Badges */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2.5 text-[10px]">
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
      </section>
    );
  }
);

AnatomyExplanationPanel.displayName = 'AnatomyExplanationPanel';
