import React, { useEffect, useMemo, useState } from 'react';
import { Activity, AlertCircle, ArrowLeft, CheckCircle2, Play, X } from 'lucide-react';
import type { Gender, SystemKey } from '../types/anatomy';
import type {
  AnatomySimulationDefinition,
  AnatomySimulationsDatabase,
  SimulationPlaybackState,
  SimulationProgressRecord,
} from '../types/anatomySimulation';
import {
  createInitialSimulationState,
  getOrderedSimulationSteps,
  hasSufficientSimulationEvidence,
  nextSimulationStep,
  pauseSimulation,
  prevSimulationStep,
  replaySimulation,
  resetSimulation,
  resumeSimulation,
  startSimulation,
  updateSimulationParameter,
} from '../utils/anatomySimulationEngine';
import { MusculoskeletalSimulation } from './simulations/MusculoskeletalSimulation';
import { CardiovascularSimulation } from './simulations/CardiovascularSimulation';
import { RespiratorySimulation } from './simulations/RespiratorySimulation';
import { NervousSystemSimulation } from './simulations/NervousSystemSimulation';
import { DigestiveSimulation } from './simulations/DigestiveSimulation';
import { UrinarySimulation } from './simulations/UrinarySimulation';

interface AnatomySimulationDashboardProps {
  simulationsDb: AnatomySimulationsDatabase | null;
  gender: Gender;
  initialSimulationId?: string | null;
  returnToCaseLabel?: string | null;
  onReturnToCase?: () => void;
  availableCanonicalIdsForGender: Set<string>;
  simulationProgressById: Record<string, SimulationProgressRecord>;
  resolveConceptLabel: (canonicalConceptId: string) => string;
  onApplySystemVisibility: (vis: Partial<Record<SystemKey, boolean>>) => void;
  onHighlightStructure: (canonicalConceptId: string | null) => void;
  onInspectStructure: (canonicalConceptId: string) => void;
  onRecordStepExplored: (
    simulationId: string,
    anatomicalSystem: AnatomySimulationDefinition['anatomicalSystem'],
    stepId: string,
    totalSteps: number
  ) => void;
  onClose: () => void;
}

export const AnatomySimulationDashboard: React.FC<AnatomySimulationDashboardProps> = React.memo(
  ({
    simulationsDb,
    gender,
    initialSimulationId = null,
    returnToCaseLabel = null,
    onReturnToCase,
    availableCanonicalIdsForGender,
    simulationProgressById,
    resolveConceptLabel,
    onApplySystemVisibility,
    onHighlightStructure,
    onInspectStructure,
    onRecordStepExplored,
    onClose,
  }) => {
    const [activeSimId, setActiveSimId] = useState<string | null>(null);
    const [playback, setPlayback] = useState<SimulationPlaybackState | null>(null);

    useEffect(() => {
      if (!initialSimulationId || !simulationsDb) return;
      const target = simulationsDb.simulations.find((s) => s.simulationId === initialSimulationId);
      if (target && hasSufficientSimulationEvidence(target)) {
        const initial = createInitialSimulationState(target);
        const steps = getOrderedSimulationSteps(target);
        setActiveSimId(target.simulationId);
        setPlayback(initial);
        if (steps[0]) {
          onApplySystemVisibility(steps[0].recommendedSystemVisibility);
          onRecordStepExplored(target.simulationId, target.anatomicalSystem, steps[0].stepId, steps.length);
        }
      }
    }, [initialSimulationId, simulationsDb]);

    const activeSim = useMemo(
      () => simulationsDb?.simulations.find((s) => s.simulationId === activeSimId) ?? null,
      [simulationsDb, activeSimId]
    );

    const orderedSteps = useMemo(() => getOrderedSimulationSteps(activeSim), [activeSim]);
    const currentStep = playback ? orderedSteps[playback.stepIndex] ?? null : null;

    const openSimulation = (sim: AnatomySimulationDefinition) => {
      if (!hasSufficientSimulationEvidence(sim)) return;
      const initial = createInitialSimulationState(sim);
      const steps = getOrderedSimulationSteps(sim);
      setActiveSimId(sim.simulationId);
      setPlayback(initial);
      if (steps[0]) {
        onApplySystemVisibility(steps[0].recommendedSystemVisibility);
        onRecordStepExplored(sim.simulationId, sim.anatomicalSystem, steps[0].stepId, steps.length);
      }
    };

    const syncStepVisuals = (nextState: SimulationPlaybackState, sim: AnatomySimulationDefinition) => {
      const steps = getOrderedSimulationSteps(sim);
      const st = steps[nextState.stepIndex];
      if (st) {
        onApplySystemVisibility(st.recommendedSystemVisibility);
        onRecordStepExplored(sim.simulationId, sim.anatomicalSystem, st.stepId, steps.length);
      }
    };

    useEffect(() => {
      return () => {
        onHighlightStructure(null);
      };
    }, [onHighlightStructure]);

    if (!simulationsDb) return null;

    const renderSimulationComponent = () => {
      if (!activeSim || !playback || !currentStep) return null;
      const shared = {
        simulation: activeSim,
        playback,
        currentStep,
        totalSteps: orderedSteps.length,
        availableCanonicalIdsForGender,
        resolveConceptLabel,
        onStart: () => {
          const next = startSimulation(playback, activeSim);
          setPlayback(next);
          syncStepVisuals(next, activeSim);
        },
        onPause: () => setPlayback(pauseSimulation(playback)),
        onResume: () => setPlayback(resumeSimulation(playback)),
        onReset: () => {
          const next = resetSimulation(activeSim);
          setPlayback(next);
          syncStepVisuals(next, activeSim);
        },
        onReplay: () => {
          const next = replaySimulation(activeSim);
          setPlayback(next);
          syncStepVisuals(next, activeSim);
        },
        onPrevStep: () => {
          const next = prevSimulationStep(playback, activeSim);
          setPlayback(next);
          syncStepVisuals(next, activeSim);
        },
        onNextStep: () => {
          const next = nextSimulationStep(playback, activeSim);
          setPlayback(next);
          syncStepVisuals(next, activeSim);
        },
        onUpdateParameter: (paramId: string, val: number) =>
          setPlayback(updateSimulationParameter(playback, activeSim, paramId, val)),
        onHighlightStructure: (cid: string) => onHighlightStructure(cid),
        onInspectStructure: (cid: string) => onInspectStructure(cid),
      };

      switch (activeSim.anatomicalSystem) {
        case 'musculoskeletal':
          return <MusculoskeletalSimulation {...shared} />;
        case 'cardiovascular':
          return <CardiovascularSimulation {...shared} />;
        case 'respiratory':
          return <RespiratorySimulation {...shared} />;
        case 'nervous':
          return <NervousSystemSimulation {...shared} />;
        case 'digestive':
          return <DigestiveSimulation {...shared} />;
        case 'urinary':
          return <UrinarySimulation {...shared} />;
        default:
          return null;
      }
    };

    return (
      <aside
        data-testid="anatomy-simulation-dashboard"
        className="w-full md:w-[400px] max-w-full bg-slate-950/95 border-l border-slate-800 flex flex-col h-full overflow-hidden text-slate-100 shrink-0 z-20"
      >
        <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between gap-2 bg-slate-900/80">
          <div className="min-w-0 flex items-center gap-2">
            {activeSim ? (
              <button
                type="button"
                data-testid="sim-back-to-dashboard-btn"
                onClick={() => {
                  setActiveSimId(null);
                  setPlayback(null);
                  onHighlightStructure(null);
                }}
                className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
                title="Back to Simulations"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Activity className="h-4 w-4 text-cyan-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="text-xs font-bold tracking-tight text-white truncate">
                {activeSim ? activeSim.title : 'Functional Physiology Simulations'}
              </h2>
              <p className="text-[10px] text-slate-400 truncate">
                {activeSim
                  ? `${activeSim.anatomicalSystem} · ${gender} model`
                  : `${simulationsDb.availableSimulationsCount} available · Educational models only`}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="close-simulation-dashboard-btn"
            onClick={onClose}
            className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-3 space-y-2.5">
          {returnToCaseLabel && onReturnToCase && (
            <button
              type="button"
              data-testid="sim-return-to-case-btn"
              onClick={onReturnToCase}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1.5 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/25"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Case: {returnToCaseLabel}
            </button>
          )}
          {activeSim ? (
            renderSimulationComponent()
          ) : (
            <>
              <div className="rounded-md border border-slate-800 bg-slate-900/60 p-2 text-[10px] text-slate-400 leading-relaxed">
                Interactive educational physiology simulations connected to the 3D atlas. Pending
                clinical review — not clinical measurements or patient predictions.
              </div>

              {simulationsDb.simulations.map((sim) => {
                const isAvailable = hasSufficientSimulationEvidence(sim);
                const prog = simulationProgressById[sim.simulationId];
                const explored = prog?.exploredStepIds.length ?? 0;

                return (
                  <div
                    key={sim.simulationId}
                    data-testid={`sim-card-${sim.simulationId}`}
                    className={`rounded-lg border p-3 space-y-2 ${
                      isAvailable
                        ? 'border-slate-800 bg-slate-900/80'
                        : 'border-slate-800/70 bg-slate-950/60 opacity-80'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-semibold text-white">{sim.title}</div>
                        <div className="text-[10px] uppercase tracking-wider text-cyan-300 mt-0.5">
                          {sim.anatomicalSystem} · {sim.genderAvailability} model
                        </div>
                      </div>
                      {isAvailable ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[9px] text-slate-300 shrink-0">
                          {prog?.completed && <CheckCircle2 className="h-2.5 w-2.5 text-emerald-400" />}
                          {explored}/{sim.simulationSteps.length} steps
                        </span>
                      ) : (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[9px] text-amber-200 shrink-0">
                          Unavailable
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 leading-relaxed">{sim.description}</p>

                    {isAvailable ? (
                      <button
                        type="button"
                        data-testid={`open-sim-${sim.simulationId}`}
                        onClick={() => openSimulation(sim)}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-cyan-500/50 bg-cyan-500/20 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 hover:bg-cyan-500/30"
                      >
                        <Play className="h-3.5 w-3.5" />
                        {explored > 0 ? 'Continue Simulation' : 'Open Simulation'}
                      </button>
                    ) : (
                      <div
                        data-testid={`sim-unavailable-reason-${sim.simulationId}`}
                        className="flex items-start gap-1.5 rounded border border-amber-500/30 bg-amber-500/10 p-2 text-[10px] text-amber-200"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                        <span>{sim.unavailabilityReason || 'Supporting assets or evidence unavailable.'}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </aside>
    );
  }
);

AnatomySimulationDashboard.displayName = 'AnatomySimulationDashboard';
