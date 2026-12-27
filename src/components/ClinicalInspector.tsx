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
import {
  classifyMuscularStructure,
  MUSCLE_SUBCATEGORY_MAP,
} from '../utils/muscleCategories';

interface ClinicalInspectorProps {
  gender: Gender;
  selectedId: string | null;
  selectedSystem: SystemKey | null;
  structure: AnatomyStructure | null;
  isHidden: boolean;
  isIsolated: boolean;
  onClose: () => void;
  onToggleHide: (id: string) => void;
  onToggleIsolate: (id: string) => void;
  onFocusStructure: (structure: AnatomyStructure) => void;
}

export const ClinicalInspector: React.FC<ClinicalInspectorProps> = React.memo(({
  gender,
  selectedId,
  selectedSystem,
  structure,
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
            {structure?.name ?? selectedId}
          </h2>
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
            <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
              Not yet reviewed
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
            <div className="text-sm italic text-cyan-200">
              {structure?.latinTerm || '—'}
            </div>
          </div>
          {structure?.ta2Id && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                TA2 Identifier
              </div>
              <div className="font-mono text-xs text-slate-300">{structure.ta2Id}</div>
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
            <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-200">
              Not yet reviewed
            </span>
          </div>
          <p className="whitespace-pre-line text-xs leading-relaxed text-slate-300">
            {structure?.definition ||
              'No detailed anatomical definition available for this structure.'}
          </p>
        </section>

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
