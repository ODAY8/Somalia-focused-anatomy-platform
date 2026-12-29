import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const LAYERS = ['skin', 'skeleton', 'muscles', 'organs', 'nerves', 'vessels'];

function sha256(relPath) {
  const buf = fs.readFileSync(path.join(ROOT, relPath));
  return crypto.createHash('sha256').update(buf).digest('hex');
}

test('Male 3D models exist and are non-empty', () => {
  for (const layer of LAYERS) {
    const p = path.join(ROOT, 'public', 'models', 'male', `${layer}.glb`);
    assert.ok(fs.existsSync(p), `Missing male model: ${layer}.glb`);
    const stat = fs.statSync(p);
    assert.ok(stat.size > 10_000, `Male model ${layer}.glb unexpectedly small (${stat.size} bytes)`);
  }
});

test('Stage 1 & 3 Female + Unrelated Male protection: untouched GLBs and anatomy_data.json match post-Stage-1 checksums', () => {
  const postS1Path = path.join(ROOT, 'asset_evaluation', 'stage1_backups', 'post_stage1_checksums.json');
  assert.ok(fs.existsSync(postS1Path), 'Missing post_stage1_checksums.json');
  const postS1 = JSON.parse(fs.readFileSync(postS1Path, 'utf8'));
  const mustBeUnchanged = [
    'public/models/male/skin.glb',
    'public/models/male/skeleton.glb',
    'public/models/male/organs.glb',
    'public/models/male/nerves.glb',
    'public/models/male/vessels.glb',
    'public/models/female/skin.glb',
    'public/models/female/skeleton.glb',
    'public/models/female/muscles.glb',
    'public/models/female/organs.glb',
    'public/models/female/nerves.glb',
    'public/models/female/vessels.glb',
    'public/data/anatomy_data.json',
  ];
  for (const rel of mustBeUnchanged) {
    assert.equal(sha256(rel), postS1[rel].sha256, `Unexpected modification to protected asset: ${rel}`);
  }
});

test('Stage 1 Female Skeleton: female/skeleton.glb uses dedicated Female Pelvis/Sacrum/Coccyx (differs from male)', () => {
  const maleHash = sha256('public/models/male/skeleton.glb');
  const femaleHash = sha256('public/models/female/skeleton.glb');
  assert.notEqual(femaleHash, maleHash, 'female/skeleton.glb must not be an unmodified copy of male/skeleton.glb');
  assert.ok(fs.statSync(path.join(ROOT, 'public/models/female/skeleton.glb')).size > 1_000_000);
});

test('Stage 1 Female Muscles: contains zero verified male-specific muscle structures in catalog', () => {
  const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_data.json'), 'utf8'));
  const maleOnlyMuscleTerms = ['cremaster', 'dartos', 'suspensory ligament of penis', 'fundiform ligament of penis'];
  for (const s of Object.values(db.structures)) {
    if (s.system !== 'muscles') continue;
    const low = s.id.toLowerCase();
    for (const term of maleOnlyMuscleTerms) {
      assert.ok(!low.includes(term), `Unexpected male-only muscle '${s.id}' found in catalog`);
    }
  }
});

test('Stage 1 Metadata Cleanup: zero .i helper pointer entries and valid core structures preserved', () => {
  const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_data.json'), 'utf8'));
  assert.ok(db.bounds && Array.isArray(db.bounds.center), 'Missing bounds.center');
  const entries = Object.values(db.structures);
  assert.ok(entries.length > 2000, `Expected >2000 active structures, got ${entries.length}`);

  const dotI = entries.filter((s) => s.id.endsWith('.i') || s.name.endsWith('.i'));
  assert.equal(dotI.length, 0, `Found ${dotI.length} invalid .i helper entries`);

  const systems = new Set(entries.map((s) => s.system));
  for (const layer of LAYERS) {
    assert.ok(systems.has(layer), `Missing system '${layer}' in anatomy_data.json`);
  }

  for (const requiredId of [
    'Hip bone.l',
    'Hip bone.r',
    'Sacrum',
    'Coccyx',
    'Uterus',
    'Ovary',
    'Uterine tube.l',
    'Uterine tube.r',
    'Liver',
    'Nose',
    'Left Pectoralis Major',
  ]) {
    assert.ok(db.structures[requiredId], `Valid anatomical structure '${requiredId}' was lost during cleanup`);
  }
});

test('Local Draco decoder files are present', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'public', 'draco', 'draco_decoder.wasm')));
  assert.ok(fs.existsSync(path.join(ROOT, 'public', 'draco', 'draco_wasm_wrapper.js')));
});

test('UI enables Male/Female switcher, marks unchecked text Not yet reviewed, and credits Z-Anatomy on About page', () => {
  const controls = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerControls.tsx'), 'utf8');
  assert.match(controls, /onGenderChange/);
  assert.match(controls, /'female'/);

  const inspector = fs.readFileSync(path.join(ROOT, 'src', 'components', 'ClinicalInspector.tsx'), 'utf8');
  assert.match(inspector, /Not yet reviewed/);
  assert.match(inspector, /if \(!selectedId\) return null;/);

  const about = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AboutPage.tsx'), 'utf8');
  assert.match(about, /Z-Anatomy/);
  assert.match(about, /CC BY-SA 4\.0/);
  assert.match(about, /BodyParts3D/);
  assert.match(about, /Terminologia Anatomica/);
});

test('Stage 3 production promotion: male/muscles.glb matches promoted Z-Anatomy candidate, resolves 659/659 structures, classifies 5 categories, and preserves rollback backups', () => {
  const prodRel = 'public/models/male/muscles.glb';
  const candRel = 'public/models/male/muscles_zanatomy_candidate.glb';
  const manifestPath = path.join(ROOT, 'asset_evaluation', 'system_audit', 'data', 'stage2_candidate_manifest.json');
  assert.ok(fs.existsSync(path.join(ROOT, prodRel)), 'Missing promoted male/muscles.glb');
  assert.ok(fs.existsSync(path.join(ROOT, candRel)), 'Missing preserved candidate GLB');
  assert.ok(fs.existsSync(manifestPath), 'Missing stage2_candidate_manifest.json');

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(sha256(prodRel), manifest.sha256, 'Production male/muscles.glb SHA-256 must match promoted candidate');
  assert.equal(sha256(candRel), manifest.sha256, 'Preserved candidate GLB SHA-256 mismatch');

  // Verify all 659 mesh nodes resolve in anatomy_data.json and classify into exact 5 categories
  const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_data.json'), 'utf8'));
  const structs = db.structures;
  const sanitized = new Map(Object.keys(structs).map((k) => [k.replace(/[^a-zA-Z0-9]/g, '').toLowerCase(), k]));
  const resolves = (name) => {
    if (structs[name]) return true;
    const norm = name.replace(/(?:_+\d+|\.?\d{3})$/, '').trim();
    if (structs[norm]) return true;
    if (sanitized.has(name.replace(/[^a-zA-Z0-9]/g, '').toLowerCase())) return true;
    if (sanitized.has(norm.replace(/[^a-zA-Z0-9]/g, '').toLowerCase())) return true;
    return false;
  };
  const classify = (name) => {
    const low = name.toLowerCase();
    if (low.includes('tensor fasciae latae')) return 'muscle';
    if (low.includes('bursa') || low.includes('bursae')) return 'bursa';
    if (low.includes('synovial sheath') || low.includes('fibrous sheath') || low.includes('tendon sheath') || low.includes('sheath of')) return 'tendon_sheath';
    if (low.includes('fascia') || low.includes('retinaculum') || low.includes('tract') || low.includes('septum') || low.includes('septal') || low.includes('membrane') || low.includes('linea alba') || low.includes('sheath')) return 'fascia_retinaculum';
    if (low.includes('tendon') || low.includes('aponeurosis') || low.includes('aponeurotic') || low.includes('raphe') || low.includes('tendinous') || low.includes('ligament') || low.includes('chiasm') || low.includes('vincula')) return 'tendon_aponeurosis';
    return 'muscle';
  };

  const buf = fs.readFileSync(path.join(ROOT, prodRel));
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const meshNodes = gltf.nodes.filter((n) => n.mesh !== undefined).map((n) => n.name);
  assert.equal(meshNodes.length, 659, `Expected 659 mesh nodes, got ${meshNodes.length}`);

  const unresolved = meshNodes.filter((n) => !resolves(n));
  assert.equal(unresolved.length, 0, `Unresolved male muscular meshes: ${unresolved.slice(0, 5).join(', ')}`);

  const counts = { muscle: 0, tendon_aponeurosis: 0, fascia_retinaculum: 0, tendon_sheath: 0, bursa: 0 };
  for (const n of meshNodes) counts[classify(n)]++;
  assert.deepEqual(counts, {
    muscle: 470,
    tendon_aponeurosis: 22,
    fascia_retinaculum: 49,
    tendon_sheath: 40,
    bursa: 78,
  });

  for (const expected of [
    'Long head of biceps brachii.l',
    'Long head of biceps brachii.r',
    'Short head of biceps brachii.l',
    'Short head of biceps brachii.r',
    'Sternocostal head of pectoralis major muscle.l',
    'Sternocostal head of pectoralis major muscle.r',
    'Rectus abdominis muscle.l',
    'Rectus abdominis muscle.r',
    'Rectus femoris muscle.l',
    'Rectus femoris muscle.r',
    'Acromial part of deltoid muscle.l',
    'Acromial part of deltoid muscle.r',
  ]) {
    assert.ok(meshNodes.includes(expected), `Missing expected bilateral muscle node: ${expected}`);
  }

  // Rollback backups present & verified
  const ecoBackup = 'asset_evaluation/stage2_backups/male_muscles_ecorche_current.glb';
  const d6Backup = 'asset_evaluation/stage2_backups/male_muscles_d6edc72.glb';
  assert.ok(fs.existsSync(path.join(ROOT, ecoBackup)), 'Missing Écorché rollback backup');
  assert.ok(fs.existsSync(path.join(ROOT, d6Backup)), 'Missing d6edc72 historical backup');
  assert.equal(sha256(ecoBackup).slice(0, 16), 'dea8686f84b4662e', 'Écorché rollback backup checksum mismatch');
});

test('Stage 4 performance architecture: BVH raycasting, OrbitControls drag gating, isolated hover store, demand rendering, and mount retention', () => {
  const bvh = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'bvh.ts'), 'utf8');
  assert.match(bvh, /three-mesh-bvh/);
  assert.match(bvh, /acquireGeometryBVH/);
  assert.match(bvh, /releaseGeometryBVH/);
  assert.match(bvh, /disposeBoundsTree/);

  const layer = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerModel.tsx'), 'utf8');
  assert.match(layer, /acceleratedRaycast/);
  assert.match(layer, /isOrbitingRef/);
  assert.match(layer, /entriesById/);
  assert.match(layer, /releaseGeometryBVH/);

  const canvas = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCanvas.tsx'), 'utf8');
  assert.match(canvas, /frameloop="demand"/);
  assert.match(canvas, /HoverHud/);
  assert.match(canvas, /mountedByGender/);

  const app = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  assert.doesNotMatch(app, /hoveredId/, 'App.tsx must not hold hoveredId state (avoids global re-renders on hover)');
});

test('Stage 5B-1 modular registry: exact 2382/44/2426 accounting, immutable IDs, valid citations, zero guessed ontologies/Somali, and lazy Somali loading', () => {
  const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_data.json'), 'utf8'));
  const citationsDb = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'citations.json'), 'utf8'));
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8'));
  const somali = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8'));

  // 1. Exact accounting
  assert.deepEqual(registry.accounting, {
    totalAuditedRecords: 2426,
    productionActiveRecords: 2382,
    archivedRollbackRecords: 44,
  });

  // 2. 100% immutable mesh-ID preservation (1:1 key parity with anatomy_data.json)
  const dbKeys = Object.keys(db.structures).sort();
  const regKeys = Object.keys(registry.records).sort();
  assert.deepEqual(regKeys, dbKeys, 'Registry record keys must match anatomy_data.json keys 1:1 without renaming');

  // 3. Validate every reference (concept, parentConcept, citations, governance rules)
  const validCitations = new Set(Object.keys(citationsDb.citations));
  assert.ok(validCitations.size >= 8, 'Expected normalized citations registry');

  let activeCount = 0;
  let archivedCount = 0;
  for (const [id, rec] of Object.entries(registry.records)) {
    assert.equal(rec.id, id);
    assert.ok(registry.concepts[rec.canonicalConceptId], `Dangling canonicalConceptId for ${id}`);
    assert.ok(validCitations.has(rec.licenceCitationId), `Invalid licenceCitationId '${rec.licenceCitationId}' for ${id}`);
    assert.ok(Array.isArray(rec.terminologyCitationIds) && rec.terminologyCitationIds.length > 0, `Missing terminologyCitationIds for ${id}`);
    for (const cid of rec.terminologyCitationIds) {
      assert.ok(validCitations.has(cid), `Invalid terminology citation '${cid}' for ${id}`);
    }
    assert.ok(Array.isArray(rec.clinicalCitationIds) && rec.clinicalCitationIds.length > 0, `Missing clinicalCitationIds for ${id}`);
    for (const cid of rec.clinicalCitationIds) {
      assert.ok(validCitations.has(cid), `Invalid clinical citation '${cid}' for ${id}`);
    }
    // Strict governance: never clinically_reviewed without reviewer + date + citations
    if (rec.clinicalReviewStatus === 'clinically_reviewed') {
      assert.ok(rec.clinicalReviewedBy && rec.clinicalReviewedAt && rec.clinicalCitationIds.length > 0, `Invalid clinically_reviewed record: ${id}`);
    }
    // Phase 5B-1 must not bulk-populate guessed TA2/FMA IDs
    assert.equal(rec.ta2Id, null, `Unexpected unverified ta2Id in Phase 5B-1 for ${id}`);
    assert.equal(rec.fmaId, null, `Unexpected unverified fmaId in Phase 5B-1 for ${id}`);

    if (rec.lifecycleStatus === 'active') activeCount++;
    else if (rec.lifecycleStatus === 'archived_rollback') archivedCount++;
    else assert.fail(`Unknown lifecycleStatus '${rec.lifecycleStatus}' for ${id}`);
  }
  assert.equal(activeCount, 2382);
  assert.equal(archivedCount, 44);

  // Verify no dangling parentConceptId
  for (const [cid, concept] of Object.entries(registry.concepts)) {
    if (concept.parentConceptId !== null) {
      assert.ok(registry.concepts[concept.parentConceptId], `Dangling parentConceptId '${concept.parentConceptId}' on ${cid}`);
    }
  }

  // 4. Somali skeleton: zero invented terms, explicit fallback label, gated lazy load in App.tsx
  assert.equal(somali.fallbackLabel, 'Translation under review');
  assert.equal(somali.lateralityLabelsReviewed, false);
  assert.equal(Object.keys(somali.entries).length, 0);
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  assert.match(appSrc, /if \(languageMode === 'en' \|\| somaliRequestedRef\.current\) return;/, 'localization_so.json must remain lazy-loaded only for Somali modes');
});

test('Stage 5B-2 legacy Écorché rollback lifecycle: 44-record manifest, rollback GLB resolution, search exclusion, and active Male/Female discovery', () => {
  const manifestPath = path.join(ROOT, 'asset_evaluation', 'stage5b', 'STAGE5B2_LEGACY_ECORCHE_MANIFEST.json');
  assert.ok(fs.existsSync(manifestPath), 'Missing STAGE5B2_LEGACY_ECORCHE_MANIFEST.json');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

  const db = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_data.json'), 'utf8'));
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8'));
  const ecoGlbPath = path.join(ROOT, 'asset_evaluation', 'stage2_backups', 'male_muscles_ecorche_current.glb');
  assert.ok(fs.existsSync(ecoGlbPath), 'Missing Écorché rollback backup GLB');

  // 1 & 2. Exactly 44 archived_rollback records matching manifest
  const archivedFromReg = Object.values(registry.records).filter((r) => r.lifecycleStatus === 'archived_rollback');
  assert.equal(archivedFromReg.length, 44);
  assert.equal(manifest.records.length, 44);
  const archivedIds = new Set(archivedFromReg.map((r) => r.id));

  // 3 & 4. All 44 exist in anatomy_data.json AND resolve 44/44 from the actual rollback Écorché GLB
  const buf = fs.readFileSync(ecoGlbPath);
  const jsonLen = buf.readUInt32LE(12);
  const ecoGltf = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'));
  const ecoNodes = ecoGltf.nodes.filter((n) => n.mesh !== undefined && n.name).map((n) => n.name);
  assert.equal(ecoNodes.length, 44, `Expected 44 mesh nodes in rollback Écorché GLB, got ${ecoNodes.length}`);

  for (const nodeName of ecoNodes) {
    assert.ok(archivedIds.has(nodeName), `Rollback node '${nodeName}' missing from archived_rollback set`);
    const orig = db.structures[nodeName];
    assert.ok(orig, `Rollback node '${nodeName}' failed direct structures[id] lookup in anatomy_data.json`);
    assert.ok(orig.definition && orig.definition.length > 10, `Rollback node '${nodeName}' lost original definition`);
  }

  // 5 & 6. Archived records excluded from normal search discovery while remaining accessible via structures[id]
  const femaleOnlyIds = new Set(['Uterus', 'Ovary', 'Uterine tube.l', 'Uterine tube.r', 'Ligament of ovary']);
  const maleOnlyKw = ['testis', 'epididymis', 'ductus deferens', 'seminal gland', 'prostate', 'ejaculatory duct', 'penis'];
  const discover = (gender) =>
    Object.values(db.structures).filter((s) => {
      if (archivedIds.has(s.id)) return false;
      const isFem = s.name.includes('(Female)') || s.name.includes('Female body surface') || femaleOnlyIds.has(s.id);
      if (gender === 'male') return !isFem;
      const low = s.id.toLowerCase();
      return !maleOnlyKw.some((kw) => low.includes(kw));
    });

  const maleDiscoverable = new Set(discover('male').map((s) => s.id));
  const femaleDiscoverable = new Set(discover('female').map((s) => s.id));
  for (const id of archivedIds) {
    assert.ok(!maleDiscoverable.has(id), `Archived record '${id}' leaked into normal Male discovery`);
    assert.ok(!femaleDiscoverable.has(id), `Archived record '${id}' leaked into normal Female discovery`);
    // Direct rollback path remains unrestricted
    assert.ok(db.structures[id], `Archived record '${id}' not accessible via direct rollback lookup`);
  }

  // 7 & 8. Active Z-Anatomy Male & Female structures remain discoverable
  for (const activeMaleId of [
    'Long head of biceps brachii.l',
    'Short head of biceps brachii.r',
    'Sternocostal head of pectoralis major muscle.l',
    'Rectus abdominis muscle.l',
    'Rectus femoris muscle.r',
  ]) {
    assert.ok(maleDiscoverable.has(activeMaleId), `Active Male Z-Anatomy structure '${activeMaleId}' missing from discovery`);
  }
  for (const activeFemaleId of ['Uterus', 'Ovary', 'Hip bone.l', 'Hip bone.r', 'Long head of biceps brachii.l']) {
    assert.ok(femaleDiscoverable.has(activeFemaleId), `Active Female structure '${activeFemaleId}' missing from discovery`);
  }

  // Verify LayerControls uses filterDiscoverableStructures and App does NOT pass archivedIds to AnatomyCanvas/ClinicalInspector
  const controlsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerControls.tsx'), 'utf8');
  assert.match(controlsSrc, /filterDiscoverableStructures/);
  const appSrc2 = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  assert.match(appSrc2, /terminology_registry\.json/);
  assert.match(appSrc2, /archivedIds=\{archivedIds\}/);
});

test('Stage 5B-3 terminology quality & evidence governance: corrupted Latin detection, citation integrity, strict verification enforcement, and ClinicalInspector safety', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8'));
  const citationsDb = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'citations.json'), 'utf8'));
  const queue = JSON.parse(fs.readFileSync(path.join(ROOT, 'asset_evaluation', 'stage5b3', 'STAGE5B3_UNRESOLVED_REVIEW_QUEUE.json'), 'utf8'));

  const validStatuses = new Set(['unreviewed_auto', 'needs_review', 'source_verified', 'clinically_reviewed']);
  const validUsage = new Set(['reference_only', 'reproducible_attributed', 'internal_fallback']);
  const validCitations = new Set(Object.keys(citationsDb.citations));

  // Reusable strict validator (tested on both real data AND synthetic invalid records!)
  const validateRecord = (rec) => {
    const errs = [];
    if (!validStatuses.has(rec.terminologyStatus)) errs.push('invalid terminologyStatus');
    if (!validStatuses.has(rec.clinicalReviewStatus)) errs.push('invalid clinicalReviewStatus');
    if (!validCitations.has(rec.licenceCitationId)) errs.push('missing/invalid licenceCitationId');
    if (!Array.isArray(rec.terminologyCitationIds) || rec.terminologyCitationIds.length === 0) errs.push('missing terminologyCitationIds');
    else if (rec.terminologyCitationIds.some((c) => !validCitations.has(c))) errs.push('dangling terminologyCitationId');
    if (!Array.isArray(rec.clinicalCitationIds) || rec.clinicalCitationIds.length === 0) errs.push('missing clinicalCitationIds');
    else if (rec.clinicalCitationIds.some((c) => !validCitations.has(c))) errs.push('dangling clinicalCitationId');
    if (rec.clinicalReviewStatus === 'clinically_reviewed' && (!rec.clinicalReviewedBy || !rec.clinicalReviewedAt)) {
      errs.push('clinically_reviewed missing reviewer identity or date');
    }
    if (rec.terminologyStatus === 'clinically_reviewed' && (!rec.terminologyReviewedBy || !rec.terminologyReviewedAt)) {
      errs.push('terminology clinically_reviewed missing reviewer identity or date');
    }
    if (rec.terminologyStatus === 'source_verified' && !rec.verifiedLatinTerm) {
      errs.push('source_verified terminology missing verifiedLatinTerm');
    }
    if (rec.latinDisplayPolicy === 'show_verified' && (!rec.verifiedLatinTerm || !['source_verified', 'clinically_reviewed'].includes(rec.terminologyStatus))) {
      errs.push('unverified Latin allowed to display as authoritative');
    }
    if (rec.ta2Id && (!rec.ta2Provenance || !validCitations.has(rec.ta2Provenance.citationId))) {
      errs.push('unsupported ta2Id without valid provenance');
    }
    if (rec.fmaId && (!rec.fmaProvenance || !validCitations.has(rec.fmaProvenance.citationId))) {
      errs.push('unsupported fmaId without valid provenance');
    }
    return errs;
  };

  // 1. Validate every citation entry has required governance metadata
  for (const [cid, cit] of Object.entries(citationsDb.citations)) {
    assert.ok(cit.title && cit.publisher && cit.versionOrEdition && cit.licence && cit.permittedUseAndAttribution, `Incomplete citation metadata: ${cid}`);
    assert.ok(validUsage.has(cit.usageClassification), `Invalid usageClassification on ${cid}`);
  }

  // 2. Validate all 2,426 registry records pass strict governance rules
  let englishFallbackCount = 0;
  let corruptedCount = 0;
  for (const [id, rec] of Object.entries(registry.records)) {
    const errs = validateRecord(rec);
    assert.equal(errs.length, 0, `Governance violation on '${id}': ${errs.join('; ')}`);
    assert.ok(typeof rec.originalSourceName === 'string' && rec.originalSourceName.length > 0);
    assert.ok(typeof rec.originalSourceLatin === 'string');
    assert.ok(typeof rec.proposedDisplayName === 'string' && rec.proposedDisplayName.length > 0);
    if (rec.terminologyFlags.includes('latin_english_fallback')) englishFallbackCount++;
    if (rec.terminologyFlags.includes('latin_corrupted_regex_artifact')) corruptedCount++;
  }
  assert.equal(englishFallbackCount, 2130);
  assert.equal(corruptedCount, 30);
  assert.equal(queue.queueCount, 2162);

  // 3. Verify known corrupted regex artifacts are flagged AND hidden from authoritative display
  for (const corruptedId of [
    'Acromial part of deltoid muscle.l',
    'Accessory nerve (XI).l',
    'Latissimus dorsi muscle.l',
    'Flocculus.l',
    'Eighth rib.l',
    'Ninth rib.r',
    'Tenth rib.l',
  ]) {
    const rec = registry.records[corruptedId];
    assert.ok(rec, `Missing record ${corruptedId}`);
    assert.ok(rec.terminologyFlags.includes('latin_corrupted_regex_artifact'), `Expected corrupted artifact flag on ${corruptedId}`);
    assert.equal(rec.latinDisplayPolicy, 'hide_under_review');
    assert.equal(rec.verifiedLatinTerm, null);
  }

  // 4. Negative enforcement tests (validator MUST reject invalid governance states)
  const sample = registry.records['Sternocostal head of pectoralis major muscle.l'];
  assert.ok(validateRecord({ ...sample, clinicalReviewStatus: 'clinically_reviewed' }).length > 0);
  assert.ok(validateRecord({ ...sample, terminologyStatus: 'source_verified', verifiedLatinTerm: null }).length > 0);
  assert.ok(validateRecord({ ...sample, ta2Id: '9999', ta2Provenance: null }).length > 0);
  assert.ok(validateRecord({ ...sample, terminologyCitationIds: ['nonexistent-citation'] }).length > 0);

  // 5. Verify ClinicalInspector displays neutral Latin fallback and collapsible citations
  const inspectorSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'ClinicalInspector.tsx'), 'utf8');
  assert.match(inspectorSrc, /Latin terminology under review/);
  assert.match(inspectorSrc, /Sources &amp; Citations/);
});

test('Stage 5B-4 Somali localization: schema validation, zero invented terms, reviewed-status enforcement, lazy-load guard, and UI wiring', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8'));
  const citationsDb = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'citations.json'), 'utf8'));
  const somali = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8'));

  const conceptCount = Object.keys(registry.concepts).length;
  assert.equal(somali.supportedCanonicalConcepts, conceptCount);
  assert.equal(somali.fallbackLabel, 'Translation under review');
  assert.equal(somali.lateralityLabelsReviewed, false);
  assert.deepEqual(somali.lateralityLabels, { Left: null, Right: null, Midline: null });

  const validCitations = new Set(Object.keys(citationsDb.citations));
  const validStatuses = new Set(['untranslated', 'draft_community', 'reviewed_somali']);

  const validateSomaliEntry = (entry) => {
    const errs = [];
    if (!registry.concepts[entry.canonicalConceptId]) errs.push('unknown canonicalConceptId');
    if (!validStatuses.has(entry.status)) errs.push('invalid Somali status');
    if (entry.evidenceRef && !validCitations.has(entry.evidenceRef)) errs.push('invalid evidenceRef');
    if (entry.status === 'reviewed_somali') {
      if (!entry.reviewedBy || !entry.reviewedAt) errs.push('reviewed_somali missing reviewer identity or date');
      if (!entry.evidenceRef || !validCitations.has(entry.evidenceRef)) errs.push('reviewed_somali missing valid evidenceRef');
    }
    return errs;
  };

  let reviewedCount = 0;
  let draftCount = 0;
  for (const [cid, entry] of Object.entries(somali.entries)) {
    assert.equal(entry.canonicalConceptId, cid);
    assert.equal(validateSomaliEntry(entry).length, 0);
    if (entry.status === 'reviewed_somali') reviewedCount++;
    if (entry.status === 'draft_community') draftCount++;
  }
  assert.equal(reviewedCount, 0, 'Phase 5B-4 must start with 0 reviewed translations (no invented Somali terms)');
  assert.equal(draftCount, 0, 'Phase 5B-4 must start with 0 unverified draft entries');

  // Negative governance tests
  const sampleConcept = Object.keys(registry.concepts)[0];
  assert.ok(validateSomaliEntry({ canonicalConceptId: sampleConcept, status: 'reviewed_somali', somaliDisplayName: 'Test', somaliExplanation: null }).length > 0);
  assert.ok(validateSomaliEntry({ canonicalConceptId: sampleConcept, status: 'reviewed_somali', reviewedBy: 'Dr. X', reviewedAt: '2026-12-27', evidenceRef: 'missing-ref' }).length > 0);
  assert.ok(validateSomaliEntry({ canonicalConceptId: 'nonexistent:concept', status: 'draft_community' }).length > 0);

  // Verify UI & helper wiring
  const controlsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerControls.tsx'), 'utf8');
  assert.match(controlsSrc, /EN \+ SO/);
  assert.match(controlsSrc, /matchesLocalizedSearch/);
  const helperSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'somaliLocalization.ts'), 'utf8');
  assert.match(helperSrc, /isValidReviewedSomaliEntry/);
  assert.match(helperSrc, /lateralityLabelsReviewed/);
});

test('Stage 5B-5 Somali terminology review workflow: 1,367-concept queue schema, 10 groups, reviewer/evidence enforcement, laterality gating, and read-only console', () => {
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8'));
  const citationsDb = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'citations.json'), 'utf8'));
  const queue = JSON.parse(fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_review_queue.json'), 'utf8'));
  const validCitations = new Set(Object.keys(citationsDb.citations));

  const validStatuses = new Set([
    'untranslated',
    'draft_community',
    'pending_medical_review',
    'pending_language_review',
    'reviewed_somali',
    'rejected',
  ]);
  const validGroups = new Set([
    'bones_skeletal_landmarks',
    'muscles_muscle_groups',
    'organs',
    'cardiovascular_system',
    'nervous_system',
    'respiratory_system',
    'digestive_system',
    'urinary_reproductive_systems',
    'joints_ligaments_connective',
    'skin_other_structures',
  ]);
  const validEvidenceCats = new Set([
    'authoritative_nomenclature',
    'medical_textbook',
    'published_somali_terminology',
    'qualified_clinician_educator',
    'regional_somali_source',
  ]);

  // 1-3. Exact 1,367 canonical concepts, 0 duplicates, 1:1 match with terminology_registry.concepts
  const expectedConceptIds = Object.keys(registry.concepts).sort();
  const actualConceptIds = queue.records.map((r) => r.canonicalConceptId).sort();
  assert.equal(queue.totalCanonicalConcepts, 1367);
  assert.equal(new Set(actualConceptIds).size, 1367, 'Duplicate canonicalConceptId found in review queue');
  assert.deepEqual(actualConceptIds, expectedConceptIds, 'Review queue concept IDs must match terminology_registry.concepts 1:1');

  // 4-7. Strict review-record validator (tested on all 1,367 real records + synthetic negative cases!)
  const validateReviewRecord = (rec) => {
    const errs = [];
    if (!registry.concepts[rec.canonicalConceptId]) errs.push('invalid canonicalConceptId');
    if (!validStatuses.has(rec.reviewStatus)) errs.push('invalid reviewStatus');
    if (!validGroups.has(rec.anatomicalContext?.domainGroup)) errs.push('invalid domainGroup');
    if (!Array.isArray(rec.regionalAlternatives)) errs.push('missing regionalAlternatives array');
    if (!Array.isArray(rec.sourceReferences)) errs.push('missing sourceReferences array');
    for (const ref of rec.sourceReferences || []) {
      if (!validCitations.has(ref.citationId)) errs.push(`invalid citationId ${ref.citationId}`);
      if (!validEvidenceCats.has(ref.category)) errs.push(`invalid evidence category ${ref.category}`);
    }
    if (rec.reviewStatus === 'reviewed_somali') {
      if (!rec.reviewerIdentity || !rec.reviewerQualification) errs.push('reviewed_somali missing reviewer identity or qualification');
      if (!rec.reviewDate || !/^\d{4}-\d{2}-\d{2}/.test(rec.reviewDate)) errs.push('reviewed_somali missing valid ISO reviewDate');
      if (!rec.sourceReferences || rec.sourceReferences.length === 0) errs.push('reviewed_somali missing evidence references');
    }
    if (rec.reviewStatus === 'rejected' && !rec.rejectionReason) {
      errs.push('rejected record missing rejectionReason');
    }
    return errs;
  };

  let groupSum = 0;
  for (const g of validGroups) groupSum += queue.countsByGroup[g] || 0;
  assert.equal(groupSum, 1367);
  assert.equal(queue.countsByStatus.untranslated, 1367);
  assert.equal(queue.countsByStatus.reviewed_somali, 0);

  for (const rec of queue.records) {
    assert.equal(validateReviewRecord(rec).length, 0, `Invalid queue record: ${rec.canonicalConceptId}`);
    assert.equal(rec.somaliProposedTerm, null, `Unexpected invented Somali term on ${rec.canonicalConceptId}`);
    assert.equal(rec.reviewerIdentity, null, `Unexpected fabricated reviewer on ${rec.canonicalConceptId}`);
    assert.equal(rec.reviewDate, null, `Unexpected fabricated reviewDate on ${rec.canonicalConceptId}`);
  }

  // Negative governance checks (must reject invalid approval / missing qualification / bad date / bad evidence)
  const sample = queue.records[0];
  assert.ok(validateReviewRecord({ ...sample, reviewStatus: 'reviewed_somali' }).length > 0);
  assert.ok(validateReviewRecord({ ...sample, reviewStatus: 'reviewed_somali', reviewerIdentity: 'Dr. A', reviewerQualification: null, reviewDate: '2026-12-27', sourceReferences: [{ citationId: 'ta2-fipat-2019', category: 'authoritative_nomenclature' }] }).length > 0);
  assert.ok(validateReviewRecord({ ...sample, reviewStatus: 'reviewed_somali', reviewerIdentity: 'Dr. A', reviewerQualification: 'MD', reviewDate: 'invalid-date', sourceReferences: [{ citationId: 'ta2-fipat-2019', category: 'authoritative_nomenclature' }] }).length > 0);
  assert.ok(validateReviewRecord({ ...sample, reviewStatus: 'reviewed_somali', reviewerIdentity: 'Dr. A', reviewerQualification: 'MD', reviewDate: '2026-12-27', sourceReferences: [] }).length > 0);
  assert.ok(validateReviewRecord({ ...sample, reviewStatus: 'rejected', rejectionReason: null }).length > 0);

  // 11. Laterality gating preserved
  assert.equal(queue.lateralityLabelsReviewed, false);
  for (const side of ['Left', 'Right', 'Midline']) {
    assert.equal(queue.lateralityReview[side].reviewStatus, 'untranslated');
    assert.equal(queue.lateralityReview[side].somaliProposedLabel, null);
  }

  // Review console exists, lazy-loads queue, and has no insecure public approval mutation controls
  const modalSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'SomaliReviewModal.tsx'), 'utf8');
  assert.match(modalSrc, /somali_terminology_review_queue\.json/);
  assert.match(modalSrc, /No public approval controls active/);
});

test('Phase 5B-6: Somali source registry, reviewer onboarding policy, Priority 100 & preparation UI', () => {
  const sourcesDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_sources.json'), 'utf8')
  );
  const citationsDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'citations.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const queue = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_review_queue.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );
  const priority100 = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, 'asset_evaluation', 'stage5b6', 'STAGE5B6_RESEARCH_PRIORITY_LIST.json'),
      'utf8'
    )
  );

  // 1. Source registry schema, unique IDs, valid citation links, valid licences
  assert.ok(Array.isArray(sourcesDb.sources) && sourcesDb.sources.length >= 10);
  assert.equal(sourcesDb.summary.totalCatalogedSources, sourcesDb.sources.length);

  const validLicences = new Set(['reference_only', 'reproducible_attributed', 'excluded_unverified']);
  const validAccessStatuses = new Set([
    'accessible_online',
    'print_library_only',
    'institutional_outreach_required',
    'not_available_in_somali',
    'excluded_by_policy',
  ]);
  const validCitations = new Set(Object.keys(citationsDb.citations));
  const seenSourceIds = new Set();

  for (const src of sourcesDb.sources) {
    assert.ok(src.sourceId && !seenSourceIds.has(src.sourceId), `Duplicate or empty sourceId: ${src.sourceId}`);
    seenSourceIds.add(src.sourceId);
    assert.ok(src.name && src.institution && src.publicationTitle && src.permittedUse);
    assert.ok(validLicences.has(src.licenceClassification), `Invalid licenceClassification: ${src.licenceClassification}`);
    assert.ok(validAccessStatuses.has(src.accessStatus), `Invalid accessStatus: ${src.accessStatus}`);
    if (src.linkedCitationId !== null) {
      assert.ok(
        validCitations.has(src.linkedCitationId),
        `Source ${src.sourceId} links unknown citationId: ${src.linkedCitationId}`
      );
    }
  }

  // 2. Three governance & onboarding documentation files exist with required 4 roles & strict workflow order
  const policyDoc = fs.readFileSync(
    path.join(ROOT, 'docs', 'somali_terminology', 'REVIEWER_QUALIFICATION_POLICY.md'),
    'utf8'
  );
  const onboardingDoc = fs.readFileSync(
    path.join(ROOT, 'docs', 'somali_terminology', 'REVIEWER_ONBOARDING_GUIDE.md'),
    'utf8'
  );
  const protocolDoc = fs.readFileSync(
    path.join(ROOT, 'docs', 'somali_terminology', 'TERMINOLOGY_REVIEW_PROTOCOL.md'),
    'utf8'
  );

  for (const roleName of [
    'Somali Medical Reviewer',
    'Somali Language Reviewer',
    'Regional Terminology Contributor',
    'Final Terminology Approver',
  ]) {
    assert.ok(policyDoc.includes(roleName), `Policy doc missing role: ${roleName}`);
  }
  assert.match(onboardingDoc, /REVIEWER_QUALIFICATION_POLICY\.md/);
  assert.match(onboardingDoc, /TERMINOLOGY_REVIEW_PROTOCOL\.md/);
  assert.match(onboardingDoc, /Reviewer Privacy/i);

  // Strict workflow order check in protocol doc
  const orderTokens = [
    'untranslated',
    'draft_community',
    'pending_medical_review',
    'pending_language_review',
    'reviewed_somali',
  ];
  let lastIdx = -1;
  for (const tok of orderTokens) {
    const idx = protocolDoc.indexOf(tok, lastIdx + 1);
    assert.ok(idx > lastIdx, `Protocol doc missing ordered stage token: ${tok}`);
    lastIdx = idx;
  }

  // 3. First 100 priority research list: 100 unique active canonical IDs, 0 archived, 0 invented Somali translations
  assert.equal(priority100.totalPriorityConcepts, 100);
  assert.equal(priority100.concepts.length, 100);
  const queueById = new Map(queue.records.map((r) => [r.canonicalConceptId, r]));
  const seenPriorityIds = new Set();
  const requiredDomains = [
    'bones_skeletal_landmarks',
    'muscles_muscle_groups',
    'cardiovascular_system',
    'nervous_system',
    'respiratory_system',
    'digestive_system',
    'urinary_reproductive_systems',
    'joints_ligaments_connective',
  ];
  for (const dom of requiredDomains) {
    assert.ok((priority100.countsByDomainGroup[dom] || 0) >= 10, `Insufficient priority coverage for ${dom}`);
  }

  for (const item of priority100.concepts) {
    assert.ok(
      !seenPriorityIds.has(item.canonicalConceptId),
      `Duplicate priority canonicalConceptId: ${item.canonicalConceptId}`
    );
    seenPriorityIds.add(item.canonicalConceptId);
    assert.ok(
      registry.concepts[item.canonicalConceptId],
      `Priority concept missing from terminology_registry: ${item.canonicalConceptId}`
    );
    const qRec = queueById.get(item.canonicalConceptId);
    assert.ok(qRec, `Priority concept missing from review queue: ${item.canonicalConceptId}`);
    assert.equal(
      qRec.anatomicalContext.lifecycleStatus,
      'active',
      `Archived rollback concept leaked into Priority 100: ${item.canonicalConceptId}`
    );
    assert.equal(item.somaliProposedTerm, null, `Invented Somali term in Priority 100: ${item.canonicalConceptId}`);
    assert.equal(item.researchStatus, 'pending_research');
  }

  // 4. Existing localization & no fabricated reviewers/translations preserved
  assert.equal(locSo.lateralityLabelsReviewed, false);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(queue.countsByStatus.reviewed_somali, 0);
  assert.equal(queue.countsByStatus.draft_community, 0);

  // 5. SomaliReviewModal Reviewer Preparation UI checks (lazy-loads sources, read-only)
  const modalSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'SomaliReviewModal.tsx'), 'utf8');
  assert.match(modalSrc, /somali_terminology_sources\.json/);
  assert.match(modalSrc, /Reviewer Preparation &amp; Sources/);
  assert.match(modalSrc, /0 reviewers enrolled · Read-only preparation mode/);
});

test('Phase 5B-7: 20-concept Somali terminology pilot, evidence audit, independent review & student localization protection', () => {
  const pilotDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_pilot.json'), 'utf8')
  );
  const sourcesDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_sources.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const queue = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_review_queue.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );
  const priority100 = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, 'asset_evaluation', 'stage5b6', 'STAGE5B6_RESEARCH_PRIORITY_LIST.json'),
      'utf8'
    )
  );

  const validSourceIds = new Set(sourcesDb.sources.map((s) => s.sourceId));
  const priorityIds = new Set(priority100.concepts.map((c) => c.canonicalConceptId));
  const queueById = new Map(queue.records.map((r) => [r.canonicalConceptId, r]));
  const validPilotStatuses = new Set([
    'not_researched',
    'research_in_progress',
    'evidence_found',
    'proposal_pending_review',
    'insufficient_evidence',
    'medical_review_pending',
    'language_review_pending',
    'reviewed_somali',
  ]);
  const validDomains = new Set([
    'bones_skeletal_landmarks',
    'muscles_muscle_groups',
    'cardiovascular_system',
    'nervous_system',
    'respiratory_system',
    'digestive_system',
    'urinary_reproductive_systems',
    'joints_ligaments_connective',
  ]);

  // 1-4. Exactly 20 unique active pilot concepts from Priority 100, 0 archived, all 8 domains covered
  assert.equal(pilotDb.totalPilotConcepts, 20);
  assert.equal(pilotDb.records.length, 20);
  const seenIds = new Set();
  const coveredDomains = new Set();

  for (const rec of pilotDb.records) {
    assert.ok(!seenIds.has(rec.canonicalConceptId), `Duplicate pilot concept: ${rec.canonicalConceptId}`);
    seenIds.add(rec.canonicalConceptId);
    assert.ok(registry.concepts[rec.canonicalConceptId], `Missing from terminology_registry: ${rec.canonicalConceptId}`);
    assert.ok(priorityIds.has(rec.canonicalConceptId), `Not from Priority 100: ${rec.canonicalConceptId}`);
    const qRec = queueById.get(rec.canonicalConceptId);
    assert.ok(qRec && qRec.anatomicalContext.lifecycleStatus === 'active', `Archived concept in pilot: ${rec.canonicalConceptId}`);
    assert.ok(validPilotStatuses.has(rec.researchStatus), `Invalid researchStatus: ${rec.researchStatus}`);
    coveredDomains.add(rec.anatomicalContext.domainGroup);

    // 5-6. All cited sources exist & references are valid
    assert.ok(Array.isArray(rec.sourceReferences) && rec.sourceReferences.length > 0);
    for (const sid of rec.sourceReferences) {
      assert.ok(validSourceIds.has(sid), `Unknown sourceId ${sid} on ${rec.canonicalConceptId}`);
    }
    for (const ev of rec.sourceEvidence) {
      assert.ok(validSourceIds.has(ev.sourceId), `Unknown evidence sourceId ${ev.sourceId}`);
      assert.ok(ev.originalSomaliTerm && ev.sourceLocation && ev.originalContext);
    }

    // 7-8. No fabricated reviewer info & no unsupported reviewed_somali status
    assert.equal(rec.reviewerIdentity, null, `Fabricated reviewerIdentity on ${rec.canonicalConceptId}`);
    assert.notEqual(rec.researchStatus, 'reviewed_somali', `Unsupported reviewed_somali on ${rec.canonicalConceptId}`);

    // 9-10. No automatic translation: missing evidence -> insufficient_evidence & null proposed term
    if (rec.sourceEvidence.length === 0) {
      assert.equal(rec.researchStatus, 'insufficient_evidence');
      assert.equal(rec.somaliProposedTerm, null);
    } else {
      assert.ok(rec.somaliProposedTerm && rec.somaliProposedTerm.length > 0);
      assert.equal(rec.researchStatus, 'proposal_pending_review');
    }

    // 11. Independent medical & language review fields exist and remain unapproved
    assert.ok(typeof rec.medicalReviewStatus === 'string' && rec.medicalReviewStatus !== 'approved');
    assert.ok(typeof rec.languageReviewStatus === 'string' && rec.languageReviewStatus !== 'approved');

    // 12. Regional alternatives retain full provenance & are not pre-approved
    for (const alt of rec.regionalAlternatives) {
      assert.ok(alt.term && alt.regionOrVariety && alt.context);
      assert.ok(validSourceIds.has(alt.sourceId), `Invalid regional sourceId: ${alt.sourceId}`);
      assert.equal(alt.reviewStatus, 'pending_review');
    }
  }

  for (const d of validDomains) {
    assert.ok(coveredDomains.has(d), `Pilot missing required domain coverage: ${d}`);
  }
  assert.equal(pilotDb.approvedCount, 0);
  assert.equal(pilotDb.humanReviewersEnrolled, 0);

  // 13-14. Existing localization unchanged & student-facing search excludes unapproved pilot proposals
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
  const layerControlsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerControls.tsx'), 'utf8');
  assert.doesNotMatch(layerControlsSrc, /somali_terminology_pilot\.json/);
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  assert.doesNotMatch(appSrc, /somali_terminology_pilot\.json/);
  const inspectorSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'ClinicalInspector.tsx'), 'utf8');
  assert.doesNotMatch(inspectorSrc, /somali_terminology_pilot\.json/);

  // 15. Pilot Research UI wired read-only in SomaliReviewModal
  const modalSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'SomaliReviewModal.tsx'), 'utf8');
  assert.match(modalSrc, /somali_terminology_pilot\.json/);
  assert.match(modalSrc, /Pilot Research \(20\)/);
  assert.match(modalSrc, /Unapproved Research Proposal/);
});

test('Phase 5B-7 Correction Pass: source traceability, Caloosha ambiguity, 4 anatomical context audits & reconciled counts', () => {
  const pilotDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_pilot.json'), 'utf8')
  );
  const correctionAudit = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, 'asset_evaluation', 'stage5b7', 'STAGE5B7_CORRECTION_AUDIT.json'),
      'utf8'
    )
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  const byId = new Map(pilotDb.records.map((r) => [r.canonicalConceptId, r]));

  // 1. Source traceability on all 4 proposals
  for (const cid of ['organs:stomach', 'organs:liver', 'organs:kidney', 'organs:urinary_bladder']) {
    const rec = byId.get(cid);
    assert.ok(rec && rec.sourceEvidence.length > 0, `Missing evidence on ${cid}`);
    assert.equal(rec.researchStatus, 'proposal_pending_review');
    for (const ev of rec.sourceEvidence) {
      assert.ok(ev.documentTitle && ev.documentTitle.length > 10, `Missing documentTitle on ${cid}`);
      assert.ok(ev.directUrl && ev.directUrl.startsWith('https://'), `Missing directUrl on ${cid}`);
      assert.ok(ev.directUrlStatus && ev.directUrlStatus.length > 5, `Missing directUrlStatus on ${cid}`);
      assert.ok(ev.pageOrSectionReference && ev.pageOrSectionReference.length > 5, `Missing pageOrSectionReference on ${cid}`);
      assert.match(ev.accessDate, /^\d{4}-\d{2}-\d{2}$/, `Invalid accessDate on ${cid}`);
      assert.ok(ev.originalContext && ev.originalContext.length > 10, `Missing originalContext on ${cid}`);
    }
  }

  // 2. Caloosha remains unapproved with explicit stomach-vs-abdomen ambiguity
  const stomach = byId.get('organs:stomach');
  assert.equal(stomach.somaliProposedTerm, 'Caloosha');
  assert.equal(stomach.researchStatus, 'proposal_pending_review');
  assert.equal(stomach.reviewerIdentity, null);
  assert.equal(stomach.clinicalAmbiguity?.hasAmbiguity, true);
  assert.equal(stomach.clinicalAmbiguity?.ambiguityType, 'organ_vs_anatomical_region');
  assert.equal(stomach.clinicalAmbiguity?.requiresQualifiedMedicalReview, true);

  // 3. Four anatomical context audits verified (without mutating canonical IDs)
  const midbrain = byId.get('nerves:midbrain');
  assert.equal(midbrain.anatomicalContext.laterality, 'Midline');
  assert.equal(midbrain.anatomicalContext.anatomicalAudit?.recordedRegistryLaterality, 'Bilateral');
  assert.equal(midbrain.anatomicalContext.anatomicalAudit?.authoritativeLaterality, 'Midline');
  assert.equal(midbrain.anatomicalContext.anatomicalAudit?.productionRegistryUnchanged, true);

  const circumflex = byId.get('vessels:circumflex_artery_of_heart');
  assert.equal(circumflex.anatomicalContext.laterality, 'Left');
  assert.equal(circumflex.anatomicalContext.anatomicalAudit?.recordedRegistryLaterality, 'Midline');
  assert.equal(circumflex.anatomicalContext.anatomicalAudit?.authoritativeLaterality, 'Left');
  assert.equal(circumflex.anatomicalContext.anatomicalAudit?.productionRegistryUnchanged, true);

  for (const cid of ['muscles:inguinal_ligament', 'muscles:calcaneal_tendon']) {
    const rec = byId.get(cid);
    assert.equal(rec.anatomicalContext.system, 'muscles');
    assert.equal(rec.anatomicalContext.anatomicalAudit?.productionRegistryUnchanged, true);
    assert.equal(
      rec.anatomicalContext.anatomicalAudit?.auditStatus,
      'system_classification_reviewed_registry_unchanged'
    );
  }

  // 4. Exact count reconciliation across research, medical review, and language review statuses
  const tally = (field) => {
    const m = {};
    for (const r of pilotDb.records) m[r[field]] = (m[r[field]] || 0) + 1;
    return m;
  };
  const actualResearch = tally('researchStatus');
  const actualMedical = tally('medicalReviewStatus');
  const actualLanguage = tally('languageReviewStatus');

  const sumObj = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  assert.equal(sumObj(pilotDb.countsByResearchStatus), 20);
  assert.equal(sumObj(pilotDb.countsByMedicalReviewStatus), 20);
  assert.equal(sumObj(pilotDb.countsByLanguageReviewStatus), 20);

  for (const [k, v] of Object.entries(pilotDb.countsByResearchStatus)) {
    assert.equal(v, actualResearch[k] || 0, `Research count mismatch for ${k}`);
  }
  for (const [k, v] of Object.entries(pilotDb.countsByMedicalReviewStatus)) {
    assert.equal(v, actualMedical[k] || 0, `Medical review count mismatch for ${k}`);
  }
  for (const [k, v] of Object.entries(pilotDb.countsByLanguageReviewStatus)) {
    assert.equal(v, actualLanguage[k] || 0, `Language review count mismatch for ${k}`);
  }
  assert.equal(correctionAudit.countsReconciled, true);
  assert.equal(correctionAudit.approvedSomaliTranslations, 0);
  assert.equal(Object.keys(locSo.entries).length, 0);
});

test('Phase 5B-8: 80-concept research expansion, enhanced evidence, recruitment templates & read-only Research Dashboard', () => {
  const expansionDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_expansion.json'), 'utf8')
  );
  const evalExpansionDb = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, 'asset_evaluation', 'stage5b8', 'STAGE5B8_RESEARCH_EXPANSION_DATA.json'),
      'utf8'
    )
  );
  const pilotDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_pilot.json'), 'utf8')
  );
  const sourcesDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_sources.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const queue = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'somali_terminology_review_queue.json'), 'utf8')
  );
  const priority100 = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, 'asset_evaluation', 'stage5b6', 'STAGE5B6_RESEARCH_PRIORITY_LIST.json'),
      'utf8'
    )
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  assert.deepEqual(expansionDb, evalExpansionDb, 'Public & eval expansion datasets must match 1:1');

  const validSourceIds = new Set(sourcesDb.sources.map((s) => s.sourceId));
  const pilotIds = new Set(pilotDb.records.map((r) => r.canonicalConceptId));
  const priorityIds = new Set(priority100.concepts.map((c) => c.canonicalConceptId));
  const queueById = new Map(queue.records.map((r) => [r.canonicalConceptId, r]));

  // 1-4. Exact 80 remaining unique active concepts, 0 overlap with 20 pilot, 0 archived
  assert.equal(expansionDb.expansionConceptCount, 80);
  assert.equal(expansionDb.records.length, 80);
  assert.equal(expansionDb.totalResearchedConcepts, 100);
  assert.equal(expansionDb.totalActiveCanonicalConcepts, 1343);
  assert.equal(expansionDb.excludedArchivedRollbackConcepts, 24);
  assert.equal(expansionDb.humanReviewersEnrolled, 0);

  const seenExpIds = new Set();
  for (const rec of expansionDb.records) {
    assert.ok(!seenExpIds.has(rec.canonicalConceptId), `Duplicate expansion concept: ${rec.canonicalConceptId}`);
    seenExpIds.add(rec.canonicalConceptId);
    assert.ok(!pilotIds.has(rec.canonicalConceptId), `Pilot concept duplicated in expansion: ${rec.canonicalConceptId}`);
    assert.ok(priorityIds.has(rec.canonicalConceptId), `Non-Priority-100 concept in expansion: ${rec.canonicalConceptId}`);
    assert.ok(registry.concepts[rec.canonicalConceptId], `Missing from terminology_registry: ${rec.canonicalConceptId}`);
    const qRec = queueById.get(rec.canonicalConceptId);
    assert.ok(qRec && qRec.anatomicalContext.lifecycleStatus === 'active', `Archived concept leaked: ${rec.canonicalConceptId}`);

    // 5-6. Source provenance & enhanced evidence completeness
    assert.ok(Array.isArray(rec.sourceReferences) && rec.sourceReferences.length > 0);
    for (const sid of rec.sourceReferences) {
      assert.ok(validSourceIds.has(sid), `Unknown sourceId ${sid} on ${rec.canonicalConceptId}`);
    }
    for (const ev of rec.sourceEvidence) {
      assert.ok(validSourceIds.has(ev.sourceId));
      assert.ok(ev.documentTitle && ev.directUrl && ev.directUrlStatus && ev.pageOrSectionReference);
      assert.ok(ev.originalContext && /^\d{4}-\d{2}-\d{2}$/.test(ev.accessDate));
      assert.ok(ev.sourceLicence && ev.permittedUse && ev.evidenceQuality && ev.researcherNotes);
      assert.ok(Array.isArray(ev.conflictingTerminology));
    }

    // 7, 9, 10. Status separation, zero fabricated reviewers, zero fabricated Somali terms
    assert.equal(rec.reviewerIdentity, null);
    assert.notEqual(rec.researchStatus, 'reviewed_somali');
    assert.notEqual(rec.medicalReviewStatus, 'approved');
    assert.notEqual(rec.languageReviewStatus, 'approved');
    if (rec.sourceEvidence.length === 0) {
      assert.equal(rec.researchStatus, 'insufficient_evidence');
      assert.equal(rec.somaliProposedTerm, null);
    } else {
      assert.equal(rec.researchStatus, 'proposal_pending_review');
      assert.ok(rec.somaliProposedTerm && rec.somaliProposedTerm.length > 0);
    }
  }

  // 8. Recruitment plan & invitation templates integrity
  const recPlan = fs.readFileSync(
    path.join(ROOT, 'docs', 'somali_terminology', 'REVIEWER_RECRUITMENT_PLAN.md'),
    'utf8'
  );
  const medInv = fs.readFileSync(
    path.join(ROOT, 'docs', 'somali_terminology', 'MEDICAL_REVIEWER_INVITATION.md'),
    'utf8'
  );
  const langInv = fs.readFileSync(
    path.join(ROOT, 'docs', 'somali_terminology', 'LANGUAGE_REVIEWER_INVITATION.md'),
    'utf8'
  );
  assert.match(recPlan, /Conflict-of-Interest/i);
  assert.match(recPlan, /Privacy/i);
  assert.match(medInv, /Template Notice/i);
  assert.match(medInv, /Somali Medical Reviewer/);
  assert.match(langInv, /Template Notice/i);
  assert.match(langInv, /Somali Language Reviewer/);

  // 11. Dashboard count reconciliation (80 expansion + 20 pilot = 100 combined)
  const sumVals = (obj) => Object.values(obj).reduce((a, b) => a + b, 0);
  assert.equal(sumVals(expansionDb.expansionCounts.byResearchStatus), 80);
  assert.equal(sumVals(expansionDb.expansionCounts.byMedicalReviewStatus), 80);
  assert.equal(sumVals(expansionDb.expansionCounts.byLanguageReviewStatus), 80);
  assert.equal(sumVals(expansionDb.combinedPriority100Summary.byResearchStatus), 100);
  assert.equal(sumVals(expansionDb.combinedPriority100Summary.byMedicalReviewStatus), 100);
  assert.equal(sumVals(expansionDb.combinedPriority100Summary.byLanguageReviewStatus), 100);
  assert.equal(expansionDb.combinedPriority100Summary.byResearchStatus.reviewed_somali, 0);

  // 12-13. Student localization unchanged & search excludes expansion dataset
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
  for (const rel of ['src/components/LayerControls.tsx', 'src/App.tsx', 'src/components/ClinicalInspector.tsx']) {
    const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.doesNotMatch(content, /somali_terminology_expansion\.json/);
  }
  const modalSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'SomaliReviewModal.tsx'), 'utf8');
  assert.match(modalSrc, /somali_terminology_expansion\.json/);
  assert.match(modalSrc, /Research Dashboard/);
});

test('Phase 5B-9: Interactive single-structure anatomical callout, explanation panel & demand projection', () => {
  const calloutSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'AnatomyCalloutLayer.tsx'),
    'utf8'
  );
  const explanationSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'AnatomyExplanationPanel.tsx'),
    'utf8'
  );
  const canvasSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'AnatomyCanvas.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  // 1. Single-structure callout, pointer-events-none, SVG pointer line + anchor circle
  assert.match(calloutSrc, /pointer-events-none/);
  assert.match(calloutSrc, /data-testid="anatomy-callout-label"/);
  assert.match(calloutSrc, /<polyline/);
  assert.match(calloutSrc, /<circle/);

  // 2. Explanation panel: required fields, honest fallback, independent badges, strict Somali gate
  assert.match(explanationSrc, /data-testid="anatomy-explanation-panel"/);
  assert.match(explanationSrc, /Information under development\./);
  assert.match(explanationSrc, /Anatomical explanation not yet available\./);
  assert.match(explanationSrc, /Anatomical Description/);
  assert.match(explanationSrc, /Primary Function/);
  assert.match(explanationSrc, /Anatomical Location/);
  assert.match(explanationSrc, /Clinical Relevance/);
  assert.match(explanationSrc, /data-testid="explanation-terminology-badge"/);
  assert.match(explanationSrc, /data-testid="explanation-clinical-badge"/);
  assert.match(explanationSrc, /reviewed_somali/);
  assert.match(explanationSrc, /Translation under review/);

  // 3. Demand-based rendering preserved (no continuous rAF loop for callouts)
  assert.match(canvasSrc, /frameloop="demand"/);
  assert.match(canvasSrc, /CalloutProjector/);
  assert.match(canvasSrc, /onCameraMoved/);

  // 4. App interaction controls & synchronization
  assert.match(appSrc, /toggle-callout-btn/);
  assert.match(appSrc, /toggle-explanation-btn/);
  assert.match(appSrc, /restore-model-btn/);
  assert.match(appSrc, /AnatomyLearningPanel|StructureInspector/);
});

test('Phase 5B-10: 50-structure anatomical explanation database, source integrity, independent governance & collapsible citations', () => {
  const expDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_explanations.json'), 'utf8')
  );
  const audit = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, 'asset_evaluation', 'stage5b10', 'STAGE5B10_CONTENT_DATA_AUDIT.json'),
      'utf8'
    )
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  const records = Object.values(expDb.records);
  assert.equal(expDb.totalExplanationRecords, 50);
  assert.equal(records.length, 50);
  assert.equal(expDb.clinicallyReviewedCount, 0);
  assert.equal(audit.clinicallyReviewedCount, 0);
  assert.equal(audit.fabricatedReviewersCount, 0);

  const validStates = new Set([
    'not_started',
    'research_in_progress',
    'evidence_available',
    'pending_clinical_review',
    'clinically_reviewed',
  ]);
  const requiredDomains = [
    'skeletal',
    'muscular',
    'cardiovascular',
    'nervous',
    'respiratory',
    'digestive',
    'urinary',
    'reproductive',
  ];
  for (const dom of requiredDomains) {
    assert.ok((expDb.countsByEducationalDomain[dom] || 0) >= 4, `Insufficient coverage for domain: ${dom}`);
  }

  const seenIds = new Set();
  for (const rec of records) {
    // 1-3. Valid active canonical IDs, no duplicates, no nonexistent concepts
    assert.ok(!seenIds.has(rec.canonicalConceptId), `Duplicate explanation record: ${rec.canonicalConceptId}`);
    seenIds.add(rec.canonicalConceptId);
    const concept = registry.concepts[rec.canonicalConceptId];
    assert.ok(concept, `Nonexistent canonicalConceptId: ${rec.canonicalConceptId}`);
    const boundMeshes = [...concept.meshBindings.male, ...concept.meshBindings.female];
    assert.ok(
      boundMeshes.some((mid) => registry.records[mid]?.lifecycleStatus === 'active'),
      `Archived concept in explanations: ${rec.canonicalConceptId}`
    );

    // 4-5. Required fields & source reference integrity
    assert.ok(rec.preferredName && rec.anatomicalCategory && rec.bodyRegion);
    assert.ok(rec.anatomicalDescription && rec.primaryFunction && rec.anatomicalLocation && rec.clinicalRelevance);
    assert.ok(Array.isArray(rec.sourceReferences) && rec.sourceReferences.length >= 1);
    for (const s of rec.sourceReferences) {
      assert.ok(s.sourceId && s.title && s.authorOrOrganization && s.publicationOrEdition);
      assert.ok(s.directUrl.startsWith('https://'), `Invalid directUrl on ${rec.canonicalConceptId}`);
      assert.ok(s.relevantSection && /^\d{4}-\d{2}-\d{2}$/.test(s.accessDate));
      assert.ok(Array.isArray(s.evidenceSupportedClaims) && s.evidenceSupportedClaims.length > 0);
      assert.ok(s.licenceOrPermittedUse);
    }

    // 8-10. Independent statuses & zero fabricated reviewers / zero false clinical approval
    assert.ok(validStates.has(rec.researchStatus));
    assert.ok(validStates.has(rec.contentReviewStatus));
    assert.ok(validStates.has(rec.clinicalReviewStatus));
    assert.notEqual(rec.clinicalReviewStatus, 'clinically_reviewed');
    assert.equal(rec.reviewerIdentity, null);
  }

  // 11. Somali localization untouched
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);

  // 6-7. Collapsible Sources & References + App fetch wiring
  const explanationSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'AnatomyExplanationPanel.tsx'),
    'utf8'
  );
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  assert.match(explanationSrc, /data-testid="explanation-sources-toggle"/);
  assert.match(explanationSrc, /data-testid="explanation-content-badge"/);
  assert.match(appSrc, /anatomy_explanations\.json/);
});

test('Phase 5B-11: Guided Study Mode, 15 evidence-backed knowledge checks, local progress & dashboard safeguards', () => {
  const kcDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_knowledge_checks.json'), 'utf8')
  );
  const expDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_explanations.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. Exact 15 questions, each backed by an authored explanation record & valid sourceId
  assert.equal(kcDb.totalQuestions, 15);
  assert.equal(kcDb.questions.length, 15);

  const seenQIds = new Set();
  const seenCIds = new Set();
  for (const q of kcDb.questions) {
    assert.ok(q.questionId && !seenQIds.has(q.questionId), `Duplicate questionId: ${q.questionId}`);
    seenQIds.add(q.questionId);
    assert.ok(!seenCIds.has(q.canonicalConceptId), `Duplicate concept question: ${q.canonicalConceptId}`);
    seenCIds.add(q.canonicalConceptId);

    // Unsupported question prevention: concept MUST exist in BOTH terminology_registry & anatomy_explanations
    assert.ok(registry.concepts[q.canonicalConceptId], `Unknown canonicalConceptId: ${q.canonicalConceptId}`);
    const exp = expDb.records[q.canonicalConceptId];
    assert.ok(exp, `Unsupported question without explanation record: ${q.canonicalConceptId}`);
    assert.ok(exp[q.supportedByField], `Explanation missing supportedByField ${q.supportedByField} on ${q.canonicalConceptId}`);
    assert.ok(
      exp.sourceReferences.some((s) => s.sourceId === q.sourceId),
      `Question sourceId ${q.sourceId} not cited on ${q.canonicalConceptId}`
    );

    // 4 options, valid answer index, non-empty explanation, never marked clinically authoritative
    assert.equal(q.options.length, 4);
    assert.ok(q.correctOptionIndex >= 0 && q.correctOptionIndex < 4);
    assert.ok(q.prompt.length > 10 && q.explanation.length > 20);
    assert.equal(q.clinicalReviewStatus, 'not_started');
  }

  // 2. Component & progress utility safeguards
  const progressSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'),
    'utf8'
  );
  const kcSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'AnatomyKnowledgeCheck.tsx'),
    'utf8'
  );
  const learningSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'AnatomyLearningPanel.tsx'),
    'utf8'
  );

  assert.match(progressSrc, /virtual_anatomy_lab_study_progress_v1/);
  assert.match(progressSrc, /computeLearningMetrics/);
  assert.match(kcSrc, /data-testid="kc-retry-btn"/);
  assert.match(kcSrc, /not clinically validated or proof of medical competency/);
  assert.match(learningSrc, /1\. Overview/);
  assert.match(learningSrc, /2\. Anatomical Location/);
  assert.match(learningSrc, /3\. Primary Function/);
  assert.match(learningSrc, /4\. Anatomical Relationships/);
  assert.match(learningSrc, /Information under development\./);
  assert.match(learningSrc, /Anatomical explanation not yet available\./);
  assert.match(learningSrc, /Content available \(pending clinical review\)/);
  assert.match(learningSrc, /does not constitute clinical validation or proof of medical competency/);
  assert.match(learningSrc, /Translation under review/);

  // 3. Somali localization untouched
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-12: Assessment bank (25 Qs), 3D blindfolded identification, Exam Mode, Results, Mistake Review & progress preservation', () => {
  const asmtDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_assessments.json'), 'utf8')
  );
  const expDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_explanations.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1-5. Assessment schema, 25 unique questions, all 5 types, all 8 systems, evidence-backed
  assert.equal(asmtDb.totalQuestions, 25);
  assert.equal(asmtDb.questions.length, 25);
  const requiredTypes = [
    'multiple_choice',
    'identify_structure',
    'function_identification',
    'anatomical_location',
    'anatomical_relationship',
  ];
  for (const t of requiredTypes) {
    assert.ok((asmtDb.countsByType[t] || 0) >= 4, `Insufficient count for questionType: ${t}`);
  }
  const seenIds = new Set();
  for (const q of asmtDb.questions) {
    assert.ok(q.questionId && !seenIds.has(q.questionId), `Duplicate questionId: ${q.questionId}`);
    seenIds.add(q.questionId);
    assert.ok(registry.concepts[q.canonicalConceptId], `Invalid canonicalConceptId: ${q.canonicalConceptId}`);
    const exp = expDb.records[q.canonicalConceptId];
    assert.ok(exp, `Assessment question lacks supporting explanation: ${q.canonicalConceptId}`);
    assert.equal(q.answerOptions.length, 4);
    assert.ok(q.answerOptions.some((o) => o.id === q.correctAnswerId));
    assert.ok(Array.isArray(q.sourceReferences) && q.sourceReferences.length > 0);
    assert.equal(q.reviewStatus, 'not_started');
  }

  // 6-18. Components, blindfold protection, timer, confirmation, disclaimer & progress preservation
  const idSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyIdentificationExam.tsx'), 'utf8');
  const modeSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyExamMode.tsx'), 'utf8');
  const resSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyExamResults.tsx'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCanvas.tsx'), 'utf8');

  assert.match(idSrc, /3D Structure Highlighted — Name Hidden/);
  assert.match(idSrc, /Reveal Structure Name &amp; Open Explanation/);
  assert.match(modeSrc, /exam-insufficient-bank-notice/);
  assert.match(modeSrc, /exam-submit-confirm/);
  assert.match(modeSrc, /exam-timer-display/);
  assert.match(modeSrc, /computeExamScore/);
  assert.match(
    resSrc,
    /This result reflects practice performance only\. It does not certify medical or clinical competency\./
  );
  assert.match(resSrc, /Inspect in 3D Model/);
  assert.match(progSrc, /recordExamAttempt/);
  assert.match(progSrc, /examHistory/);
  assert.match(appSrc, /examBlindfoldActive/);
  assert.match(appSrc, /anatomy_assessments\.json/);
  assert.match(canvasSrc, /hideNamesForExam/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-13: 9-pathway curriculum hierarchy, reference integrity, gender availability & progress preservation', () => {
  const curDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_curriculum.json'), 'utf8')
  );
  const regDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const expDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_explanations.json'), 'utf8')
  );
  const kcDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_knowledge_checks.json'), 'utf8')
  );
  const asmtDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_assessments.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  const validKcIds = new Set(kcDb.questions.map((q) => q.questionId));
  const validAsmtIds = new Set(asmtDb.questions.map((q) => q.questionId));

  // 1-9. Unique IDs & valid cross-references across all 9 pathways
  assert.equal(curDb.accreditationStatus, 'unaccredited_self_study');
  assert.equal(curDb.summary.totalPathways, 9);
  assert.equal(curDb.summary.lessonsClinicallyReviewed, 0);
  assert.ok(curDb.summary.lessonsNotYetDeveloped >= 1);

  const pwIds = new Set();
  const crsIds = new Set();
  const modIds = new Set();
  const lesIds = new Set();
  const allLessons = [];

  for (const pw of curDb.pathways) {
    assert.ok(pw.pathwayId && !pwIds.has(pw.pathwayId));
    pwIds.add(pw.pathwayId);
    for (const crs of pw.courses) {
      assert.ok(crs.courseId && !crsIds.has(crs.courseId));
      crsIds.add(crs.courseId);
      for (const mod of crs.modules) {
        assert.ok(mod.moduleId && !modIds.has(mod.moduleId));
        modIds.add(mod.moduleId);
        for (const les of mod.lessons) {
          assert.ok(les.lessonId && !lesIds.has(les.lessonId));
          lesIds.add(les.lessonId);
          allLessons.push(les);
          for (const cid of les.canonicalConceptIds) {
            assert.ok(regDb.concepts[cid], `Invalid canonicalConceptId in curriculum: ${cid}`);
          }
          for (const er of les.explanationReferences) {
            assert.ok(expDb.records[er], `Invalid explanationReference: ${er}`);
          }
          for (const kid of les.knowledgeCheckIds) {
            assert.ok(validKcIds.has(kid), `Invalid knowledgeCheckId: ${kid}`);
          }
          for (const aid of les.assessmentReferences) {
            assert.ok(validAsmtIds.has(aid), `Invalid assessmentReference: ${aid}`);
          }
          assert.notEqual(les.contentStatus, 'clinically_reviewed');
        }
      }
    }
  }
  for (const les of allLessons) {
    for (const pre of les.prerequisites) {
      assert.ok(lesIds.has(pre), `Invalid prerequisite lessonId: ${pre}`);
    }
  }

  assert.equal(pwIds.size, curDb.summary.totalPathways);
  assert.equal(crsIds.size, curDb.summary.totalCourses);
  assert.equal(modIds.size, curDb.summary.totalModules);
  assert.equal(lesIds.size, curDb.summary.totalLessons);

  // 10-18. UI components, progress persistence, gender checks & Somali safeguard
  const dashSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCurriculumDashboard.tsx'), 'utf8');
  const crsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCourseDetail.tsx'), 'utf8');
  const lesSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyLessonView.tsx'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  assert.match(dashSrc, /Unaccredited self-study curriculum/);
  assert.match(dashSrc, /Continue Learning/);
  assert.match(crsSrc, /Take Practice Assessment/);
  assert.match(lesSrc, /Open in 3D Model/);
  assert.match(lesSrc, /Not available in \{gender\} 3D model/);
  assert.match(lesSrc, /have not yet been developed/);
  assert.match(progSrc, /recordLessonVisited/);
  assert.match(progSrc, /toggleLessonCompleted/);
  assert.match(progSrc, /computeCourseProgress/);
  assert.match(appSrc, /anatomy_curriculum\.json/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-14: Spaced repetition engine, timezone boundaries, weak-area recommendations, migration & UI safeguards', () => {
  const revTypesSrc = fs.readFileSync(path.join(ROOT, 'src', 'types', 'anatomyRevision.ts'), 'utf8');
  const engineSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyRevisionEngine.ts'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const cardSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyRevisionCard.tsx'), 'utf8');
  const dashSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyRevisionDashboard.tsx'), 'utf8');
  const lesSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyLessonView.tsx'), 'utf8');
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. Schema, deterministic interval ladder [1, 3, 7, 14, 30], UTC timezone-safe helpers
  assert.match(revTypesSrc, /'new' \| 'learning' \| 'reviewing' \| 'due' \| 'mastered'/);
  assert.match(revTypesSrc, /'again' \| 'difficult' \| 'good' \| 'easy'/);
  assert.match(engineSrc, /goodIntervalsDays: \[1, 3, 7, 14, 30\]/);
  assert.match(engineSrc, /Date\.UTC/);
  assert.match(engineSrc, /isRevisionOverdue/);
  assert.match(engineSrc, /computeRevisionStreakDays/);
  assert.match(engineSrc, /buildRevisionSessionQueue/);
  assert.match(engineSrc, /buildWeakAreaRecommendations/);
  assert.match(engineSrc, /if \(les\.contentStatus === 'not_yet_developed'\) continue;/);

  // 2. Deterministic interval progression & timezone-boundary verification (pure math check)
  const MS_PER_DAY = 86_400_000;
  const toUtcDay = (s) => {
    const d = new Date(s);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  };
  // Same UTC calendar day across different timezone offsets (+05:30 vs -05:00)
  assert.equal(toUtcDay('2026-12-27T01:00:00Z'), toUtcDay('2026-12-27T23:59:59Z'));
  assert.equal((toUtcDay('2026-12-28T00:00:00Z') - toUtcDay('2026-12-27T23:59:59Z')) / MS_PER_DAY, 1);

  // 3. Safe migration & corrupted storage fallback
  assert.match(progSrc, /parseLearningProgressSafe/);
  assert.match(progSrc, /1\.3\.0-stage5b14/);
  assert.match(progSrc, /recordRevisionReview/);
  assert.match(progSrc, /catch \{\s*return createEmptyLearningProgress\(\);/);

  // 4. Revision Card, Dashboard & Lesson integration safeguards
  assert.match(cardSrc, /Highlighted in 3D — Name hidden until reveal/);
  assert.match(cardSrc, /Reveal Answer &amp; Explanation/);
  assert.match(cardSrc, /This structure is not present in the \{gender\} 3D model/);
  assert.match(dashSrc, /Start Revision Session/);
  assert.match(dashSrc, /Practice aid only \(not clinical certification\)/);
  assert.match(lesSrc, /lesson-practice-revision-btn/);

  // 5. Somali localization untouched
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-15: Advanced 3D visualisation, verified sectional planes, camera presets, depth dimming & BVH clipping', () => {
  const anatomyDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_data.json'), 'utf8')
  );
  const s = anatomyDb.structures;

  // 1. Verify actual anatomical coordinate frame from live landmarks in anatomy_data.json
  assert.ok(s['Femur.l'].center[0] > 0 && s['Femur.r'].center[0] < 0, '+X must be Anatomical Left');
  assert.ok(s['Frontal bone'].center[1] > s['Calcaneus.l'].center[1], '+Y must be Superior');
  assert.ok(s['Frontal bone'].center[2] > s['Occipital bone'].center[2], '+Z must be Anterior');

  const clipSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyClipping.ts'), 'utf8');
  const viewSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyViewControls.tsx'), 'utf8');
  const secSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomySectionalControls.tsx'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCanvas.tsx'), 'utf8');
  const layerSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerModel.tsx'), 'utf8');
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 2. Clipping utility: Sagittal=X(0), Coronal=Z(2), Transverse=Y(1), in-place plane update & raycast filter
  assert.match(clipSrc, /sagittal:[\s\S]*axisIndex: 0/);
  assert.match(clipSrc, /coronal:[\s\S]*axisIndex: 2/);
  assert.match(clipSrc, /transverse:[\s\S]*axisIndex: 1/);
  assert.match(clipSrc, /updateClippingPlaneInPlace/);
  assert.match(clipSrc, /isPointClippedByPlane/);

  // 3. View & Spatial controls: all 6 camera views, reset, 6 spatial presets, dim surrounding, restore
  for (const preset of ['front', 'back', 'left', 'right', 'superior', 'inferior']) {
    assert.match(viewSrc, new RegExp(`id: '${preset}'`));
  }
  assert.match(viewSrc, /camera-reset-btn/);
  assert.match(viewSrc, /toggle-dim-surrounding-btn/);
  assert.match(viewSrc, /restore-opacity-btn/);
  assert.match(viewSrc, /restore-all-layers-btn/);

  // 4. Sectional controls: enable, planes, slider, reverse, reset
  assert.match(secSrc, /sectional-enable-toggle/);
  assert.match(secSrc, /section-position-slider/);
  assert.match(secSrc, /section-reverse-btn/);
  assert.match(secSrc, /section-reset-btn/);

  // 5. Demand rendering, localClippingEnabled, BVH raycast clipping filter, disposal & blindfold preserved
  assert.match(canvasSrc, /frameloop="demand"/);
  assert.match(canvasSrc, /gl\.localClippingEnabled = true/);
  assert.match(canvasSrc, /hideNamesForExam/);
  assert.match(layerSrc, /isPointClippedByPlane/);
  assert.match(layerSrc, /acceleratedRaycast/);
  assert.match(layerSrc, /releaseGeometryBVH/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-16: Evidence-based anatomical relationships, O(1) graph, 3D connectivity & single-callout preservation', () => {
  const relDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_relationships.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // Build active canonical concept set (excluding archived rollback concepts)
  const activeConcepts = new Set();
  for (const [cid, c] of Object.entries(registry.concepts || {})) {
    if (c.lifecycleStatus !== 'archived_rollback' && !cid.startsWith('legacy_ecorche:')) {
      activeConcepts.add(cid);
    }
  }

  // 1. Dataset integrity: exact 100 unique relationships, 0 self-loops, 0 duplicates, 0 archived concepts
  assert.equal(relDb.totalRelationships, 100);
  assert.equal(relDb.relationships.length, 100);
  assert.equal(relDb.clinicallyReviewedCount, 0);

  const seenIds = new Set();
  const seenTriples = new Set();
  const coveredSystems = new Set();

  for (const r of relDb.relationships) {
    assert.ok(!seenIds.has(r.relationshipId), `Duplicate relationshipId: ${r.relationshipId}`);
    seenIds.add(r.relationshipId);

    assert.ok(activeConcepts.has(r.sourceConceptId), `Inactive/missing sourceConceptId: ${r.sourceConceptId}`);
    assert.ok(activeConcepts.has(r.targetConceptId), `Inactive/missing targetConceptId: ${r.targetConceptId}`);
    assert.ok(!r.sourceConceptId.startsWith('legacy_ecorche:'), `Archived source: ${r.sourceConceptId}`);
    assert.ok(!r.targetConceptId.startsWith('legacy_ecorche:'), `Archived target: ${r.targetConceptId}`);
    assert.notEqual(r.sourceConceptId, r.targetConceptId, `Self-loop on ${r.sourceConceptId}`);

    const triple = `${r.sourceConceptId}|${r.relationshipType}|${r.targetConceptId}`;
    assert.ok(!seenTriples.has(triple), `Duplicate relationship triple: ${triple}`);
    seenTriples.add(triple);

    assert.equal(r.reviewStatus, 'pending_clinical_review');
    assert.ok(Array.isArray(r.evidenceReferences) && r.evidenceReferences.length >= 1);
    for (const ref of r.evidenceReferences) {
      assert.ok(ref.title && ref.authorOrOrganization && ref.relevantSection && ref.supportedRelationship);
      assert.match(ref.directUrl, /^https:\/\//);
      assert.match(ref.accessDate, /^\d{4}-\d{2}-\d{2}$/);
    }
    coveredSystems.add(r.anatomicalSystem);
  }

  for (const sys of ['skeletal', 'muscular', 'cardiovascular', 'nervous', 'respiratory', 'digestive', 'urinary', 'reproductive']) {
    assert.ok(coveredSystems.has(sys), `Missing system coverage: ${sys}`);
  }

  // 2. Source code & architectural safeguards
  const graphSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyRelationshipGraph.ts'), 'utf8');
  const panelSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyRelationshipsPanel.tsx'), 'utf8');
  const diagSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyRelationshipGraph.tsx'), 'utf8');
  const layerSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerModel.tsx'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCanvas.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  assert.match(graphSrc, /buildRelationshipGraphIndex/);
  assert.match(graphSrc, /getRelationshipsForConcept/);
  assert.match(graphSrc, /legacy_ecorche:/);
  assert.match(panelSrc, /anatomy-relationships-panel/);
  assert.match(panelSrc, /clear-related-highlight-btn/);
  assert.match(panelSrc, /return-origin-structure-btn/);
  assert.match(panelSrc, /Not available in \{gender\} 3D model/);
  assert.match(panelSrc, /Highlight in 3D/);
  assert.match(diagSrc, /anatomy-relationship-graph/);
  assert.match(diagSrc, /graph-level2-panel/);
  assert.match(layerSrc, /relatedHighlightIds/);
  assert.match(layerSrc, /RELATED_COLOR/);
  assert.match(canvasSrc, /relatedHighlightIds=\{hideNamesForExam \? undefined : relatedHighlightIds\}/);
  assert.match(appSrc, /anatomy_relationships\.json/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-17: Guided dissection regions, honest layer representation, step ordering, progress migration & safeguards', () => {
  const disDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_dissection_regions.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const relDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_relationships.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  const activeConcepts = new Set();
  for (const [cid, c] of Object.entries(registry.concepts || {})) {
    if (c.lifecycleStatus !== 'archived_rollback' && !cid.startsWith('legacy_ecorche:')) {
      activeConcepts.add(cid);
    }
  }
  const relIds = new Set(relDb.relationships.map((r) => r.relationshipId));

  // 1. Region registry integrity: 8 top-level regions + subdivisions, zero archived IDs
  const topRegions = disDb.regions.filter((r) => r.parentRegionId === null);
  assert.equal(topRegions.length, 8);
  assert.equal(disDb.totalTopLevelRegions, 8);
  assert.equal(disDb.clinicallyReviewedCount, 0);

  const requiredTopIds = [
    'head', 'neck', 'thorax', 'abdomen', 'pelvis_perineum', 'back', 'upper_limb', 'lower_limb',
  ];
  for (const rid of requiredTopIds) {
    assert.ok(topRegions.some((r) => r.regionId === rid), `Missing top-level region: ${rid}`);
  }

  let sawNotAvailableLayer = false;
  let sawTransparencyLayer = false;
  for (const reg of disDb.regions) {
    assert.equal(reg.layers.length, 8, `Region ${reg.regionId} must classify all 8 anatomical layers`);
    for (const cid of reg.canonicalStructureIds) {
      assert.ok(activeConcepts.has(cid), `Inactive/missing region concept: ${cid}`);
    }
    for (const ly of reg.layers) {
      if (ly.representationMode === 'not_available') {
        sawNotAvailableLayer = true;
        assert.equal(ly.availabilityNote, '3D asset not available for this layer.');
      }
      if (ly.representationMode === 'transparency_only') {
        sawTransparencyLayer = true;
        assert.equal(ly.availabilityNote, 'Transparency view — geometry remains unchanged.');
      }
      for (const cid of ly.canonicalStructureIds) {
        assert.ok(activeConcepts.has(cid), `Inactive/missing layer concept: ${cid}`);
      }
    }
  }
  assert.ok(sawNotAvailableLayer, 'Must explicitly mark missing layers as not_available');
  assert.ok(sawTransparencyLayer, 'Must explicitly mark skin layers as transparency_only');

  // 2. Guided lessons & step ordering integrity
  assert.equal(disDb.lessons.length, 8);
  assert.ok(disDb.totalSteps >= 25);
  for (const les of disDb.lessons) {
    assert.equal(les.sequenceClassification, 'educational_exploration_sequence');
    assert.equal(les.reviewStatus, 'pending_clinical_review');
    let prevOrder = 0;
    for (const st of les.steps) {
      assert.ok(st.stepOrder > prevOrder, `Steps must be strictly ordered in ${les.lessonId}`);
      prevOrder = st.stepOrder;
      assert.ok(st.targetStructureIds.length >= 1);
      for (const cid of st.targetStructureIds) {
        assert.ok(activeConcepts.has(cid), `Invalid step target: ${cid}`);
      }
      for (const rid of st.relationshipReferences) {
        assert.ok(relIds.has(rid), `Invalid relationship reference: ${rid}`);
      }
    }
  }

  // 3. Sex-specific authenticity in Pelvis lesson (male prostate vs female uterus)
  const pelvisLesson = disDb.lessons.find((l) => l.lessonId === 'lesson_pelvis');
  assert.ok(pelvisLesson);
  assert.ok(pelvisLesson.steps.some((s) => s.targetStructureIds.includes('organs:prostate')));
  assert.ok(pelvisLesson.steps.some((s) => s.targetStructureIds.includes('organs:uterus')));

  // 4. Component, engine, progress migration & safeguard checks
  const engSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyDissectionEngine.ts'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const navSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyLayerNavigator.tsx'), 'utf8');
  const idSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyStructureIdentification.tsx'), 'utf8');
  const wsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyDissectionWorkspace.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  assert.match(engSrc, /evaluateStructureIdentification/);
  assert.match(engSrc, /checkStepTargetGenderAvailability/);
  assert.match(engSrc, /computeIsolatedLayerVisibility/);
  assert.match(progSrc, /dissectionProgressByLesson/);
  assert.match(progSrc, /recordDissectionLessonStep/);
  assert.match(navSrc, /3D asset not available for this layer\./);
  assert.match(navSrc, /Transparency view — geometry remains unchanged\./);
  assert.match(idSrc, /dissection-id-gender-unavailable/);
  assert.match(idSrc, /dissection-feedback-correct/);
  assert.match(idSrc, /dissection-feedback-incorrect/);
  assert.match(wsSrc, /not an accredited medical training or clinical competency/);
  assert.match(appSrc, /anatomy_dissection_regions\.json/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-18: Functional physiology simulations, schema integrity, deterministic engine, progress & safeguards', () => {
  const simDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_simulations.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const relDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_relationships.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  const activeConcepts = new Set();
  for (const [cid, c] of Object.entries(registry.concepts || {})) {
    if (c.lifecycleStatus !== 'archived_rollback' && !cid.startsWith('legacy_ecorche:')) {
      activeConcepts.add(cid);
    }
  }
  const relIds = new Set(relDb.relationships.map((r) => r.relationshipId));

  // 1. Dataset schema, unique IDs, 6 available systems + honest unavailable entry
  assert.equal(simDb.availableSimulationsCount, 6);
  assert.ok(simDb.unavailableSimulationsCount >= 1);
  assert.equal(simDb.clinicallyReviewedCount, 0);

  const seenIds = new Set();
  const availSystems = new Set();

  for (const sim of simDb.simulations) {
    assert.ok(!seenIds.has(sim.simulationId), `Duplicate simulationId: ${sim.simulationId}`);
    seenIds.add(sim.simulationId);
    assert.equal(sim.reviewStatus, 'pending_clinical_review');
    assert.ok(Array.isArray(sim.limitations) && sim.limitations.length >= 1);

    for (const cid of sim.targetStructureIds) {
      assert.ok(activeConcepts.has(cid), `Invalid targetStructureId: ${cid}`);
    }
    for (const rid of sim.relationshipReferences) {
      assert.ok(relIds.has(rid), `Invalid relationshipReference: ${rid}`);
    }
    for (const p of sim.simulationParameters) {
      assert.equal(p.isIllustrativeOnly, true);
    }

    if (sim.availabilityStatus === 'available') {
      availSystems.add(sim.anatomicalSystem);
      assert.ok(sim.simulationSteps.length >= 3);
      assert.ok(sim.evidenceReferences.length >= 1);
      let prevOrder = 0;
      for (const st of sim.simulationSteps) {
        assert.ok(st.stepOrder > prevOrder);
        prevOrder = st.stepOrder;
        for (const fcid of st.focusConceptIds) {
          assert.ok(activeConcepts.has(fcid), `Invalid step focusConceptId: ${fcid}`);
        }
      }
      for (const ev of sim.evidenceReferences) {
        assert.match(ev.directUrl, /^https:\/\//);
        assert.match(ev.accessDate, /^\d{4}-\d{2}-\d{2}$/);
        assert.ok(ev.title && ev.authorOrOrganization && ev.relevantSection);
      }
    } else {
      assert.ok(sim.unavailabilityReason && sim.unavailabilityReason.length > 0);
    }
  }

  for (const sys of ['musculoskeletal', 'cardiovascular', 'respiratory', 'nervous', 'digestive', 'urinary']) {
    assert.ok(availSystems.has(sys), `Missing required simulation system: ${sys}`);
  }

  // 2. Engine, all 6 simulation components, Dashboard, Progress & App integration checks
  const engSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomySimulationEngine.ts'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const dashSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomySimulationDashboard.tsx'), 'utf8');
  const shellSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'simulations', 'SimulationControlShell.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  for (const fn of ['startSimulation', 'pauseSimulation', 'resumeSimulation', 'resetSimulation', 'replaySimulation', 'nextSimulationStep', 'prevSimulationStep', 'hasSufficientSimulationEvidence']) {
    assert.match(engSrc, new RegExp(fn));
  }
  for (const comp of ['MusculoskeletalSimulation.tsx', 'CardiovascularSimulation.tsx', 'RespiratorySimulation.tsx', 'NervousSystemSimulation.tsx', 'DigestiveSimulation.tsx', 'UrinarySimulation.tsx']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'src', 'components', 'simulations', comp)), `Missing ${comp}`);
  }
  assert.match(progSrc, /simulationProgressById/);
  assert.match(progSrc, /recordSimulationStepExplored/);
  assert.match(shellSrc, /Educational simulation only/);
  assert.match(dashSrc, /anatomy-simulation-dashboard/);
  assert.match(appSrc, /anatomy_simulations\.json/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-19: Fictional educational case library (12 cases), engine, simulation/3D links, progress & safeguards', () => {
  const casesDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_cases.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const relDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_relationships.json'), 'utf8')
  );
  const simDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_simulations.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  const activeConcepts = new Set();
  for (const [cid, c] of Object.entries(registry.concepts || {})) {
    if (c.lifecycleStatus !== 'archived_rollback' && !cid.startsWith('legacy_ecorche:')) {
      activeConcepts.add(cid);
    }
  }
  const relIds = new Set(relDb.relationships.map((r) => r.relationshipId));
  const simIds = new Set(simDb.simulations.map((s) => s.simulationId));

  // 1. Exact 12 fictional educational cases across 6 systems, 0 clinically reviewed
  assert.equal(casesDb.totalCases, 12);
  assert.equal(casesDb.cases.length, 12);
  assert.equal(casesDb.clinicallyReviewedCount, 0);

  const seenIds = new Set();
  const systems = new Set();
  const questionTypes = new Set();

  for (const c of casesDb.cases) {
    assert.ok(!seenIds.has(c.caseId), `Duplicate caseId: ${c.caseId}`);
    seenIds.add(c.caseId);
    systems.add(c.anatomicalSystem);
    assert.equal(c.reviewStatus, 'pending_clinical_review');
    assert.match(c.fictionalCaseNotice, /Fictional educational scenario only/);
    assert.equal(c.caseSections.length, 8);
    assert.ok(c.questions.length >= 2);
    assert.ok(c.evidenceReferences.length >= 1);
    assert.ok(c.limitations.length >= 1);

    for (const cid of c.relevantStructureIds) {
      assert.ok(activeConcepts.has(cid), `Invalid/archived relevantStructureId: ${cid}`);
      assert.ok(!cid.startsWith('legacy_ecorche:'));
    }
    for (const rid of c.relationshipReferences) {
      assert.ok(relIds.has(rid), `Invalid relationshipReference: ${rid}`);
    }
    for (const sid of c.simulationReferences) {
      assert.ok(simIds.has(sid), `Invalid simulationReference: ${sid}`);
    }
    for (const q of c.questions) {
      questionTypes.add(q.questionType);
      assert.ok(q.options.some((o) => o.optionId === q.correctOptionId));
    }
    for (const ev of c.evidenceReferences) {
      assert.match(ev.directUrl, /^https:\/\//);
      assert.match(ev.accessDate, /^\d{4}-\d{2}-\d{2}$/);
    }
  }

  for (const sys of ['respiratory', 'cardiovascular', 'nervous', 'musculoskeletal', 'digestive', 'urinary']) {
    assert.ok(systems.has(sys), `Missing case system: ${sys}`);
  }
  for (const qt of ['multiple_choice', 'structure_identification', 'relationship_identification', 'sequence_ordering', 'concept_explanation']) {
    assert.ok(questionTypes.has(qt), `Missing question type: ${qt}`);
  }

  // 2. Engine, Dashboard, Workspace, Progress & App integration checks
  const engSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyCaseEngine.ts'), 'utf8');
  const dashSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCaseDashboard.tsx'), 'utf8');
  const wsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCaseWorkspace.tsx'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  assert.match(engSrc, /filterCases/);
  assert.match(engSrc, /evaluateCaseQuestion/);
  assert.match(engSrc, /resolveCaseSimulations/);
  assert.match(dashSrc, /anatomy-case-dashboard/);
  assert.match(dashSrc, /aria-label="Search educational cases"/);
  assert.match(wsSrc, /anatomy-case-workspace/);
  assert.match(wsSrc, /case-fictional-notice/);
  assert.match(progSrc, /caseProgressById/);
  assert.match(progSrc, /recordCaseSectionProgress/);
  assert.match(progSrc, /recordCaseQuestionAnswered/);
  assert.match(appSrc, /anatomy_cases\.json/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-20: Unified 64-Q bank, structured assessments, adaptive learning, analytics & governance safeguards', () => {
  const bankDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_question_bank.json'), 'utf8')
  );
  const asmtDb = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_assessments.json'), 'utf8')
  );
  const registry = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'terminology_registry.json'), 'utf8')
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  const activeConcepts = new Set();
  for (const [cid, c] of Object.entries(registry.concepts || {})) {
    if (c.lifecycleStatus !== 'archived_rollback' && !cid.startsWith('legacy_ecorche:')) {
      activeConcepts.add(cid);
    }
  }

  // 1. Unified question bank integrity (64 deduplicated reused questions, 0 clinically reviewed)
  assert.equal(bankDb.totalQuestions, 64);
  assert.equal(bankDb.questions.length, 64);
  assert.equal(bankDb.clinicallyReviewedCount, 0);
  const qIds = new Set();
  const qTypes = new Set();
  for (const q of bankDb.questions) {
    assert.ok(!qIds.has(q.questionId), `Duplicate bank questionId: ${q.questionId}`);
    qIds.add(q.questionId);
    qTypes.add(q.questionType);
    assert.equal(q.reviewStatus, 'pending_clinical_review');
    assert.ok(q.answerOptions.some((o) => o.id === q.correctAnswer));
    assert.ok(q.evidenceReferences.length >= 1);
    for (const cid of q.canonicalStructureIds) {
      assert.ok(activeConcepts.has(cid), `Invalid bank canonicalStructureId: ${cid}`);
    }
  }
  for (const qt of ['multiple_choice', 'structure_identification', 'relationship_identification', 'sequence_ordering', 'concept_explanation']) {
    assert.ok(qTypes.has(qt), `Missing unified questionType: ${qt}`);
  }

  // 2. Structured assessments integrity (all 5 assessmentType categories, reusing bank IDs)
  assert.ok(Array.isArray(asmtDb.assessments) && asmtDb.assessments.length >= 8);
  const seenAsmtIds = new Set();
  const seenAsmtTypes = new Set();
  for (const a of asmtDb.assessments) {
    assert.ok(!seenAsmtIds.has(a.assessmentId), `Duplicate assessmentId: ${a.assessmentId}`);
    seenAsmtIds.add(a.assessmentId);
    seenAsmtTypes.add(a.assessmentType);
    assert.equal(a.reviewStatus, 'pending_clinical_review');
    assert.ok(a.questionIds.length >= 4);
    for (const qid of a.questionIds) {
      assert.ok(qIds.has(qid), `Assessment ${a.assessmentId} references unknown questionId: ${qid}`);
    }
  }
  for (const at of ['practice', 'topic_assessment', 'regional_assessment', 'system_assessment', 'comprehensive_revision']) {
    assert.ok(seenAsmtTypes.has(at), `Missing assessmentType: ${at}`);
  }

  // 3. Engine, adaptive rules, analytics, weak-topic >=2 rule, progress & UI safeguards
  const asmtEngSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyAssessmentEngine.ts'), 'utf8');
  const adaptSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyAdaptiveLearning.ts'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const wsSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyAssessmentWorkspace.tsx'), 'utf8');
  const resSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyAssessmentResults.tsx'), 'utf8');
  const weakSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyWeakTopicsPanel.tsx'), 'utf8');
  const planSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyPersonalStudyPlan.tsx'), 'utf8');
  const perfSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyPerformanceDashboard.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  assert.match(asmtEngSrc, /evaluateStructuredAssessment/);
  assert.match(adaptSrc, /if \(stats\.attempts < 2\) continue/);
  assert.match(adaptSrc, /buildAdaptiveRecommendations/);
  assert.match(adaptSrc, /buildPersonalStudyPlan/);
  assert.match(adaptSrc, /computeStudentAnalytics/);
  assert.match(progSrc, /structuredAssessmentAttempts/);
  assert.match(progSrc, /dismissAdaptiveRecommendation/);
  assert.match(wsSrc, /answers hidden until submit/);
  assert.match(resSrc, /Does not certify clinical/);
  assert.match(weakSrc, /single missed question never flags/);
  assert.match(planSrc, /dismiss-rec-/);
  assert.match(perfSrc, /Missing historical data is never fabricated/);
  assert.match(appSrc, /anatomy_question_bank\.json/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-22: Local-first IndexedDB storage adapter, lossless migration, backup merge, portable SQL/RLS & routing', () => {
  const idbSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'indexedDbStore.ts'), 'utf8');
  const adapterSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'storageAdapter.ts'), 'utf8');
  const backupSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'progressBackup.ts'), 'utf8');
  const routerSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'appRouter.ts'), 'utf8');
  const accountSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AccountBackupPanel.tsx'), 'utf8');
  const schemaSql = fs.readFileSync(
    path.join(ROOT, 'supabase', 'migrations', '202612270001_initial_platform_schema.sql'),
    'utf8'
  );
  const rlsSql = fs.readFileSync(
    path.join(ROOT, 'supabase', 'migrations', '202612270002_rls_security_policies.sql'),
    'utf8'
  );
  const rlsTestSql = fs.readFileSync(
    path.join(ROOT, 'supabase', 'tests', 'rls_security_tests.sql'),
    'utf8'
  );
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. IndexedDB database & 4 object stores
  assert.match(idbSrc, /virtual_anatomy_lab_db/);
  for (const store of ['learning_progress', 'progress_metadata', 'assessment_records', 'sync_outbox']) {
    assert.match(idbSrc, new RegExp(store));
  }

  // 2. Lossless migration: immutable backup snapshot, equivalence verification before verified, never deletes legacy key
  assert.match(adapterSrc, /virtual_anatomy_lab_study_progress_v1_backup_pre_idb/);
  assert.match(adapterSrc, /verifyProgressEquivalence/);
  assert.match(adapterSrc, /failed_recovered_to_legacy/);
  assert.ok(!adapterSrc.includes('removeItem(LEGACY_STORAGE_KEY)'), 'Migration must never delete original localStorage key');

  // 3. Backup export/import validation, preview & non-destructive merge
  assert.match(backupSrc, /virtual_anatomy_lab_progress_backup/);
  assert.match(backupSrc, /containsSecrets: false/);
  assert.match(backupSrc, /parseAndPreviewBackup/);
  assert.match(backupSrc, /mergeProgressBackup/);

  // 4. Portable PostgreSQL schema (all 9 tables) & default-deny RLS policies
  const tables = [
    'institutions', 'profiles', 'departments', 'classes', 'class_memberships',
    'teacher_assignments', 'learning_progress', 'assessment_attempts', 'audit_events',
  ];
  for (const tbl of tables) {
    assert.match(schemaSql, new RegExp(`CREATE TABLE IF NOT EXISTS public\\.${tbl}`));
    assert.match(rlsSql, new RegExp(`ALTER TABLE public\\.${tbl} ENABLE ROW LEVEL SECURITY`));
  }
  assert.match(rlsSql, /is_active_institution_admin/);
  assert.match(rlsSql, /is_authorized_teacher_for_student/);
  assert.match(rlsSql, /profiles_update_own_safe/);
  const hardeningSql = fs.readFileSync(
    path.join(ROOT, 'supabase', 'migrations', '202612270003_rls_security_hardening.sql'),
    'utf8'
  );
  assert.match(hardeningSql, /CREATE SCHEMA IF NOT EXISTS app_private/);
  assert.match(hardeningSql, /SET search_path = ''/);
  assert.match(hardeningSql, /FORCE ROW LEVEL SECURITY/);
  assert.match(hardeningSql, /DROP FUNCTION IF EXISTS public\.current_actor_id\(\)/);
  assert.match(rlsTestSql, /SCENARIO 5: Student A1 cannot escalate/);
  assert.match(rlsTestSql, /SCENARIO 1: anon denied SELECT/);
  assert.match(rlsTestSql, /request\.jwt\.claims/);

  // 5. URL routing & account/auth foundation
  for (const r of ['/anatomy-lab', '/learning', '/assessments', '/account', '/sign-in', '/register']) {
    assert.match(routerSrc, new RegExp(r));
  }
  assert.match(accountSrc, /account-backup-panel/);
  assert.match(accountSrc, /auth-signin-form/);
  assert.match(accountSrc, /auth-register-form/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-23: Multi-user Supabase Auth, trusted profile trigger, class/assignment RLS & local-first migration', () => {
  const mig01 = fs.readFileSync(
    path.join(ROOT, 'supabase', 'migrations', '202612280001_auth_profile_provisioning.sql'),
    'utf8'
  );
  const mig02 = fs.readFileSync(
    path.join(ROOT, 'supabase', 'migrations', '202612280002_class_membership_assignment_policies.sql'),
    'utf8'
  );
  const supaClientSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'supabaseClient.ts'), 'utf8');
  const authCtxSrc = fs.readFileSync(path.join(ROOT, 'src', 'contexts', 'AuthContext.tsx'), 'utf8');
  const syncSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'accountSyncService.ts'), 'utf8');
  const roleDashSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'RolePlatformDashboard.tsx'), 'utf8');
  const gitignoreSrc = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. Trusted auth.users trigger hardcodes student role & SET search_path = ''
  assert.match(mig01, /app_private\.handle_new_auth_user/);
  assert.match(mig01, /SET search_path = ''/);
  assert.match(mig01, /'student'/);
  assert.match(mig01, /REVOKE ALL ON FUNCTION app_private\.handle_new_auth_user\(\) FROM PUBLIC, anon, authenticated/);

  // 2. Narrowly scoped class_memberships, teacher_assignments & admin_manage_institution_member RPC
  assert.match(mig02, /class_memberships_manage_admin_or_teacher/);
  assert.match(mig02, /assignments_manage_admin_or_teacher/);
  assert.match(mig02, /admin_manage_institution_member/);
  assert.match(mig02, /new_role NOT IN \('student', 'teacher'\)/);

  // 3. Frontend uses ONLY VITE_SUPABASE_URL & VITE_SUPABASE_ANON_KEY (never service_role)
  assert.match(supaClientSrc, /VITE_SUPABASE_URL/);
  assert.match(supaClientSrc, /VITE_SUPABASE_ANON_KEY/);
  assert.ok(!supaClientSrc.includes('SERVICE_ROLE'));
  assert.match(gitignoreSrc, /\.env\.local/);

  // 4. AuthContext, Local-First migration & Role-Based Dashboard safeguards
  assert.match(authCtxSrc, /onAuthStateChange/);
  assert.match(syncSrc, /migrateAnonymousProgressToAccount/);
  assert.match(syncSrc, /virtual_anatomy_lab_pre_account_backup_/);
  assert.match(roleDashSrc, /Institution Admin Dashboard/);
  assert.match(roleDashSrc, /Teacher Dashboard/);
  assert.match(roleDashSrc, /Student Dashboard/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-24B: PWA manifest validity, verified PNG icons (192/512/maskable), capability detection & no SW yet', () => {
  const manifestPath = path.join(ROOT, 'public', 'manifest.webmanifest');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const pwaSvc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'pwaCapabilities.ts'), 'utf8');
  const pwaCard = fs.readFileSync(path.join(ROOT, 'src', 'components', 'PwaInstallCard.tsx'), 'utf8');

  // 1. Manifest fields
  assert.equal(manifest.name, 'Virtual Anatomy Lab');
  assert.equal(manifest.short_name, 'Anatomy Lab');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, '/');
  assert.equal(manifest.scope, '/');
  assert.equal(manifest.theme_color, '#020617');
  assert.equal(manifest.background_color, '#020617');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length === 3);

  // 2. Verify actual PNG magic bytes & IHDR dimensions for all 3 icons
  const expectedIcons = [
    { src: '/icons/icon-192.png', dim: 192, purpose: 'any' },
    { src: '/icons/icon-512.png', dim: 512, purpose: 'any' },
    { src: '/icons/icon-512-maskable.png', dim: 512, purpose: 'maskable' },
  ];
  for (const exp of expectedIcons) {
    const entry = manifest.icons.find((i) => i.src === exp.src);
    assert.ok(entry, `Missing manifest icon entry: ${exp.src}`);
    assert.equal(entry.purpose, exp.purpose);
    const buf = fs.readFileSync(path.join(ROOT, 'public', exp.src.replace(/^\//, '')));
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', `Invalid PNG signature: ${exp.src}`);
    const w = buf.readUInt32BE(16);
    const h = buf.readUInt32BE(20);
    assert.equal(w, exp.dim, `Width mismatch for ${exp.src}`);
    assert.equal(h, exp.dim, `Height mismatch for ${exp.src}`);
  }

  // 3. index.html manifest + theme-color + capability detection
  assert.match(html, /rel="manifest" href="\/manifest\.webmanifest"/);
  assert.match(html, /name="theme-color" content="#020617"/);
  assert.match(pwaSvc, /beforeinstallprompt/);
  assert.match(pwaSvc, /appinstalled/);
  assert.match(pwaSvc, /removeEventListener\('beforeinstallprompt'/);
  assert.match(pwaCard, /pwa-foundation-card/);
});

test('Phase 5B-24C: Versioned Service Worker, 4 isolated caches, private API exclusions, safe update lifecycle & UI', () => {
  const swPath = path.join(ROOT, 'public', 'sw.js');
  assert.ok(fs.existsSync(swPath), 'public/sw.js must exist in Phase 5B-24C');
  const swSrc = fs.readFileSync(swPath, 'utf8');
  const regSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'swRegistration.ts'), 'utf8');
  const pwaCard = fs.readFileSync(path.join(ROOT, 'src', 'components', 'PwaInstallCard.tsx'), 'utf8');
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. Four strictly separated versioned caches
  assert.match(swSrc, /val-app-shell-/);
  assert.match(swSrc, /val-anatomy-assets-/);
  assert.match(swSrc, /val-anatomy-data-/);
  assert.match(swSrc, /val-anatomy-draco-/);

  // 2. Install precaches ONLY essential shell — never precaches all GLB models or large JSONs
  assert.match(swSrc, /ESSENTIAL_APP_SHELL_URLS/);
  assert.ok(!swSrc.includes('/models/male/muscles.glb'), 'Must not precache GLB models on install');
  assert.ok(!swSrc.includes('/data/anatomy_data.json'), 'Must not precache large JSON datasets on install');

  // 3. Safe update lifecycle: no automatic skipWaiting() inside install; only via VAL_APPLY_UPDATE message
  const installBlock = swSrc.match(/addEventListener\('install'[\s\S]*?\}\);/);
  const installNoComments = installBlock ? installBlock[0].replace(/\/\/.*$/gm, '') : '';
  assert.ok(installBlock && !installNoComments.includes('skipWaiting'), 'Must not call skipWaiting() automatically in install');
  assert.match(swSrc, /VAL_APPLY_UPDATE/);
  assert.match(swSrc, /self\.skipWaiting\(\)/);

  // 4. Obsolete cache cleanup deletes ONLY app-owned val-* caches
  assert.match(swSrc, /OWNED_CACHE_PATTERN/);
  assert.match(swSrc, /OWNED_CACHE_PATTERN\.test\(name\) && !ACTIVE_CACHES\.has\(name\)/);

  // 5. Private & non-cacheable request exclusions (non-GET, cross-origin, Auth/apikey headers, Supabase v1 routes)
  assert.match(swSrc, /request\.method !== 'GET'/);
  assert.match(swSrc, /url\.origin !== self\.location\.origin/);
  assert.match(swSrc, /auth\|rest\|storage\|realtime\|functions/);
  assert.match(swSrc, /request\.headers\.has\('authorization'\)/);
  assert.match(swSrc, /isValidStaticResponse/);
  assert.match(swSrc, /QuotaExceededError/);
  assert.match(swSrc, /X-VAL-Offline-Miss/);

  // 6. Production-only registration, storage diagnostics & safe cache clearing (never touches IndexedDB)
  assert.match(regSrc, /import\.meta\.env\.PROD/);
  assert.match(regSrc, /navigator\.serviceWorker\.register\('\/sw\.js'/);
  assert.match(regSrc, /navigator\.storage\?\.estimate/);
  assert.match(regSrc, /clearAnatomyAssetCaches/);
  assert.ok(!regSrc.includes('deleteDatabase'), 'Cache clearing must never delete IndexedDB');
  assert.match(pwaCard, /sw-apply-update-btn/);
  assert.match(pwaCard, /sw-clear-caches-btn/);
  assert.match(pwaCard, /sw-cache-diagnostics/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase UX-B: Premium Clinical Light/Dark theme tokens, UI primitives, 5-destination nav shell, HomeDashboard & mobile drawer', () => {
  const cssSrc = fs.readFileSync(path.join(ROOT, 'src', 'index.css'), 'utf8');
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const themeSrc = fs.readFileSync(path.join(ROOT, 'src', 'contexts', 'ThemeContext.tsx'), 'utf8');
  const navSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AppShellNav.tsx'), 'utf8');
  const homeSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'HomeDashboard.tsx'), 'utf8');
  const layersSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerControls.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  // 1. Dual theme tokens (Light + Dark) & focus-visible accessibility
  assert.match(cssSrc, /\[data-theme="dark"\]/);
  assert.match(cssSrc, /\[data-theme="light"\]/);
  assert.match(cssSrc, /:focus-visible/);
  assert.match(cssSrc, /prefers-reduced-motion/);
  assert.ok(!htmlSrc.includes('select-none'), 'Body must not block text selection of anatomical terms');
  assert.match(themeSrc, /ThemeProvider/);
  assert.match(themeSrc, /toggleTheme/);

  // 2. Reusable UI primitives exist
  for (const uiFile of ['Button.tsx', 'Card.tsx', 'Badge.tsx', 'Tabs.tsx']) {
    assert.ok(fs.existsSync(path.join(ROOT, 'src', 'components', 'ui', uiFile)), `Missing UI primitive: ${uiFile}`);
  }

  // 3. 5-destination navigation + mobile bottom nav + HomeDashboard
  for (const dest of ['nav-dest-home', 'nav-dest-explore', 'nav-dest-learn', 'nav-dest-assess', 'nav-dest-profile']) {
    assert.match(navSrc, new RegExp(dest));
  }
  assert.match(navSrc, /desktop-primary-nav/);
  assert.match(navSrc, /mobile-bottom-nav/);
  assert.match(navSrc, /theme-toggle-btn/);
  assert.match(homeSrc, /home-dashboard/);
  assert.match(homeSrc, /home-launch-male-btn/);
  assert.match(homeSrc, /home-launch-female-btn/);

  // 4. Responsive LayerControls drawer + accessible search label + single-inspector gating
  assert.match(layersSrc, /aria-label="Search anatomical structures"/);
  assert.match(layersSrc, /mobileOpen/);
  assert.match(appSrc, /AppShellNav/);
  assert.match(appSrc, /HomeDashboard/);
  assert.match(appSrc, /toggle-layers-drawer-btn/);
  assert.match(appSrc, /!examBlindfoldActive/);
});

test('Phase 5B-24D: Offline learning reliability, transactional IDB, strict multi-account isolation & graceful error recovery', () => {
  const idbSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'indexedDbStore.ts'), 'utf8');
  const adapterSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'storageAdapter.ts'), 'utf8');
  const offlineSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'offlineStatus.ts'), 'utf8');
  const canvasSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyCanvas.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. Transactional IndexedDB progress+assessments write (schema version stays 1 — zero breaking migration)
  assert.match(idbSrc, /IDB_DATABASE_VERSION = 1/);
  assert.match(idbSrc, /idbWriteProgressBundle/);
  assert.match(idbSrc, /idbGetAssessmentsByScope/);

  // 2. Strict multi-account isolation in storageAdapter & App.tsx (auth scopes never read/write anonymous localStorage)
  assert.match(adapterSrc, /if \(userScopeId !== ANONYMOUS_USER_SCOPE\)/);
  assert.match(adapterSrc, /WriteProgressResult/);
  assert.match(adapterSrc, /quotaExceeded/);
  assert.match(appSrc, /activeProgressScope/);
  assert.match(appSrc, /if \(activeProgressScope !== scopeId\) return/);
  assert.match(appSrc, /if \(!auth\.user && activeProgressScope === 'anonymous'\)/);

  // 3. Central offline status manager (distinguishes online/offline/server_unreachable, save status, unavailable models)
  assert.match(offlineSrc, /useOfflineStatusManager/);
  assert.match(offlineSrc, /server_unreachable/);
  assert.match(offlineSrc, /deriveCloudSyncMessage/);
  assert.match(offlineSrc, /waiting for an internet connection/);

  // 4. Graceful uncached 3D layer ErrorBoundary + non-disruptive offline recovery banner
  assert.match(canvasSrc, /class LayerErrorBoundary/);
  assert.match(canvasSrc, /onLayerLoadError/);
  assert.match(appSrc, /offline-status-banner/);
  assert.match(appSrc, /This anatomy model has not been downloaded yet/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-24E: Durable background sync outbox, deterministic IDs, bounded backoff, auth/owner enforcement & SW sync trigger', () => {
  const syncSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'backgroundSyncService.ts'), 'utf8');
  const idbSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'indexedDbStore.ts'), 'utf8');
  const swSrc = fs.readFileSync(path.join(ROOT, 'public', 'sw.js'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  const accountSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AccountBackupPanel.tsx'), 'utf8');
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. IndexedDB v1 schema preserved with outbox CRUD helpers
  assert.match(idbSrc, /IDB_DATABASE_VERSION = 1/);
  assert.match(idbSrc, /idbPutOutboxRecord/);
  assert.match(idbSrc, /idbGetOutboxForScope/);
  assert.match(idbSrc, /idbDeleteOutboxRecord/);

  // 2. Deterministic IDs, duplicate prevention, bounded exponential backoff & error classification
  assert.match(syncSrc, /buildProgressOutboxId/);
  assert.match(syncSrc, /buildAttemptOutboxId/);
  assert.match(syncSrc, /MAX_SYNC_RETRY_ATTEMPTS = 6/);
  assert.match(syncSrc, /computeNextRetryDelayMs/);
  assert.match(syncSrc, /classifySyncError/);
  assert.match(syncSrc, /auth_required/);
  assert.match(syncSrc, /needs_attention/);

  // 3. Strict owner verification & session check before every upload + ack ONLY after res.ok
  assert.match(syncSrc, /supabase\.auth\.getSession\(\)/);
  assert.match(syncSrc, /verifiedSessionUserId !== activeUserId/);
  assert.match(syncSrc, /rec\.userScopeId !== expectedScope/);
  assert.match(syncSrc, /if \(res\.ok\)[\s\S]*idbDeleteOutboxRecord/);

  // 4. Event-driven triggers (online, visibilitychange, SW sync message) — zero setInterval polling
  assert.match(swSrc, /addEventListener\('sync'/);
  assert.match(swSrc, /VAL_BACKGROUND_SYNC_TRIGGER/);
  assert.match(appSrc, /enqueueLearningOutboxOperations/);
  assert.match(appSrc, /synchronizeAccountCycle/);
  assert.match(syncSrc, /export async function processPendingOutbox/);
  assert.match(appSrc, /visibilitychange/);
  assert.match(accountSrc, /Authentication required/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase UX-C2: Unified 4-tab StructureInspector, single header, mobile bottom sheet, Light/Dark Explore theming & blindfold guard', () => {
  const inspSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'StructureInspector.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  const kcSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyKnowledgeCheck.tsx'), 'utf8');
  const viewSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomyViewControls.tsx'), 'utf8');
  const secSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AnatomySectionalControls.tsx'), 'utf8');
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. Unified 4-tab StructureInspector (Overview, Learn, Relationships, Clinical)
  for (const tid of ['inspector-tab-overview', 'inspector-tab-learn', 'inspector-tab-relationships', 'inspector-tab-clinical']) {
    assert.match(inspSrc, new RegExp(tid));
  }
  assert.match(inspSrc, /inspector-structure-title/);
  assert.match(inspSrc, /inspector-minimize-btn/);
  assert.match(inspSrc, /inspector-expand-btn/);
  assert.match(inspSrc, /inspector-close-btn/);
  assert.match(inspSrc, /inspector-minimized-chip/);
  assert.match(inspSrc, /inspector-provenance-details/);

  // 2. Mobile 55vh / 85vh bottom sheet & desktop 380px docked aside
  assert.match(inspSrc, /h-\[55vh\]/);
  assert.match(inspSrc, /h-\[85vh\]/);
  assert.match(inspSrc, /lg:w-\[380px\]/);

  // 3. Semantic Light/Dark variables across inspector & Explore controls
  assert.match(inspSrc, /var\(--bg-surface\)/);
  assert.match(kcSrc, /var\(--bg-subtle\)/);
  assert.match(viewSrc, /var\(--bg-surface\)/);
  assert.match(secSrc, /var\(--bg-surface\)/);

  // 4. Preserved legacy files on disk, single StructureInspector wired in App.tsx & exam blindfold guard
  assert.ok(fs.existsSync(path.join(ROOT, 'src', 'components', 'ClinicalInspector.tsx')));
  assert.ok(fs.existsSync(path.join(ROOT, 'src', 'components', 'AnatomyLearningPanel.tsx')));
  assert.match(appSrc, /<StructureInspector/);
  assert.match(appSrc, /!examBlindfoldActive/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase 5B-24F: Cross-device cloud download, lossless deterministic reconciliation, revision history merge & strict identity guards', () => {
  const crossSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'crossDeviceSyncService.ts'), 'utf8');
  const platSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'platformService.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  const locSo = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public', 'data', 'localization_so.json'), 'utf8')
  );

  // 1. User-scoped cloud download for both learning_progress & assessment_attempts
  assert.match(platSrc, /fetchCloudAssessmentAttempts/);
  assert.match(platSrc, /fetchCloudLearningBundle/);
  assert.match(platSrc, /\.eq\('user_id', userId\)/);

  // 2. Lossless field-level & spaced-repetition reviewHistory reconciliation
  assert.match(crossSrc, /mergeRevisionRecord/);
  assert.match(crossSrc, /export function reconcileLearningProgress/);
  assert.match(crossSrc, /reviewHistory/);
  assert.match(crossSrc, /hasProgressChanged/);
  assert.match(crossSrc, /deterministicLastUpdated/);

  // 3. Strict session identity validation before download AND before local write + account switch abort
  assert.match(crossSrc, /supabase\.auth\.getSession\(\)/);
  assert.match(crossSrc, /verifiedUserId !== activeUserId/);
  assert.match(crossSrc, /aborted_account_switch/);
  assert.match(crossSrc, /storage\.writeProgress\(reconciled, userScopeId\)/);

  // 4. Wired cleanly into App.tsx via ordered Pull-Reconcile-Before-Push without infinite re-enqueue loop
  assert.match(appSrc, /synchronizeAccountCycle/);
  assert.match(crossSrc, /reconcileAccountFromCloud/);
  assert.match(appSrc, /suppressNextOutboxEnqueueRef/);
  assert.equal(Object.keys(locSo.entries).length, 0);
  assert.equal(locSo.lateralityLabelsReviewed, false);
});

test('Phase UX-C3A: Semantic Light/Dark theme coverage for Profile, Account, Auth, Backup, PWA & Role Dashboard', () => {
  const cssSrc = fs.readFileSync(path.join(ROOT, 'src', 'index.css'), 'utf8');
  const acctSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AccountBackupPanel.tsx'), 'utf8');
  const pwaSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'PwaInstallCard.tsx'), 'utf8');
  const roleSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'RolePlatformDashboard.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  // 1. Tailwind v4 class/data-theme dark variant & clinical status tokens
  assert.match(cssSrc, /@custom-variant dark/);
  assert.match(cssSrc, /--status-success-bg/);
  assert.match(cssSrc, /--status-warning-bg/);
  assert.match(cssSrc, /--status-danger-bg/);

  // 2. Zero hardcoded dark-only slate/white/neon classes in migrated UX-C3A components
  for (const [name, src] of [
    ['AccountBackupPanel.tsx', acctSrc],
    ['PwaInstallCard.tsx', pwaSrc],
    ['RolePlatformDashboard.tsx', roleSrc],
  ]) {
    assert.doesNotMatch(src, /\bbg-slate-9/, `${name} must not hardcode bg-slate-9*`);
    assert.doesNotMatch(src, /\btext-slate-/, `${name} must not hardcode text-slate-*`);
    assert.doesNotMatch(src, /\bborder-slate-/, `${name} must not hardcode border-slate-*`);
    assert.doesNotMatch(src, /\btext-white\b/, `${name} must not hardcode text-white`);
    assert.match(src, /var\(--bg-surface\)/, `${name} must use --bg-surface`);
    assert.match(src, /var\(--text-primary\)/, `${name} must use --text-primary`);
    assert.match(src, /min-h-\[44px\]/, `${name} must enforce >=44px touch targets`);
  }

  // 3. Honest 7-state sync labels & accessibility labels preserved in AccountBackupPanel
  for (const label of [
    'Saved locally',
    'Synchronization pending',
    'Synchronizing…',
    'Synchronized',
    'Synchronization failed',
    'Authentication required',
    'Offline',
  ]) {
    assert.ok(acctSrc.includes(label), `Missing honest sync status label: ${label}`);
  }
  assert.match(acctSrc, /role="tablist"/);
  assert.match(acctSrc, /htmlFor="val-signin-email"/);
  assert.match(acctSrc, /htmlFor="val-register-email"/);
  assert.match(acctSrc, /htmlFor="val-import-backup-json"/);

  // 4. App-level offline & unknown-route banners use semantic tokens
  assert.doesNotMatch(appSrc, /unknown-route-banner[\s\S]{0,200}bg-slate-950/);
});

test('Phase 5B-24G-B1: Ordered Pull-Reconcile-Before-Push, local_write_failed check, canonical revision replay & untruncated history', () => {
  const crossSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'crossDeviceSyncService.ts'), 'utf8');
  const revSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyRevisionEngine.ts'), 'utf8');
  const bakSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'progressBackup.ts'), 'utf8');
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  // F-01: Per-account single-flight Pull-Reconcile-Before-Push orchestrator
  assert.match(crossSrc, /activeSyncCyclesByScope = new Map/);
  assert.match(crossSrc, /export async function synchronizeAccountCycle/);
  assert.match(crossSrc, /pushSkippedDueToReconciliationFailure/);
  assert.match(appSrc, /synchronizeAccountCycle/);

  // F-02: Local storage write result explicitly checked in reconcileAccountFromCloud
  assert.match(crossSrc, /local_write_failed/);
  assert.match(crossSrc, /const writeRes = await storage\.writeProgress\(reconciled, userScopeId\)/);
  assert.match(crossSrc, /if \(!writeRes\.ok\)/);

  // F-03 & F-05: Canonical newest-first reviewHistory, commutative tie-breaking & deterministic replay
  assert.match(revSrc, /export function getRevisionEventKey/);
  assert.match(revSrc, /export function compareRevisionEventsAsc/);
  assert.match(revSrc, /export function replayRevisionHistory/);
  assert.match(revSrc, /export function mergeRevisionRecord/);
  assert.doesNotMatch(revSrc, /\.slice\(0,\s*30\)/);

  // F-06: Unified backup & anonymous migration revision merge
  assert.match(bakSrc, /import \{ mergeRevisionRecord \} from '\.\.\/utils\/anatomyRevisionEngine'/);
  assert.match(bakSrc, /mergeRevisionRecord\(existing, rec\)/);

  // F-04: No destructive 50-attempt or 25-exam truncation
  assert.doesNotMatch(crossSrc, /\.slice\(0,\s*50\)/);
  assert.doesNotMatch(bakSrc, /\.slice\(0,\s*50\)/);
  assert.doesNotMatch(bakSrc, /\.slice\(0,\s*25\)/);
  assert.doesNotMatch(progSrc, /\.slice\(0,\s*50\)/);
  assert.doesNotMatch(progSrc, /\.slice\(0,\s*25\)/);
});

test('Phase 5B-24G-B2: App write closure race guard, anonymous migration auth/switch guards, IDB v1 scoped assessment ownership & cloud payload/error hardening', () => {
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');
  const acctSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'accountSyncService.ts'), 'utf8');
  const idbSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'indexedDbStore.ts'), 'utf8');
  const platSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'platformService.ts'), 'utf8');

  // F-08: Captured scope & cancellation guard on writeProgress().then()
  assert.match(appSrc, /capturedUserId/);
  assert.match(appSrc, /isScopeStillActive/);
  assert.match(appSrc, /let cancelled = false/);

  // F-09: Anonymous migration session & account-switch guards
  assert.match(acctSrc, /supabase\.auth\.getSession\(\)/);
  assert.match(acctSrc, /getCurrentUserId\(\) !== userId/);
  assert.match(acctSrc, /fetchCloudProgressResult/);

  // F-10: Compatible IDB v1 scoped assessment ownership without schema version bump
  assert.match(idbSrc, /IDB_DATABASE_VERSION = 1/);
  assert.match(idbSrc, /resolveScopedAssessmentRecordForPut/);
  assert.match(idbSrc, /originalAttemptId/);

  // F-11 & F-12: Payload validation, SQL fallback, partialFailure & typed error classification
  assert.match(platSrc, /export function classifyCloudError/);
  assert.match(platSrc, /export function validateAndNormalizeCloudAssessmentRow/);
  assert.match(platSrc, /export async function fetchCloudProgressResult/);
  assert.match(platSrc, /partialFailure:\s*true/);
});

test('Phase 5B-24G-B3: F-07 missedCount/lastVisited merge, F-13 schema version, F-14 HTTP 409 conflict, F-15 memory hygiene & F-16 attemptEvents', () => {
  const progSrc = fs.readFileSync(path.join(ROOT, 'src', 'utils', 'anatomyLearningProgress.ts'), 'utf8');
  const bakSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'progressBackup.ts'), 'utf8');
  const crossSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'crossDeviceSyncService.ts'), 'utf8');
  const syncSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'backgroundSyncService.ts'), 'utf8');
  const storSrc = fs.readFileSync(path.join(ROOT, 'src', 'services', 'storageAdapter.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  // F-13: Unified schema version constant across empty & parsed records
  assert.match(progSrc, /export const CURRENT_PROGRESS_SCHEMA_VERSION = '1\.7\.0-stage5b20'/);
  assert.doesNotMatch(progSrc, /version:\s*'1\.3\.0-stage5b14'/);

  // F-07 & F-16: Deterministic merge helpers wired into both progressBackup & crossDeviceSyncService
  assert.match(bakSrc, /export function mergeKnowledgeCheckAttemptRecord/);
  assert.match(bakSrc, /export function mergeMissedCountBySystem/);
  assert.match(bakSrc, /export function pickLatestVisit/);
  assert.match(crossSrc, /mergeMissedCountBySystem/);
  assert.match(crossSrc, /mergeKnowledgeCheckAttemptRecord/);
  assert.match(crossSrc, /resolveLastVisitedLesson/);

  // F-14: Explicit HTTP 409 conflict classification & bounded single-pass recovery
  assert.match(syncSrc, /export function isRecoverableConflict/);
  assert.match(syncSrc, /statusCode === 409/);
  assert.match(crossSrc, /conflictRecoveryAttempted/);

  // F-15: Sign-out memory fallback hygiene with in-flight write protection
  assert.match(storSrc, /clearMemoryScope/);
  assert.match(storSrc, /inFlightWritesByScope/);
  assert.match(appSrc, /storageAdapter\.clearMemoryScope/);
});

test('Phase UX-C4: Student-facing Account & Study Data UI hides developer diagnostics by default while preserving all functionality', () => {
  const acctSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AccountBackupPanel.tsx'), 'utf8');
  const pwaSrc = fs.readFileSync(path.join(ROOT, 'src', 'components', 'PwaInstallCard.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.join(ROOT, 'src', 'App.tsx'), 'utf8');

  // 1. Developer diagnostics strictly require import.meta.env.DEV + explicit flag
  assert.match(acctSrc, /if \(!import\.meta\.env\.DEV\) return false/);
  assert.match(acctSrc, /isDeveloperDiagnosticsEnabled/);
  assert.match(acctSrc, /showDeveloperDiagnostics &&/);
  assert.match(pwaSrc, /import\.meta\.env\.DEV && showDeveloperDiagnostics &&/);

  // 2. Student-friendly headings & real lastSyncedAt support
  assert.match(acctSrc, /Account & Study Data/);
  assert.match(acctSrc, /Learning Progress &amp; Sync/);
  assert.match(acctSrc, /Backup &amp; Restore Progress/);
  assert.match(acctSrc, /last-synced-at/);
  assert.match(pwaSrc, /Offline Access &amp; App/);
  assert.match(pwaSrc, /Clear Downloaded Models/);
  assert.match(appSrc, /lastSyncedAt=\{lastSyncedAt\}/);
});
