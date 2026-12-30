import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ROOT = process.cwd();

async function loadRouter() {
  const outFile = path.join(os.tmpdir(), `val-router-${process.pid}.mjs`);
  await build({
    entryPoints: [path.join(ROOT, 'src', 'utils', 'appRouter.ts')],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'neutral',
  });
  return import(`${pathToFileURL(outFile).href}?t=${Date.now()}`);
}

const router = await loadRouter();

test('PR-09B: Public landing and workspace routes resolve accurately without breaking deep links', () => {
  assert.equal(router.resolveRouteFromPath('/'), 'landing');
  assert.equal(router.resolveRouteFromPath('/app'), 'home');
  assert.equal(router.resolveRouteFromPath('/app/'), 'home');
  assert.equal(router.resolveRouteFromPath('/anatomy-lab'), 'anatomy_lab');
  assert.equal(router.resolveRouteFromPath('/learning'), 'learning');
  assert.equal(router.resolveRouteFromPath('/assessments'), 'assessments');
  assert.equal(router.resolveRouteFromPath('/account'), 'account');
  assert.equal(router.resolveRouteFromPath('/sign-in'), 'sign_in');
  assert.equal(router.resolveRouteFromPath('/register'), 'register');
  assert.equal(router.resolveRouteFromPath('/nonexistent-route'), 'not_found');

  assert.equal(router.APP_ROUTE_PATHS.landing, '/');
  assert.equal(router.APP_ROUTE_PATHS.home, '/app');
  assert.equal(router.isWorkspaceRoute('landing'), false);
  assert.equal(router.isWorkspaceRoute('not_found'), false);
  assert.equal(router.isWorkspaceRoute('home'), true);
  assert.equal(router.isWorkspaceRoute('anatomy_lab'), true);
  assert.equal(router.isWorkspaceRoute('account'), true);
});

test('PR-09B: RootApp lazy-loads WorkspaceApp and main.tsx keeps ThemeProvider & AuthProvider at root', () => {
  const mainSrc = fs.readFileSync(path.join(ROOT, 'src', 'main.tsx'), 'utf8');
  const rootSrc = fs.readFileSync(path.join(ROOT, 'src', 'RootApp.tsx'), 'utf8');

  assert.ok(mainSrc.includes('RootApp'));
  assert.ok(!/import\s+App\s+from\s+['"]\.\/App['"]/.test(mainSrc), 'main.tsx must not statically import App');
  assert.ok(mainSrc.includes('<ThemeProvider>'));
  assert.ok(mainSrc.includes('<AuthProvider>'));

  assert.ok(rootSrc.includes("React.lazy(() => import('./App'))"));
  assert.ok(!/import\s+App\s+from\s+['"]\.\/App['"]/.test(rootSrc), 'RootApp must not statically import App');
  assert.ok(rootSrc.includes('auth.isPasswordRecovery'));
  assert.ok(rootSrc.includes('auth.callbackError'));
});

test('PR-09B: All 10 landing components exist and never import Three.js, R3F, Drei, BVH, or App', () => {
  const expectedFiles = [
    'LandingPage.tsx',
    'LandingNavbar.tsx',
    'LandingHero.tsx',
    'AnatomyShowcase.tsx',
    'LearningFeatures.tsx',
    'LearningSystems.tsx',
    'HowItWorks.tsx',
    'TrustAndMission.tsx',
    'LandingCTA.tsx',
    'LandingFooter.tsx',
  ];

  const forbidden = /\bfrom\s+['"](three|@react-three\/fiber|@react-three\/drei|three-mesh-bvh|.*AnatomyCanvas|.*\/App)['"]/;
  for (const file of expectedFiles) {
    const full = path.join(ROOT, 'src', 'components', 'landing', file);
    assert.ok(fs.existsSync(full), `Missing landing component: ${file}`);
    const src = fs.readFileSync(full, 'utf8');
    assert.ok(!forbidden.test(src), `Forbidden 3D/workspace import detected in ${file}`);
  }

  const footerSrc = fs.readFileSync(
    path.join(ROOT, 'src', 'components', 'landing', 'LandingFooter.tsx'),
    'utf8'
  );
  assert.ok(footerSrc.includes('Z-Anatomy'));
  assert.ok(footerSrc.includes('CC BY-SA 4.0'));
});

test('PR-09B: index.html includes Somali Anatomy title, canonical URL, and Open Graph metadata', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /<title>Somali Anatomy/i);
  assert.match(html, /rel="canonical"\s+href="https:\/\/somanatomy\.online\/"/i);
  assert.match(html, /property="og:title"/i);
  assert.match(html, /property="og:description"/i);
  assert.match(html, /property="og:url"\s+content="https:\/\/somanatomy\.online\/"/i);
  assert.match(html, /property="og:image"/i);
});
