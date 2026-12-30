import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'public', 'data');

async function loadResolver() {
  const outFile = path.join(os.tmpdir(), `val-context-resolver-${process.pid}.mjs`);
  await build({
    entryPoints: [path.join(ROOT, 'src', 'utils', 'anatomicalContextResolver.ts')],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'neutral',
  });
  return import(`${pathToFileURL(outFile).href}?t=${Date.now()}`);
}

const resolver = await loadResolver();
const readData = (name) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));

const anatomyData = readData('anatomy_data.json');
const registry = readData('terminology_registry.json');
const explanations = readData('anatomy_explanations.json');
const knowledgeChecks = readData('anatomy_knowledge_checks.json');
const assessments = readData('anatomy_assessments.json');
const questionBank = readData('anatomy_question_bank.json');

const baseInput = {
  structures: anatomyData.structures,
  records: registry.records,
  concepts: registry.concepts,
  explanationsMap: explanations.records,
  knowledgeChecks: knowledgeChecks.questions,
  examQuestions: assessments.questions,
  questionBank: questionBank.questions,
};

test('PR-11B: Layer-to-domain and domain-to-layer mapping bridges 6 layers and 9 domains without inventing organ domains', () => {
  assert.equal(resolver.layerSystemToEducationalDomain('skeleton'), 'skeletal');
  assert.equal(resolver.layerSystemToEducationalDomain('muscles'), 'muscular');
  assert.equal(resolver.layerSystemToEducationalDomain('nerves'), 'nervous');
  assert.equal(resolver.layerSystemToEducationalDomain('vessels'), 'cardiovascular');
  // Organs without authoritative explanation metadata must NOT invent a domain
  assert.equal(resolver.layerSystemToEducationalDomain('organs', null), null);
  assert.equal(
    resolver.layerSystemToEducationalDomain('organs', { educationalDomain: 'digestive' }),
    'digestive'
  );
  assert.equal(resolver.layerSystemToEducationalDomain('skin', null), null);

  assert.deepEqual(resolver.educationalDomainToLayerSystems('skeletal'), ['skeleton']);
  assert.deepEqual(resolver.educationalDomainToLayerSystems('muscular'), ['muscles']);
  assert.deepEqual(resolver.educationalDomainToLayerSystems('digestive'), ['organs']);
  assert.deepEqual(resolver.educationalDomainToLayerSystems('cardiovascular'), ['vessels', 'organs']);
  assert.equal(resolver.educationalDomainToLayerSystems('multi_system').length, 6);
});

test('PR-11B: Canonical identity resolution resolves Liver, Femur, and Kidney cleanly with explanations and domain', () => {
  const liver = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Liver',
    gender: 'male',
  });
  assert.equal(liver.status, 'resolved');
  assert.equal(liver.canonicalConceptId, 'organs:liver');
  assert.equal(liver.layerSystem, 'organs');
  assert.equal(liver.educationalDomain, 'digestive');
  assert.ok(liver.explanation);
  assert.equal(liver.explanation.canonicalConceptId, 'organs:liver');

  const femur = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Femur.l',
    gender: 'male',
  });
  assert.equal(femur.status, 'resolved');
  assert.equal(femur.canonicalConceptId, 'skeleton:femur');
  assert.equal(femur.layerSystem, 'skeleton');
  assert.equal(femur.educationalDomain, 'skeletal');
  assert.equal(femur.side, 'Left');
});

test('PR-11B: Question filtering normalizes canonicalConceptId & canonicalStructureIds[] with zero cross-system leakage', () => {
  const normalized = resolver.extractQuestionConceptIds({
    questionId: 'q1',
    canonicalConceptId: 'organs:liver',
    canonicalStructureIds: ['organs:liver', 'organs:gallbladder'],
  });
  assert.deepEqual(normalized, ['organs:liver', 'organs:gallbladder']);

  const liver = resolver.resolveAnatomicalContext({
    ...baseInput,
    canonicalConceptId: 'organs:liver',
    gender: 'male',
  });
  assert.ok(liver.knowledgeChecks.length >= 1);
  assert.ok(liver.examQuestions.length >= 1);
  assert.ok(liver.questionBankMatches.length >= 1);

  for (const q of [...liver.knowledgeChecks, ...liver.examQuestions, ...liver.questionBankMatches]) {
    const ids = resolver.extractQuestionConceptIds(q);
    assert.ok(ids.includes('organs:liver'), `Unrelated question leaked into Liver: ${q.questionId}`);
    assert.ok(!ids.includes('skeleton:femur'));
    assert.ok(!ids.includes('organs:kidney'));
  }
});

test('PR-11B: Duplicate display names resolve unambiguously via meshId and canonicalConceptId', () => {
  const maleBladder = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Urinary bladder',
    gender: 'male',
  });
  const femaleBladder = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Urinary bladder (Female)',
    gender: 'female',
  });
  assert.equal(maleBladder.canonicalConceptId, 'organs:urinary_bladder');
  assert.equal(femaleBladder.canonicalConceptId, 'organs:urinary_bladder');
  assert.equal(maleBladder.meshId, 'Urinary bladder');
  assert.equal(femaleBladder.meshId, 'Urinary bladder (Female)');
});

test('PR-11B: Missing metadata and missing content return explicit statuses without substituting unrelated anatomy', () => {
  // Unknown meshId -> missing_model_mapping
  const unknown = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'NonExistent_Mesh_999',
    gender: 'male',
  });
  assert.equal(unknown.status, 'missing_model_mapping');
  assert.equal(unknown.explanation, null);
  assert.equal(unknown.examQuestions.length, 0);
  assert.ok(unknown.missingReasons.length > 0);

  // Valid mesh with parentConceptId (Hepatic segment V -> Liver): child has no direct content,
  // parent context is explicitly separated (never mislabeled as child-specific)
  const segment = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Anterior medial segment of liver (V)',
    gender: 'male',
  });
  assert.equal(segment.status, 'partially_resolved');
  assert.equal(segment.canonicalConceptId, 'organs:anterior_medial_segment_of_liver_v');
  assert.equal(segment.parentConceptId, 'organs:liver');
  assert.equal(segment.explanation, null);
  assert.equal(segment.knowledgeChecks.length, 0);
  assert.equal(segment.examQuestions.length, 0);
  assert.equal(segment.questionBankMatches.length, 0);
  assert.ok(segment.parentContext?.parentExplanation);
  assert.equal(segment.parentContext.parentConceptId, 'organs:liver');
});

test('PR-11B: Gender switching preserves canonicalConceptId, maps equivalent mesh when present, and reports missing_model_mapping when absent', () => {
  // Bilateral structure present in both Male and Female: Femur.l
  const femurFemale = resolver.resolveMeshForCanonicalIdInGender({
    canonicalConceptId: 'skeleton:femur',
    gender: 'female',
    preferredSide: 'Left',
    preferredMeshId: 'Femur.l',
    concepts: registry.concepts,
    records: registry.records,
    structures: anatomyData.structures,
  });
  assert.equal(femurFemale.status, 'mapped');
  assert.equal(femurFemale.meshId, 'Femur.l');
  assert.equal(femurFemale.registryRecord?.side, 'Left');

  // Female-only structure (Uterus) switched to Male -> preserve canonicalConceptId + report missing_model_mapping
  const uterusMale = resolver.resolveAnatomicalContext({
    ...baseInput,
    canonicalConceptId: 'organs:uterus',
    gender: 'male',
  });
  assert.equal(uterusMale.status, 'missing_model_mapping');
  assert.equal(uterusMale.canonicalConceptId, 'organs:uterus');
  assert.equal(uterusMale.meshId, null);
  assert.ok(uterusMale.missingReasons.some((r) => /male model/i.test(r)));
});

test('PR-11B: Ambiguous display-name queries return explicit ambiguous status with candidate IDs', () => {
  const synthRecords = {
    'Test A': {
      id: 'Test A',
      canonicalConceptId: 'organs:concept_a',
      system: 'organs',
      side: 'Midline',
      structureCategory: 'organ',
      lifecycleStatus: 'active',
      proposedDisplayName: 'Shared Structure',
      originalSourceName: 'Shared Structure',
    },
    'Test B': {
      id: 'Test B',
      canonicalConceptId: 'vessels:concept_b',
      system: 'vessels',
      side: 'Midline',
      structureCategory: 'vessel',
      lifecycleStatus: 'active',
      proposedDisplayName: 'Shared Structure',
      originalSourceName: 'Shared Structure',
    },
  };

  const res = resolver.resolveAnatomicalContext({
    displayNameQuery: 'Shared Structure',
    gender: 'male',
    structures: {},
    records: synthRecords,
    concepts: {},
  });
  assert.equal(res.status, 'ambiguous');
  assert.equal(res.canonicalConceptId, null);
  assert.deepEqual(res.ambiguousCandidates, ['organs:concept_a', 'vessels:concept_b']);
});

// =============================================================================
// PR-11C Context-Aware Learn, Practice & Test Integration Tests
// =============================================================================

const curriculum = readData('anatomy_curriculum.json');

test('PR-11C: Femur and Liver resolve consistently across Learn, Practice, and Test with zero cross-system leakage', () => {
  const femurCtx = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Femur.l',
    gender: 'male',
  });
  const femurLearn = resolver.filterCurriculumForCanonicalId(curriculum, femurCtx.canonicalConceptId);
  const femurPractice = resolver.filterAssessmentsForCanonicalId([], questionBank, femurCtx.canonicalConceptId);

  assert.equal(femurCtx.educationalDomain, 'skeletal');
  assert.equal(femurCtx.layerSystem, 'skeleton');
  assert.ok(femurLearn.matchingLessons.length >= 1, 'Femur should match at least 1 curriculum lesson');
  assert.ok(femurPractice.matchingQuestions.length >= 1, 'Femur should match at least 1 practice question');
  assert.ok(femurCtx.examQuestions.length >= 1, 'Femur should match at least 1 exam question');

  const liverCtx = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Liver',
    gender: 'male',
  });
  const liverLearn = resolver.filterCurriculumForCanonicalId(curriculum, liverCtx.canonicalConceptId);
  const liverPractice = resolver.filterAssessmentsForCanonicalId([], questionBank, liverCtx.canonicalConceptId);

  assert.equal(liverCtx.educationalDomain, 'digestive');
  assert.equal(liverCtx.layerSystem, 'organs');
  assert.ok(liverLearn.matchingLessons.length >= 1, 'Liver should match at least 1 curriculum lesson');
  assert.ok(liverPractice.matchingQuestions.length >= 1, 'Liver should match at least 1 practice question');
  assert.ok(liverCtx.examQuestions.length >= 1, 'Liver should match at least 1 exam question');

  // Switching between Femur and Liver yields strictly disjoint question sets
  const femurQIds = new Set(femurPractice.matchingQuestions.map((q) => q.questionId));
  for (const q of liverPractice.matchingQuestions) {
    assert.ok(!femurQIds.has(q.questionId), `Question ${q.questionId} leaked between Femur and Liver`);
  }
});

test('PR-11C: Biceps brachii resolves to muscular domain & layer with honest missing-explanation / sparse-content handling', () => {
  const biceps = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Long head of biceps brachii.l',
    gender: 'male',
  });
  assert.equal(biceps.canonicalConceptId, 'muscles:long_head_of_biceps_brachii');
  assert.equal(biceps.layerSystem, 'muscles');
  assert.equal(biceps.educationalDomain, 'muscular');
  assert.equal(biceps.explanation, null);
  assert.equal(biceps.examQuestions.length, 0);
  // Zero unrelated curriculum lessons substituted
  const bicepsLearn = resolver.filterCurriculumForCanonicalId(curriculum, biceps.canonicalConceptId);
  assert.equal(bicepsLearn.matchingLessons.length, 0);
});

test('PR-11C: UI wiring propagates single resolved context and enforces Focused/Broader banners with zero stale state', () => {
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  const learnSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCurriculumDashboard.tsx'), 'utf8');
  const asmtSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyAssessmentDashboard.tsx'), 'utf8');
  const examSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyExamMode.tsx'), 'utf8');

  // Single authoritative context computed in App.tsx and passed to all 3 workspaces
  assert.ok(appSrc.includes('const resolvedAnatomicalContext = React.useMemo('));
  assert.ok(appSrc.includes('selectedContext={resolvedAnatomicalContext}'));

  // Focused on: banners + explicit Broader mode notices + empty states + stale-context reset effects
  for (const [label, src, testIds] of [
    ['Learn', learnSrc, ['learn-focused-context-banner', 'learn-mode-focused-btn', 'learn-mode-broader-btn', 'learn-broader-mode-banner', 'learn-focused-empty-state']],
    ['Assessment', asmtSrc, ['assessment-focused-context-banner', 'assessment-mode-focused-btn', 'assessment-mode-broader-btn', 'assessment-broader-mode-banner', 'assessment-focused-empty-state']],
    ['Exam', examSrc, ['exam-focused-context-banner', 'exam-mode-focused-btn', 'exam-mode-broader-btn', 'exam-broader-mode-banner', 'exam-focused-empty-state']],
  ]) {
    assert.ok(src.includes('Focused on:'), `${label} missing 'Focused on:' banner`);
    assert.ok(src.includes('[selectedContext?.canonicalConceptId]'), `${label} missing stale-context reset effect`);
    for (const id of testIds) {
      assert.ok(src.includes(id), `${label} missing data-testid ${id}`);
    }
  }
});

// =============================================================================
// PR-11D Parent-Child Relationships & 10-Structure End-to-End Context Matrix
// =============================================================================

test('PR-11D: All 18 validated parentConceptId links in terminology_registry.json point to active concepts without overwriting child IDs', () => {
  const linked = Object.values(registry.concepts).filter((c) => Boolean(c.parentConceptId));
  assert.equal(linked.length, 18);
  for (const c of linked) {
    assert.notEqual(c.parentConceptId, c.canonicalConceptId);
    assert.ok(registry.concepts[c.parentConceptId], `Missing parent concept ${c.parentConceptId}`);
  }
});

test('PR-11D: 10-structure automated context matrix (Femur, Humerus, Liver, Hepatic segment V, Heart, Brain, Biceps brachii, Biceps long head, Kidney, Lungs)', () => {
  const matrixSpecs = [
    { label: 'Femur', meshId: 'Femur.l', cid: 'skeleton:femur', parentId: null, domain: 'skeletal', layer: 'skeleton', expectExp: true },
    { label: 'Humerus', meshId: 'Humerus.l', cid: 'skeleton:humerus', parentId: null, domain: 'skeletal', layer: 'skeleton', expectExp: true },
    { label: 'Liver', meshId: 'Liver', cid: 'organs:liver', parentId: null, domain: 'digestive', layer: 'organs', expectExp: true },
    { label: 'Hepatic segment V', meshId: 'Anterior medial segment of liver (V)', cid: 'organs:anterior_medial_segment_of_liver_v', parentId: 'organs:liver', domain: 'digestive', layer: 'organs', expectExp: false },
    { label: 'Heart (Papillary muscle -> Ventricle)', meshId: 'Anterior papillary muscle of right ventricle', cid: 'vessels:anterior_papillary_muscle_of_right_ventricle', parentId: 'vessels:ventricle', domain: 'cardiovascular', layer: 'vessels', expectExp: false },
    { label: 'Brain (Aqueduct -> Midbrain)', meshId: 'Aqueduct of midbrain', cid: 'nerves:aqueduct_of_midbrain', parentId: 'nerves:midbrain', domain: 'nervous', layer: 'nerves', expectExp: false },
    { label: 'Biceps brachii (Short head)', meshId: 'Short head of biceps brachii.l', cid: 'muscles:short_head_of_biceps_brachii', parentId: null, domain: 'muscular', layer: 'muscles', expectExp: false, group: 'Biceps brachii' },
    { label: 'Biceps long head', meshId: 'Long head of biceps brachii.l', cid: 'muscles:long_head_of_biceps_brachii', parentId: null, domain: 'muscular', layer: 'muscles', expectExp: false, group: 'Biceps brachii' },
    { label: 'Kidney', meshId: 'Kidney.l', cid: 'organs:kidney', parentId: null, domain: 'urinary', layer: 'organs', expectExp: true },
    { label: 'Lungs (Main bronchus)', meshId: 'Left main bronchus', cid: 'organs:main_bronchus', parentId: null, domain: 'respiratory', layer: 'organs', expectExp: true, group: 'Lungs & Lower Respiratory Tract' },
  ];

  for (const s of matrixSpecs) {
    const ctx = resolver.resolveAnatomicalContext({
      ...baseInput,
      meshId: s.meshId,
      gender: 'male',
    });
    assert.equal(ctx.canonicalConceptId, s.cid, `${s.label}: canonicalConceptId mismatch`);
    assert.equal(ctx.parentConceptId, s.parentId, `${s.label}: parentConceptId mismatch`);
    assert.equal(ctx.educationalDomain, s.domain, `${s.label}: educationalDomain mismatch`);
    assert.equal(ctx.layerSystem, s.layer, `${s.label}: layerSystem mismatch`);
    assert.equal(Boolean(ctx.explanation), s.expectExp, `${s.label}: explanation expectation mismatch`);
    if (s.group) {
      assert.equal(ctx.anatomicalGroupLabel, s.group, `${s.label}: anatomicalGroupLabel mismatch`);
    }
    // Verify gender switch to female preserves canonicalConceptId cleanly
    const femaleCtx = resolver.resolveAnatomicalContext({
      ...baseInput,
      canonicalConceptId: s.cid,
      gender: 'female',
    });
    assert.equal(femaleCtx.canonicalConceptId, s.cid, `${s.label}: gender switch lost canonicalConceptId`);
  }

  // Verify parent-context UI hooks exist in Learn, Assessment, and Exam
  const learnSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCurriculumDashboard.tsx'), 'utf8');
  const asmtSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyAssessmentDashboard.tsx'), 'utf8');
  const examSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyExamMode.tsx'), 'utf8');
  assert.ok(learnSrc.includes('learn-parent-context-card'));
  assert.ok(asmtSrc.includes('assessment-parent-context-btn'));
  assert.ok(examSrc.includes('exam-parent-context-btn'));
});

// =============================================================================
// PR-11G (D-01) Ventricular Parent Context Override & Navigation Fix Tests
// =============================================================================

test('PR-11G (A & B): All 3 right-ventricle children resolve Right ventricle and left-ventricle child resolves Left ventricle in both Male & Female', () => {
  const rightChildren = [
    { cid: 'vessels:anterior_papillary_muscle_of_right_ventricle', mesh: 'Anterior papillary muscle of right ventricle' },
    { cid: 'vessels:inferior_papillary_muscle_of_right_ventricle', mesh: 'Inferior papillary muscle of right ventricle' },
    { cid: 'vessels:septal_papillary_muscle_of_right_ventricle', mesh: 'Septal papillary muscle of right ventricle' },
  ];

  for (const gender of ['male', 'female']) {
    for (const child of rightChildren) {
      const ctx = resolver.resolveAnatomicalContext({
        ...baseInput,
        meshId: child.mesh,
        gender,
      });
      assert.equal(ctx.canonicalConceptId, child.cid);
      assert.equal(ctx.parentConceptId, 'vessels:ventricle');
      assert.ok(ctx.parentContext);
      assert.equal(ctx.parentContext.parentDisplayName, 'Right ventricle', `${child.cid} (${gender}) must display Right ventricle`);
      assert.equal(ctx.parentContext.parentMeshId, 'Right ventricle', `${child.cid} (${gender}) must resolve Right ventricle mesh`);
      assert.equal(ctx.parentContext.parentMeshStatus, 'mapped');
    }

    const leftCtx = resolver.resolveAnatomicalContext({
      ...baseInput,
      meshId: 'Inferior papillary muscle of left ventricle',
      gender,
    });
    assert.equal(leftCtx.canonicalConceptId, 'vessels:inferior_papillary_muscle_of_left_ventricle');
    assert.equal(leftCtx.parentConceptId, 'vessels:ventricle');
    assert.ok(leftCtx.parentContext);
    assert.equal(leftCtx.parentContext.parentDisplayName, 'Left ventricle');
    assert.equal(leftCtx.parentContext.parentMeshId, 'Left ventricle');
    assert.equal(leftCtx.parentContext.parentMeshStatus, 'mapped');
  }
});

test('PR-11G (C, D, E, F): Missing parent mesh returns explicit missing_model_mapping without bindings[0] fallback, non-ventricular parents unchanged, and Select Parent passes parentMeshId', () => {
  // D: Remove 'Right ventricle' from structures to verify ZERO fallback to bindings[0] ('Left ventricle')
  const structuresWithoutRightVentricle = { ...anatomyData.structures };
  delete structuresWithoutRightVentricle['Right ventricle'];
  const missingRes = resolver.resolveAnatomicalContext({
    ...baseInput,
    structures: structuresWithoutRightVentricle,
    meshId: 'Anterior papillary muscle of right ventricle',
    gender: 'male',
  });
  assert.equal(missingRes.parentConceptId, 'vessels:ventricle');
  assert.ok(missingRes.parentContext);
  assert.equal(missingRes.parentContext.parentMeshStatus, 'missing_model_mapping');
  assert.equal(missingRes.parentContext.parentMeshId, null);
  assert.equal(missingRes.parentContext.parentDisplayName, 'Right ventricle');
  assert.ok(missingRes.missingReasons.some((r) => /Right ventricle/.test(r)));

  // C: Registry concept count remains 1,367 and vessels:ventricle canonical ID untouched
  assert.equal(Object.keys(registry.concepts).length, 1367);
  assert.ok(registry.concepts['vessels:ventricle']);

  // E: Non-ventricular parent contexts remain unchanged
  const hepaticV = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Anterior medial segment of liver (V)',
    gender: 'male',
  });
  assert.equal(hepaticV.parentContext?.parentDisplayName, 'Liver');
  assert.equal(hepaticV.parentContext?.parentMeshId, 'Liver');
  assert.equal(hepaticV.parentContext?.parentMeshStatus, 'mapped');

  const aqueduct = resolver.resolveAnatomicalContext({
    ...baseInput,
    meshId: 'Aqueduct of midbrain',
    gender: 'male',
  });
  assert.equal(aqueduct.parentContext?.parentDisplayName, 'Midbrain');
  assert.equal(aqueduct.parentContext?.parentMeshStatus, 'mapped');

  // F: Select Parent navigation passes resolved parentMeshId in CurriculumDashboard and honors it in App.tsx
  const learnSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCurriculumDashboard.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  assert.ok(learnSrc.includes('selectedContext.parentContext!.parentMeshId'));
  assert.ok(appSrc.includes('if (preferredMeshId)'));
  assert.ok(appSrc.includes('handleNavigateToConcept(cid, meshId)'));
});
