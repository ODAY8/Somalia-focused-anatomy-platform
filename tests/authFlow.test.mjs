import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import { build } from 'esbuild';

const ROOT = process.cwd();

async function loadAuthHelpers() {
  const outFile = path.join(os.tmpdir(), `val-auth-helpers-${process.pid}.mjs`);
  await build({
    entryPoints: [path.join(ROOT, 'src', 'utils', 'authFlowHelpers.ts')],
    outfile: outFile,
    bundle: true,
    format: 'esm',
    platform: 'neutral',
  });
  return import(`${pathToFileURL(outFile).href}?t=${Date.now()}`);
}

const helpers = await loadAuthHelpers();

test('PR-07B: getAuthRedirectUrl supports dev and any deployed origin without hardcoding domains', () => {
  assert.equal(
    helpers.getAuthRedirectUrl('/account', 'http://localhost:5173'),
    'http://localhost:5173/account'
  );
  assert.equal(
    helpers.getAuthRedirectUrl('/account', 'https://example-anatomy-app.vercel.app/'),
    'https://example-anatomy-app.vercel.app/account'
  );
  assert.equal(
    helpers.getAuthRedirectUrl('/sign-in', 'https://clinic.example.org'),
    'https://clinic.example.org/sign-in'
  );
  assert.equal(helpers.getAuthRedirectUrl('/account', ''), '/account');
});

test('PR-07B: validateNewPassword rejects empty, short, and mismatched passwords and accepts valid ones', () => {
  assert.equal(helpers.validateNewPassword('', '').valid, false);
  assert.equal(helpers.validateNewPassword('short7!', 'short7!').valid, false);
  assert.match(helpers.validateNewPassword('1234567', '1234567').error, /at least 8 characters/i);

  const mismatch = helpers.validateNewPassword('ValidPass123!', 'DifferentPass123!');
  assert.equal(mismatch.valid, false);
  assert.match(mismatch.error, /do not match/i);

  const ok = helpers.validateNewPassword('ValidPass123!', 'ValidPass123!');
  assert.equal(ok.valid, true);
  assert.equal(ok.error, undefined);
});

test('PR-07B: parseAuthCallbackError detects expired and invalid recovery/verification links safely', () => {
  const expiredHash = helpers.parseAuthCallbackError(
    '',
    '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'
  );
  assert.ok(expiredHash);
  assert.equal(expiredHash.isExpired, true);
  assert.match(expiredHash.userMessage, /expired/i);
  assert.ok(!expiredHash.userMessage.includes('otp_expired'));

  const invalidQuery = helpers.parseAuthCallbackError(
    '?error=access_denied&error_description=Invalid+token',
    ''
  );
  assert.ok(invalidQuery);
  assert.equal(invalidQuery.isExpired, false);
  assert.match(invalidQuery.userMessage, /invalid/i);

  const clean = helpers.parseAuthCallbackError('?tab=profile', '');
  assert.equal(clean, null);
});

test('PR-07B: scrubAuthParamsFromUrl strips sensitive auth token fragments and error params', () => {
  const scrubbedToken = helpers.scrubAuthParamsFromUrl({
    pathname: '/account',
    search: '',
    hash: '#access_token=secret.jwt.token&refresh_token=secret_refresh&type=recovery',
  });
  assert.equal(scrubbedToken, '/account');

  const scrubbedErr = helpers.scrubAuthParamsFromUrl({
    pathname: '/account',
    search: '?error=access_denied&error_code=otp_expired&keep=1',
    hash: '#error_description=expired',
  });
  assert.equal(scrubbedErr, '/account?keep=1');

  const untouched = helpers.scrubAuthParamsFromUrl({
    pathname: '/anatomy-lab',
    search: '?system=muscles',
    hash: '',
  });
  assert.equal(untouched, null);
});

test('PR-07B: formatAuthErrorMessage handles rate limits, duplicate signups, and expired sessions cleanly', () => {
  assert.match(
    helpers.formatAuthErrorMessage('Email rate limit exceeded (429)', 'resend'),
    /Too many requests/i
  );
  assert.match(
    helpers.formatAuthErrorMessage(
      'For security purposes, you can only request this after 45 seconds',
      'reset'
    ),
    /Too many requests/i
  );
  assert.match(
    helpers.formatAuthErrorMessage('User already registered', 'sign_up'),
    /already exists/i
  );
  assert.match(
    helpers.formatAuthErrorMessage('Auth session missing', 'update_password'),
    /expired/i
  );
  assert.match(
    helpers.formatAuthErrorMessage('Email not confirmed', 'sign_in'),
    /not been verified/i
  );
});

test('PR-07B: AuthContext implements PASSWORD_RECOVERY, updateUser, emailRedirectTo, resend, and preserves login/logout/session', () => {
  const authCtx = fs.readFileSync(path.join(ROOT, 'src', 'contexts', 'AuthContext.tsx'), 'utf8');
  const panel = fs.readFileSync(path.join(ROOT, 'src', 'components', 'AccountBackupPanel.tsx'), 'utf8');
  const client = fs.readFileSync(path.join(ROOT, 'src', 'services', 'supabaseClient.ts'), 'utf8');

  // Password recovery event + updateUser + unauthenticated guard
  assert.ok(authCtx.includes("event === 'PASSWORD_RECOVERY'"));
  assert.ok(authCtx.includes('supabase.auth.updateUser({ password: newPassword })'));
  assert.ok(authCtx.includes('if (!session || !user)'));
  assert.ok(panel.includes('auth.isPasswordRecovery && auth.session && auth.user'));
  assert.ok(panel.includes('data-testid="password-recovery-form"'));

  // Signup emailRedirectTo + resend verification + duplicate check
  assert.ok(authCtx.includes("emailRedirectTo: getAuthRedirectUrl('/account')"));
  assert.ok(authCtx.includes('supabase.auth.resend('));
  assert.ok(authCtx.includes('data.user.identities.length === 0'));
  assert.ok(panel.includes('data-testid="resend-verification-btn"'));

  // Callback error handling + URL scrubbing
  assert.ok(authCtx.includes('parseAuthCallbackError('));
  assert.ok(authCtx.includes('scrubAuthParamsFromUrl('));
  assert.ok(panel.includes('data-testid="auth-callback-error-banner"'));

  // Existing login, logout, session persistence preserved
  assert.ok(authCtx.includes('supabase.auth.signInWithPassword('));
  assert.ok(authCtx.includes('supabase.auth.signOut()'));
  assert.ok(authCtx.includes('supabase.auth'));
  assert.ok(authCtx.includes('.getSession()'));
  assert.ok(authCtx.includes('supabase.auth.onAuthStateChange('));
  assert.ok(client.includes('persistSession: true'));
  assert.ok(client.includes('autoRefreshToken: true'));
  assert.ok(client.includes('detectSessionInUrl: true'));
});

test('PR-07B Security: no service_role, no hardcoded production domains, no dev auth bypass, no manual password storage', () => {
  const files = [
    path.join(ROOT, 'src', 'services', 'supabaseClient.ts'),
    path.join(ROOT, 'src', 'contexts', 'AuthContext.tsx'),
    path.join(ROOT, 'src', 'components', 'AccountBackupPanel.tsx'),
    path.join(ROOT, 'src', 'utils', 'authFlowHelpers.ts'),
  ];
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    assert.ok(!/service_role/i.test(src), `service_role found in ${f}`);
    assert.ok(!/localStorage\.setItem\([^)]*password/i.test(src), `manual password storage in ${f}`);
    assert.ok(!/mock_auth|dev_auth|bypassAuth/i.test(src), `dev auth bypass in ${f}`);
    assert.ok(!/https?:\/\/[a-z0-9-]+\.vercel\.app/i.test(src), `hardcoded vercel domain in ${f}`);
  }
});
