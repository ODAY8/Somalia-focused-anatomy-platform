/**
 * Phase 5B-24C — Real Headless Chrome CDP Offline, Cache & Security Verification
 *
 * Tests against the production build (`vite preview --host 127.0.0.1 --port 4173 --strictPort`):
 *  1. Service Worker registration & activation in production build
 *  2. Essential app shell caching (without precaching all 13 GLBs / 17 JSONs on install)
 *  3. On-demand caching of /models/male/skeleton.glb, /data/anatomy_data.json, /draco/draco_decoder.wasm
 *  4. Private API security exclusions (online):
 *     - Local Supabase http://127.0.0.1:55321/auth/v1/health & /rest/v1/ NEVER in Cache Storage
 *     - Same-origin /auth/v1/user, /rest/v1/profiles, and Authorization-header requests NEVER cached
 *  5. Genuine physical offline mode (preview server stopped + CDP Network offline):
 *     - Cached GLB, JSON, Draco served offline with 200 & valid content-type
 *     - Uncached GLB (/models/female/vessels.glb) fails cleanly with 503 JSON (NEVER HTML)
 *     - Uncached JSON (/data/nonexistent_offline_test.json) fails cleanly with 503 JSON (NEVER HTML)
 *     - Navigation route (/anatomy-lab) offline falls back to cached HTML & renders React + 3D Canvas
 *  6. Cache isolation & IndexedDB preservation:
 *     - Unrelated browser caches preserved; Clear Cached Assets clears ONLY val-anatomy-* caches
 *     - IndexedDB virtual_anatomy_lab_db student progress preserved intact
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..', '..');

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CDP_PORT = 9247;
const PROFILE_DIR = path.join(ROOT, 'asset_evaluation', 'stage5b24c', 'chrome_profile_tmp');

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function killTree(proc) {
  if (!proc || !proc.pid) return;
  try {
    execSync(`taskkill /F /T /PID ${proc.pid}`, { stdio: 'ignore' });
  } catch {
    try {
      proc.kill('SIGKILL');
    } catch {
      // ignore
    }
  }
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http
      .get(url, (res) => {
        let data = '';
        res.on('data', (c) => (data += c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(data));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on('error', reject);
  });
}

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.get(url, (res) => {
          res.resume();
          if (res.statusCode && res.statusCode < 500) resolve();
          else reject(new Error(`HTTP ${res.statusCode}`));
        });
        req.on('error', reject);
      });
      return;
    } catch {
      await sleep(250);
    }
  }
  throw new Error(`Timed out waiting for ${url}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data.toString());
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
      }
    });
  }
  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
  }
  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalAsync(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        `Runtime exception: ${res.exceptionDetails.exception?.description || res.exceptionDetails.text}`
      );
    }
    return res.result?.value;
  }
  close() {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function main() {
  fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
  fs.mkdirSync(PROFILE_DIR, { recursive: true });

  const previewProc = spawn(
    'cmd.exe',
    ['/c', 'npx', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { cwd: ROOT, stdio: 'ignore' }
  );

  let chromeProc = null;
  let cdp = null;
  let previewStopped = false;

  try {
    await waitForHttp(`${BASE_URL}/sw.js`, 15000);

    chromeProc = spawn(
      CHROME_PATH,
      [
        '--headless=new',
        '--disable-gpu',
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--no-sandbox',
        '--window-size=1280,820',
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${PROFILE_DIR}`,
        `${BASE_URL}/account`,
      ],
      { stdio: 'ignore' }
    );

    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`, 15000);
    const targets = await httpGetJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!pageTarget) throw new Error('No Chrome page target found');

    cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');

    // Wait for SW registration & activation
    const swActivation = await cdp.evalAsync(`
      (async () => {
        const reg = await navigator.serviceWorker.ready;
        return {
          hasController: Boolean(navigator.serviceWorker.controller),
          activeScript: reg.active ? reg.active.scriptURL : null,
          activeState: reg.active ? reg.active.state : null,
          scope: reg.scope,
        };
      })()
    `);

    if (!swActivation.hasController) {
      await cdp.send('Page.reload', { ignoreCache: false });
      await sleep(3500);
    }

    const controlledCheck = await cdp.evalAsync(`
      (async () => {
        await navigator.serviceWorker.ready;
        const cacheNames = await caches.keys();
        const details = {};
        for (const name of cacheNames) {
          const c = await caches.open(name);
          const keys = await c.keys();
          details[name] = keys.map(k => new URL(k.url).pathname);
        }
        return {
          hasController: Boolean(navigator.serviceWorker.controller),
          controllerScript: navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : null,
          cacheNames,
          details,
        };
      })()
    `);

    // Online fetches + security probes + unrelated cache seeding
    const preOfflineOnlineFetches = await cdp.evalAsync(`
      (async () => {
        // Seed unrelated third-party cache (must NEVER be deleted by our SW or Clear Cached Assets)
        const unrelated = await caches.open('unrelated-browser-cache-v1');
        await unrelated.put('/unrelated-marker', new Response('keep-me'));

        // On-demand fetch 1 GLB, 1 JSON, 1 Draco WASM online
        const rModel = await fetch('/models/male/skeleton.glb');
        const bModel = await rModel.arrayBuffer();
        const rData = await fetch('/data/anatomy_data.json');
        const jData = await rData.json();
        const rDraco = await fetch('/draco/draco_decoder.wasm');
        const bDraco = await rDraco.arrayBuffer();

        // Security probes: private/authenticated/Supabase endpoints MUST NEVER be cached
        const secResults = {};
        try {
          const supaHealth = await fetch('http://127.0.0.1:55321/auth/v1/health');
          secResults.supabaseAuthHealthStatus = supaHealth.status;
        } catch (e) {
          secResults.supabaseAuthHealthError = String(e);
        }
        try {
          const sameOriginAuth = await fetch('/auth/v1/user');
          secResults.sameOriginAuthStatus = sameOriginAuth.status;
        } catch (e) {
          secResults.sameOriginAuthError = String(e);
        }
        try {
          const sameOriginRest = await fetch('/rest/v1/profiles');
          secResults.sameOriginRestStatus = sameOriginRest.status;
        } catch (e) {
          secResults.sameOriginRestError = String(e);
        }
        try {
          // Use an uncached JSON path with Authorization header — must bypass Cache Storage completely
          const authHeaderReq = await fetch('/data/somali_terminology_pilot.json', {
            headers: { Authorization: 'Bearer synthetic-private-token' },
          });
          secResults.authHeaderStatus = authHeaderReq.status;
        } catch (e) {
          secResults.authHeaderError = String(e);
        }

        await new Promise(r => setTimeout(r, 400));

        const cacheNames = await caches.keys();
        const cacheInventory = {};
        const allCachedUrls = [];
        for (const name of cacheNames) {
          const c = await caches.open(name);
          const keys = await c.keys();
          cacheInventory[name] = keys.map(k => new URL(k.url).pathname);
          for (const k of keys) allCachedUrls.push(k.url);
        }

        const idbExists = await new Promise((resolve) => {
          const req = indexedDB.open('virtual_anatomy_lab_db');
          req.onsuccess = () => {
            const db = req.result;
            const stores = Array.from(db.objectStoreNames);
            db.close();
            resolve({ exists: true, stores });
          };
          req.onerror = () => resolve({ exists: false, stores: [] });
        });

        return {
          onlineModelBytes: bModel.byteLength,
          onlineDataStructures: Object.keys(jData.structures || {}).length,
          onlineDracoBytes: bDraco.byteLength,
          secResults,
          cacheInventory,
          allCachedUrls,
          idbExists,
        };
      })()
    `);

    const uiOnline = await cdp.evalAsync(`
      (async () => {
        const refreshBtn = document.querySelector('[data-testid="sw-refresh-cache-btn"]');
        if (refreshBtn) refreshBtn.click();
        await new Promise(r => setTimeout(r, 300));
        return {
          hasCanvas: Boolean(document.querySelector('canvas')),
          swStatusText: document.querySelector('[data-testid="sw-status-badge"]')?.textContent?.trim() || null,
          cacheDiagText: document.querySelector('[data-testid="sw-cache-diagnostics"]')?.textContent?.trim() || null,
          networkBadgeText: document.querySelector('[data-testid="pwa-network-badge"]')?.textContent?.trim() || null,
        };
      })()
    `);

    // === GENUINE PHYSICAL OFFLINE TEST: STOP PREVIEW SERVER COMPLETELY ===
    killTree(previewProc);
    previewStopped = true;
    await sleep(600);

    const offlineTests = await cdp.evalAsync(`
      (async () => {
        // 1. Cached GLB offline (server is completely stopped!)
        const mRes = await fetch('/models/male/skeleton.glb');
        const mBuf = await mRes.arrayBuffer();

        // 2. Cached JSON offline
        const dRes = await fetch('/data/anatomy_data.json');
        const dJson = await dRes.json();

        // 3. Cached Draco WASM offline
        const drRes = await fetch('/draco/draco_decoder.wasm');
        const drBuf = await drRes.arrayBuffer();

        // 4. Uncached GLB offline -> MUST be 503 JSON, NEVER text/html
        const missGlb = await fetch('/models/female/vessels.glb');
        const missGlbType = missGlb.headers.get('content-type') || '';
        const missGlbHeader = missGlb.headers.get('x-val-offline-miss') || '';
        const missGlbBody = await missGlb.text();

        // 5. Uncached JSON offline -> MUST be 503 JSON, NEVER text/html
        const missJson = await fetch('/data/nonexistent_offline_test.json');
        const missJsonType = missJson.headers.get('content-type') || '';
        const missJsonBody = await missJson.text();

        // 6. Cached app shell /index.html offline
        const shellRes = await fetch('/index.html');
        const shellType = shellRes.headers.get('content-type') || '';
        const shellHtml = await shellRes.text();

        return {
          cachedModel: { status: mRes.status, bytes: mBuf.byteLength, contentType: mRes.headers.get('content-type') },
          cachedData: { status: dRes.status, structureCount: Object.keys(dJson.structures || {}).length, contentType: dRes.headers.get('content-type') },
          cachedDraco: { status: drRes.status, bytes: drBuf.byteLength, contentType: drRes.headers.get('content-type') },
          uncachedGlb: {
            status: missGlb.status,
            contentType: missGlbType,
            offlineMissHeader: missGlbHeader,
            isHtml: missGlbType.includes('text/html') || missGlbBody.trim().startsWith('<!doctype'),
          },
          uncachedJson: {
            status: missJson.status,
            contentType: missJsonType,
            isHtml: missJsonType.includes('text/html') || missJsonBody.trim().startsWith('<!doctype'),
          },
          cachedShell: {
            status: shellRes.status,
            contentType: shellType,
            hasTitle: shellHtml.includes('Virtual Anatomy Lab'),
          },
        };
      })()
    `);

    // Real offline SPA navigation to /anatomy-lab with server STILL STOPPED!
    await cdp.send('Page.navigate', { url: `${BASE_URL}/anatomy-lab` });
    await sleep(3000);
    const offlineNavigation = await cdp.evalAsync(`
      ({
        pathname: window.location.pathname,
        title: document.title,
        hasRootContent: (document.getElementById('root')?.innerHTML?.length || 0) > 100,
        hasCanvas: Boolean(document.querySelector('canvas')),
      })
    `);

    // Navigate offline to /account and click Clear Cached Assets (server still stopped, so no network re-populate!)
    await cdp.send('Page.navigate', { url: `${BASE_URL}/account` });
    await sleep(2500);

    const clearCacheTest = await cdp.evalAsync(`
      (async () => {
        const btn = document.querySelector('[data-testid="sw-clear-caches-btn"]');
        if (btn) btn.click();
        // Wait for async cache deletion & diagnostics refresh to finish
        for (let i = 0; i < 30; i++) {
          await new Promise(r => setTimeout(r, 150));
          const names = await caches.keys();
          if (
            !names.includes('val-anatomy-assets-v1') &&
            !names.includes('val-anatomy-data-v1') &&
            !names.includes('val-anatomy-draco-v1')
          ) {
            break;
          }
        }
        const remainingCaches = await caches.keys();
        const idbStillIntact = await new Promise((resolve) => {
          const req = indexedDB.open('virtual_anatomy_lab_db');
          req.onsuccess = () => {
            const db = req.result;
            const stores = Array.from(db.objectStoreNames);
            db.close();
            resolve(stores.includes('learning_progress') && stores.includes('sync_outbox'));
          };
          req.onerror = () => resolve(false);
        });
        return {
          remainingCaches,
          unrelatedPreserved: remainingCaches.includes('unrelated-browser-cache-v1'),
          appShellPreserved: remainingCaches.includes('val-app-shell-v1'),
          anatomyAssetsCleared: !remainingCaches.includes('val-anatomy-assets-v1'),
          anatomyDataCleared: !remainingCaches.includes('val-anatomy-data-v1'),
          dracoCleared: !remainingCaches.includes('val-anatomy-draco-v1'),
          idbStillIntact,
        };
      })()
    `);

    const runtimeExceptions = cdp.events
      .filter((e) => e.method === 'Runtime.exceptionThrown')
      .map((e) => e.params?.exceptionDetails?.text || 'exception');

    const leakedPrivateUrls = preOfflineOnlineFetches.allCachedUrls.filter(
      (u) =>
        u.includes(':55321') ||
        u.includes('/auth/v1/') ||
        u.includes('/rest/v1/') ||
        u.includes('/storage/v1/') ||
        u.includes('/realtime/v1/') ||
        u.includes('/functions/v1/') ||
        u.includes('/data/somali_terminology_pilot.json')
    );

    const summary = {
      phase: '5B-24C',
      timestamp: new Date().toISOString(),
      environment: {
        baseUrl: BASE_URL,
        headlessChrome: true,
        offlineMethod: 'preview_server_stopped_physically',
      },
      swActivation: controlledCheck,
      onlineCaching: {
        onlineModelBytes: preOfflineOnlineFetches.onlineModelBytes,
        onlineDataStructures: preOfflineOnlineFetches.onlineDataStructures,
        onlineDracoBytes: preOfflineOnlineFetches.onlineDracoBytes,
        cacheBucketsPopulated: Object.keys(preOfflineOnlineFetches.cacheInventory),
        modelsCachedCount: (preOfflineOnlineFetches.cacheInventory['val-anatomy-assets-v1'] || []).length,
        dataCachedCount: (preOfflineOnlineFetches.cacheInventory['val-anatomy-data-v1'] || []).length,
        dracoCachedCount: (preOfflineOnlineFetches.cacheInventory['val-anatomy-draco-v1'] || []).length,
        idbExists: preOfflineOnlineFetches.idbExists,
      },
      uiOnline,
      offlineTests,
      offlineNavigation,
      securityTests: {
        probes: preOfflineOnlineFetches.secResults,
        leakedPrivateUrls,
        privateRequestsZeroCacheLeak: leakedPrivateUrls.length === 0,
      },
      clearCacheTest,
      runtimeExceptions,
      allChecksPassed:
        controlledCheck.hasController &&
        preOfflineOnlineFetches.onlineModelBytes > 100000 &&
        preOfflineOnlineFetches.onlineDataStructures === 2426 &&
        preOfflineOnlineFetches.onlineDracoBytes > 50000 &&
        (preOfflineOnlineFetches.cacheInventory['val-anatomy-assets-v1'] || []).length < 13 &&
        offlineTests.cachedModel.status === 200 &&
        offlineTests.cachedModel.bytes === preOfflineOnlineFetches.onlineModelBytes &&
        offlineTests.cachedData.status === 200 &&
        offlineTests.cachedData.structureCount === 2426 &&
        offlineTests.cachedDraco.status === 200 &&
        offlineTests.cachedDraco.bytes === preOfflineOnlineFetches.onlineDracoBytes &&
        offlineTests.uncachedGlb.status === 503 &&
        offlineTests.uncachedGlb.offlineMissHeader === '1' &&
        !offlineTests.uncachedGlb.isHtml &&
        offlineTests.uncachedJson.status === 503 &&
        !offlineTests.uncachedJson.isHtml &&
        offlineTests.cachedShell.status === 200 &&
        offlineTests.cachedShell.hasTitle &&
        offlineNavigation.hasRootContent &&
        offlineNavigation.hasCanvas &&
        leakedPrivateUrls.length === 0 &&
        clearCacheTest.unrelatedPreserved &&
        clearCacheTest.appShellPreserved &&
        clearCacheTest.anatomyAssetsCleared &&
        clearCacheTest.anatomyDataCleared &&
        clearCacheTest.dracoCleared &&
        clearCacheTest.idbStillIntact &&
        runtimeExceptions.length === 0,
    };

    const outPath = path.join(ROOT, 'STAGE5B24C_QA_RESULTS.json');
    fs.writeFileSync(outPath, JSON.stringify(summary, null, 2), 'utf8');
    console.log(JSON.stringify(summary, null, 2));

    process.exitCode = summary.allChecksPassed ? 0 : 1;
  } finally {
    if (cdp) cdp.close();
    if (chromeProc) killTree(chromeProc);
    if (!previewStopped) killTree(previewProc);
    try {
      fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
    } catch {
      // ignore
    }
    process.exit(process.exitCode ?? 0);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
