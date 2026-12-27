import React from 'react';
import { AlertCircle, Box, Eye, RotateCcw } from 'lucide-react';
import type { Gender } from '../types/anatomy';
import type { AnatomyExplanationRecord } from '../types/anatomyExplanation';
import type { AnatomyRevisionRecord, RecallRating } from '../types/anatomyRevision';

interface AnatomyRevisionCardProps {
  canonicalConceptId: string;
  explanation: AnatomyExplanationRecord;
  revisionRecord: AnatomyRevisionRecord | null;
  gender: Gender;
  isAvailableInGender: boolean;
  revealed: boolean;
  onReveal: () => void;
  onRate: (rating: RecallRating) => void;
  onOpenIn3DModel: (canonicalConceptId: string) => void;
}

const RATING_BUTTONS: {
  rating: RecallRating;
  label: string;
  hint: string;
  cls: string;
}[] = [
  {
    rating: 'again',
    label: 'Again',
    hint: 'Reset 1d',
    cls: 'border-rose-500/45 bg-rose-500/15 text-rose-100 hover:bg-rose-500/25',
  },
  {
    rating: 'difficult',
    label: 'Difficult',
    hint: 'Shorter',
    cls: 'border-amber-500/45 bg-amber-500/15 text-amber-100 hover:bg-amber-500/25',
  },
  {
    rating: 'good',
    label: 'Good',
    hint: 'Standard',
    cls: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25',
  },
  {
    rating: 'easy',
    label: 'Easy',
    hint: 'Advance',
    cls: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25',
  },
];

export const AnatomyRevisionCard: React.FC<AnatomyRevisionCardProps> = React.memo(
  ({
    canonicalConceptId,
    explanation,
    revisionRecord,
    gender,
    isAvailableInGender,
    revealed,
    onReveal,
    onRate,
    onOpenIn3DModel,
  }) => {
    return (
      <div
        data-testid="anatomy-revision-card"
        data-canonical-id={canonicalConceptId}
        className="space-y-3 text-xs"
      >
        {/* Prompt Header */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-slate-700 bg-slate-900 px-2 py-0.5 text-[10px] capitalize text-slate-300">
            {explanation.educationalDomain} · {explanation.anatomicalCategory}
          </span>
          <span className="text-[10px] text-slate-400">
            Status: <strong className="capitalize text-slate-200">{revisionRecord?.revisionStatus ?? 'new'}</strong>
            {revisionRecord && revisionRecord.reviewCount > 0
              ? ` · Interval: ${revisionRecord.currentIntervalDays}d`
              : ''}
          </span>
        </div>

        {/* 3D Availability / Blindfold Banner */}
        {isAvailableInGender ? (
          <div className="flex items-center justify-between gap-2 rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-[11px] text-cyan-100">
            <span className="inline-flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-cyan-300" />
              {revealed
                ? 'Structure highlighted in 3D viewer'
                : 'Highlighted in 3D — Name hidden until reveal'}
            </span>
          </div>
        ) : (
          <div
            data-testid="revision-gender-unavailable"
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              This structure is not present in the {gender} 3D model (recall from anatomical clues below).
            </span>
          </div>
        )}

        {/* Recall Prompt */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300">
            Active Recall Prompt
          </div>
          <p className="text-xs leading-relaxed text-slate-100">
            Identify this structure and recall its primary function and location:
          </p>
          <p className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 text-[11px] leading-relaxed text-slate-300">
            <strong>Clue (Location): </strong>
            {explanation.anatomicalLocation ?? 'Information under development.'}
          </p>
        </div>

        {/* Reveal Button vs. Revealed Answer & Rating Controls */}
        {!revealed ? (
          <button
            type="button"
            data-testid="revision-reveal-btn"
            onClick={onReveal}
            className="w-full rounded-lg border border-cyan-500/50 bg-cyan-500/20 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-500/30"
          >
            Reveal Answer &amp; Explanation
          </button>
        ) : (
          <div data-testid="revision-answer-panel" className="space-y-3">
            <div className="rounded-xl border border-emerald-500/35 bg-slate-900/80 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-emerald-200">
                  {explanation.preferredName}
                </h3>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[9px] text-amber-200">
                  Clinical: {explanation.clinicalReviewStatus.replace(/_/g, ' ')}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-slate-200">
                {explanation.anatomicalDescription ?? 'Information under development.'}
              </p>
              <p className="text-[11px] leading-relaxed text-slate-300">
                <strong className="text-slate-200">Primary Function: </strong>
                {explanation.primaryFunction ?? 'Information under development.'}
              </p>
              {isAvailableInGender && (
                <button
                  type="button"
                  data-testid="revision-open-3d-btn"
                  onClick={() => onOpenIn3DModel(canonicalConceptId)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-medium text-cyan-100 hover:bg-cyan-500/25"
                >
                  <Box className="h-3 w-3" />
                  Inspect Full Explanation in 3D Viewer
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                <span>Rate Your Recall</span>
                <span className="inline-flex items-center gap-1 font-normal normal-case text-slate-500">
                  <RotateCcw className="h-2.5 w-2.5" /> Deterministic schedule
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {RATING_BUTTONS.map((btn) => (
                  <button
                    key={btn.rating}
                    type="button"
                    data-testid={`revision-rate-${btn.rating}`}
                    onClick={() => onRate(btn.rating)}
                    className={`rounded-lg border px-2 py-2 text-center transition ${btn.cls}`}
                  >
                    <div className="text-xs font-semibold">{btn.label}</div>
                    <div className="text-[9px] opacity-80">{btn.hint}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

AnatomyRevisionCard.displayName = 'AnatomyRevisionCard';
