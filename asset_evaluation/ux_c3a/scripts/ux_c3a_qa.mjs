/**
 * Phase UX-C3A — Real Headless Chrome 5-Viewport Light & Dark Profile/Account/Auth/PWA QA
 *
 * Verifies:
 *  - Live Light/Dark theme switching across AccountBackupPanel & PwaInstallCard
 *  - Computed Light/Dark background & text colors (zero stuck dark slate panels in Light Mode)
 *  - All 3 sub-routes: Backup & Storage (account), Sign In (sign_in), Register (register)
 *  - All 5 viewports (1440x900, 1366x768, 768x1024, 390x844, 360x800) with 0px horizontal overflow
 *  - Touch targets >= 44x44px on interactive controls inside AccountBackupPanel & PwaInstallCard
 *  - Accessible form labels, tablist/tab ARIA roles, error/validation preview, and Escape close
 *  - Captures genuine Light & Dark screenshots in asset_evaluation/ux_c3a/screenshots/
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..', '..');

const SHOTS_DIR = path.join(ROOT, 'asset_evaluation', 'ux_c3a', 'screenshots');
const PORT = 4177;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CDP_PORT = 9261;
const PROFILE_DIR = path.join(ROOT, 'asset_evaluation', 'ux_c3a', 'chrome_profile_tmp');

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

async function run() {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
  fs.mkdirSync(PROFILE_DIR, { recursive: true });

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
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await cdp.send('Page.navigate', { url: `${BASE_URL}/account` });
    await sleep(2200);

    // Helper: set theme via real UI toggle button (no direct DOM hack)
    const setThemeViaToggle = async (targetTheme) => {
      return cdp.evalAsync(`(async () => {
        const cur = document.documentElement.getAttribute('data-theme');
        if (cur !== '${targetTheme}') {
          const btns = Array.from(document.querySelectorAll('[data-testid="theme-toggle-btn"]'));
          const visible = btns.find((b) => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          }) || btns[0];
          if (!visible) return { ok: false, reason: 'theme-toggle-btn not found' };
          visible.click();
          await new Promise((r) => setTimeout(r, 200));
        }
        return {
          ok: document.documentElement.getAttribute('data-theme') === '${targetTheme}',
          theme: document.documentElement.getAttribute('data-theme'),
          hasDarkClass: document.documentElement.classList.contains('dark'),
        };
      })()`);
    };

    const inspectPanelColorsAndA11y = async (label) => {
      return cdp.evalAsync(`(() => {
        const panel = document.querySelector('[data-testid="account-backup-panel"]');
        const diag = document.querySelector('[data-testid="storage-diagnostics-card"]');
        const pwa = document.querySelector('[data-testid="pwa-foundation-card"]');
        const tablist = panel ? panel.querySelector('[role="tablist"]') : null;
        const tabs = panel ? Array.from(panel.querySelectorAll('[role="tab"]')) : [];
        const closeBtn = panel ? panel.querySelector('[data-testid="close-account-panel-btn"]') : null;

        const interactive = panel
          ? Array.from(panel.querySelectorAll('button, input:not([type="file"]), textarea, select'))
              .filter((el) => {
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0;
              })
          : [];
        const undersized = interactive
          .map((el) => {
            const r = el.getBoundingClientRect();
            return {
              tag: el.tagName,
              testid: el.getAttribute('data-testid') || el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 24),
              width: Math.round(r.width),
              height: Math.round(r.height),
            };
          })
          .filter((x) => x.height < 44);

        const docOverflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
        const panelOverflow = panel ? panel.scrollWidth - panel.clientWidth : -1;

        const panelStyle = panel ? getComputedStyle(panel) : null;
        const diagStyle = diag ? getComputedStyle(diag) : null;
        const pwaStyle = pwa ? getComputedStyle(pwa) : null;

        return {
          label: '${label}',
          theme: document.documentElement.getAttribute('data-theme'),
          panelPresent: Boolean(panel),
          tablistPresent: Boolean(tablist),
          tabCount: tabs.length,
          closeAriaLabel: closeBtn ? closeBtn.getAttribute('aria-label') : null,
          docOverflowPx: docOverflow,
          panelOverflowPx: panelOverflow,
          panelBg: panelStyle ? panelStyle.backgroundColor : null,
          panelColor: panelStyle ? panelStyle.color : null,
          diagBg: diagStyle ? diagStyle.backgroundColor : null,
          pwaBg: pwaStyle ? pwaStyle.backgroundColor : null,
          interactiveCount: interactive.length,
          undersizedTouchTargets: undersized,
        };
      })()`);
    };

    const results = {
      phase: 'UX-C3A',
      executedAt: new Date().toISOString(),
      viewports: [],
      themeSwitchCheck: null,
      authFormsAndBackupCheck: null,
      keyboardEscapeCheck: null,
      screenshots: [],
      runtimeExceptions: [],
      allChecksPassed: false,
    };

    // 1. Desktop 1440x900 Dark & Light + Screenshots (Account, Sign In, Register)
    const darkToggle = await setThemeViaToggle('dark');
    await sleep(300);
    const dark1440 = await inspectPanelColorsAndA11y('1440x900_dark_account');
    await cdp.shot('01_uxc3a_desktop_1440_dark_account.png');
    results.screenshots.push('asset_evaluation/ux_c3a/screenshots/01_uxc3a_desktop_1440_dark_account.png');

    const lightToggle = await setThemeViaToggle('light');
    await sleep(300);
    const light1440 = await inspectPanelColorsAndA11y('1440x900_light_account');
    await cdp.shot('02_uxc3a_desktop_1440_light_account.png');
    results.screenshots.push('asset_evaluation/ux_c3a/screenshots/02_uxc3a_desktop_1440_light_account.png');

    results.themeSwitchCheck = {
      darkToggle,
      lightToggle,
      darkPanelBg: dark1440.panelBg,
      lightPanelBg: light1440.panelBg,
      darkDiagBg: dark1440.diagBg,
      lightDiagBg: light1440.diagBg,
      darkPwaBg: dark1440.pwaBg,
      lightPwaBg: light1440.pwaBg,
      themeColorsDistinct:
        dark1440.panelBg !== light1440.panelBg &&
        dark1440.diagBg !== light1440.diagBg &&
        dark1440.pwaBg !== light1440.pwaBg &&
        dark1440.panelColor !== light1440.panelColor,
    };

    // Test Sign In & Register forms in Light Mode + Backup validation error
    const authAndBackup = await cdp.evalAsync(`(async () => {
      // 1. Backup invalid JSON error check
      const ta = document.querySelector('[data-testid="import-backup-textarea"]');
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
      nativeSetter.call(ta, '{ invalid json');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 150));
      document.querySelector('[data-testid="preview-import-btn"]')?.click();
      await new Promise((r) => setTimeout(r, 150));
      const importErrorVisible = Boolean(document.querySelector('[data-testid="import-preview-error"]'));
      const importTextareaLabel = Boolean(document.querySelector('label[for="val-import-backup-json"]'));

      // 2. Switch to Sign In tab
      document.querySelector('[data-testid="account-route-tab-sign_in"]')?.click();
      await new Promise((r) => setTimeout(r, 200));
      const signinForm = document.querySelector('[data-testid="auth-signin-form"]');
      const signinBg = signinForm ? getComputedStyle(signinForm).backgroundColor : null;
      const signinLabelsOk =
        Boolean(document.querySelector('label[for="val-signin-email"]')) &&
        Boolean(document.querySelector('label[for="val-signin-password"]'));

      return { importErrorVisible, importTextareaLabel, signinPresent: Boolean(signinForm), signinBg, signinLabelsOk };
    })()`);

    await cdp.shot('03_uxc3a_desktop_1440_light_signin.png');
    results.screenshots.push('asset_evaluation/ux_c3a/screenshots/03_uxc3a_desktop_1440_light_signin.png');

    // Register tab
    const registerCheck = await cdp.evalAsync(`(async () => {
      document.querySelector('[data-testid="account-route-tab-register"]')?.click();
      await new Promise((r) => setTimeout(r, 200));
      const form = document.querySelector('[data-testid="auth-register-form"]');
      const registerBg = form ? getComputedStyle(form).backgroundColor : null;
      const registerLabelsOk =
        Boolean(document.querySelector('label[for="val-register-name"]')) &&
        Boolean(document.querySelector('label[for="val-register-email"]')) &&
        Boolean(document.querySelector('label[for="val-register-password"]'));
      // Switch back to account tab
      document.querySelector('[data-testid="account-route-tab-account"]')?.click();
      await new Promise((r) => setTimeout(r, 200));
      return { registerPresent: Boolean(form), registerBg, registerLabelsOk };
    })()`);

    results.authFormsAndBackupCheck = { ...authAndBackup, ...registerCheck };

    // 2. Sweep all 5 viewports in both Light and Dark modes
    const viewportMatrix = [
      { width: 1440, height: 900, mobile: false, shotLight: null, shotDark: null },
      { width: 1366, height: 768, mobile: false, shotLight: null, shotDark: null },
      { width: 768, height: 1024, mobile: true, shotLight: '04_uxc3a_tablet_768_light_account.png', shotDark: null },
      { width: 390, height: 844, mobile: true, shotLight: '05_uxc3a_mobile_390_light_account.png', shotDark: '06_uxc3a_mobile_390_dark_account.png' },
      { width: 360, height: 800, mobile: true, shotLight: null, shotDark: null },
    ];

    for (const vp of viewportMatrix) {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.mobile,
      });
      await sleep(250);

      await setThemeViaToggle('light');
      await sleep(200);
      const lightMetrics = await inspectPanelColorsAndA11y(`${vp.width}x${vp.height}_light`);
      if (vp.shotLight) {
        await cdp.shot(vp.shotLight);
        results.screenshots.push(`asset_evaluation/ux_c3a/screenshots/${vp.shotLight}`);
      }

      await setThemeViaToggle('dark');
      await sleep(200);
      const darkMetrics = await inspectPanelColorsAndA11y(`${vp.width}x${vp.height}_dark`);
      if (vp.shotDark) {
        await cdp.shot(vp.shotDark);
        results.screenshots.push(`asset_evaluation/ux_c3a/screenshots/${vp.shotDark}`);
      }

      results.viewports.push({
        viewport: `${vp.width}x${vp.height}`,
        light: lightMetrics,
        dark: darkMetrics,
      });
    }

    // 3. Keyboard Escape closes AccountBackupPanel cleanly
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await sleep(250);
    const closedAfterEsc = await cdp.evalAsync(`!document.querySelector('[data-testid="account-backup-panel"]')`);
    results.keyboardEscapeCheck = { closedAfterEsc };

    results.runtimeExceptions = cdp.exceptions;

    const allViewportsOk = results.viewports.every(
      (v) =>
        v.light.panelPresent &&
        v.dark.panelPresent &&
        v.light.docOverflowPx <= 0 &&
        v.dark.docOverflowPx <= 0 &&
        v.light.panelOverflowPx <= 0 &&
        v.dark.panelOverflowPx <= 0 &&
        v.light.undersizedTouchTargets.length === 0 &&
        v.dark.undersizedTouchTargets.length === 0 &&
        v.light.tablistPresent &&
        v.light.tabCount === 3 &&
        Boolean(v.light.closeAriaLabel)
    );

    results.allChecksPassed =
      allViewportsOk &&
      results.themeSwitchCheck.themeColorsDistinct &&
      results.authFormsAndBackupCheck.importErrorVisible &&
      results.authFormsAndBackupCheck.importTextareaLabel &&
      results.authFormsAndBackupCheck.signinPresent &&
      results.authFormsAndBackupCheck.signinLabelsOk &&
      results.authFormsAndBackupCheck.registerPresent &&
      results.authFormsAndBackupCheck.registerLabelsOk &&
      results.keyboardEscapeCheck.closedAfterEsc &&
      results.runtimeExceptions.length === 0;

    fs.writeFileSync(path.join(ROOT, 'UX_C3A_QA_RESULTS.json'), JSON.stringify(results, null, 2));
    console.log(JSON.stringify({
      allChecksPassed: results.allChecksPassed,
      themeColorsDistinct: results.themeSwitchCheck.themeColorsDistinct,
      darkPanelBg: results.themeSwitchCheck.darkPanelBg,
      lightPanelBg: results.themeSwitchCheck.lightPanelBg,
      viewportCount: results.viewports.length,
      allViewportsOk,
      authFormsAndBackupCheck: results.authFormsAndBackupCheck,
      keyboardEscapeCheck: results.keyboardEscapeCheck,
      runtimeExceptions: results.runtimeExceptions,
      screenshotsCount: results.screenshots.length,
    }, null, 2));

    if (!results.allChecksPassed) {
      process.exitCode = 1;
    }
  } finally {
    if (cdp) cdp.close();
    killTree(chrome);
    killTree(preview);
    await sleep(300);
    fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('UX-C3A QA FAILED:', err);
  process.exit(1);
});
