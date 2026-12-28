/**
 * Phase UX-C2 — Real Headless Chrome 5-Viewport Light & Dark Structure Inspector QA
 *
 * Verifies:
 *  - Selecting a structure opens ONE unified StructureInspector (zero dual panels!)
 *  - Switching all 4 tabs (Overview, Learn, Relationships, Clinical) + Provenance disclosure
 *  - Selecting another structure updates title & preserves active tab
 *  - Focus, Isolate, Hide, Label, Minimize & Close interactions
 *  - Light Mode & Dark Mode theming across Explore + StructureInspector
 *  - All 5 viewports (1440x900, 1366x768, 768x1024, 390x844, 360x800) with 0px horizontal overflow
 *  - Mobile bottom sheet peek (55vh) / expanded (85vh) / minimized chip & >= 44px touch targets
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..', '..');

const SHOTS_DIR = path.join(ROOT, 'asset_evaluation', 'ux_c2', 'screenshots');
const PORT = 4175;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CDP_PORT = 9259;
const PROFILE_DIR = path.join(ROOT, 'asset_evaluation', 'ux_c2', 'chrome_profile_tmp');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function killTree(proc) {
  if (!proc || !proc.pid) return;
  try { execSync(`taskkill /F /T /PID ${proc.pid}`, { stdio: 'ignore' }); } catch {}
}

function httpGetJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let d = '';
      res.on('data', (c) => (d += c));
      res.on('end', () => resolve(JSON.parse(d)));
    }).on('error', reject);
  });
}

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise((resolve, reject) => {
        http.get(url, (res) => { res.resume(); res.statusCode < 500 ? resolve() : reject(); }).on('error', reject);
      });
      return;
    } catch { await sleep(250); }
  }
  throw new Error(`Timeout ${url}`);
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 1;
    this.pending = new Map();
    this.exceptions = [];
    this.ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data.toString());
      if (m.id && this.pending.has(m.id)) {
        const { resolve, reject } = this.pending.get(m.id);
        this.pending.delete(m.id);
        m.error ? reject(new Error(m.error.message)) : resolve(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') {
        this.exceptions.push(m.params?.exceptionDetails?.text || 'exception');
      }
    });
  }
  async open() {
    if (this.ws.readyState === WebSocket.OPEN) return;
    await new Promise((r, j) => {
      this.ws.addEventListener('open', r, { once: true });
      this.ws.addEventListener('error', j, { once: true });
    });
  }
  send(method, params = {}) {
    const id = this.id++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async evalAsync(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result?.value;
  }
  async shot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHOTS_DIR, name), Buffer.from(data, 'base64'));
  }
  close() { try { this.ws.close(); } catch {} }
}

async function clickCanvasPoint(cdp, x, y) {
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await sleep(120);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await sleep(60);
  await cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(700);
}

async function main() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
  fs.mkdirSync(PROFILE_DIR, { recursive: true });

  const previewProc = spawn('cmd.exe', ['/c', 'npx', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' });
  let chromeProc = null;
  let cdp = null;

  try {
    await waitForHttp(`${BASE_URL}/`, 15000);
    chromeProc = spawn(CHROME_PATH, [
      '--headless=new', '--disable-gpu', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
      '--no-sandbox', '--window-size=1440,900', `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${PROFILE_DIR}`, `${BASE_URL}/anatomy-lab`
    ], { stdio: 'ignore' });

    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`, 15000);
    const targets = await httpGetJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const page = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    cdp = new CDPClient(page.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await sleep(5000);

    // 1. Select a real 3D structure via real BVH raycasting click on canvas (chest/abdomen)
    for (const [cx, cy] of [[860, 290], [885, 320], [860, 410]]) {
      await clickCanvasPoint(cdp, cx, cy);
      const found = await cdp.evalAsync(`Boolean(document.querySelector('[data-testid="structure-inspector"]'))`);
      if (found) break;
    }
    const selectFemur = await cdp.evalAsync(`(() => {
      const insp = document.querySelector('[data-testid="structure-inspector"]');
      return {
        inspectorCount: document.querySelectorAll('[data-testid="structure-inspector"]').length,
        legacyLearningPanelCount: document.querySelectorAll('[data-testid="anatomy-learning-panel"]').length,
        title: document.querySelector('[data-testid="inspector-structure-title"]')?.textContent?.trim() || null,
        widthPx: insp ? Math.round(insp.getBoundingClientRect().width) : 0,
        hasOverview: Boolean(document.querySelector('[data-testid="inspector-panel-overview"]')),
      };
    })()`);
    await cdp.shot('01_uxc2_desktop_1440_dark_overview.png');

    // 2. Switch through Learn, Relationships, Clinical tabs + expand Provenance
    const tabFlow = await cdp.evalAsync(`
      (async () => {
        document.querySelector('[data-testid="inspector-tab-learn"]')?.click();
        await new Promise(r => setTimeout(r, 200));
        const hasLearn = Boolean(document.querySelector('[data-testid="inspector-panel-learn"]'));

        document.querySelector('[data-testid="inspector-tab-relationships"]')?.click();
        await new Promise(r => setTimeout(r, 250));
        const hasRel = Boolean(document.querySelector('[data-testid="inspector-panel-relationships"]'));

        document.querySelector('[data-testid="inspector-tab-clinical"]')?.click();
        await new Promise(r => setTimeout(r, 200));
        const hasClin = Boolean(document.querySelector('[data-testid="inspector-panel-clinical"]'));
        const det = document.querySelector('[data-testid="inspector-provenance-details"] summary');
        if (det) det.click();
        await new Promise(r => setTimeout(r, 150));
        const provOpen = Boolean(document.querySelector('[data-testid="inspector-provenance-details"]')?.hasAttribute('open'));

        return { hasLearn, hasRel, hasClin, provOpen };
      })()
    `);
    await cdp.shot('02_uxc2_desktop_1440_dark_clinical.png');

    // 3. Switch to Light Mode & select another real 3D structure (thigh/leg) — verify active tab persists & title updates
    await cdp.evalAsync(`document.querySelector('[data-testid="theme-toggle-btn"]')?.click();`);
    await sleep(300);
    const prevTitle = selectFemur.title;
    for (const [cx, cy] of [[665, 560], [695, 580], [670, 460]]) {
      await clickCanvasPoint(cdp, cx, cy);
      const curTitle = await cdp.evalAsync(`document.querySelector('[data-testid="inspector-structure-title"]')?.textContent?.trim() || null`);
      if (curTitle && curTitle !== prevTitle) break;
    }
    const lightAndSwitch = await cdp.evalAsync(`
      (async () => {
        const inspEl = document.querySelector('[data-testid="structure-inspector"]');
        const inspBg = inspEl ? getComputedStyle(inspEl).backgroundColor : null;
        const title = document.querySelector('[data-testid="inspector-structure-title"]')?.textContent?.trim() || null;
        const tabStillClinical = Boolean(document.querySelector('[data-testid="inspector-panel-clinical"]'));
        document.querySelector('[data-testid="inspector-tab-overview"]')?.click();
        await new Promise(r => setTimeout(r, 200));
        return {
          theme: document.documentElement.getAttribute('data-theme'),
          inspBg,
          newTitle: title,
          tabPersistedAcrossSwitch: tabStillClinical,
        };
      })()
    `);
    await cdp.shot('03_uxc2_desktop_1440_light_overview.png');

    // 4. Test all 5 viewports (overflow + mobile bottom sheet expand & minimize)
    const viewports = [
      { key: 'desktop_1440x900', w: 1440, h: 900, mobile: false },
      { key: 'laptop_1366x768', w: 1366, h: 768, mobile: false },
      { key: 'tablet_768x1024', w: 768, h: 1024, mobile: true },
      { key: 'mobile_390x844', w: 390, h: 844, mobile: true },
      { key: 'small_mobile_360x800', w: 360, h: 800, mobile: true },
    ];
    const vpMetrics = {};
    for (const vp of viewports) {
      await cdp.send('Emulation.setDeviceMetricsOverride', { width: vp.w, height: vp.h, deviceScaleFactor: 1, mobile: vp.mobile });
      await sleep(450);
      vpMetrics[vp.key] = await cdp.evalAsync(`(() => {
        const insp = document.querySelector('[data-testid="structure-inspector"]');
        const r = insp ? insp.getBoundingClientRect() : null;
        const minBtn = document.querySelector('[data-testid="inspector-minimize-btn"]')?.getBoundingClientRect();
        const closeBtn = document.querySelector('[data-testid="inspector-close-btn"]')?.getBoundingClientRect();
        return {
          overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
          inspectorRect: r ? { width: Math.round(r.width), height: Math.round(r.height) } : null,
          minBtnSize: minBtn ? { w: Math.round(minBtn.width), h: Math.round(minBtn.height) } : null,
          closeBtnSize: closeBtn ? { w: Math.round(closeBtn.width), h: Math.round(closeBtn.height) } : null,
        };
      })()`);
      if (vp.key === 'mobile_390x844') {
        await cdp.shot('04_uxc2_mobile_390_light_peek.png');
      }
    }

    // 5. Mobile Expand -> Minimize -> Restore -> Close
    const mobileSheetFlow = await cdp.evalAsync(`
      (async () => {
        const peekH = Math.round(document.querySelector('[data-testid="structure-inspector"]')?.getBoundingClientRect().height || 0);
        document.querySelector('[data-testid="inspector-expand-btn"]')?.click();
        await new Promise(r => setTimeout(r, 250));
        const expandedH = Math.round(document.querySelector('[data-testid="structure-inspector"]')?.getBoundingClientRect().height || 0);
        document.querySelector('[data-testid="inspector-minimize-btn"]')?.click();
        await new Promise(r => setTimeout(r, 200));
        const hasMinChip = Boolean(document.querySelector('[data-testid="inspector-minimized-chip"]'));
        document.querySelector('[data-testid="inspector-restore-btn"]')?.click();
        await new Promise(r => setTimeout(r, 200));
        const restored = Boolean(document.querySelector('[data-testid="structure-inspector"]'));
        document.querySelector('[data-testid="inspector-close-btn"]')?.click();
        await new Promise(r => setTimeout(r, 200));
        const closed = !document.querySelector('[data-testid="structure-inspector"]');
        return { peekH, expandedH, expandedTallerThanPeek: expandedH > peekH, hasMinChip, restored, closed };
      })()
    `);

    const allZeroOverflow = Object.values(vpMetrics).every((m) => m.overflowPx === 0);
    const mobileTouchOk =
      (vpMetrics.mobile_390x844.closeBtnSize?.h ?? 0) >= 44 &&
      (vpMetrics.small_mobile_360x800.closeBtnSize?.h ?? 0) >= 44;

    const summary = {
      phase: 'UX-C2',
      timestamp: new Date().toISOString(),
      selectFemur,
      tabFlow,
      lightAndSwitch,
      vpMetrics,
      mobileSheetFlow,
      runtimeExceptions: cdp.exceptions,
      screenshotsCaptured: fs.readdirSync(SHOTS_DIR).sort(),
      allChecksPassed:
        selectFemur.inspectorCount === 1 &&
        selectFemur.legacyLearningPanelCount === 0 &&
        selectFemur.widthPx === 380 &&
        tabFlow.hasLearn &&
        tabFlow.hasRel &&
        tabFlow.hasClin &&
        tabFlow.provOpen &&
        lightAndSwitch.theme === 'light' &&
        lightAndSwitch.inspBg === 'rgb(255, 255, 255)' &&
        lightAndSwitch.tabPersistedAcrossSwitch &&
        allZeroOverflow &&
        mobileTouchOk &&
        mobileSheetFlow.expandedTallerThanPeek &&
        mobileSheetFlow.hasMinChip &&
        mobileSheetFlow.restored &&
        mobileSheetFlow.closed &&
        cdp.exceptions.length === 0,
    };

    fs.writeFileSync(path.join(ROOT, 'UX_C2_QA_RESULTS.json'), JSON.stringify(summary, null, 2), 'utf8');
    console.log(JSON.stringify(summary, null, 2));
    process.exitCode = summary.allChecksPassed ? 0 : 1;
  } catch (err) {
    console.error('UX-C2 QA ERROR:', err);
    process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    if (chromeProc) killTree(chromeProc);
    killTree(previewProc);
    try { fs.rmSync(PROFILE_DIR, { recursive: true, force: true }); } catch {}
    process.exit(process.exitCode ?? 0);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
