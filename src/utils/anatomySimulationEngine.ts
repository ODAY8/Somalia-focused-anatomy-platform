import type {
  AnatomySimulationDefinition,
  SimulationPlaybackState,
  SimulationStep,
} from '../types/anatomySimulation';

export interface SimulationGenderAvailabilityResult {
  allAvailable: boolean;
  availableStructureIds: string[];
  missingStructureIds: string[];
}

export function getOrderedSimulationSteps(
  sim: AnatomySimulationDefinition | null
): SimulationStep[] {
  if (!sim) return [];
  return [...sim.simulationSteps].sort((a, b) => a.stepOrder - b.stepOrder);
}

export function hasSufficientSimulationEvidence(
  sim: AnatomySimulationDefinition | null
): boolean {
  if (!sim) return false;
  return (
    sim.availabilityStatus === 'available' &&
    Array.isArray(sim.evidenceReferences) &&
    sim.evidenceReferences.length > 0 &&
    sim.simulationSteps.length > 0
  );
}

export function checkSimulationGenderAvailability(
  sim: AnatomySimulationDefinition | null,
  availableCanonicalIdsForGender: Set<string>
): SimulationGenderAvailabilityResult {
  if (!sim || sim.targetStructureIds.length === 0) {
    return { allAvailable: false, availableStructureIds: [], missingStructureIds: [] };
  }
  const availableStructureIds: string[] = [];
  const missingStructureIds: string[] = [];
  for (const cid of sim.targetStructureIds) {
    if (availableCanonicalIdsForGender.has(cid)) {
      availableStructureIds.push(cid);
    } else {
      missingStructureIds.push(cid);
    }
  }
  return {
    allAvailable: missingStructureIds.length === 0,
    availableStructureIds,
    missingStructureIds,
  };
}

export function createInitialSimulationState(
  sim: AnatomySimulationDefinition
): SimulationPlaybackState {
  const params: Record<string, number> = {};
  for (const p of sim.simulationParameters) {
    params[p.parameterId] = p.defaultValue;
  }
  const steps = getOrderedSimulationSteps(sim);
  return {
    simulationId: sim.simulationId,
    status: 'idle',
    stepIndex: 0,
    visitedStepIds: steps[0] ? [steps[0].stepId] : [],
    parameters: params,
  };
}

export function startSimulation(
  state: SimulationPlaybackState,
  sim: AnatomySimulationDefinition
): SimulationPlaybackState {
  const steps = getOrderedSimulationSteps(sim);
  const currentStep = steps[state.stepIndex];
  const visited =
    currentStep && !state.visitedStepIds.includes(currentStep.stepId)
      ? [...state.visitedStepIds, currentStep.stepId]
      : state.visitedStepIds;
  return {
    ...state,
    status: 'running',
    visitedStepIds: visited,
  };
}

export function pauseSimulation(state: SimulationPlaybackState): SimulationPlaybackState {
  if (state.status !== 'running') return state;
  return { ...state, status: 'paused' };
}

export function resumeSimulation(state: SimulationPlaybackState): SimulationPlaybackState {
  if (state.status !== 'paused') return state;
  return { ...state, status: 'running' };
}

export function resetSimulation(sim: AnatomySimulationDefinition): SimulationPlaybackState {
  return createInitialSimulationState(sim);
}

export function replaySimulation(sim: AnatomySimulationDefinition): SimulationPlaybackState {
  const initial = createInitialSimulationState(sim);
  return startSimulation(initial, sim);
}

export function goToSimulationStep(
  state: SimulationPlaybackState,
  sim: AnatomySimulationDefinition,
  nextIndex: number
): SimulationPlaybackState {
  const steps = getOrderedSimulationSteps(sim);
  if (steps.length === 0) return state;
  const clamped = Math.max(0, Math.min(steps.length - 1, nextIndex));
  const targetStep = steps[clamped];
  const visited =
    targetStep && !state.visitedStepIds.includes(targetStep.stepId)
      ? [...state.visitedStepIds, targetStep.stepId]
      : state.visitedStepIds;
  const isCompleted = clamped === steps.length - 1 && visited.length === steps.length;
  return {
    ...state,
    stepIndex: clamped,
    visitedStepIds: visited,
    status: isCompleted ? 'completed' : state.status === 'idle' ? 'running' : state.status,
  };
}

export function nextSimulationStep(
  state: SimulationPlaybackState,
  sim: AnatomySimulationDefinition
): SimulationPlaybackState {
  return goToSimulationStep(state, sim, state.stepIndex + 1);
}

export function prevSimulationStep(
  state: SimulationPlaybackState,
  sim: AnatomySimulationDefinition
): SimulationPlaybackState {
  return goToSimulationStep(state, sim, state.stepIndex - 1);
}

export function updateSimulationParameter(
  state: SimulationPlaybackState,
  sim: AnatomySimulationDefinition,
  parameterId: string,
  value: number
): SimulationPlaybackState {
  const def = sim.simulationParameters.find((p) => p.parameterId === parameterId);
  if (!def) return state;
  const clamped = Math.max(def.min, Math.min(def.max, value));
  return {
    ...state,
    parameters: {
      ...state.parameters,
      [parameterId]: clamped,
    },
  };
}
