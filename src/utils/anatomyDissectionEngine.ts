import type { SystemKey } from '../types/anatomy';
import type {
  AnatomicalRegionDefinition,
  AnatomyDissectionDatabase,
  GuidedDissectionLesson,
  GuidedDissectionStep,
  RegionLayerDefinition,
} from '../types/anatomyDissection';

export interface StepGenderAvailabilityCheck {
  allAvailable: boolean;
  anyAvailable: boolean;
  availableTargetIds: string[];
  missingTargetIds: string[];
}

export interface IdentificationEvaluationResult {
  status: 'correct' | 'incorrect' | 'unavailable_in_gender' | 'invalid_target';
  expectedConceptId: string | null;
  selectedConceptId: string | null;
}

export const ALL_SYSTEM_KEYS: SystemKey[] = [
  'skin',
  'skeleton',
  'muscles',
  'organs',
  'nerves',
  'vessels',
];

export function getTopLevelRegions(
  db: AnatomyDissectionDatabase | null
): AnatomicalRegionDefinition[] {
  if (!db) return [];
  return db.regions.filter((r) => r.parentRegionId === null);
}

export function getSubregions(
  db: AnatomyDissectionDatabase | null,
  parentRegionId: string
): AnatomicalRegionDefinition[] {
  if (!db) return [];
  return db.regions.filter((r) => r.parentRegionId === parentRegionId);
}

export function getRegionById(
  db: AnatomyDissectionDatabase | null,
  regionId: string | null
): AnatomicalRegionDefinition | null {
  if (!db || !regionId) return null;
  return db.regions.find((r) => r.regionId === regionId) ?? null;
}

export function getLessonById(
  db: AnatomyDissectionDatabase | null,
  lessonId: string | null
): GuidedDissectionLesson | null {
  if (!db || !lessonId) return null;
  return db.lessons.find((l) => l.lessonId === lessonId) ?? null;
}

export function getLessonsForRegion(
  db: AnatomyDissectionDatabase | null,
  regionId: string
): GuidedDissectionLesson[] {
  if (!db) return [];
  const childIds = new Set(
    db.regions.filter((r) => r.parentRegionId === regionId).map((r) => r.regionId)
  );
  return db.lessons.filter((l) => l.regionId === regionId || childIds.has(l.regionId));
}

export function getOrderedLessonSteps(lesson: GuidedDissectionLesson | null): GuidedDissectionStep[] {
  if (!lesson) return [];
  return [...lesson.steps].sort((a, b) => a.stepOrder - b.stepOrder);
}

export function checkStepTargetGenderAvailability(
  step: GuidedDissectionStep | null,
  availableCanonicalIdsForGender: Set<string>
): StepGenderAvailabilityCheck {
  if (!step || step.targetStructureIds.length === 0) {
    return { allAvailable: false, anyAvailable: false, availableTargetIds: [], missingTargetIds: [] };
  }
  const availableTargetIds: string[] = [];
  const missingTargetIds: string[] = [];
  for (const cid of step.targetStructureIds) {
    if (availableCanonicalIdsForGender.has(cid)) {
      availableTargetIds.push(cid);
    } else {
      missingTargetIds.push(cid);
    }
  }
  return {
    allAvailable: missingTargetIds.length === 0,
    anyAvailable: availableTargetIds.length > 0,
    availableTargetIds,
    missingTargetIds,
  };
}

export function evaluateStructureIdentification(
  step: GuidedDissectionStep | null,
  selectedCanonicalConceptId: string | null,
  availableCanonicalIdsForGender: Set<string>
): IdentificationEvaluationResult {
  const expected = step?.completionCriteria.requiredTargetConceptId ?? step?.targetStructureIds[0] ?? null;
  if (!step || !expected) {
    return {
      status: 'invalid_target',
      expectedConceptId: null,
      selectedConceptId: selectedCanonicalConceptId,
    };
  }
  if (!availableCanonicalIdsForGender.has(expected)) {
    return {
      status: 'unavailable_in_gender',
      expectedConceptId: expected,
      selectedConceptId: selectedCanonicalConceptId,
    };
  }
  if (!selectedCanonicalConceptId) {
    return {
      status: 'incorrect',
      expectedConceptId: expected,
      selectedConceptId: null,
    };
  }
  const isMatch =
    selectedCanonicalConceptId === expected ||
    step.targetStructureIds.includes(selectedCanonicalConceptId);
  return {
    status: isMatch ? 'correct' : 'incorrect',
    expectedConceptId: expected,
    selectedConceptId: selectedCanonicalConceptId,
  };
}

export function computeLayerVisibilityForStep(
  step: GuidedDissectionStep,
  fallback: Record<SystemKey, boolean>
): Record<SystemKey, boolean> {
  const next = { ...fallback };
  for (const k of ALL_SYSTEM_KEYS) {
    if (typeof step.recommendedSystemVisibility[k] === 'boolean') {
      next[k] = step.recommendedSystemVisibility[k] as boolean;
    }
  }
  return next;
}

export function computeLayerOpacityForStep(
  step: GuidedDissectionStep,
  fallback: Record<SystemKey, number>
): Record<SystemKey, number> {
  const next = { ...fallback };
  if (step.recommendedSystemOpacity) {
    for (const k of ALL_SYSTEM_KEYS) {
      if (typeof step.recommendedSystemOpacity[k] === 'number') {
        next[k] = step.recommendedSystemOpacity[k] as number;
      }
    }
  }
  return next;
}

export function computeIsolatedLayerVisibility(
  layer: RegionLayerDefinition
): Record<SystemKey, boolean> | null {
  if (!layer.mappedSystemKey || layer.representationMode === 'not_available') return null;
  const next: Record<SystemKey, boolean> = {
    skin: false,
    skeleton: false,
    muscles: false,
    organs: false,
    nerves: false,
    vessels: false,
  };
  next[layer.mappedSystemKey] = true;
  return next;
}

export function computeNextLayerToReveal(
  region: AnatomicalRegionDefinition | null,
  currentVisibility: Record<SystemKey, boolean>
): RegionLayerDefinition | null {
  if (!region) return null;
  for (const layer of region.layers) {
    if (
      layer.representationMode !== 'not_available' &&
      layer.mappedSystemKey &&
      !currentVisibility[layer.mappedSystemKey]
    ) {
      return layer;
    }
  }
  return null;
}
