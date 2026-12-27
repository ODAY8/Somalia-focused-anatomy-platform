import React, { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, CheckCircle2, Crosshair, RotateCcw, SkipForward, XCircle } from 'lucide-react';
import type { Gender } from '../types/anatomy';
import type { GuidedDissectionStep } from '../types/anatomyDissection';
import {
  checkStepTargetGenderAvailability,
  evaluateStructureIdentification,
  type IdentificationEvaluationResult,
} from '../utils/anatomyDissectionEngine';

interface AnatomyStructureIdentificationProps {
  step: GuidedDissectionStep;
  gender: Gender;
  selectedCanonicalConceptId: string | null;
  availableCanonicalIdsForGender: Set<string>;
  resolveConceptLabel: (canonicalConceptId: string) => string;
  onIdentifiedCorrect: (canonicalConceptId: string) => void;
  onRevealExplanation: (canonicalConceptId: string) => void;
  onSkipStep: () => void;
  onNextStep: () => void;
  hasNextStep: boolean;
}

export const AnatomyStructureIdentification: React.FC<AnatomyStructureIdentificationProps> = React.memo(
  ({
    step,
    gender,
    selectedCanonicalConceptId,
    availableCanonicalIdsForGender,
    resolveConceptLabel,
    onIdentifiedCorrect,
    onRevealExplanation,
    onSkipStep,
    onNextStep,
    hasNextStep,
  }) => {
    const [result, setResult] = useState<IdentificationEvaluationResult | null>(null);

    useEffect(() => {
      setResult(null);
    }, [step.stepId, gender]);

    const genderCheck = checkStepTargetGenderAvailability(step, availableCanonicalIdsForGender);
    const targetConceptId =
      step.completionCriteria.requiredTargetConceptId ?? step.targetStructureIds[0] ?? null;

    const handleVerify = () => {
      const evaluated = evaluateStructureIdentification(
        step,
        selectedCanonicalConceptId,
        availableCanonicalIdsForGender
      );
      setResult(evaluated);
      if (evaluated.status === 'correct' && evaluated.expectedConceptId) {
        onIdentifiedCorrect(evaluated.expectedConceptId);
      }
    };

    const handleRetry = () => {
      setResult(null);
    };

    if (!genderCheck.allAvailable && targetConceptId) {
      return (
        <div
          data-testid="dissection-id-gender-unavailable"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 space-y-2 text-xs"
        >
          <div className="flex items-start gap-2 text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">
                Target structure not present in the {gender} 3D model
              </p>
              <p className="text-[11px] text-amber-100/80 mt-0.5">
                {resolveConceptLabel(targetConceptId)} is sex-specific and intentionally absent from the{' '}
                {gender} anatomical model. Male and female geometry are never substituted. Switch to the
                appropriate model or skip this step.
              </p>
            </div>
          </div>
          {step.completionCriteria.allowSkip && (
            <button
              type="button"
              data-testid="dissection-skip-unavailable-btn"
              onClick={onSkipStep}
              className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/20 px-2.5 py-1 text-[11px] font-medium text-amber-100 hover:bg-amber-500/30"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Skip Step
            </button>
          )}
        </div>
      );
    }

    return (
      <div
        data-testid="anatomy-structure-identification"
        data-target-concept-id={targetConceptId ?? ''}
        className="rounded-lg border border-slate-800 bg-slate-900/80 p-3 space-y-2.5 text-xs"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
            <Crosshair className="h-3.5 w-3.5" />
            3D Structure Identification
          </span>
          <span className="text-[10px] text-slate-400">
            Selected:{' '}
            <strong className="text-slate-200">
              {selectedCanonicalConceptId
                ? resolveConceptLabel(selectedCanonicalConceptId)
                : 'None (click in 3D)'}
            </strong>
          </span>
        </div>

        <p className="text-[11px] text-slate-300 leading-relaxed">{step.instruction}</p>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="dissection-verify-selection-btn"
            onClick={handleVerify}
            className="inline-flex items-center gap-1 rounded-md border border-cyan-500/50 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Check Selection
          </button>

          {targetConceptId && (
            <button
              type="button"
              data-testid="dissection-reveal-explanation-btn"
              onClick={() => onRevealExplanation(targetConceptId)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 hover:border-slate-600 hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5" />
              Reveal Explanation
            </button>
          )}

          {step.completionCriteria.allowSkip && result?.status !== 'correct' && (
            <button
              type="button"
              data-testid="dissection-skip-step-btn"
              onClick={onSkipStep}
              className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200"
            >
              <SkipForward className="h-3 w-3" />
              Skip
            </button>
          )}
        </div>

        {result?.status === 'correct' && (
          <div
            data-testid="dissection-feedback-correct"
            className="rounded-md border border-emerald-500/40 bg-emerald-500/15 p-2.5 space-y-2 text-emerald-100"
          >
            <div className="flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Correct identification: {targetConceptId ? resolveConceptLabel(targetConceptId) : ''}
            </div>
            {hasNextStep && (
              <button
                type="button"
                data-testid="dissection-continue-next-btn"
                onClick={onNextStep}
                className="rounded bg-emerald-500/25 border border-emerald-400/40 px-2.5 py-1 text-[11px] font-medium text-emerald-100 hover:bg-emerald-500/35"
              >
                Continue to Next Step →
              </button>
            )}
          </div>
        )}

        {result?.status === 'incorrect' && (
          <div
            data-testid="dissection-feedback-incorrect"
            className="rounded-md border border-rose-500/40 bg-rose-500/15 p-2.5 space-y-1.5 text-rose-100"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <XCircle className="h-4 w-4 text-rose-400" />
                {selectedCanonicalConceptId
                  ? `Selected "${resolveConceptLabel(selectedCanonicalConceptId)}" does not match the target structure.`
                  : 'No 3D structure selected yet. Click a structure in the 3D viewport first.'}
              </span>
              <button
                type="button"
                data-testid="dissection-retry-btn"
                onClick={handleRetry}
                className="inline-flex items-center gap-1 rounded border border-rose-400/40 bg-rose-500/20 px-2 py-0.5 text-[10px] hover:bg-rose-500/30 shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }
);

AnatomyStructureIdentification.displayName = 'AnatomyStructureIdentification';
