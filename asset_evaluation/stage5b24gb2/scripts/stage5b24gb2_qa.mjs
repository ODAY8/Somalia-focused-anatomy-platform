/**
 * Phase 5B-24G-B2 — Real Chrome CDP + Live Local Supabase QA
 *
 * Explicitly separates:
 *  - Real Chrome CDP + Live Local Supabase (http://127.0.0.1:55321) Tests:
 *      B2-CD1: Real browser IndexedDB v1 cross-scope duplicate attemptId ownership protection
 *              (Student 1 & Student 2 both have att_b2_shared_001 -> neither overwrites the other!).
 *      B2-CD2: Live Supabase sparse assessment_attempts payload downloaded & normalized cleanly
 *              on real Student 1 sign-in, while live RLS blocks Student 2 (0 rows).
 *      B2-CD3: Real Chrome sign-out of Student 1 -> rapid sign-in as Student 2 on the same browser
 *              preserves strict account isolation (zero cross-account leakage, IDB version === 1).
 *  - Deterministic Executable Unit Tests (B2-U1 through B2-U8) from stage5b24gb2_unit.mjs.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..', '..');

const PORT = 4181;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CDP_PORT = 9268;
const PROFILE_DIR = path.join(ROOT, 'asset_evaluation', 'stage5b24gb2', 'chrome_profile_tmp');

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
    body: JSON.stringify({ email, password, data: { display_name: email.split('@')[0] } }),
  });
  body = await res.json();
  if (res.ok && body.access_token) return body;
  throw new Error(`Auth failed for ${email}: ${JSON.stringify(body)}`);
}

async function run() {
  const env = loadLocalEnv();
  const SUPA_URL = env.VITE_SUPABASE_URL || 'http://127.0.0.1:55321';
  const SUPA_KEY = env.VITE_SUPABASE_ANON_KEY;
  if (!SUPA_KEY) throw new Error('VITE_SUPABASE_ANON_KEY missing in .env.local');

  // 1. Run executable unit suite (B2-U1 through B2-U8)
  const unitStdout = execSync('node asset_evaluation/stage5b24gb2/scripts/stage5b24gb2_unit.mjs', {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const unitParsed = JSON.parse(unitStdout);

  const runId = Date.now();
  const s1Email = `b2_stu1_${runId}@val.local`;
  const s2Email = `b2_stu2_${runId}@val.local`;
  const s1 = await signUpOrSignIn(SUPA_URL, SUPA_KEY, s1Email, 'AnatomyTest123!');
  const s2 = await signUpOrSignIn(SUPA_URL, SUPA_KEY, s2Email, 'AnatomyTest123!');

  // Seed live Supabase with a SPARSE assessment_attempts payload for Student 1 (missing optional fields in payload!)
  const sparseInsertRes = await fetch(
    `${SUPA_URL}/rest/v1/assessment_attempts?on_conflict=user_id,client_attempt_id`,
    {
      method: 'POST',
      headers: {
        apikey: SUPA_KEY,
        Authorization: `Bearer ${s1.access_token}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates',
      },
      body: JSON.stringify({
        user_id: s1.user.id,
        institution_id: null,
        client_attempt_id: 'att_b2_shared_001',
        assessment_id: 'asmt_b2_thorax',
        assessment_type: 'practice',
        total_questions: 10,
        correct_count: 10,
        accuracy_percent: 100,
        time_spent_seconds: 85,
        payload: { attemptId: 'att_b2_shared_001' }, // sparse payload -> must normalize via confirmed SQL columns!
        completed_at: '2026-12-28T14:00:00.000Z',
        updated_at: new Date().toISOString(),
      }),
    }
  );
  if (sparseInsertRes.status >= 300) {
    throw new Error(`Failed to seed Student 1 sparse attempt: ${sparseInsertRes.status}`);
  }

  // Seed live Supabase for Student 2 with the EXACT SAME client_attempt_id (`att_b2_shared_001`) but different score (60%)!
  const s2InsertRes = await fetch(
    `${SUPA_URL}/rest/v1/assessment_attempts?on_conflict=user_id,client_attempt_id`,
    {
      method: 'POST',
      headers: {
        apikey: SUPA_KEY,
        Authorization: `Bearer ${s2.access_token}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=ignore-duplicates',
      },
      body: JSON.stringify({
        user_id: s2.user.id,
        institution_id: null,
        client_attempt_id: 'att_b2_shared_001',
        assessment_id: 'asmt_b2_thorax',
        assessment_type: 'practice',
        total_questions: 10,
        correct_count: 6,
        accuracy_percent: 60,
        time_spent_seconds: 110,
        payload: { attemptId: 'att_b2_shared_001' },
        completed_at: '2026-12-28T15:00:00.000Z',
        updated_at: new Date().toISOString(),
      }),
    }
  );
  if (s2InsertRes.status >= 300) {
    throw new Error(`Failed to seed Student 2 attempt: ${s2InsertRes.status}`);
  }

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
  const realBrowserTests = [];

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
        '--window-size=1280,800',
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

    await cdp.send('Page.navigate', { url: `${BASE_URL}/account` });
    await sleep(2000);

    const signInViaUi = async (email) => {
      return cdp.evalAsync(`(async () => {
        document.querySelector('[data-testid="account-route-tab-sign_in"]')?.click();
        await new Promise((r) => setTimeout(r, 250));
        const setInput = (sel, val) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
          setter.call(el, val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        };
        setInput('[data-testid="signin-email-input"]', ${JSON.stringify(email)});
        setInput('[data-testid="signin-password-input"]', 'AnatomyTest123!');
        await new Promise((r) => setTimeout(r, 200));
        document.querySelector('[data-testid="signin-submit-btn"]')?.click();

        const start = Date.now();
        let signedIn = false;
        while (Date.now() - start < 10000) {
          await new Promise((r) => setTimeout(r, 300));
          signedIn = Boolean(document.querySelector('[data-testid="authenticated-profile-card"]'));
          const syncText = document.querySelector('[data-testid="sync-status-badge"]')?.textContent?.trim() || '';
          if (signedIn && syncText && !syncText.includes('Synchronizing')) break;
        }
        await new Promise((r) => setTimeout(r, 600));
        return { signedIn };
      })()`);
    };

    // 1. Sign in Student 1 -> downloads & normalizes sparse SQL attempt `att_b2_shared_001` (100%)
    const s1SignIn = await signInViaUi(s1Email);

    // 2. Sign out Student 1 & immediately sign in Student 2 on the SAME browser profile!
    await cdp.evalAsync(`(async () => {
      document.querySelector('[data-testid="signout-btn"]')?.click();
      await new Promise((r) => setTimeout(r, 800));
    })()`);
    const s2SignIn = await signInViaUi(s2Email);

    // 3. Inspect real IndexedDB v1 `assessment_records` & `learning_progress` for BOTH students!
    const idbCheck = await cdp.evalAsync(`(async () => {
      const s1Scope = ${JSON.stringify(`user:${s1.user.id}`)};
      const s2Scope = ${JSON.stringify(`user:${s2.user.id}`)};
      const db = await new Promise((res, rej) => {
        const req = indexedDB.open('virtual_anatomy_lab_db', 1);
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
      });
      const dbVersion = db.version;
      const allAssessments = await new Promise((res) => {
        const tx = db.transaction('assessment_records', 'readonly');
        const req = tx.objectStore('assessment_records').getAll();
        req.onsuccess = () => res(req.result || []);
      });
      const s1Prog = await new Promise((res) => {
        const tx = db.transaction('learning_progress', 'readonly');
        const req = tx.objectStore('learning_progress').get(s1Scope);
        req.onsuccess = () => res(req.result?.progress || null);
      });
      const s2Prog = await new Promise((res) => {
        const tx = db.transaction('learning_progress', 'readonly');
        const req = tx.objectStore('learning_progress').get(s2Scope);
        req.onsuccess = () => res(req.result?.progress || null);
      });
      db.close();

      const s1AsmtRows = allAssessments.filter((r) => r.userScopeId === s1Scope);
      const s2AsmtRows = allAssessments.filter((r) => r.userScopeId === s2Scope);

      return {
        dbVersion,
        totalAssessmentRowsInIdb: allAssessments.length,
        s1AsmtAccuracy: s1AsmtRows[0]?.accuracyPercent ?? null,
        s2AsmtAccuracy: s2AsmtRows[0]?.accuracyPercent ?? null,
        s2ScopedKey: s2AsmtRows[0]?.attemptId ?? null,
        s2OriginalAttemptId: s2AsmtRows[0]?.originalAttemptId ?? null,
        s1ProgAttemptAccuracy: s1Prog?.structuredAssessmentAttempts?.[0]?.accuracyPercent ?? null,
        s2ProgAttemptAccuracy: s2Prog?.structuredAssessmentAttempts?.[0]?.accuracyPercent ?? null,
      };
    })()`);

    // 4. Live RLS verification: Student 2 cannot read Student 1's cloud rows
    const rlsAsmt = await fetch(
      `${SUPA_URL}/rest/v1/assessment_attempts?user_id=eq.${s1.user.id}&select=id`,
      { headers: { apikey: SUPA_KEY, Authorization: `Bearer ${s2.access_token}` } }
    ).then((r) => r.json());

    realBrowserTests.push({
      id: 'B2-CD1',
      name: 'Real Chrome IndexedDB v1 preserves duplicate attemptId across Student 1 (100%) and Student 2 (60%) without cross-scope overwrite',
      type: 'real_browser_cdp',
      status:
        idbCheck.dbVersion === 1 &&
        idbCheck.s1AsmtAccuracy === 100 &&
        idbCheck.s2AsmtAccuracy === 60 &&
        idbCheck.s2OriginalAttemptId === 'att_b2_shared_001'
          ? 'PASS'
          : 'FAIL',
      evidence: idbCheck,
    });

    realBrowserTests.push({
      id: 'B2-CD2',
      name: 'Live Supabase sparse assessment payload normalized via confirmed SQL columns & RLS blocks cross-student reads',
      type: 'real_browser_live_supabase',
      status:
        s1SignIn.signedIn &&
        idbCheck.s1ProgAttemptAccuracy === 100 &&
        Array.isArray(rlsAsmt) &&
        rlsAsmt.length === 0
          ? 'PASS'
          : 'FAIL',
      evidence: {
        s1SignedIn: s1SignIn.signedIn,
        s1NormalizedAccuracy: idbCheck.s1ProgAttemptAccuracy,
        rlsBlockedStu2Rows: Array.isArray(rlsAsmt) ? rlsAsmt.length : -1,
      },
    });

    realBrowserTests.push({
      id: 'B2-CD3',
      name: 'Real Chrome Student 1 sign-out -> Student 2 sign-in on same browser keeps scopes strictly isolated',
      type: 'real_browser_cdp',
      status:
        s2SignIn.signedIn &&
        idbCheck.s1ProgAttemptAccuracy === 100 &&
        idbCheck.s2ProgAttemptAccuracy === 60
          ? 'PASS'
          : 'FAIL',
      evidence: {
        s2SignedIn: s2SignIn.signedIn,
        s1Accuracy: idbCheck.s1ProgAttemptAccuracy,
        s2Accuracy: idbCheck.s2ProgAttemptAccuracy,
      },
    });

    const allPassed =
      realBrowserTests.every((t) => t.status === 'PASS') &&
      unitParsed.results.every((t) => t.status === 'PASS') &&
      cdp.exceptions.length === 0;

    const report = {
      phase: '5B-24G-B2',
      timestamp: new Date().toISOString(),
      allChecksPassed: allPassed,
      realBrowserTestsCount: realBrowserTests.length,
      realBrowserTestsPassed: realBrowserTests.filter((t) => t.status === 'PASS').length,
      deterministicUnitTestsCount: unitParsed.results.length,
      deterministicUnitTestsPassed: unitParsed.results.filter((t) => t.status === 'PASS').length,
      runtimeExceptions: cdp.exceptions,
      realBrowserTests,
      deterministicUnitTests: unitParsed.results,
    };

    fs.writeFileSync(path.join(ROOT, 'STAGE5B24GB2_QA_RESULTS.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({
      allChecksPassed: report.allChecksPassed,
      realBrowserTestsPassed: `${report.realBrowserTestsPassed}/${report.realBrowserTestsCount}`,
      deterministicUnitTestsPassed: `${report.deterministicUnitTestsPassed}/${report.deterministicUnitTestsCount}`,
      idbCheck,
      runtimeExceptions: cdp.exceptions,
    }, null, 2));

    if (!allPassed) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    killTree(chrome);
    killTree(preview);
    await sleep(300);
    fs.rmSync(PROFILE_DIR, { recursive: true, force: true });
  }
}

run().catch((err) => {
  console.error('5B-24G-B2 QA FAILED:', err);
  process.exit(1);
});
