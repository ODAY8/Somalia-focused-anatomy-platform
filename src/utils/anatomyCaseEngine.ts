import type {
  AnatomyCaseDefinition,
  AnatomyCaseQuestion,
  AnatomyCaseSection,
  CaseDifficulty,
  CaseProgressRecord,
  CaseSystemId,
} from '../types/anatomyCase';
import type {
  AnatomySimulationDefinition,
  AnatomySimulationsDatabase,
} from '../types/anatomySimulation';

export type CaseCompletionFilter = 'all' | 'completed' | 'in_progress' | 'not_started';

export interface CaseFilterOptions {
  system: CaseSystemId | 'all';
  difficulty: CaseDifficulty | 'all';
  completion: CaseCompletionFilter;
  searchQuery: string;
}

export interface CaseGenderAvailabilityResult {
  allAvailable: boolean;
  availableStructureIds: string[];
  missingStructureIds: string[];
}

export interface CaseSimulationResolution {
  availableSimulations: AnatomySimulationDefinition[];
  missingSimulationIds: string[];
}

export interface CaseQuestionEvaluation {
  isCorrect: boolean;
  correctOptionId: string;
  explanation: string;
}

export function isActiveCanonicalConceptId(cid: string): boolean {
  return Boolean(cid) && !cid.startsWith('legacy_ecorche:');
}

export function getCaseCompletionState(
  record: CaseProgressRecord | undefined
): 'completed' | 'in_progress' | 'not_started' {
  if (!record) return 'not_started';
  if (record.completed) return 'completed';
  if (
    record.completedSectionIds.length > 0 ||
    record.answeredQuestionIds.length > 0 ||
    Boolean(record.startedAt)
  ) {
    return 'in_progress';
  }
  return 'not_started';
}

export function getOrderedCaseSections(caseDef: AnatomyCaseDefinition | null): AnatomyCaseSection[] {
  if (!caseDef) return [];
  return [...caseDef.caseSections].sort((a, b) => a.sectionOrder - b.sectionOrder);
}

export function filterCases(
  cases: AnatomyCaseDefinition[],
  progressByCaseId: Record<string, CaseProgressRecord>,
  filters: CaseFilterOptions
): AnatomyCaseDefinition[] {
  const q = filters.searchQuery.trim().toLowerCase();
  return cases.filter((c) => {
    if (filters.system !== 'all' && c.anatomicalSystem !== filters.system) return false;
    if (filters.difficulty !== 'all' && c.difficulty !== filters.difficulty) return false;
    const status = getCaseCompletionState(progressByCaseId[c.caseId]);
    if (filters.completion !== 'all' && status !== filters.completion) return false;
    if (q) {
      const hay = `${c.title} ${c.shortDescription} ${c.anatomicalSystem} ${c.learningObjectives.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function checkCaseGenderAvailability(
  caseDef: AnatomyCaseDefinition | null,
  availableCanonicalIdsForGender: Set<string>
): CaseGenderAvailabilityResult {
  if (!caseDef) {
    return { allAvailable: false, availableStructureIds: [], missingStructureIds: [] };
  }
  const availableStructureIds: string[] = [];
  const missingStructureIds: string[] = [];
  for (const cid of caseDef.relevantStructureIds) {
    if (!isActiveCanonicalConceptId(cid)) continue;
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

export function resolveCaseSimulations(
  caseDef: AnatomyCaseDefinition | null,
  simulationsDb: AnatomySimulationsDatabase | null
): CaseSimulationResolution {
  if (!caseDef) return { availableSimulations: [], missingSimulationIds: [] };
  const byId = new Map<string, AnatomySimulationDefinition>();
  for (const sim of simulationsDb?.simulations ?? []) {
    byId.set(sim.simulationId, sim);
  }
  const availableSimulations: AnatomySimulationDefinition[] = [];
  const missingSimulationIds: string[] = [];
  for (const sid of caseDef.simulationReferences) {
    const found = byId.get(sid);
    if (found && found.availabilityStatus === 'available') {
      availableSimulations.push(found);
    } else {
      missingSimulationIds.push(sid);
    }
  }
  return { availableSimulations, missingSimulationIds };
}

export function evaluateCaseQuestion(
  question: AnatomyCaseQuestion,
  selectedOptionId: string | null
): CaseQuestionEvaluation {
  return {
    isCorrect: selectedOptionId === question.correctOptionId,
    correctOptionId: question.correctOptionId,
    explanation: question.explanation,
  };
}
