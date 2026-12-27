import React from 'react';
import {
  AlertTriangle,
  Box,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Highlighter,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import type {
  AnatomySimulationDefinition,
  SimulationPlaybackState,
  SimulationStep,
} from '../../types/anatomySimulation';

export interface SharedSimulationProps {
  simulation: AnatomySimulationDefinition;
  playback: SimulationPlaybackState;
  currentStep: SimulationStep;
  totalSteps: number;
  availableCanonicalIdsForGender: Set<string>;
  resolveConceptLabel: (canonicalConceptId: string) => string;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onReplay: () => void;
  onPrevStep: () => void;
  onNextStep: () => void;
  onUpdateParameter: (parameterId: string, value: number) => void;
  onHighlightStructure: (canonicalConceptId: string) => void;
  onInspectStructure: (canonicalConceptId: string) => void;
}

interface SimulationControlShellProps extends SharedSimulationProps {
  children: React.ReactNode;
}

export const SimulationControlShell: React.FC<SimulationControlShellProps> = React.memo(
  ({
    simulation,
    playback,
    currentStep,
    totalSteps,
    availableCanonicalIdsForGender,
    resolveConceptLabel,
    onStart,
    onPause,
    onResume,
    onReset,
    onReplay,
    onPrevStep,
    onNextStep,
    onHighlightStructure,
    onInspectStructure,
    children,
  }) => {
    const isFirst = playback.stepIndex <= 0;
    const isLast = playback.stepIndex >= totalSteps - 1;

    return (
      <div
        data-testid={`simulation-view-${simulation.simulationId}`}
        className="space-y-3 text-xs text-slate-200"
      >
        {/* Educational Governance Banner */}
        <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-[10px] text-amber-100 leading-relaxed flex items-start gap-1.5">
          <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
          <span>
            <strong>Educational simulation only</strong> (pending clinical review). Illustrative
            model — does not reproduce patient physiology, clinical measurements, or validated
            medical predictions.
          </span>
        </div>

        {/* Visualisation Slot */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/90 p-3">{children}</div>

        {/* Deterministic Playback Controls */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-2.5 space-y-2">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>
              Step <strong className="text-cyan-300">{playback.stepIndex + 1}</strong> of{' '}
              {totalSteps} · Status:{' '}
              <strong className="uppercase text-slate-200" data-testid="sim-playback-status">
                {playback.status}
              </strong>
            </span>
            <span>
              Explored: {playback.visitedStepIds.length}/{totalSteps}
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all"
              style={{
                width: `${Math.round(((playback.stepIndex + 1) / Math.max(1, totalSteps)) * 100)}%`,
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {playback.status === 'idle' && (
              <button
                type="button"
                data-testid="sim-start-btn"
                onClick={onStart}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
              >
                <Play className="h-3 w-3" /> Start
              </button>
            )}
            {playback.status === 'running' && (
              <button
                type="button"
                data-testid="sim-pause-btn"
                onClick={onPause}
                className="inline-flex items-center gap-1 rounded border border-amber-500/50 bg-amber-500/20 px-2.5 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-500/30"
              >
                <Pause className="h-3 w-3" /> Pause
              </button>
            )}
            {playback.status === 'paused' && (
              <button
                type="button"
                data-testid="sim-resume-btn"
                onClick={onResume}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/50 bg-cyan-500/20 px-2.5 py-1 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
              >
                <Play className="h-3 w-3" /> Resume
              </button>
            )}
            {playback.status === 'completed' && (
              <button
                type="button"
                data-testid="sim-replay-btn"
                onClick={onReplay}
                className="inline-flex items-center gap-1 rounded border border-emerald-500/50 bg-emerald-500/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-100 hover:bg-emerald-500/30"
              >
                <RotateCcw className="h-3 w-3" /> Replay
              </button>
            )}

            <button
              type="button"
              data-testid="sim-prev-step-btn"
              disabled={isFirst}
              onClick={onPrevStep}
              className="inline-flex items-center gap-0.5 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              data-testid="sim-next-step-btn"
              disabled={isLast}
              onClick={onNextStep}
              className="inline-flex items-center gap-0.5 rounded border border-cyan-500/40 bg-cyan-500/15 px-2 py-1 text-[11px] text-cyan-100 disabled:opacity-40"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              data-testid="sim-reset-btn"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-300 hover:text-white ml-auto"
            >
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>
        </div>

        {/* Process Explanation */}
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
          <div className="text-xs font-bold text-white">{currentStep.title}</div>
          <div className="text-[10px] font-medium text-cyan-300 uppercase tracking-wider">
            {currentStep.physiologicalProcess}
          </div>
          <p className="text-[11px] text-slate-300 leading-relaxed">
            {currentStep.educationalExplanation}
          </p>
        </div>

        {/* Relevant 3D Anatomy Integration (Single-Callout Preserved!) */}
        {currentStep.focusConceptIds.length > 0 && (
          <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 space-y-1.5">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Relevant 3D Structures (Click to Highlight or Inspect)
            </div>
            <div className="space-y-1">
              {currentStep.focusConceptIds.map((cid) => {
                const avail = availableCanonicalIdsForGender.has(cid);
                return (
                  <div
                    key={cid}
                    className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-slate-950/80 px-2 py-1"
                  >
                    <span className="text-[11px] text-slate-200 truncate">
                      {resolveConceptLabel(cid)}
                    </span>
                    {avail ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          data-testid={`sim-highlight-3d-${cid}`}
                          onClick={() => onHighlightStructure(cid)}
                          className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-200 hover:bg-amber-500/25"
                        >
                          <Highlighter className="h-2.5 w-2.5" />
                          Highlight
                        </button>
                        <button
                          type="button"
                          data-testid={`sim-inspect-3d-${cid}`}
                          onClick={() => onInspectStructure(cid)}
                          className="inline-flex items-center gap-1 rounded border border-cyan-500/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-100 hover:bg-cyan-500/25"
                        >
                          <Box className="h-2.5 w-2.5" />
                          Inspect
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] text-amber-300">Not in active gender model</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Evidence & Educational Limitations */}
        <details className="rounded-lg border border-slate-800 bg-slate-900/60 p-2 text-[10px]">
          <summary className="cursor-pointer font-semibold text-slate-300">
            Evidence Sources ({simulation.evidenceReferences.length}) &amp; Limitations
          </summary>
          <div className="mt-2 space-y-2 text-slate-400">
            <div className="space-y-1">
              {simulation.evidenceReferences.map((ev, i) => (
                <a
                  key={i}
                  href={ev.directUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 text-cyan-300 hover:underline"
                >
                  <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                  <span>
                    {ev.title} ({ev.editionOrPublication}) — {ev.relevantSection}
                  </span>
                </a>
              ))}
            </div>
            <ul className="list-disc pl-4 space-y-0.5 text-amber-200/80">
              {simulation.limitations.map((lim, i) => (
                <li key={i}>{lim}</li>
              ))}
            </ul>
          </div>
        </details>
      </div>
    );
  }
);

SimulationControlShell.displayName = 'SimulationControlShell';
