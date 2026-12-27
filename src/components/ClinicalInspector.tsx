import React from 'react';
import {
  BookOpen,
  Crosshair,
  Eye,
  EyeOff,
  Focus,
  Tag,
  X,
} from 'lucide-react';
import { AnatomyStructure, Gender, SYSTEM_MAP, SystemKey } from '../types/anatomy';
import type {
  LanguageMode,
  SomaliLocalizationDatabase,
  SourceCitation,
  TerminologyRegistryRecord,
  VerificationStatus,
} from '../types/terminology';
import {
  classifyMuscularStructure,
  MUSCLE_SUBCATEGORY_MAP,
} from '../utils/muscleCategories';
import { resolveLocalizedPresentation } from '../utils/somaliLocalization';

interface ClinicalInspectorProps {
  gender: Gender;
  languageMode: LanguageMode;
  selectedId: string | null;
  selectedSystem: SystemKey | null;
  structure: AnatomyStructure | null;
  registryRecord?: TerminologyRegistryRecord | null;
  somaliDb?: SomaliLocalizationDatabase | null;
  somaliLoadError?: boolean;
  citations?: Record<string, SourceCitation>;
  isHidden: boolean;
  isIsolated: boolean;
  onClose: () => void;
  onToggleHide: (id: string) => void;
  onToggleIsolate: (id: string) => void;
  onFocusStructure: (structure: AnatomyStructure) => void;
}

function formatStatusBadge(status: VerificationStatus): { label: string; cls: string } {
  switch (status) {
    case 'clinically_reviewed':
      return {
        label: 'Clinically reviewed',
        cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200',
      };
    case 'source_verified':
      return {
        label: 'Source verified',
        cls: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200',
      };
    case 'needs_review':
      return {
        label: 'Needs review',
        cls: 'border-amber-500/35 bg-amber-500/15 text-amber-200',
      };
    default:
      return {
        label: 'Not yet reviewed',
        cls: 'border-amber-500/30 bg-amber-500/15 text-amber-200',
      };
  }
}

export const ClinicalInspector: React.FC<ClinicalInspectorProps> = React.memo(({
  gender,
  languageMode,
  selectedId,
  selectedSystem,
  structure,
  registryRecord,
  somaliDb,
  somaliLoadError,
  citations,
  isHidden,
  isIsolated,
  onClose,
  onToggleHide,
  onToggleIsolate,
  onFocusStructure,
}) => {
  if (!selectedId) return null;

  const sysKey = structure?.system ?? selectedSystem ?? 'skeleton';
  const sysCfg = SYSTEM_MAP[sysKey];
  const muscleSubcategoryLabel =
    gender === 'male' && sysKey === 'muscles'
      ? MUSCLE_SUBCATEGORY_MAP[classifyMuscularStructure(selectedId)].label
      : null;

  const terminologyStatus: VerificationStatus =
    registryRecord?.terminologyStatus ?? 'unreviewed_auto';
  const clinicalStatus: VerificationStatus =
    registryRecord?.clinicalReviewStatus ?? 'unreviewed_auto';
  const termBadge = formatStatusBadge(terminologyStatus);
  const clinBadge = formatStatusBadge(clinicalStatus);

  const localized = resolveLocalizedPresentation(
    structure,
    selectedId,
    registryRecord,
    somaliDb ?? null,
    citations,
    languageMode
  );

  // Only show Latin as authoritative when explicitly verified with an accepted citation
  const hasVerifiedLatin =
    registryRecord?.latinDisplayPolicy === 'show_verified' &&
    Boolean(registryRecord.verifiedLatinTerm) &&
    (terminologyStatus === 'source_verified' || terminologyStatus === 'clinically_reviewed') &&
    registryRecord.terminologyCitationIds.length > 0;

  const resolvedCitations: SourceCitation[] = [];
  if (registryRecord && citations) {
    const seen = new Set<string>();
    for (const cid of [
      ...registryRecord.terminologyCitationIds,
      ...registryRecord.clinicalCitationIds,
      registryRecord.licenceCitationId,
    ]) {
      if (cid && !seen.has(cid) && citations[cid]) {
        seen.add(cid);
        resolvedCitations.push(citations[cid]);
      }
    }
  }

  return (
    <aside className="fixed right-0 top-0 bottom-0 z-30 flex h-full w-84 max-w-[90vw] shrink-0 flex-col border-l border-slate-800/90 bg-slate-950/92 shadow-2xl backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-800/80 px-4 py-3.5">
        <div className="min-w-0">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${sysCfg.badgeBg} ${sysCfg.badgeText}`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: sysCfg.color }}
              />
              {sysCfg.shortLabel}
            </span>
            {muscleSubcategoryLabel && (
              <span className="rounded-full border border-rose-500/35 bg-rose-500/15 px-2 py-0.5 text-[10px] font-medium text-rose-200">
                {muscleSubcategoryLabel}
              </span>
            )}
            {structure?.side && (
              <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                {structure.side}
              </span>
            )}
          </div>
          <h2 className="text-base font-semibold leading-snug text-slate-100">
            {localized.primaryTitle}
          </h2>
          {localized.secondarySomaliTitle && (
            <div className="mt-0.5 text-xs font-medium text-cyan-200/90">
              {localized.secondarySomaliTitle}
            </div>
          )}
          {localized.somaliBadgeLabel && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                  localized.isReviewedSomali
                    ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
                }`}
                title="Somali localization status (independent of clinical & terminology review)"
              >
                {localized.somaliBadgeLabel}
              </span>
              {somaliLoadError && (
                <span className="text-[10px] text-amber-300/90">
                  English fallback active
                </span>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {/* Virtual Dissection Actions */}
        <section>
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Virtual Dissection
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onToggleHide(selectedId)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                isHidden
                  ? 'border-amber-500/40 bg-amber-500/20 text-amber-200 hover:bg-amber-500/30'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
              }`}
            >
              {isHidden ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Unhide</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Hide</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleIsolate(selectedId)}
              className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition ${
                isIsolated
                  ? 'border-cyan-500/50 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-600 hover:bg-slate-800'
              }`}
            >
              <Focus className="h-3.5 w-3.5" />
              <span>{isIsolated ? 'Exit Isolate' : 'Isolate'}</span>
            </button>
          </div>

          {structure && (
            <button
              type="button"
              onClick={() => onFocusStructure(structure)}
              className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-1.5 text-xs font-medium text-cyan-300 transition hover:border-cyan-500/40 hover:bg-cyan-500/10"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>Center Camera on Structure</span>
            </button>
          )}
        </section>

        {/* TA2 Terminology Card */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <Tag className="h-3.5 w-3.5 text-cyan-400" />
              TA2 Terminology
            </div>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${termBadge.cls}`}
              title="Terminology verification status (independent of clinical content review)"
            >
              Terminology: {termBadge.label}
            </span>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              English Preferred Term
            </div>
            <div className="text-sm font-medium text-slate-100">
              {structure?.englishName ?? selectedId}
            </div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Latin Term (Terminologia Anatomica)
            </div>
            {hasVerifiedLatin ? (
              <div className="text-sm italic text-cyan-200">
                {registryRecord?.verifiedLatinTerm}
              </div>
            ) : (
              <div className="text-xs italic text-slate-400">
                Latin terminology under review
              </div>
            )}
          </div>
          {registryRecord?.ta2Id && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                TA2 Identifier
              </div>
              <div className="font-mono text-xs text-slate-300">{registryRecord.ta2Id}</div>
            </div>
          )}
          {registryRecord?.fmaId && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                FMA Identifier
              </div>
              <div className="font-mono text-xs text-slate-300">{registryRecord.fmaId}</div>
            </div>
          )}
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              Anatomical System
            </div>
            <div className="text-xs text-slate-300">
              {structure?.systemLabel ?? sysCfg.label}
            </div>
          </div>
        </section>

        {/* Clinical Notes / Definition */}
        <section className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
              Anatomical Notes
            </div>
            <span
              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${clinBadge.cls}`}
              title="Clinical content review status (independent of terminology verification)"
            >
              {clinBadge.label}
            </span>
          </div>
          <p className="whitespace-pre-line text-xs leading-relaxed text-slate-300">
            {(languageMode !== 'en' && localized.somaliExplanation) ||
              structure?.definition ||
              'No detailed anatomical definition available for this structure.'}
          </p>
        </section>

        {/* Collapsible Sources & Citations */}
        {resolvedCitations.length > 0 && (
          <details className="rounded-xl border border-slate-800/80 bg-slate-900/40 px-3.5 py-2.5 text-xs">
            <summary className="cursor-pointer select-none text-[11px] font-semibold uppercase tracking-wider text-slate-400 hover:text-cyan-300">
              Sources &amp; Citations ({resolvedCitations.length})
            </summary>
            <ul className="mt-2.5 space-y-2 border-t border-slate-800/70 pt-2.5">
              {resolvedCitations.map((cit) => (
                <li key={cit.citationId} className="space-y-0.5 text-[11px]">
                  <div className="font-medium text-slate-200">{cit.title}</div>
                  <div className="text-slate-400">
                    {cit.publisher} · {cit.versionOrEdition}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {cit.licence}
                    </span>
                    <span className="rounded bg-slate-800/70 px-1.5 py-0.5 text-[10px] text-slate-400">
                      {cit.usageClassification.replace(/_/g, ' ')}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </details>
        )}

        {/* Raw Mesh ID */}
        <div className="rounded-lg border border-slate-800/60 bg-slate-950/60 px-3 py-2">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">
            3D Mesh Identifier
          </div>
          <div className="mt-0.5 break-all font-mono text-[11px] text-slate-400">
            {selectedId}
          </div>
        </div>
      </div>
    </aside>
  );
});

ClinicalInspector.displayName = 'ClinicalInspector';
