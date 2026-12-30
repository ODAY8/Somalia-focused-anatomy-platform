/**
 * PR-11B — Canonical Anatomical Context Resolver
 *
 * Single pure, authoritative resolver connecting:
 *  - Canonical anatomical identity (`canonicalConceptId`)
 *  - 3D model layers (`skin`, `skeleton`, `muscles`, `organs`, `nerves`, `vessels`)
 *  - Educational domains (`skeletal`, `muscular`, `cardiovascular`, `nervous`,
 *    `respiratory`, `digestive`, `urinary`, `reproductive`, `multi_system`)
 *  - Curated explanations & normalized practice/assessment questions
 *    (`canonicalConceptId` and `canonicalStructureIds[]`)
 *
 * Strict integrity rules:
 *  - Never invent anatomical classifications or duplicate the anatomy catalogue.
 *  - Never silently substitute unrelated anatomy when content or mesh mapping is missing.
 *  - Always report an explicit `AnatomicalResolutionStatus`.
 */

import type { AnatomyStructure, Gender, SystemKey } from '../types/anatomy';
import type {
  CanonicalConcept,
  TerminologyRegistryRecord,
} from '../types/terminology';
import type {
  AnatomyExplanationRecord,
  EducationalDomainSystem,
} from '../types/anatomyExplanation';
import type { AnatomyAssessmentQuestion } from '../types/anatomyAssessment';
import type {
  AnatomyCurriculumDatabase,
  CurriculumCourse,
  CurriculumLesson,
  CurriculumModule,
  LearningPathway,
} from '../types/anatomyCurriculum';
import type {
  AnatomyQuestionBankDatabase,
  StructuredAssessmentDefinition,
  UnifiedQuestionRecord,
} from '../types/anatomyAssessment';

export type AnatomicalResolutionStatus =
  | 'resolved'
  | 'partially_resolved'
  | 'missing_content'
  | 'ambiguous'
  | 'missing_model_mapping';

export type EducationalDomainKey = EducationalDomainSystem | 'multi_system';

const VALID_EDUCATIONAL_DOMAINS = new Set<EducationalDomainKey>([
  'skeletal',
  'muscular',
  'cardiovascular',
  'nervous',
  'respiratory',
  'digestive',
  'urinary',
  'reproductive',
  'multi_system',
]);

/**
 * Minimal normalized shape accepted from any question bank (knowledge checks,
 * 3D exam bank, or unified Phase 5B-20 question bank).
 */
export interface CanonicalQuestionLike {
  questionId: string;
  canonicalConceptId?: string | null;
  canonicalStructureIds?: string[] | null;
  anatomicalSystem?: string | null;
}

export interface MeshGenderResolution {
  status: 'mapped' | 'missing_model_mapping';
  canonicalConceptId: string;
  gender: Gender;
  meshId: string | null;
  structure: AnatomyStructure | null;
  registryRecord: TerminologyRegistryRecord | null;
}

export interface ResolveAnatomicalContextInput {
  meshId?: string | null;
  canonicalConceptId?: string | null;
  /** Optional display-name lookup (only used when meshId and canonicalConceptId are absent; triggers 'ambiguous' on multiple concepts). */
  displayNameQuery?: string | null;
  gender: Gender;
  preferredSide?: 'Left' | 'Right' | 'Midline' | null;
  structures: Record<string, AnatomyStructure>;
  records: Record<string, TerminologyRegistryRecord>;
  concepts: Record<string, CanonicalConcept>;
  explanationsMap?: Record<string, AnatomyExplanationRecord>;
  knowledgeChecks?: CanonicalQuestionLike[];
  examQuestions?: AnatomyAssessmentQuestion[];
  questionBank?: CanonicalQuestionLike[];
}

export interface ParentAnatomicalContext {
  parentConceptId: string;
  parentDisplayName: string;
  parentLayerSystem: SystemKey | null;
  parentEducationalDomain: EducationalDomainKey | null;
  parentMeshId: string | null;
  parentMeshStatus: 'mapped' | 'missing_model_mapping';
  parentExplanation: AnatomyExplanationRecord | null;
  parentKnowledgeChecks: CanonicalQuestionLike[];
  parentExamQuestions: AnatomyAssessmentQuestion[];
  parentQuestionBankMatches: CanonicalQuestionLike[];
}

/**
 * PR-11G (D-01): Narrowly scoped, anatomically verified child-to-parent mesh overrides
 * for ventricular papillary muscles whose shared parent concept (`vessels:ventricle`)
 * binds both `Left ventricle` and `Right ventricle` meshes.
 * Preserves canonical IDs while preventing cross-chamber label or 3D navigation errors.
 */
export const VERIFIED_PARENT_MESH_OVERRIDES: Record<
  string,
  { expectedParentConceptId: string; requiredParentMeshId: string }
> = {
  'vessels:anterior_papillary_muscle_of_right_ventricle': {
    expectedParentConceptId: 'vessels:ventricle',
    requiredParentMeshId: 'Right ventricle',
  },
  'vessels:inferior_papillary_muscle_of_right_ventricle': {
    expectedParentConceptId: 'vessels:ventricle',
    requiredParentMeshId: 'Right ventricle',
  },
  'vessels:septal_papillary_muscle_of_right_ventricle': {
    expectedParentConceptId: 'vessels:ventricle',
    requiredParentMeshId: 'Right ventricle',
  },
  'vessels:inferior_papillary_muscle_of_left_ventricle': {
    expectedParentConceptId: 'vessels:ventricle',
    requiredParentMeshId: 'Left ventricle',
  },
};

/**
 * Authoritative anatomical group labels for composite structures whose parent
 * does not exist as a single standalone 3D mesh in Z-Anatomy (TA2 / OpenStax).
 * Never overwrites child canonicalConceptId or fabricates fake mesh bindings.
 */
export const VERIFIED_ANATOMICAL_GROUP_PARENTS: Record<
  string,
  { groupLabel: string; evidenceRef: string }
> = {
  'muscles:long_head_of_biceps_brachii': {
    groupLabel: 'Biceps brachii',
    evidenceRef: 'OpenStax Anatomy & Physiology 2e Ch. 11; TA2',
  },
  'muscles:short_head_of_biceps_brachii': {
    groupLabel: 'Biceps brachii',
    evidenceRef: 'OpenStax Anatomy & Physiology 2e Ch. 11; TA2',
  },
  'nerves:midbrain': {
    groupLabel: 'Brainstem',
    evidenceRef: 'OpenStax Anatomy & Physiology 2e Ch. 13; TA2',
  },
  'nerves:pons': {
    groupLabel: 'Brainstem',
    evidenceRef: 'OpenStax Anatomy & Physiology 2e Ch. 13; TA2',
  },
  'nerves:medulla_oblongata': {
    groupLabel: 'Brainstem',
    evidenceRef: 'OpenStax Anatomy & Physiology 2e Ch. 13; TA2',
  },
  'organs:main_bronchus': {
    groupLabel: 'Lungs & Lower Respiratory Tract',
    evidenceRef: 'OpenStax Anatomy & Physiology 2e Ch. 22; TA2',
  },
};

export interface ResolvedAnatomicalContext {
  status: AnatomicalResolutionStatus;
  canonicalConceptId: string | null;
  parentConceptId: string | null;
  parentContext: ParentAnatomicalContext | null;
  anatomicalGroupLabel: string | null;
  meshId: string | null;
  gender: Gender;
  displayName: string | null;
  layerSystem: SystemKey | null;
  educationalDomain: EducationalDomainKey | null;
  side: 'Left' | 'Right' | 'Midline' | null;
  concept: CanonicalConcept | null;
  registryRecord: TerminologyRegistryRecord | null;
  structure: AnatomyStructure | null;
  explanation: AnatomyExplanationRecord | null;
  knowledgeChecks: CanonicalQuestionLike[];
  examQuestions: AnatomyAssessmentQuestion[];
  questionBankMatches: CanonicalQuestionLike[];
  ambiguousCandidates: string[];
  missingReasons: string[];
}

/**
 * Maps a 3D layer system + optional authoritative explanation metadata to one of
 * the 9 educational domains. Returns `null` when an organ or skin region has no
 * authoritative domain mapping (never invents an unverified classification).
 */
export function layerSystemToEducationalDomain(
  layerSystem: SystemKey | null | undefined,
  explanation?: Pick<AnatomyExplanationRecord, 'educationalDomain'> | null
): EducationalDomainKey | null {
  if (
    explanation?.educationalDomain &&
    VALID_EDUCATIONAL_DOMAINS.has(explanation.educationalDomain as EducationalDomainKey)
  ) {
    return explanation.educationalDomain as EducationalDomainKey;
  }

  switch (layerSystem) {
    case 'skeleton':
      return 'skeletal';
    case 'muscles':
      return 'muscular';
    case 'nerves':
      return 'nervous';
    case 'vessels':
      return 'cardiovascular';
    case 'organs':
    case 'skin':
    default:
      return null;
  }
}

/**
 * Maps an educational domain back to the 3D model layer system(s) that contain
 * its structures.
 */
export function educationalDomainToLayerSystems(
  domain: EducationalDomainKey | null | undefined
): SystemKey[] {
  switch (domain) {
    case 'skeletal':
      return ['skeleton'];
    case 'muscular':
      return ['muscles'];
    case 'nervous':
      return ['nerves'];
    case 'cardiovascular':
      return ['vessels', 'organs'];
    case 'respiratory':
      return ['organs', 'vessels'];
    case 'digestive':
      return ['organs'];
    case 'urinary':
      return ['organs', 'vessels'];
    case 'reproductive':
      return ['organs'];
    case 'multi_system':
      return ['skeleton', 'muscles', 'organs', 'nerves', 'vessels', 'skin'];
    default:
      return [];
  }
}

/**
 * Normalizes both `canonicalConceptId` (single string) and `canonicalStructureIds[]`
 * (array) into a deduplicated list of canonical concept identifiers.
 */
export function extractQuestionConceptIds(question: CanonicalQuestionLike): string[] {
  const out = new Set<string>();
  if (typeof question.canonicalConceptId === 'string' && question.canonicalConceptId.trim()) {
    out.add(question.canonicalConceptId.trim());
  }
  if (Array.isArray(question.canonicalStructureIds)) {
    for (const raw of question.canonicalStructureIds) {
      if (typeof raw === 'string' && raw.trim()) {
        out.add(raw.trim());
      }
    }
  }
  return Array.from(out);
}

/**
 * Strictly filters any question collection to items explicitly linked to the
 * exact `canonicalConceptId`. Never returns unrelated fallback questions.
 */
export function filterQuestionsByCanonicalId<T extends CanonicalQuestionLike>(
  questions: readonly T[] | undefined,
  canonicalConceptId: string | null | undefined
): T[] {
  if (!questions || !canonicalConceptId || !canonicalConceptId.trim()) {
    return [];
  }
  const target = canonicalConceptId.trim();
  return questions.filter((q) => extractQuestionConceptIds(q).includes(target));
}

/**
 * Resolves the equivalent 3D mesh for a `canonicalConceptId` in a target gender
 * (`male` or `female`), preserving the user's preferred laterality (`Left`,
 * `Right`, `Midline`) when multiple bilateral bindings exist.
 */
export function resolveMeshForCanonicalIdInGender(params: {
  canonicalConceptId: string;
  gender: Gender;
  preferredSide?: 'Left' | 'Right' | 'Midline' | null;
  preferredMeshId?: string | null;
  concepts: Record<string, CanonicalConcept>;
  records: Record<string, TerminologyRegistryRecord>;
  structures: Record<string, AnatomyStructure>;
}): MeshGenderResolution {
  const {
    canonicalConceptId,
    gender,
    preferredSide,
    preferredMeshId,
    concepts,
    records,
    structures,
  } = params;

  const concept = concepts[canonicalConceptId];
  const bindings = concept?.meshBindings?.[gender] ?? [];
  const validBindings = bindings.filter(
    (id) => Boolean(structures[id]) && records[id]?.lifecycleStatus !== 'archived_rollback'
  );

  if (validBindings.length === 0) {
    return {
      status: 'missing_model_mapping',
      canonicalConceptId,
      gender,
      meshId: null,
      structure: null,
      registryRecord: null,
    };
  }

  let chosenMeshId: string | undefined;

  // 1. Exact same meshId if valid in target gender
  if (preferredMeshId && validBindings.includes(preferredMeshId)) {
    chosenMeshId = preferredMeshId;
  }

  // 2. Match preferred laterality (Left / Right / Midline)
  if (!chosenMeshId && preferredSide) {
    chosenMeshId = validBindings.find((id) => records[id]?.side === preferredSide);
  }

  // 3. Deterministic first valid binding
  if (!chosenMeshId) {
    chosenMeshId = validBindings[0];
  }

  return {
    status: 'mapped',
    canonicalConceptId,
    gender,
    meshId: chosenMeshId,
    structure: structures[chosenMeshId] ?? null,
    registryRecord: records[chosenMeshId] ?? null,
  };
}

/**
 * Primary unified anatomical context resolver.
 */
export function resolveAnatomicalContext(
  input: ResolveAnatomicalContextInput
): ResolvedAnatomicalContext {
  const {
    meshId,
    canonicalConceptId,
    displayNameQuery,
    gender,
    preferredSide,
    structures,
    records,
    concepts,
    explanationsMap = {},
    knowledgeChecks = [],
    examQuestions = [],
    questionBank = [],
  } = input;

  const missingReasons: string[] = [];

  // Step 1: Determine authoritative canonicalConceptId + initial meshId
  let resolvedCanonicalId: string | null = null;
  let resolvedMeshId: string | null = null;
  let resolvedRecord: TerminologyRegistryRecord | null = null;
  let resolvedStructure: AnatomyStructure | null = null;

  if (meshId) {
    const rec = records[meshId] ?? null;
    const str = structures[meshId] ?? null;
    if (rec && rec.lifecycleStatus !== 'archived_rollback') {
      resolvedCanonicalId = rec.canonicalConceptId;
      resolvedRecord = rec;
      resolvedStructure = str;
      resolvedMeshId = str ? meshId : null;
    } else if (str) {
      // Mesh exists in anatomy_data.json but missing from active terminology_registry
      resolvedMeshId = meshId;
      resolvedStructure = str;
      missingReasons.push(`Mesh "${meshId}" has no active record in terminology_registry.`);
      return {
        status: 'missing_content',
        canonicalConceptId: null,
        parentConceptId: null,
        parentContext: null,
        anatomicalGroupLabel: null,
        meshId: resolvedMeshId,
        gender,
        displayName: str.name,
        layerSystem: str.system,
        educationalDomain: layerSystemToEducationalDomain(str.system, null),
        side: null,
        concept: null,
        registryRecord: null,
        structure: str,
        explanation: null,
        knowledgeChecks: [],
        examQuestions: [],
        questionBankMatches: [],
        ambiguousCandidates: [],
        missingReasons,
      };
    } else {
      missingReasons.push(`Mesh "${meshId}" was not found in active anatomy metadata.`);
      return {
        status: 'missing_model_mapping',
        canonicalConceptId: canonicalConceptId ?? null,
        parentConceptId: null,
        parentContext: null,
        anatomicalGroupLabel: null,
        meshId: null,
        gender,
        displayName: null,
        layerSystem: null,
        educationalDomain: null,
        side: null,
        concept: null,
        registryRecord: null,
        structure: null,
        explanation: null,
        knowledgeChecks: [],
        examQuestions: [],
        questionBankMatches: [],
        ambiguousCandidates: [],
        missingReasons,
      };
    }
  } else if (canonicalConceptId) {
    resolvedCanonicalId = canonicalConceptId.trim();
  } else if (displayNameQuery && displayNameQuery.trim()) {
    const needle = displayNameQuery.trim().toLowerCase();
    const matchingConceptIds = new Set<string>();
    for (const rec of Object.values(records)) {
      if (rec.lifecycleStatus === 'archived_rollback') continue;
      const dn = (rec.proposedDisplayName || rec.originalSourceName || '').trim().toLowerCase();
      if (dn === needle) {
        matchingConceptIds.add(rec.canonicalConceptId);
      }
    }
    const candidates = Array.from(matchingConceptIds).sort();
    if (candidates.length > 1) {
      return {
        status: 'ambiguous',
        canonicalConceptId: null,
        parentConceptId: null,
        parentContext: null,
        anatomicalGroupLabel: null,
        meshId: null,
        gender,
        displayName: displayNameQuery.trim(),
        layerSystem: null,
        educationalDomain: null,
        side: null,
        concept: null,
        registryRecord: null,
        structure: null,
        explanation: null,
        knowledgeChecks: [],
        examQuestions: [],
        questionBankMatches: [],
        ambiguousCandidates: candidates,
        missingReasons: [
          `Display name "${displayNameQuery.trim()}" matched ${candidates.length} distinct canonical concepts.`,
        ],
      };
    }
    if (candidates.length === 1) {
      resolvedCanonicalId = candidates[0];
    } else {
      return {
        status: 'missing_model_mapping',
        canonicalConceptId: null,
        parentConceptId: null,
        parentContext: null,
        anatomicalGroupLabel: null,
        meshId: null,
        gender,
        displayName: displayNameQuery.trim(),
        layerSystem: null,
        educationalDomain: null,
        side: null,
        concept: null,
        registryRecord: null,
        structure: null,
        explanation: null,
        knowledgeChecks: [],
        examQuestions: [],
        questionBankMatches: [],
        ambiguousCandidates: [],
        missingReasons: [`No active canonical concept matched "${displayNameQuery.trim()}".`],
      };
    }
  } else {
    return {
      status: 'missing_model_mapping',
      canonicalConceptId: null,
      parentConceptId: null,
      parentContext: null,
      anatomicalGroupLabel: null,
      meshId: null,
      gender,
      displayName: null,
      layerSystem: null,
      educationalDomain: null,
      side: null,
      concept: null,
      registryRecord: null,
      structure: null,
      explanation: null,
      knowledgeChecks: [],
      examQuestions: [],
      questionBankMatches: [],
      ambiguousCandidates: [],
      missingReasons: ['No meshId, canonicalConceptId, or displayNameQuery was provided.'],
    };
  }

  // Step 2: Resolve canonical concept + gender mesh mapping
  const concept = resolvedCanonicalId ? concepts[resolvedCanonicalId] ?? null : null;

  const genderMesh = resolvedCanonicalId
    ? resolveMeshForCanonicalIdInGender({
        canonicalConceptId: resolvedCanonicalId,
        gender,
        preferredSide: preferredSide ?? resolvedRecord?.side ?? null,
        preferredMeshId: resolvedMeshId,
        concepts,
        records,
        structures,
      })
    : null;

  if (genderMesh?.status === 'mapped') {
    resolvedMeshId = genderMesh.meshId;
    resolvedStructure = genderMesh.structure;
    resolvedRecord = genderMesh.registryRecord ?? resolvedRecord;
  } else if (resolvedCanonicalId) {
    // Preserve canonical identity while reporting missing gender mesh mapping
    resolvedMeshId = null;
    resolvedStructure = null;
    missingReasons.push(
      `No active 3D mesh mapping exists for "${resolvedCanonicalId}" in the ${gender} model.`
    );
  }

  // Step 3: Resolve curated explanation and strictly filtered questions by canonicalConceptId
  const explanation = resolvedCanonicalId ? explanationsMap[resolvedCanonicalId] ?? null : null;
  const matchedKnowledgeChecks = filterQuestionsByCanonicalId(knowledgeChecks, resolvedCanonicalId);
  const matchedExamQuestions = filterQuestionsByCanonicalId(examQuestions, resolvedCanonicalId);
  const matchedQuestionBank = filterQuestionsByCanonicalId(questionBank, resolvedCanonicalId);

  // Step 3b: Resolve validated parent concept context (NEVER overwrites child identity or child content)
  const parentConceptId = concept?.parentConceptId ?? null;
  let parentContext: ParentAnatomicalContext | null = null;
  if (parentConceptId && concepts[parentConceptId]) {
    const parentConcept = concepts[parentConceptId];
    const parentExplanation = explanationsMap[parentConceptId] ?? null;
    const override =
      resolvedCanonicalId ? VERIFIED_PARENT_MESH_OVERRIDES[resolvedCanonicalId] : undefined;
    const useOverride = Boolean(override && override.expectedParentConceptId === parentConceptId);

    let parentMeshId: string | null = null;
    let parentMeshStatus: 'mapped' | 'missing_model_mapping' = 'missing_model_mapping';
    let parentLayerSystem: SystemKey | null = parentConcept.system ?? null;
    let parentDisplayName: string;

    if (useOverride && override) {
      const reqMeshId = override.requiredParentMeshId;
      const genderBindings = parentConcept.meshBindings?.[gender] ?? [];
      const meshValid =
        genderBindings.includes(reqMeshId) &&
        Boolean(structures[reqMeshId]) &&
        records[reqMeshId]?.lifecycleStatus !== 'archived_rollback';

      if (meshValid) {
        parentMeshId = reqMeshId;
        parentMeshStatus = 'mapped';
        parentLayerSystem = structures[reqMeshId]?.system ?? parentConcept.system ?? null;
      } else {
        // Explicit missing_model_mapping — NEVER silently fall back to bindings[0]
        parentMeshId = null;
        parentMeshStatus = 'missing_model_mapping';
        missingReasons.push(
          `Verified parent mesh "${reqMeshId}" for "${parentConceptId}" is missing in the ${gender} model.`
        );
      }

      parentDisplayName =
        records[reqMeshId]?.proposedDisplayName ?? reqMeshId;
    } else {
      const parentMesh = resolveMeshForCanonicalIdInGender({
        canonicalConceptId: parentConceptId,
        gender,
        concepts,
        records,
        structures,
      });
      parentMeshId = parentMesh.meshId;
      parentMeshStatus = parentMesh.status;
      parentLayerSystem = parentMesh.structure?.system ?? parentConcept.system ?? null;
      parentDisplayName =
        parentExplanation?.preferredName ??
        parentConcept.preferredEnglishName ??
        parentConceptId;
    }

    const parentEducationalDomain = layerSystemToEducationalDomain(
      parentLayerSystem,
      parentExplanation
    );
    parentContext = {
      parentConceptId,
      parentDisplayName,
      parentLayerSystem,
      parentEducationalDomain,
      parentMeshId,
      parentMeshStatus,
      parentExplanation,
      parentKnowledgeChecks: filterQuestionsByCanonicalId(knowledgeChecks, parentConceptId),
      parentExamQuestions: filterQuestionsByCanonicalId(examQuestions, parentConceptId),
      parentQuestionBankMatches: filterQuestionsByCanonicalId(questionBank, parentConceptId),
    };
  }

  const anatomicalGroupLabel =
    (resolvedCanonicalId && VERIFIED_ANATOMICAL_GROUP_PARENTS[resolvedCanonicalId]?.groupLabel) ??
    null;

  const layerSystem: SystemKey | null =
    resolvedStructure?.system ?? resolvedRecord?.system ?? concept?.system ?? null;
  const educationalDomain =
    layerSystemToEducationalDomain(layerSystem, explanation) ??
    parentContext?.parentEducationalDomain ??
    null;

  if (!explanation) {
    missingReasons.push(
      `No curated educational explanation is authored yet for "${resolvedCanonicalId}".`
    );
  }
  const totalQuestions =
    matchedKnowledgeChecks.length + matchedExamQuestions.length + matchedQuestionBank.length;
  if (totalQuestions === 0) {
    missingReasons.push(
      `No structure-specific practice or test questions are authored yet for "${resolvedCanonicalId}".`
    );
  }
  if (!educationalDomain && layerSystem) {
    missingReasons.push(
      `Layer "${layerSystem}" has no deterministic educational domain mapping without curated metadata.`
    );
  }

  const hasParentContent = Boolean(
    parentContext &&
      (parentContext.parentExplanation ||
        parentContext.parentKnowledgeChecks.length > 0 ||
        parentContext.parentExamQuestions.length > 0 ||
        parentContext.parentQuestionBankMatches.length > 0)
  );

  // Step 4: Determine explicit resolution status
  let status: AnatomicalResolutionStatus;
  if (!resolvedMeshId || !concept) {
    status = 'missing_model_mapping';
  } else if (explanation && totalQuestions > 0 && educationalDomain) {
    status = 'resolved';
  } else if (explanation || totalQuestions > 0 || hasParentContent) {
    status = 'partially_resolved';
  } else {
    status = 'missing_content';
  }

  const displayName =
    resolvedRecord?.proposedDisplayName ??
    concept?.preferredEnglishName ??
    explanation?.preferredName ??
    resolvedStructure?.name ??
    resolvedCanonicalId;

  return {
    status,
    canonicalConceptId: resolvedCanonicalId,
    parentConceptId,
    parentContext,
    anatomicalGroupLabel,
    meshId: resolvedMeshId,
    gender,
    displayName,
    layerSystem,
    educationalDomain,
    side: resolvedRecord?.side ?? null,
    concept,
    registryRecord: resolvedRecord,
    structure: resolvedStructure,
    explanation,
    knowledgeChecks: matchedKnowledgeChecks,
    examQuestions: matchedExamQuestions,
    questionBankMatches: matchedQuestionBank,
    ambiguousCandidates: [],
    missingReasons,
  };
}

export interface CurriculumLessonMatch {
  pathway: LearningPathway;
  course: CurriculumCourse;
  module: CurriculumModule;
  lesson: CurriculumLesson;
}

/**
 * Strictly filters curriculum lessons & courses to those referencing the exact
 * `canonicalConceptId`. Never falls back to unrelated pathways.
 */
export function filterCurriculumForCanonicalId(
  curriculum: AnatomyCurriculumDatabase | null | undefined,
  canonicalConceptId: string | null | undefined
): {
  matchingLessons: CurriculumLessonMatch[];
  matchingCourses: Array<{ pathway: LearningPathway; course: CurriculumCourse }>;
} {
  if (!curriculum || !canonicalConceptId || !canonicalConceptId.trim()) {
    return { matchingLessons: [], matchingCourses: [] };
  }
  const target = canonicalConceptId.trim();
  const matchingLessons: CurriculumLessonMatch[] = [];
  const seenCourses = new Set<string>();
  const matchingCourses: Array<{ pathway: LearningPathway; course: CurriculumCourse }> = [];

  for (const pathway of curriculum.pathways) {
    for (const course of pathway.courses) {
      for (const module of course.modules) {
        for (const lesson of module.lessons) {
          if (Array.isArray(lesson.canonicalConceptIds) && lesson.canonicalConceptIds.includes(target)) {
            matchingLessons.push({ pathway, course, module, lesson });
            if (!seenCourses.has(course.courseId)) {
              seenCourses.add(course.courseId);
              matchingCourses.push({ pathway, course });
            }
          }
        }
      }
    }
  }

  return { matchingLessons, matchingCourses };
}

/**
 * Strictly filters structured assessments & unified question bank items to those
 * explicitly linked to `canonicalConceptId` (normalizing `canonicalConceptId` and
 * `canonicalStructureIds[]`). Never substitutes unrelated assessments.
 */
export function filterAssessmentsForCanonicalId(
  assessments: readonly StructuredAssessmentDefinition[],
  questionBank: AnatomyQuestionBankDatabase | null | undefined,
  canonicalConceptId: string | null | undefined
): {
  matchingAssessments: StructuredAssessmentDefinition[];
  matchingQuestions: UnifiedQuestionRecord[];
} {
  if (!canonicalConceptId || !canonicalConceptId.trim()) {
    return { matchingAssessments: [], matchingQuestions: [] };
  }
  const target = canonicalConceptId.trim();
  const allQuestions = questionBank?.questions ?? [];
  const matchingQuestions = filterQuestionsByCanonicalId(allQuestions, target);
  const matchingQIds = new Set(matchingQuestions.map((q) => q.questionId));

  const matchingAssessments = assessments.filter((a) =>
    a.questionIds.some((qid) => matchingQIds.has(qid))
  );

  return { matchingAssessments, matchingQuestions };
}
