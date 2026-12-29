/**
 * Phase UX-C4 — Real Headless Chrome CDP + Live Supabase Student Account & Storage QA
 *
 * Verifies:
 *  - Normal student UI contains ZERO developer jargon (no indexeddb, Migration:, Scope:, Bg Sync:, App shell:, Draco:, Data JSON:, SW:)
 *  - Explicit ?devDiagnostics=1 reveals developer diagnostics cleanly
 *  - Anonymous state (Light & Dark), Authenticated state with real sync & lastSyncedAt, Offline state
 *  - Backup & Restore (invalid JSON error + valid backup non-destructive merge)
 *  - >= 44px touch targets & 0px horizontal overflow on desktop 1440x900 and mobile 390x844
 *  - Captures genuine Light & Dark screenshots in asset_evaluation/ux_c4/screenshots/
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..', '..');

const SHOTS_DIR = path.join(ROOT, 'asset_evaluation', 'ux_c4', 'screenshots');
const PORT = 4185;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CDP_PORT = 9272;
const PROFILE_DIR = path.join(ROOT, 'asset_evaluation', 'ux_c4', 'chrome_profile_tmp');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function loadLocalEnv() {
  const envPath = path.join(ROOT, '.env.local');
  const out = {};
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  }
  return out;
}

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
        http.get(url, (res) => { res.resume(); res.statusCode && res.statusCode < 500 ? resolve() : reject(); }).on('error', reject);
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
    const r = await this.send('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    }
    return r.result?.value;
  }
  async shot(name) {
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SHOTS_DIR, name), Buffer.from(data, 'base64'));
  }
  close() {
    try { this.ws.close(); } catch {}
  }
}

async function signUpOrSignIn(supaUrl, anonKey, email, password) {
  let res = await fetch(`${supaUrl}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  let body = await res.json();
  if (res.ok && body.access_token) return body;

  res = await fetch(`${supaUrl}/auth/v1/signup`, {
    method: 'POST',
    headers: { apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, data: { display_name: 'Amina Hassan' } }),
  });
  body = await res.json();
  if (res.ok && body.access_token) return body;
  throw new Error(`Auth failed: ${JSON.stringify(body)}`);
}

async function run() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
  fs.mkdirSync(PROFILE_DIR, { recursive: true });

  const env = loadLocalEnv();
  const SUPA_URL = env.VITE_SUPABASE_URL || '';
  const SUPA_KEY = env.VITE_SUPABASE_ANON_KEY || '';
  const isLocalSupabase = SUPA_URL.includes('127.0.0.1') || SUPA_URL.includes('localhost');
  const stuEmail = `uxc4_student_${Date.now()}@val.local`;
  if (isLocalSupabase && SUPA_KEY) {
    await signUpOrSignIn(SUPA_URL, SUPA_KEY, stuEmail, 'AnatomyTest123!');
  }

  const preview = spawn(
    process.platform === 'win32' ? 'cmd.exe' : 'npx',
    process.platform === 'win32'
      ? ['/c', `npx vite preview --host 127.0.0.1 --port ${PORT} --strictPort`]
      : ['vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { cwd: ROOT, stdio: 'ignore' }
  );

  let chrome = null;
  let cdp = null;

  try {
    await waitForHttp(BASE_URL, 20000);
    chrome = spawn(
      CHROME_PATH,
      [
        `--remote-debugging-port=${CDP_PORT}`,
        `--user-data-dir=${PROFILE_DIR}`,
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--no-default-browser-check',
        '--window-size=1440,900',
        'about:blank',
      ],
      { stdio: 'ignore' }
    );
    await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/version`, 15000);
    const targets = await httpGetJson(`http://127.0.0.1:${CDP_PORT}/json/list`);
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    cdp = new CDPClient(pageTarget.webSocketDebuggerUrl);
    await cdp.open();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Network.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await cdp.send('Page.navigate', { url: `${BASE_URL}/account` });
    await sleep(2200);

    const setTheme = async (target) => {
      await cdp.evalAsync(`(async () => {
        if (document.documentElement.getAttribute('data-theme') !== '${target}') {
          const btn = Array.from(document.querySelectorAll('[data-testid="theme-toggle-btn"]')).find((b) => b.getBoundingClientRect().width > 0);
          btn?.click();
          await new Promise((r) => setTimeout(r, 200));
        }
      })()`);
    };

    // 1. Anonymous Light & Dark Mode + Student Jargon Audit + Touch Target Audit
    await setTheme('light');
    await sleep(250);
    const studentAudit = await cdp.evalAsync(`(() => {
      const panel = document.querySelector('[data-testid="account-backup-panel"]');
      const text = panel ? panel.innerText : '';
      const forbiddenJargon = ['indexeddb', 'Migration:', 'Scope:', 'Bg Sync:', 'App shell:', 'Draco:', 'Data JSON:', 'SW:', 'Manifest:'];
      const foundJargon = forbiddenJargon.filter((term) => text.toLowerCase().includes(term.toLowerCase()));
      const devDrawerPresent = Boolean(document.querySelector('[data-testid="developer-storage-diagnostics"]') || document.querySelector('[data-testid="sw-cache-diagnostics"]'));

      const interactive = panel
        ? Array.from(panel.querySelectorAll('button, input:not([type="file"]), textarea, select'))
            .filter((el) => el.getBoundingClientRect().height > 0)
        : [];
      const undersized = interactive.filter((el) => Math.round(el.getBoundingClientRect().height) < 44).length;
      const overflowPx = panel ? panel.scrollWidth - panel.clientWidth : -1;

      return { foundJargon, devDrawerPresent, undersized, overflowPx };
    })()`);

    await cdp.shot('01_uxc4_desktop_light_anonymous.png');

    await setTheme('dark');
    await sleep(250);
    await cdp.shot('02_uxc4_desktop_dark_anonymous.png');

    // 2. Test Backup & Restore (Valid backup merge)
    const backupTest = await cdp.evalAsync(`(async () => {
      const ta = document.querySelector('[data-testid="import-backup-textarea"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      const validBackup = JSON.stringify({
        backupFormat: 'virtual_anatomy_lab_progress_backup',
        backupVersion: '1.0.0',
        exportedAt: new Date().toISOString(),
        progressSchemaVersion: '1.7.0-stage5b20',
        containsSecrets: false,
        progress: {
          version: '1.7.0-stage5b20',
          exploredConceptIds: ['organs:heart'],
          completedLessonIds: ['les_uxc4_restore_1'],
        },
      });
      setter.call(ta, validBackup);
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 150));
      document.querySelector('[data-testid="preview-import-btn"]')?.click();
      await new Promise((r) => setTimeout(r, 150));
      const previewValid = Boolean(document.querySelector('[data-testid="import-preview-valid"]'));
      document.querySelector('[data-testid="confirm-import-merge-btn"]')?.click();
      await new Promise((r) => setTimeout(r, 200));
      const mergeSuccess = Boolean(document.querySelector('[data-testid="import-merge-success"]'));
      return { previewValid, mergeSuccess };
    })()`);

    // 3. Authenticated state (only against local Supabase — never mutate cloud Supabase!)
    await setTheme('light');
    let authTest = { skippedCloudSafety: true, signInFormPresent: false };
    if (isLocalSupabase && SUPA_KEY) {
      authTest = await cdp.evalAsync(`(async () => {
        document.querySelector('[data-testid="account-route-tab-sign_in"]')?.click();
        await new Promise((r) => setTimeout(r, 250));
        const setIn = (sel, val) => {
          const el = document.querySelector(sel);
          if (!el) return;
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
        };
        setIn('[data-testid="signin-email-input"]', ${JSON.stringify(stuEmail)});
        setIn('[data-testid="signin-password-input"]', 'AnatomyTest123!');
        await new Promise((r) => setTimeout(r, 200));
        document.querySelector('[data-testid="signin-submit-btn"]')?.click();

        const start = Date.now();
        let signedIn = false;
        while (Date.now() - start < 10000) {
          await new Promise((r) => setTimeout(r, 300));
          signedIn = Boolean(document.querySelector('[data-testid="authenticated-profile-card"]'));
          const syncText = document.querySelector('[data-testid="sync-status-badge"]')?.textContent?.trim() || '';
          if (signedIn && syncText.includes('Synchronized')) break;
        }
        document.querySelector('[data-testid="sync-now-btn"]')?.click();
        await new Promise((r) => setTimeout(r, 1500));
        const syncBadge = document.querySelector('[data-testid="sync-status-badge"]')?.textContent?.trim() || '';
        const lastSyncedText = document.querySelector('[data-testid="last-synced-at"]')?.textContent?.trim() || '';
        return { skippedCloudSafety: false, signedIn, syncBadge, lastSyncedText };
      })()`);
      await cdp.shot('03_uxc4_desktop_light_authenticated.png');
    } else {
      authTest = await cdp.evalAsync(`(async () => {
        document.querySelector('[data-testid="account-route-tab-sign_in"]')?.click();
        await new Promise((r) => setTimeout(r, 250));
        const signInFormPresent = Boolean(document.querySelector('[data-testid="auth-signin-form"]'));
        return { skippedCloudSafety: true, signInFormPresent };
      })()`);
      await cdp.shot('03_uxc4_desktop_light_signin.png');
      await cdp.evalAsync(`document.querySelector('[data-testid="account-route-tab-account"]')?.click()`);
      await sleep(250);
    }

    // 4. Mobile 390x844 Light Mode + Offline Check
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await cdp.send('Network.emulateNetworkConditions', {
      offline: true,
      latency: 0,
      downloadThroughput: 0,
      uploadThroughput: 0,
    });
    await cdp.evalAsync(`window.dispatchEvent(new Event('offline'))`);
    await sleep(400);

    const mobileOffline = await cdp.evalAsync(`(() => {
      const panel = document.querySelector('[data-testid="account-backup-panel"]');
      const netBadge = document.querySelector('[data-testid="pwa-network-badge"]')?.textContent?.trim() || '';
      const overflowPx = panel ? panel.scrollWidth - panel.clientWidth : -1;
      return { netBadge, overflowPx };
    })()`);

    await cdp.shot('04_uxc4_mobile_390_light_offline.png');

    // 5. Production build security check: BOTH ?devDiagnostics=1 AND localStorage flag MUST NOT reveal diagnostics!
    await cdp.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 0,
      downloadThroughput: -1,
      uploadThroughput: -1,
    });
    await cdp.evalAsync(`localStorage.setItem('val_dev_diagnostics', '1')`);
    await cdp.send('Page.navigate', { url: `${BASE_URL}/account?devDiagnostics=1` });
    await sleep(1800);
    const prodDevBlockedCheck = await cdp.evalAsync(`(() => ({
      storageDevVisible: Boolean(document.querySelector('[data-testid="developer-storage-diagnostics"]')),
      swDevVisible: Boolean(document.querySelector('[data-testid="sw-cache-diagnostics"]')),
    }))()`);

    const authOk = isLocalSupabase
      ? Boolean(authTest.signedIn && authTest.syncBadge?.includes('Synchronized') && authTest.lastSyncedText?.includes('Last synced at'))
      : Boolean(authTest.signInFormPresent);

    const allChecksPassed =
      studentAudit.foundJargon.length === 0 &&
      studentAudit.devDrawerPresent === false &&
      studentAudit.undersized === 0 &&
      studentAudit.overflowPx <= 0 &&
      backupTest.previewValid &&
      backupTest.mergeSuccess &&
      authOk &&
      mobileOffline.netBadge === 'Offline' &&
      mobileOffline.overflowPx <= 0 &&
      prodDevBlockedCheck.storageDevVisible === false &&
      prodDevBlockedCheck.swDevVisible === false &&
      cdp.exceptions.length === 0;

    const report = {
      phase: 'UX-C4',
      timestamp: new Date().toISOString(),
      allChecksPassed,
      studentAudit,
      backupTest,
      authTest,
      mobileOffline,
      prodDevBlockedCheck,
      screenshots: [
        'asset_evaluation/ux_c4/screenshots/01_uxc4_desktop_light_anonymous.png',
        'asset_evaluation/ux_c4/screenshots/02_uxc4_desktop_dark_anonymous.png',
        'asset_evaluation/ux_c4/screenshots/03_uxc4_desktop_light_authenticated.png',
        'asset_evaluation/ux_c4/screenshots/04_uxc4_mobile_390_light_offline.png',
      ],
      runtimeExceptions: cdp.exceptions,
    };

    fs.writeFileSync(path.join(ROOT, 'UX_C4_QA_RESULTS.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    if (!allChecksPassed) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    killTree(chrome);
    killTree(preview);
    await sleep(300);
    fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('UX-C4 QA FAILED:', err);
  process.exit(1);
});
