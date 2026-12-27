import React from 'react';
import { BookOpen, Info, ShieldCheck, X } from 'lucide-react';
import { AnatomyStructure, SYSTEM_MAP, SystemKey } from '../types/anatomy';
import type {
  LanguageMode,
  SomaliLocalizationDatabase,
  TerminologyRegistryRecord,
  VerificationStatus,
} from '../types/terminology';

interface AnatomyExplanationPanelProps {
  selectedId: string | null;
  selectedSystem: SystemKey | null;
  structure: AnatomyStructure | null;
  registryRecord: TerminologyRegistryRecord | null;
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

const UNDER_DEVELOPMENT = 'Explanation under development.';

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
    languageMode,
    somaliDb,
    visible,
    onClose,
  }) => {
    if (!selectedId || !visible) return null;

    const systemKey = structure?.system ?? selectedSystem ?? registryRecord?.system ?? 'skeleton';
    const sysCfg = SYSTEM_MAP[systemKey];

    const displayName =
      registryRecord?.proposedDisplayName ?? structure?.name ?? selectedId;
    const categoryLabel = formatCategory(registryRecord?.structureCategory);
    const bodyRegionLabel = formatBodyRegion(registryRecord?.bodyRegion);

    const terminologyStatus: VerificationStatus =
      registryRecord?.terminologyStatus ?? 'needs_review';
    const clinicalStatus: VerificationStatus =
      registryRecord?.clinicalReviewStatus ?? 'unreviewed_auto';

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

    // Never fabricate clinical information; use existing definition only when present
    const rawDefinition = structure?.definition?.trim() || '';
    const hasExistingDescription = rawDefinition.length > 0;
    const isClinicallyVerified = clinicalStatus === 'clinically_reviewed';

    return (
      <section
        data-testid="anatomy-explanation-panel"
        data-canonical-id={canonicalConceptId ?? selectedId}
        aria-label="Structure Explanation Panel"
        className="pointer-events-auto absolute bottom-3 left-3 right-3 z-30 max-h-[42vh] overflow-y-auto rounded-xl border border-slate-700/80 bg-slate-950/95 p-4 text-slate-100 shadow-2xl backdrop-blur-xl sm:bottom-4 sm:left-4 sm:right-auto sm:w-[370px] sm:max-h-[48vh]"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800/80 pb-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>Anatomical Explanation</span>
            </div>
            <h3 className="mt-1 truncate text-sm font-semibold text-slate-50">
              {displayName}
            </h3>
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
            className="rounded-lg border border-slate-800 bg-slate-900 p-1 text-slate-400 transition hover:border-slate-700 hover:text-slate-100"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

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

        {/* Structured Educational Sections (Zero Fabricated Content) */}
        <div className="mt-3 space-y-2.5 text-xs">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Short Description
            </div>
            <p className="mt-0.5 leading-relaxed text-slate-300">
              {hasExistingDescription ? rawDefinition : UNDER_DEVELOPMENT}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Primary Function
              </div>
              <p className="mt-0.5 text-[11px] italic text-slate-400">{UNDER_DEVELOPMENT}</p>
            </div>
            <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Anatomical Location
              </div>
              <p className="mt-0.5 text-[11px] text-slate-300">
                {registryRecord?.bodyRegion
                  ? `${bodyRegionLabel} (${registryRecord.side})`
                  : UNDER_DEVELOPMENT}
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800/70 bg-slate-900/40 p-2">
            <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <Info className="h-3 w-3 text-cyan-400" />
              <span>Clinical Information</span>
            </div>
            <p className="mt-0.5 text-[11px] italic text-slate-400">
              {isClinicallyVerified ? 'Verified clinical note available.' : UNDER_DEVELOPMENT}
            </p>
          </div>
        </div>

        {/* Independent Terminology & Clinical Verification Badges */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-800/80 pt-2.5 text-[10px]">
          <span
            data-testid="explanation-terminology-badge"
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${VERIFICATION_LABEL[terminologyStatus].cls}`}
          >
            <ShieldCheck className="h-3 w-3" />
            Terminology: {VERIFICATION_LABEL[terminologyStatus].text}
          </span>
          <span
            data-testid="explanation-clinical-badge"
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium ${VERIFICATION_LABEL[clinicalStatus].cls}`}
          >
            Clinical: {VERIFICATION_LABEL[clinicalStatus].text}
          </span>
        </div>
      </section>
    );
  }
);

AnatomyExplanationPanel.displayName = 'AnatomyExplanationPanel';
