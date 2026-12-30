import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'public', 'data');

async function loadModule(relPath, prefix) {
  const outFile = path.join(os.tmpdir(), `${prefix}-${process.pid}.mjs`);
  await build({
    entryPoints: [path.join(ROOT, relPath)],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'neutral',
  });
  return import(`${pathToFileURL(outFile).href}?t=${Date.now()}`);
}

const focusMod = await loadModule('src/utils/systemLayerFocus.ts', 'val-system-focus');
const resolverMod = await loadModule('src/utils/anatomicalContextResolver.ts', 'val-context-resolver-12b');

const readData = (name) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));
const anatomyData = readData('anatomy_data.json');
const registry = readData('terminology_registry.json');
const explanations = readData('anatomy_explanations.json');
const appSource = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

const {
  buildSystemFocusLayerState,
  resolvePrimaryLayerForTarget,
  DEFAULT_LAYER_VISIBILITY,
  DEFAULT_LAYER_OPACITY,
  DEEP_SYSTEM_SKELETON_CONTEXT_OPACITY,
} = focusMod;

// ============================================================================
// 1. UNIT TESTS — buildSystemFocusLayerState across all systems & domains
// ============================================================================

test('PR-12B Unit: Skeleton / skeletal focuses skeleton 1.0 and hides all other layers', () => {
  for (const key of ['skeleton', 'skeletal']) {
    const state = buildSystemFocusLayerState(key);
    assert.equal(state.resolvedLayer, 'skeleton');
    assert.deepEqual(state.visibility, {
      skin: false,
      skeleton: true,
      muscles: false,
      organs: false,
      vessels: false,
      nerves: false,
    });
    assert.equal(state.opacity.skeleton, 1);
  }
});

test('PR-12B Unit: Muscles / muscular focuses muscles 1.0 and hides all other layers', () => {
  for (const key of ['muscles', 'muscular']) {
    const state = buildSystemFocusLayerState(key);
    assert.equal(state.resolvedLayer, 'muscles');
    assert.deepEqual(state.visibility, {
      skin: false,
      skeleton: false,
      muscles: true,
      organs: false,
      vessels: false,
      nerves: false,
    });
    assert.equal(state.opacity.muscles, 1);
  }
});

test('PR-12B Unit: Organs, digestive, respiratory, urinary, reproductive focus organs 1.0 + skeleton 0.22', () => {
  for (const key of ['organs', 'digestive', 'respiratory', 'urinary', 'reproductive']) {
    const state = buildSystemFocusLayerState(key);
    assert.equal(state.resolvedLayer, 'organs', `Expected organs layer for ${key}`);
    assert.deepEqual(state.visibility, {
      skin: false,
      skeleton: true,
      muscles: false,
      organs: true,
      vessels: false,
      nerves: false,
    });
    assert.equal(state.opacity.organs, 1);
    assert.equal(state.opacity.skeleton, DEEP_SYSTEM_SKELETON_CONTEXT_OPACITY);
  }
});

test('PR-12B Unit: Cardiovascular / vessels focuses vessels 1.0 + skeleton 0.22 and hides muscles/skin/organs', () => {
  for (const key of ['vessels', 'cardiovascular']) {
    const state = buildSystemFocusLayerState(key);
    assert.equal(state.resolvedLayer, 'vessels');
    assert.deepEqual(state.visibility, {
      skin: false,
      skeleton: true,
      muscles: false,
      organs: false,
      vessels: true,
      nerves: false,
    });
    assert.equal(state.opacity.vessels, 1);
    assert.equal(state.opacity.skeleton, DEEP_SYSTEM_SKELETON_CONTEXT_OPACITY);
  }
});

test('PR-12B Unit: Nervous / nerves focuses nerves 1.0 + skeleton 0.22 and hides muscles/skin/organs', () => {
  for (const key of ['nerves', 'nervous']) {
    const state = buildSystemFocusLayerState(key);
    assert.equal(state.resolvedLayer, 'nerves');
    assert.deepEqual(state.visibility, {
      skin: false,
      skeleton: true,
      muscles: false,
      organs: false,
      vessels: false,
      nerves: true,
    });
    assert.equal(state.opacity.nerves, 1);
    assert.equal(state.opacity.skeleton, DEEP_SYSTEM_SKELETON_CONTEXT_OPACITY);
  }
});

test('PR-12B Unit: Skin focuses skin 1.0; multi_system and unknown values never invent layer names', () => {
  const skinState = buildSystemFocusLayerState('skin');
  assert.equal(skinState.resolvedLayer, 'skin');
  assert.deepEqual(skinState.visibility, {
    skin: true,
    skeleton: false,
    muscles: false,
    organs: false,
    vessels: false,
    nerves: false,
  });
  assert.equal(skinState.opacity.skin, 1);

  assert.equal(resolvePrimaryLayerForTarget('multi_system'), null);
  assert.equal(resolvePrimaryLayerForTarget(null), null);
  assert.equal(resolvePrimaryLayerForTarget(undefined), null);

  const fallback = buildSystemFocusLayerState('multi_system');
  assert.equal(fallback.resolvedLayer, null);
  assert.deepEqual(fallback.visibility, DEFAULT_LAYER_VISIBILITY);
  assert.deepEqual(fallback.opacity, DEFAULT_LAYER_OPACITY);
});

// ============================================================================
// 2. INTEGRATION TESTS — End-to-End Selection & Layer Focus State Machine
// ============================================================================

function createViewerStateHarness() {
  let gender = 'male';
  let selectedId = null;
  let selectedSystem = null;
  let preservedCanonicalId = null;
  let layerVisibility = { ...DEFAULT_LAYER_VISIBILITY };
  let layerOpacity = { ...DEFAULT_LAYER_OPACITY };

  const applySystemFocus = (targetSystem) => {
    const focus = buildSystemFocusLayerState(targetSystem);
    layerVisibility = { ...focus.visibility };
    layerOpacity = { ...focus.opacity };
  };

  return {
    get state() {
      return {
        gender,
        selectedId,
        selectedSystem,
        preservedCanonicalId,
        layerVisibility: { ...layerVisibility },
        layerOpacity: { ...layerOpacity },
      };
    },
    selectFromSearch(meshId) {
      const structure = anatomyData.structures[meshId];
      assert.ok(structure, `Missing structure in anatomy_data.json: ${meshId}`);
      applySystemFocus(structure.system);
      selectedId = structure.id;
      selectedSystem = structure.system;
      preservedCanonicalId = registry.records[structure.id]?.canonicalConceptId ?? null;
    },
    selectMeshDirect3D(meshId, system) {
      applySystemFocus(system);
      selectedId = meshId;
      selectedSystem = system;
      preservedCanonicalId = registry.records[meshId]?.canonicalConceptId ?? null;
    },
    navigateToConcept(canonicalConceptId, preferredMeshId = null) {
      const concept = registry.concepts[canonicalConceptId];
      assert.ok(concept, `Missing concept: ${canonicalConceptId}`);
      const bindings = concept.meshBindings?.[gender] ?? [];
      const targetMeshId = preferredMeshId
        ? bindings.includes(preferredMeshId)
          ? preferredMeshId
          : null
        : bindings.find((id) => Boolean(anatomyData.structures[id])) ?? null;
      assert.ok(targetMeshId, `No mapped mesh for ${canonicalConceptId} (${gender})`);
      this.selectFromSearch(targetMeshId);
    },
    toggleLayerManually(system) {
      layerVisibility = { ...layerVisibility, [system]: !layerVisibility[system] };
    },
    restoreCompleteModel() {
      layerVisibility = { ...DEFAULT_LAYER_VISIBILITY };
      layerOpacity = { ...DEFAULT_LAYER_OPACITY };
    },
    switchGender(nextGender) {
      const activeCanonical =
        (selectedId ? registry.records[selectedId]?.canonicalConceptId : null) ??
        preservedCanonicalId;
      const activeSide = selectedId ? registry.records[selectedId]?.side ?? null : null;
      gender = nextGender;
      if (!activeCanonical) return;
      const mapped = resolverMod.resolveMeshForCanonicalIdInGender({
        canonicalConceptId: activeCanonical,
        gender: nextGender,
        preferredSide: activeSide,
        preferredMeshId: selectedId,
        concepts: registry.concepts,
        records: registry.records,
        structures: anatomyData.structures,
      });
      if (mapped.status === 'mapped' && mapped.meshId && mapped.structure) {
        selectedId = mapped.meshId;
        selectedSystem = mapped.structure.system;
      }
    },
  };
}

test('PR-12B Integration: Scapula (Left) from search hides muscles and activates skeleton only', () => {
  const harness = createViewerStateHarness();
  assert.equal(harness.state.layerVisibility.muscles, true, 'Default view boots with muscles ON');

  harness.selectFromSearch('Scapula.l');
  assert.equal(harness.state.selectedId, 'Scapula.l');
  assert.equal(harness.state.selectedSystem, 'skeleton');
  assert.equal(harness.state.preservedCanonicalId, 'skeleton:scapula');
  assert.equal(harness.state.layerVisibility.skeleton, true);
  assert.equal(harness.state.layerVisibility.muscles, false);
  assert.equal(harness.state.layerVisibility.skin, false);
  assert.equal(harness.state.layerVisibility.organs, false);
  assert.equal(harness.state.layerOpacity.skeleton, 1);
});

test('PR-12B Integration: Direct 3D selection of Scapula (Left) activates skeleton focus and hides muscles', () => {
  const harness = createViewerStateHarness();
  assert.equal(harness.state.layerVisibility.muscles, true);

  harness.selectMeshDirect3D('Scapula.l', 'skeleton');
  assert.equal(harness.state.selectedId, 'Scapula.l');
  assert.equal(harness.state.selectedSystem, 'skeleton');
  assert.equal(harness.state.layerVisibility.skeleton, true);
  assert.equal(harness.state.layerVisibility.muscles, false);
  assert.equal(harness.state.layerVisibility.skin, false);
});

test('PR-12B Integration: Femur after muscular view, Biceps after skeletal view, Liver after muscular view', () => {
  const harness = createViewerStateHarness();

  // Start in muscular view
  harness.selectFromSearch('Long head of biceps brachii.l');
  assert.equal(harness.state.layerVisibility.muscles, true);
  assert.equal(harness.state.layerVisibility.skeleton, false);

  // Femur after muscular view
  harness.selectFromSearch('Femur.l');
  assert.equal(harness.state.selectedSystem, 'skeleton');
  assert.equal(harness.state.layerVisibility.skeleton, true);
  assert.equal(harness.state.layerVisibility.muscles, false);

  // Biceps after skeletal view
  harness.selectFromSearch('Long head of biceps brachii.l');
  assert.equal(harness.state.selectedSystem, 'muscles');
  assert.equal(harness.state.layerVisibility.muscles, true);
  assert.equal(harness.state.layerVisibility.skeleton, false);

  // Liver after muscular view
  harness.selectFromSearch('Liver');
  assert.equal(harness.state.selectedSystem, 'organs');
  assert.equal(harness.state.layerVisibility.organs, true);
  assert.equal(harness.state.layerVisibility.muscles, false);
  assert.equal(harness.state.layerVisibility.skeleton, true);
  assert.equal(harness.state.layerOpacity.skeleton, 0.22);
});

test('PR-12B Integration: Manual layer enable after selection is preserved & Restore Complete Model works', () => {
  const harness = createViewerStateHarness();

  harness.selectFromSearch('Scapula.l');
  assert.equal(harness.state.layerVisibility.muscles, false);

  // User intentionally turns muscles back on to study muscle attachments on the scapula
  harness.toggleLayerManually('muscles');
  assert.equal(harness.state.layerVisibility.skeleton, true);
  assert.equal(harness.state.layerVisibility.muscles, true);

  // Restore Complete Model resets to default multi-layer view
  harness.restoreCompleteModel();
  assert.deepEqual(harness.state.layerVisibility, DEFAULT_LAYER_VISIBILITY);
  assert.deepEqual(harness.state.layerOpacity, DEFAULT_LAYER_OPACITY);
});

test('PR-12B Integration: Gender switching preserves focused layer state and canonical identity', () => {
  const harness = createViewerStateHarness();

  harness.selectFromSearch('Scapula.l');
  assert.equal(harness.state.layerVisibility.skeleton, true);
  assert.equal(harness.state.layerVisibility.muscles, false);

  harness.switchGender('female');
  assert.equal(harness.state.gender, 'female');
  assert.equal(harness.state.selectedId, 'Scapula.l');
  assert.equal(harness.state.selectedSystem, 'skeleton');
  assert.equal(harness.state.layerVisibility.skeleton, true);
  assert.equal(harness.state.layerVisibility.muscles, false);

  harness.switchGender('male');
  assert.equal(harness.state.gender, 'male');
  assert.equal(harness.state.selectedId, 'Scapula.l');
  assert.equal(harness.state.layerVisibility.skeleton, true);
  assert.equal(harness.state.layerVisibility.muscles, false);
});

test('PR-12B Integration: Learn -> Select Parent -> return to child preserves correct system focus & ventricular override', () => {
  const harness = createViewerStateHarness();

  // Select child: Anterior papillary muscle of right ventricle (vessels)
  harness.selectFromSearch('Anterior papillary muscle of right ventricle');
  assert.equal(harness.state.layerVisibility.vessels, true);
  assert.equal(harness.state.layerVisibility.muscles, false);
  assert.equal(harness.state.layerOpacity.skeleton, 0.22);

  // Resolve parent context via authoritative PR-11B/11G resolver
  const childCtx = resolverMod.resolveAnatomicalContext({
    meshId: harness.state.selectedId,
    gender: harness.state.gender,
    structures: anatomyData.structures,
    records: registry.records,
    concepts: registry.concepts,
    explanationsMap: explanations.records,
  });
  assert.equal(childCtx.parentContext?.parentDisplayName, 'Right ventricle');
  assert.equal(childCtx.parentContext?.parentMeshId, 'Right ventricle');

  // Navigate to Parent
  harness.navigateToConcept(
    childCtx.parentContext.parentConceptId,
    childCtx.parentContext.parentMeshId
  );
  assert.equal(harness.state.selectedId, 'Right ventricle');
  assert.equal(harness.state.layerVisibility.vessels, true);
  assert.equal(harness.state.layerVisibility.muscles, false);

  // Return to child
  harness.navigateToConcept('vessels:anterior_papillary_muscle_of_right_ventricle');
  assert.equal(harness.state.selectedId, 'Anterior papillary muscle of right ventricle');
  assert.equal(harness.state.layerVisibility.vessels, true);
  assert.equal(harness.state.layerVisibility.muscles, false);
});

test('PR-12B Wiring Verification: App.tsx uses buildSystemFocusLayerState across all selection handlers without auto-overwrite effects', () => {
  assert.match(appSource, /import\s+\{\s*buildSystemFocusLayerState\s*\}\s+from\s+'\.\/utils\/systemLayerFocus'/);
  assert.match(appSource, /const applySystemFocus = useCallback\(/);

  // Ensure handleSelectMesh, handleSelectFromSearch, handleFocusExamStructure, handleFocusRevisionStructure all call applySystemFocus
  const selectMeshBlock = appSource.slice(
    appSource.indexOf('const handleSelectMesh = useCallback'),
    appSource.indexOf('const handleClearSelection = useCallback')
  );
  assert.match(selectMeshBlock, /applySystemFocus\(system\)/, 'handleSelectMesh must invoke applySystemFocus');

  const selectSearchBlock = appSource.slice(
    appSource.indexOf('const handleSelectFromSearch = useCallback'),
    appSource.indexOf('const handleToggleHide = useCallback')
  );
  assert.match(selectSearchBlock, /applySystemFocus\(structure\.system\)/, 'handleSelectFromSearch must invoke applySystemFocus');

  const examBlock = appSource.slice(
    appSource.indexOf('const handleFocusExamStructure = useCallback'),
    appSource.indexOf('const handleFocusRevisionStructure = useCallback')
  );
  assert.match(examBlock, /applySystemFocus\(structure\.system\)/, 'handleFocusExamStructure must invoke applySystemFocus');

  const revisionBlock = appSource.slice(
    appSource.indexOf('const handleFocusRevisionStructure = useCallback'),
    appSource.indexOf('const handleExamCompleted = useCallback')
  );
  assert.match(revisionBlock, /applySystemFocus\(structure\.system\)/, 'handleFocusRevisionStructure must invoke applySystemFocus');
});
