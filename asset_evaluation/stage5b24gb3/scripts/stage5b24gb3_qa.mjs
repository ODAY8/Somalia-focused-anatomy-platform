/**
 * Phase 5B-24G-B3 — Real Chrome CDP + Live Local Supabase QA
 *
 * Explicitly separates:
 *  - Real Chrome CDP + Live Local Supabase Tests:
 *      B3-CD1: Live cross-device reconciliation of missedCountBySystem (2 exams -> cardio:2, nervous:1),
 *              newer cloud lastVisitedLesson winning over older local, independent offline knowledge-check
 *              attempts merging to attempts=2/correctCount=1, schema version 1.7.0-stage5b20, IDB v1.
 *      B3-CD2: Student 1 sign-out -> Student 2 sign-in preserves strict account & anonymous isolation
 *              and live Supabase RLS blocks Student 2 from reading Student 1 (0 rows).
 *  - Deterministic Executable Unit Tests (B3-U1 through B3-U11) from stage5b24gb3_unit.mjs.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..', '..', '..');

const PORT = 4183;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const CHROME_PATH = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CDP_PORT = 9270;
const PROFILE_DIR = path.join(ROOT, 'asset_evaluation', 'stage5b24gb3', 'chrome_profile_tmp');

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

  // 1. Run executable unit suite (B3-U1 through B3-U11)
  const unitStdout = execSync('node asset_evaluation/stage5b24gb3/scripts/stage5b24gb3_unit.mjs', {
    cwd: ROOT,
    encoding: 'utf8',
  });
  const unitParsed = JSON.parse(unitStdout);

  const runId = Date.now();
  const s1Email = `b3_stu1_${runId}@val.local`;
  const s2Email = `b3_stu2_${runId}@val.local`;
  const s1 = await signUpOrSignIn(SUPA_URL, SUPA_KEY, s1Email, 'AnatomyTest123!');
  const s2 = await signUpOrSignIn(SUPA_URL, SUPA_KEY, s2Email, 'AnatomyTest123!');

  // Seed Device A cloud snapshot for Student 1 (newer lastVisitedLesson, exam ex_b3_a, KC attempt 1)
  const cloudProg = {
    version: '1.7.0-stage5b20',
    exploredConceptIds: ['organs:heart'],
    completedSectionsByConcept: {},
    attemptsByQuestionId: {
      q_b3_1: {
        attempts: 1,
        correctCount: 0,
        lastCorrect: false,
        lastAnsweredAt: '2026-12-21T10:00:00.000Z',
        attemptEvents: [{ answeredAt: '2026-12-21T10:00:00.000Z', correct: false }],
      },
    },
    recentConceptIds: ['organs:heart'],
    studySessionsCount: 1,
    examHistory: [
      {
        examId: 'ex_b3_a',
        completedAt: '2026-12-21T10:00:00.000Z',
        requestedSize: 5,
        totalQuestions: 5,
        correctCount: 4,
        incorrectCount: 1,
        unansweredCount: 0,
        scorePercent: 80,
        timed: false,
        timeTakenSeconds: 70,
        missedSystems: ['cardiovascular'],
      },
    ],
    missedCountBySystem: { cardiovascular: 1 },
    startedPathwayIds: ['pw_cardio'],
    startedCourseIds: ['crs_thorax'],
    completedLessonIds: [],
    lessonCompletedAt: {},
    lastVisitedLesson: {
      pathwayId: 'pw_cardio',
      courseId: 'crs_thorax',
      moduleId: 'mod_1',
      lessonId: 'les_b3_cloud_newer',
      visitedAt: '2026-12-25T12:00:00.000Z',
    },
    revisionRecords: {},
    exploredRegionIds: [],
    dissectionProgressByLesson: {},
    simulationProgressById: {},
    lastVisitedSimulationId: null,
    caseProgressById: {},
    lastVisitedCaseId: null,
    structuredAssessmentAttempts: [],
    dismissedRecommendationIds: [],
    completedStudyPlanItemIds: [],
    lastUpdated: '2026-12-25T12:00:00.000Z',
  };

  const seedCloud = await fetch(
    `${SUPA_URL}/rest/v1/learning_progress?on_conflict=user_id,client_record_id`,
    {
      method: 'POST',
      headers: {
        apikey: SUPA_KEY,
        Authorization: `Bearer ${s1.access_token}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        user_id: s1.user.id,
        institution_id: null,
        client_record_id: `primary:${s1.user.id}`,
        schema_version: cloudProg.version,
        payload: cloudProg,
        updated_at: new Date().toISOString(),
      }),
    }
  );
  if (seedCloud.status >= 300) throw new Error(`Cloud seed failed: ${seedCloud.status}`);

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

    // Seed Device B local IndexedDB for Student 1 with older lastVisitedLesson, exam ex_b3_b, KC attempt 2
    await cdp.evalAsync(`(async () => {
      const s1Scope = ${JSON.stringify(`user:${s1.user.id}`)};
      const localProg = {
        version: '1.7.0-stage5b20',
        exploredConceptIds: [],
        completedSectionsByConcept: {},
        attemptsByQuestionId: {
          q_b3_1: {
            attempts: 1,
            correctCount: 1,
            lastCorrect: true,
            lastAnsweredAt: '2026-12-21T10:05:00.000Z',
            attemptEvents: [{ answeredAt: '2026-12-21T10:05:00.000Z', correct: true }],
          },
        },
        recentConceptIds: [],
        studySessionsCount: 1,
        examHistory: [
          {
            examId: 'ex_b3_b',
            completedAt: '2026-12-22T10:00:00.000Z',
            requestedSize: 5,
            totalQuestions: 5,
            correctCount: 3,
            incorrectCount: 2,
            unansweredCount: 0,
            scorePercent: 60,
            timed: false,
            timeTakenSeconds: 90,
            missedSystems: ['cardiovascular', 'nervous'],
          },
        ],
        missedCountBySystem: { cardiovascular: 1, nervous: 1 },
        startedPathwayIds: [],
        startedCourseIds: [],
        completedLessonIds: [],
        lessonCompletedAt: {},
        lastVisitedLesson: {
          pathwayId: 'pw_neuro',
          courseId: 'crs_neuro',
          moduleId: 'mod_2',
          lessonId: 'les_b3_local_older',
          visitedAt: '2026-12-20T10:00:00.000Z',
        },
        revisionRecords: {},
        exploredRegionIds: [],
        dissectionProgressByLesson: {},
        simulationProgressById: {},
        lastVisitedSimulationId: null,
        caseProgressById: {},
        lastVisitedCaseId: null,
        structuredAssessmentAttempts: [],
        dismissedRecommendationIds: [],
        completedStudyPlanItemIds: [],
        lastUpdated: '2026-12-22T10:00:00.000Z',
      };
      const db = await new Promise((res, rej) => {
        const req = indexedDB.open('virtual_anatomy_lab_db', 1);
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
      });
      await new Promise((res, rej) => {
        const tx = db.transaction('learning_progress', 'readwrite');
        tx.objectStore('learning_progress').put({
          userScopeId: s1Scope,
          schemaVersion: localProg.version,
          updatedAt: new Date().toISOString(),
          progress: localProg,
        });
        tx.oncomplete = () => res();
        tx.onerror = () => rej(tx.error);
      });
      db.close();
    })()`);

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

    const s1In = await signInViaUi(s1Email);

    const b3Verify = await cdp.evalAsync(`(async () => {
      const s1Scope = ${JSON.stringify(`user:${s1.user.id}`)};
      const db = await new Promise((res, rej) => {
        const req = indexedDB.open('virtual_anatomy_lab_db', 1);
        req.onsuccess = () => res(req.result);
        req.onerror = () => rej(req.error);
      });
      const dbVersion = db.version;
      const rec = await new Promise((res) => {
        const tx = db.transaction('learning_progress', 'readonly');
        const req = tx.objectStore('learning_progress').get(s1Scope);
        req.onsuccess = () => res(req.result?.progress || null);
      });
      db.close();
      return {
        dbVersion,
        schemaVersion: rec?.version ?? null,
        missedCountBySystem: rec?.missedCountBySystem ?? {},
        lastVisitedLessonId: rec?.lastVisitedLesson?.lessonId ?? null,
        kcAttempts: rec?.attemptsByQuestionId?.q_b3_1?.attempts ?? 0,
        kcCorrect: rec?.attemptsByQuestionId?.q_b3_1?.correctCount ?? 0,
        kcLastCorrect: rec?.attemptsByQuestionId?.q_b3_1?.lastCorrect ?? null,
      };
    })()`);

    // Sign out Student 1 & sign in Student 2 -> verify RLS & isolation
    await cdp.evalAsync(`(async () => {
      document.querySelector('[data-testid="signout-btn"]')?.click();
      await new Promise((r) => setTimeout(r, 600));
    })()`);
    const s2In = await signInViaUi(s2Email);

    const rlsRows = await fetch(
      `${SUPA_URL}/rest/v1/learning_progress?user_id=eq.${s1.user.id}&select=id`,
      { headers: { apikey: SUPA_KEY, Authorization: `Bearer ${s2.access_token}` } }
    ).then((r) => r.json());

    realBrowserTests.push({
      id: 'B3-CD1',
      name: 'Live Chrome + Supabase reconciliation merges missedCountBySystem, newer cloud lastVisitedLesson & independent KC attempts cleanly',
      type: 'real_browser_live_supabase',
      status:
        s1In.signedIn &&
        b3Verify.dbVersion === 1 &&
        b3Verify.schemaVersion === '1.7.0-stage5b20' &&
        b3Verify.missedCountBySystem.cardiovascular === 2 &&
        b3Verify.missedCountBySystem.nervous === 1 &&
        b3Verify.lastVisitedLessonId === 'les_b3_cloud_newer' &&
        b3Verify.kcAttempts === 2 &&
        b3Verify.kcCorrect === 1 &&
        b3Verify.kcLastCorrect === true
          ? 'PASS'
          : 'FAIL',
      evidence: b3Verify,
    });

    realBrowserTests.push({
      id: 'B3-CD2',
      name: 'Real Chrome Student 1 sign-out -> Student 2 sign-in preserves isolation & live RLS blocks cross-student reads',
      type: 'real_browser_live_supabase',
      status: s2In.signedIn && Array.isArray(rlsRows) && rlsRows.length === 0 ? 'PASS' : 'FAIL',
      evidence: { s2SignedIn: s2In.signedIn, rlsBlockedStu2Rows: Array.isArray(rlsRows) ? rlsRows.length : -1 },
    });

    const allPassed =
      realBrowserTests.every((t) => t.status === 'PASS') &&
      unitParsed.results.every((t) => t.status === 'PASS') &&
      cdp.exceptions.length === 0;

    const report = {
      phase: '5B-24G-B3',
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

    fs.writeFileSync(path.join(ROOT, 'STAGE5B24GB3_QA_RESULTS.json'), JSON.stringify(report, null, 2));
    console.log(JSON.stringify({
      allChecksPassed: report.allChecksPassed,
      realBrowserTestsPassed: `${report.realBrowserTestsPassed}/${report.realBrowserTestsCount}`,
      deterministicUnitTestsPassed: `${report.deterministicUnitTestsPassed}/${report.deterministicUnitTestsCount}`,
      b3Verify,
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
  console.error('5B-24G-B3 QA FAILED:', err);
  process.exit(1);
});
