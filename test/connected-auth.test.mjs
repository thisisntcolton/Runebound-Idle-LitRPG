import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createAccountHandler } from '../api/_lib/connected-auth.js';

const env = {
  CW_APP_ORIGIN: 'https://idle.example',
  CW_SUPABASE_URL: 'https://test.supabase.co',
  CW_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_fixture',
  CW_GOOGLE_ENABLED: 'true',
};
const origin = env.CW_APP_ORIGIN;
const account = { id: '6dca2e1c-63d0-4ed9-8228-9da817ef2414', email_confirmed_at: '2026-12-22T00:00:00Z' };
const tokens = { user: account, access_token: 'access-fixture', refresh_token: 'refresh-fixture', expires_in: 3600 };
const profile = { id: account.id, username: 'gruk', created_at: account.email_confirmed_at, avatar_url: null };
const email = 'gruk@example.com', password = 'password-fixture';
const call = (action, data = {}, headers = {}) => new Request(origin + '/api/account', {
  method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers },
  body: JSON.stringify({ action, ...data }),
});
const cookies = response => response.headers.getSetCookie();
function fixture(routes, settings = env) {
  const calls = [];
  const handler = createAccountHandler({ env: settings, requestProvider: async (url, options) => {
    const path = new URL(url);
    assert.equal(path.origin, env.CW_SUPABASE_URL);
    assert.equal(options.redirect, 'error');
    const key = options.method + ' ' + path.pathname;
    const row = { path, method: options.method, headers: options.headers, body: options.body ? JSON.parse(options.body) : null };
    calls.push(row);
    if (!Object.hasOwn(routes, key)) throw new Error('Unexpected upstream action');
    const route = routes[key];
    return typeof route === 'function' ? route(row) : Response.json(route);
  } });
  return { handler, calls };
}

test('missing configuration, untrusted origins and large requests fail closed', async () => {
  const missing = createAccountHandler({ env: {} });
  assert.equal((await missing(call('status'))).status, 503);
  const { handler, calls } = fixture({});
  const rejected = await handler(call('register', { email, password }, { Origin: 'https://wrong.example' }));
  assert.equal(rejected.status, 403);
  assert.equal((await handler(call('register', { email, password: 'x'.repeat(5000) }))).status, 413);
  assert.equal((await handler(call('login', { email, password }, { 'Content-Type': 'text/plain' }))).status, 415);
  assert.equal(calls.length, 0);
});

test('registration and recovery redact provider responses and do not issue sessions', async () => {
  const { handler, calls } = fixture({
    'POST /auth/v1/signup': () => Response.json({ error_code: 'user_already_exists', message: 'private upstream diagnostic' }, { status: 422 }),
    'POST /auth/v1/recover': {},
  });
  for (const action of ['register', 'recover']) {
    const response = await handler(call(action, { email, password }));
    assert.deepEqual(await response.json(), { emailSent: true });
    assert.deepEqual(cookies(response), []);
  }
  assert.deepEqual(calls[0].body, { email, password });
  assert.deepEqual(calls[1].body, { email });
  assert.equal((await handler(call('register', { email, password: 'short' }))).status, 400);
});

test('verified email login returns profile and protected session cookies; unverified login does not', async () => {
  let verified = true;
  const { handler, calls } = fixture({
    'POST /auth/v1/token': () => Response.json(verified ? tokens : { ...tokens, user: { id: account.id } }),
    'GET /rest/v1/ir_account_profiles': [{ ...profile, unrelated: 'private' }],
  });
  const response = await handler(call('login', { email, password }));
  assert.deepEqual(await response.json(), { profile });
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.ok(cookies(response).some(value => value.startsWith('__Host-ir_cw_access=access-fixture;')));
  assert.ok(cookies(response).some(value => value.startsWith('__Host-ir_cw_refresh=refresh-fixture;')));
  assert.ok(cookies(response).every(value => /Path=\/; HttpOnly; SameSite=Lax; Max-Age=\d+; Secure$/.test(value)));
  assert.equal(calls[1].headers.Authorization, 'Bearer access-fixture');
  verified = false;
  const rejected = await handler(call('login', { email, password }));
  assert.deepEqual(await rejected.json(), { error: 'verify_email' });
  assert.deepEqual(cookies(rejected), []);
});

test('session refresh verifies persisted identity and logout revokes upstream and clears each scoped cookie', async () => {
  const { handler, calls } = fixture({
    'POST /auth/v1/token': tokens,
    'GET /auth/v1/user': account,
    'GET /rest/v1/ir_account_profiles': [profile],
    'POST /auth/v1/logout': () => new Response(null, { status: 204 }),
  });
  const persisted = await handler(call('status', {}, { cookie: '__Host-ir_cw_refresh=prior-token' }));
  assert.deepEqual(await persisted.json(), { google: true, profile });
  assert.equal(calls[0].path.searchParams.get('grant_type'), 'refresh_token');
  assert.deepEqual(calls[0].body, { refresh_token: 'prior-token' });
  const logout = await handler(call('logout', {}, { cookie: '__Host-ir_cw_access=access-fixture' }));
  assert.deepEqual(await logout.json(), { profile: null, revoked: true });
  assert.equal(calls.at(-1).path.searchParams.get('scope'), 'local');
  assert.equal(cookies(logout).filter(value => value.includes('Max-Age=0')).length, 4);
});

test('email verification and recovery use a proof; recovery cannot act as a hub session', async () => {
  const { handler, calls } = fixture({
    'POST /auth/v1/verify': tokens,
    'GET /rest/v1/ir_account_profiles': [profile],
    'PUT /auth/v1/user': account,
    'POST /auth/v1/logout': () => new Response(null, { status: 204 }),
  });
  const hash = 'x'.repeat(56);
  const verified = await handler(call('verify', { type: 'signup', hash }));
  assert.deepEqual(await verified.json(), { profile });
  assert.deepEqual(calls[0].body, { token_hash: hash, type: 'email' });
  const recovery = await handler(call('verify', { type: 'recovery', hash }));
  assert.deepEqual(await recovery.json(), { recovery: true });
  assert.equal(cookies(recovery).length, 1);
  const cookie = cookies(recovery)[0].split(';')[0];
  assert.match(cookie, /^__Host-ir_cw_recovery=/);
  assert.deepEqual(await (await handler(call('status', {}, { cookie }))).json(), { profile: null, google: true });
  assert.equal((await handler(call('reset', { password }, { cookie: '__Host-ir_cw_access=wrong-purpose' }))).status, 401);
  const reset = await handler(call('reset', { password }, { cookie }));
  assert.deepEqual(await reset.json(), { reset: true, revoked: true });
  assert.deepEqual(calls.at(-2).body, { password });
  assert.equal(calls.at(-1).path.searchParams.get('scope'), 'global');
});

test('Google exchanges only a cookie-bound PKCE proof and redirects to the configured hub', async () => {
  const { handler, calls } = fixture({ 'POST /auth/v1/token': tokens });
  const start = await handler(call('google'));
  const authorize = new URL((await start.json()).redirect);
  const cookie = cookies(start)[0].split(';')[0];
  const verifier = cookie.split('=')[1];
  assert.equal(authorize.origin, env.CW_SUPABASE_URL);
  assert.equal(authorize.searchParams.get('provider'), 'google');
  assert.equal(authorize.searchParams.get('redirect_to'), origin + '/api/account?callback=google');
  assert.equal(authorize.searchParams.get('code_challenge'), createHash('sha256').update(verifier).digest('base64url'));
  const code = 'ab1d2c3d-26d5-4016-8dca-75ca730d252f';
  const callback = origin + '/api/account?callback=google&code=' + code + '&next=https://wrong.example';
  assert.equal((await handler(new Request(callback))).headers.get('location'), origin + '/#account-link-error');
  assert.equal(calls.length, 0);
  const done = await handler(new Request(callback, { headers: { cookie } }));
  assert.equal(done.status, 303);
  assert.equal(done.headers.get('location'), origin + '/#account-profile');
  assert.deepEqual(calls[0].body, { auth_code: code, code_verifier: verifier });
});

test('username claims are normalized, scoped to verified ID, and duplicate claims return a safe error', async () => {
  let taken = false;
  const { handler, calls } = fixture({
    'GET /auth/v1/user': account,
    'PATCH /rest/v1/ir_account_profiles': () => taken
      ? Response.json({ code: '23505', details: 'private duplicate key' }, { status: 409 })
      : Response.json([profile]),
  });
  const headers = { cookie: '__Host-ir_cw_access=access-fixture' };
  const response = await handler(call('username', { username: ' GRUK ', id: 'other-account' }, headers));
  assert.deepEqual(await response.json(), { profile });
  assert.equal(calls[1].path.searchParams.get('id'), 'eq.' + account.id);
  assert.deepEqual(calls[1].body, { username: 'gruk' });
  taken = true;
  assert.deepEqual(await (await handler(call('username', { username: 'gruk' }, headers))).json(), { error: 'username_taken' });
  assert.equal((await handler(call('username', { username: 'gruk' }))).status, 401);
});

test('provider rate limits and outages have safe public errors', async () => {
  let code = 429;
  const { handler } = fixture({ 'POST /auth/v1/token': () => Response.json({ message: 'private' }, { status: code }) });
  assert.deepEqual(await (await handler(call('login', { email, password }))).json(), { error: 'try_later' });
  code = 502;
  assert.deepEqual(await (await handler(call('login', { email, password }))).json(), { error: 'account_unavailable' });
});
