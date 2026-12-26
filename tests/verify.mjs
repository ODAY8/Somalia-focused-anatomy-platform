import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
const LAYERS = ['skin', 'skeleton', 'muscles', 'organs', 'nerves', 'vessels'];

test('Male 3D models exist and are non-empty', () => {
  for (const layer of LAYERS) {
    const p = path.join(ROOT, 'public', 'models', 'male', `${layer}.glb`);
    assert.ok(fs.existsSync(p), `Missing male model: ${layer}.glb`);
    const stat = fs.statSync(p);
    assert.ok(stat.size > 10_000, `Male model ${layer}.glb unexpectedly small (${stat.size} bytes)`);
  }
  const diff = execSync(
    'git diff HEAD -- public/models/male/skeleton.glb public/models/male/muscles.glb public/models/male/organs.glb public/models/male/nerves.glb public/models/male/vessels.glb',
    { encoding: 'utf8' }
  ).trim();
  assert.equal(diff, '', 'Internal Z-Anatomy male models must remain unchanged');
});

test('Female 3D model files are preserved on disk', () => {
  for (const layer of LAYERS) {
    const p = path.join(ROOT, 'public', 'models', 'female', `${layer}.glb`);
    assert.ok(fs.existsSync(p), `Missing preserved female model: ${layer}.glb`);
    assert.ok(fs.statSync(p).size > 10_000, `Female model ${layer}.glb unexpectedly small`);
  }
});

test('Local Draco decoder files are present', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'public', 'draco', 'draco_decoder.wasm')));
  assert.ok(fs.existsSync(path.join(ROOT, 'public', 'draco', 'draco_wasm_wrapper.js')));
});

test('anatomy_data.json is valid and covers all 6 anatomical systems', () => {
  const raw = fs.readFileSync(path.join(ROOT, 'public', 'data', 'anatomy_data.json'), 'utf8');
  const db = JSON.parse(raw);
  assert.ok(db.bounds && Array.isArray(db.bounds.center), 'Missing bounds.center');
  const entries = Object.values(db.structures);
  assert.ok(entries.length > 2500, `Expected >2500 structures, got ${entries.length}`);
  const systems = new Set(entries.map((s) => s.system));
  for (const layer of LAYERS) {
    assert.ok(systems.has(layer), `Missing system '${layer}' in anatomy_data.json`);
  }
});

test('UI hides Female behind Coming soon, marks unchecked text Not yet reviewed, and credits Z-Anatomy on About page', () => {
  const controls = fs.readFileSync(path.join(ROOT, 'src', 'components', 'LayerControls.tsx'), 'utf8');
  assert.match(controls, /Coming soon/i);
  assert.match(controls, /disabled/);

  const inspector = fs.readFileSync(path.join(ROOT, 'src', 'components', 'ClinicalInspector.tsx'), 'utf8');
  assert.match(inspector, /Not yet reviewed/);
  assert.match(inspector, /if \(!selectedId\) return null;/);

  const about = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AboutPage.tsx'), 'utf8');
  assert.match(about, /Z-Anatomy/);
  assert.match(about, /CC BY-SA 4\.0/);
  assert.match(about, /BodyParts3D/);
  assert.match(about, /Terminologia Anatomica/);
});
