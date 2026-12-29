// ============================================================
// API integration tests — real handlers, real SQL, real Postgres.
// Run: node --import ./test/register.mjs test/api.test.mjs
// ============================================================
import assert from 'node:assert';
import { xpForLevel } from '../src/core/xp.js';

const results = [];
function test(name, fn) { results.push({ name, fn }); }
const req = (url, opts = {}) => new Request(`http://localhost:3000${url}`, opts);

// --- helpers -------------------------------------------------
function cookiesFrom(response) {
  const raw = response.headers.getSetCookie?.() || [];
  return raw.map(c => c.split(';')[0]).join('; ');
}

function makeSave(overrides = {}) {
  return {
    version: 1,
    lastSeen: Date.now(),
    gold: 5000,
    lifetimeGold: 42000,
    shards: 7,
    ascensions: 2,
    skills: {
      woodcutting: { xp: xpForLevel(50) },   // 50
      mining:      { xp: xpForLevel(40) },   // 40
      fishing:     { xp: xpForLevel(30) },   // 30
      smithing:    { xp: xpForLevel(20) },   // 20
      cooking:     { xp: xpForLevel(10) },   // 10
      attack:      { xp: xpForLevel(60) },   // 60
      strength:    { xp: xpForLevel(60) },   // 60
      defense:     { xp: xpForLevel(45) },   // 45
      hitpoints:   { xp: xpForLevel(55) },   // 55
      alchemy:     { xp: xpForLevel(12) },   // 12  → original ten total 382; three new skills default to 1
    },
    stats: { kills: 1200, deaths: 3, actions: 900, bossKills: 4, itemsSold: 50, highestDamage: 88 },
    quests: { completed: { status_awake: true, first_paycheck: true, sharp_edges: true }, progress: {}, seenOffers: {} },
    inventory: { oak_log: 12 },
    ending: null,
    ...overrides,
  };
}

// Test fixtures use dedicated user ids so runs are repeatable and never
// touch real data. Wiped before each run.
const TEST_USERS = ['github:1001', 'google:2002', 'github:3003'];

async function resetFixtures() {
  const { db, ensureSchema } = await import('../api/_lib/db.js');
  await ensureSchema();
  const sql = db();
  for (const id of TEST_USERS) {
    await sql`DELETE FROM town_gifts WHERE to_user = ${id} OR from_user = ${id}`;
    await sql`DELETE FROM towns WHERE user_id = ${id}`;
    await sql`DELETE FROM leaderboard WHERE user_id = ${id}`;
    await sql`DELETE FROM saves WHERE user_id = ${id}`;
    await sql`DELETE FROM users WHERE id = ${id}`;
  }
}

// =============================================================
test('validate: rejects non-objects and oversized saves', async () => {
  const { validateSave } = await import('../api/_lib/validate.js');
  assert.equal(validateSave(null).ok, false);
  assert.equal(validateSave('nope').ok, false);
  assert.equal(validateSave([]).ok, false);
  assert.equal(validateSave({}).ok, false, 'save with no skills must fail');

  const huge = makeSave({ junk: 'x'.repeat(600 * 1024) });
  const res = validateSave(huge);
  assert.equal(res.ok, false);
  assert.match(res.error, /too large/);
});

test('validate: derives total level from XP, not from client claims', async () => {
  const { validateSave } = await import('../api/_lib/validate.js');
  // Client lies about its standing in every way it can
  const cheeky = makeSave({ totalLevel: 891, combatLevel: 999, derived: { totalLevel: 891 } });
  const res = validateSave(cheeky);
  assert.equal(res.ok, true);
  assert.equal(res.derived.totalLevel, 385, 'total level must be recomputed from raw XP');
  assert.equal(res.derived.combatLevel, Math.floor((60 + 60 + 45 + 55) / 3));
  assert.equal(res.derived.questsDone, 3);
  assert.equal(res.derived.cyclebreaker, false);
});

test('validate: clamps negative / infinite / absurd numbers', async () => {
  const { validateSave } = await import('../api/_lib/validate.js');
  const nasty = makeSave({
    gold: -999,
    lifetimeGold: Infinity,
    shards: 1e30,
    ascensions: NaN,
    skills: { ...makeSave().skills, mining: { xp: -50 } },
  });
  const res = validateSave(nasty);
  assert.equal(res.ok, true);
  assert.equal(res.save.gold, 0, 'negative gold clamps to 0');
  assert.ok(Number.isFinite(res.save.lifetimeGold), 'Infinity is rejected');
  assert.ok(res.save.shards <= 1e9, 'absurd shards are capped');
  assert.equal(res.save.ascensions, 0, 'NaN clamps to 0');
  assert.equal(res.save.skills.mining.xp, 0, 'negative xp clamps to 0');
});

test('validate: flags the Cyclebreaker ending', async () => {
  const { validateSave } = await import('../api/_lib/validate.js');
  const res = validateSave(makeSave({ ending: 'broken' }));
  assert.equal(res.derived.cyclebreaker, true);
});

test('validate: accepts known titles, strips invented ones', async () => {
  const { validateSave } = await import('../api/_lib/validate.js');
  const legit = validateSave(makeSave({ activeTitle: 'Cyclebreaker' }));
  assert.equal(legit.derived.title, 'Cyclebreaker');
  const forged = validateSave(makeSave({ activeTitle: 'Supreme Leader of the Database' }));
  assert.equal(forged.derived.title, null, 'made-up titles are stripped');
  const none = validateSave(makeSave());
  assert.equal(none.derived.title, null);
});

test('session: signed tokens round-trip and reject tampering', async () => {
  const { encodeToken, decodeToken } = await import('../api/_lib/session.js');
  const token = encodeToken({ uid: 'github:123', iat: Math.floor(Date.now() / 1000) });
  assert.equal(decodeToken(token).uid, 'github:123');

  const [body] = token.split('.');
  assert.equal(decodeToken(`${body}.forgedsignature`), null, 'bad signature rejected');
  assert.equal(decodeToken('garbage'), null);
  assert.equal(decodeToken(null), null);

  const expired = encodeToken({ uid: 'x', iat: Math.floor(Date.now() / 1000) - 99999 });
  assert.equal(decodeToken(expired, 60), null, 'expired token rejected');
});

test('auth: login redirects to provider with signed state + nonce cookie', async () => {
  const { GET } = await import('../api/auth/login.js');
  const res = await GET(req('/api/auth/login?provider=github'));
  assert.equal(res.status, 302);

  const loc = new URL(res.headers.get('location'));
  assert.equal(loc.origin + loc.pathname, 'https://github.com/login/oauth/authorize');
  assert.equal(loc.searchParams.get('client_id'), 'test-github-id');
  assert.equal(loc.searchParams.get('redirect_uri'), 'http://localhost:3000/api/auth/callback');
  assert.equal(loc.searchParams.get('response_type'), 'code');
  assert.ok(loc.searchParams.get('state'), 'state present');
  assert.match(res.headers.get('set-cookie'), /rb_oauth=/, 'CSRF nonce cookie set');

  // state must decode to the right provider
  const { decodeToken } = await import('../api/_lib/session.js');
  assert.equal(decodeToken(loc.searchParams.get('state'), 600).p, 'github');
});

test('auth: login rejects unknown / unconfigured providers', async () => {
  const { GET } = await import('../api/auth/login.js');
  const res = await GET(req('/api/auth/login?provider=myspace'));
  assert.equal(res.status, 400);
});

test('auth: callback rejects a mismatched CSRF nonce', async () => {
  const { GET } = await import('../api/auth/callback.js');
  const { encodeToken } = await import('../api/_lib/session.js');
  const state = encodeToken({ p: 'github', n: 'the-real-nonce', iat: Math.floor(Date.now() / 1000) });
  const res = await GET(req(`/api/auth/callback?code=abc&state=${state}`, {
    headers: { cookie: 'rb_oauth=a-different-nonce' },
  }));
  assert.equal(res.status, 302);
  assert.match(res.headers.get('location'), /auth_error=state_mismatch/);
});

test('auth: callback rejects a forged state token', async () => {
  const { GET } = await import('../api/auth/callback.js');
  const res = await GET(req('/api/auth/callback?code=abc&state=totally.forged', {
    headers: { cookie: 'rb_oauth=whatever' },
  }));
  assert.match(res.headers.get('location'), /auth_error=bad_state/);
});

test('me: returns null user when signed out, lists configured providers', async () => {
  const { GET } = await import('../api/me.js');
  const res = await GET(req('/api/me'));
  const data = await res.json();
  assert.equal(data.user, null);
  assert.deepEqual(data.providers.sort(), ['github', 'google']);
});

test('save: requires authentication', async () => {
  const { GET, POST } = await import('../api/save.js');
  assert.equal((await GET(req('/api/save'))).status, 401);
  assert.equal((await POST(req('/api/save', { method: 'POST', body: '{}' }))).status, 401);
});

test('save + leaderboard: full round-trip with a real user', async () => {
  const { db, ensureSchema } = await import('../api/_lib/db.js');
  const { sessionCookie } = await import('../api/_lib/session.js');
  const savedApi = await import('../api/save.js');
  const lbApi = await import('../api/leaderboard.js');
  const meApi = await import('../api/me.js');

  await ensureSchema();
  const sql = db();
  const userId = 'github:1001';
  await sql`INSERT INTO users (id, provider, provider_id, display_name, avatar_url)
            VALUES (${userId}, 'github', '1001', 'Testfang the Bold', null)
            ON CONFLICT (id) DO NOTHING`;

  const cookie = sessionCookie({ id: userId }).split(';')[0];
  const auth = { cookie };

  // /api/me now resolves the user
  const meData = await (await meApi.GET(req('/api/me', { headers: auth }))).json();
  assert.equal(meData.user.name, 'Testfang the Bold');

  // No save yet
  let getRes = await savedApi.GET(req('/api/save', { headers: auth }));
  assert.equal((await getRes.json()).save, null);

  // Push a save
  const postRes = await savedApi.POST(req('/api/save', {
    method: 'POST',
    headers: { ...auth, 'content-type': 'application/json' },
    body: JSON.stringify({ save: makeSave({ totalLevel: 891 }) }),
  }));
  const postData = await postRes.json();
  assert.equal(postRes.status, 200);
  assert.equal(postData.ok, true);
  assert.equal(postData.summary.totalLevel, 385, 'server-derived, ignoring the claimed 891');

  // Pull it back
  getRes = await savedApi.GET(req('/api/save', { headers: auth }));
  const loaded = await getRes.json();
  assert.equal(loaded.save.gold, 5000);
  assert.equal(loaded.save.inventory.oak_log, 12);
  assert.ok(loaded.clientUpdatedAt > 0, 'client timestamp persisted');

  // Leaderboard reflects derived values and marks "you"
  const lbData = await (await lbApi.GET(req('/api/leaderboard?board=total_level', { headers: auth }))).json();
  const me = lbData.entries.find(e => e.you);
  assert.ok(me, 'signed-in player appears on the board');
  assert.equal(me.name, 'Testfang the Bold');
  assert.equal(me.totalLevel, 385);
  assert.equal(me.shards, 7);
  assert.equal(me.bossKills, 4);
  assert.equal(me.questsDone, 3);
});

test('save: throttles rapid writes', async () => {
  const { sessionCookie } = await import('../api/_lib/session.js');
  const savedApi = await import('../api/save.js');
  const cookie = sessionCookie({ id: 'github:1001' }).split(';')[0];
  const res = await savedApi.POST(req('/api/save', {
    method: 'POST',
    headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ save: makeSave() }),   // no force → should be throttled
  }));
  assert.equal(res.status, 429);
  assert.equal((await res.json()).throttled, true);
});

test('save: rejects malformed bodies', async () => {
  const { sessionCookie } = await import('../api/_lib/session.js');
  const savedApi = await import('../api/save.js');
  const cookie = sessionCookie({ id: 'github:1001' }).split(';')[0];

  const badJson = await savedApi.POST(req('/api/save', {
    method: 'POST', headers: { cookie }, body: 'not json at all',
  }));
  assert.equal(badJson.status, 400);

  const noSkills = await savedApi.POST(req('/api/save', {
    method: 'POST', headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ save: { gold: 1 }, force: true }),
  }));
  assert.equal(noSkills.status, 400);
});

test('leaderboard: ranks multiple players and supports every board', async () => {
  const { db } = await import('../api/_lib/db.js');
  const { sessionCookie } = await import('../api/_lib/session.js');
  const savedApi = await import('../api/save.js');
  const lbApi = await import('../api/leaderboard.js');
  const sql = db();

  // A stronger rival, and a Cyclebreaker
  const rivals = [
    { id: 'google:2002', name: 'Ashwalker', save: makeSave({
        skills: Object.fromEntries(Object.keys(makeSave().skills).map(k => [k, { xp: xpForLevel(80) }])),
        shards: 40, lifetimeGold: 9_000_000, stats: { bossKills: 90 } }) },
    { id: 'github:3003', name: 'Nine', save: makeSave({ ending: 'broken', ascensions: 9, shards: 25 }) },
  ];
  for (const r of rivals) {
    await sql`INSERT INTO users (id, provider, provider_id, display_name)
              VALUES (${r.id}, ${r.id.split(':')[0]}, ${r.id.split(':')[1]}, ${r.name})
              ON CONFLICT (id) DO NOTHING`;
    const cookie = sessionCookie({ id: r.id }).split(';')[0];
    const res = await savedApi.POST(req('/api/save', {
      method: 'POST', headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ save: r.save, force: true }),
    }));
    assert.equal(res.status, 200, `${r.name} save should succeed`);
  }

  const byLevel = await (await lbApi.GET(req('/api/leaderboard?board=total_level'))).json();
  assert.equal(byLevel.entries[0].name, 'Ashwalker', 'highest total level ranks first');
  assert.equal(byLevel.entries[0].rank, 1);
  assert.ok(byLevel.entries.length >= 3);

  const byGold = await (await lbApi.GET(req('/api/leaderboard?board=lifetime_gold'))).json();
  assert.equal(byGold.entries[0].name, 'Ashwalker');

  const breakers = await (await lbApi.GET(req('/api/leaderboard?board=cyclebreakers'))).json();
  assert.equal(breakers.entries.length, 1, 'only Cyclebreakers listed');
  assert.equal(breakers.entries[0].name, 'Nine');
  assert.equal(breakers.entries[0].cyclebreaker, true);

  for (const board of ['shards', 'boss_kills']) {
    const res = await lbApi.GET(req(`/api/leaderboard?board=${board}`));
    assert.equal(res.status, 200, `${board} board loads`);
  }

  const bad = await lbApi.GET(req('/api/leaderboard?board=DROP TABLE users'));
  assert.equal(bad.status, 400, 'unknown board rejected');

  // tables intact
  const check = await sql`SELECT count(*)::int AS n FROM users`;
  assert.ok(check[0].n >= 3, 'users table survived');
});

test('leaderboard: reports the players own rank when outside the top list', async () => {
  const { sessionCookie } = await import('../api/_lib/session.js');
  const lbApi = await import('../api/leaderboard.js');
  const cookie = sessionCookie({ id: 'github:1001' }).split(';')[0];
  const data = await (await lbApi.GET(req('/api/leaderboard?board=total_level', { headers: { cookie } }))).json();
  assert.ok(data.self, 'self standing included');
  assert.equal(data.self.you, true);
  assert.ok(data.self.rank >= 1);
});

test('save: DELETE clears cloud save and leaderboard entry', async () => {
  const { db } = await import('../api/_lib/db.js');
  const { sessionCookie } = await import('../api/_lib/session.js');
  const savedApi = await import('../api/save.js');
  const cookie = sessionCookie({ id: 'github:3003' }).split(';')[0];

  const res = await savedApi.DELETE(req('/api/save', { method: 'DELETE', headers: { cookie } }));
  assert.equal(res.status, 200);

  const sql = db();
  const rows = await sql`SELECT * FROM saves WHERE user_id = 'github:3003'`;
  assert.equal(rows.length, 0);
  const lb = await sql`SELECT * FROM leaderboard WHERE user_id = 'github:3003'`;
  assert.equal(lb.length, 0);
});

test('logout clears the session cookie', async () => {
  const { POST } = await import('../api/auth/logout.js');
  const res = await POST(req('/api/auth/logout', { method: 'POST' }));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('set-cookie'), /rb_session=;/);
  assert.match(res.headers.get('set-cookie'), /Max-Age=0/);
});

// =============================================================
// TOWNS — the one surface where one player's data reaches another's screen.
// =============================================================
async function seedUser(id, name) {
  const { db, ensureSchema } = await import('../api/_lib/db.js');
  await ensureSchema();
  const sql = db();
  await sql`INSERT INTO users (id, provider, provider_id, display_name, avatar_url)
            VALUES (${id}, 'github', ${id.split(':')[1]}, ${name}, null)
            ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name`;
  const { sessionCookie } = await import('../api/_lib/session.js');
  return { cookie: sessionCookie({ id }).split(';')[0] };
}

test('town: publish requires a session, and rebuilds the snapshot it is sent', async () => {
  const townApi = await import('../api/town.js');

  const anon = await townApi.PUT(req('/api/town', {
    method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ snapshot: {} }),
  }));
  assert.equal(anon.status, 401, 'publishing without a session must be refused');

  const { cookie } = await seedUser('github:1001', 'Testfang the Bold');
  const res = await townApi.PUT(req('/api/town', {
    method: 'PUT', headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ snapshot: {
      townName: 'Hearthwick 2',              // spaces and digits must SURVIVE
      townLevel: 7, era: 1, ascensions: 3,
      plots: Array.from({ length: 40 }, () => ({ building: 'lumber_yard', level: 99 })),
      home: { level: 99, placed: { hearth: ['plain_chair', 'straw_bed'] }, sets: ['hearthwick'] },
      residents: [{ id: 'marrow', bond: 900 }],
      legacy: [{ name: 'Older You', cycle: 2, className: 'Rogue', classIcon: '🗡️',
                 title: 'the Quiet', charLevel: 61 }],
      secretField: 'should not survive',
    } }),
  }));
  assert.equal(res.status, 200);
  const { snapshot } = await res.json();

  assert.equal(snapshot.townName, 'Hearthwick 2',
    'the sanitiser must not eat spaces or digits out of a town name');
  assert.equal(snapshot.secretField, undefined, 'unknown fields are dropped, not passed through');
  assert.equal(snapshot.plots.length, 18, 'plot list is count-capped');
  assert.equal(snapshot.plots[0].level, 20, 'plot level is clamped');
  assert.equal(snapshot.home.level, 8, 'house level is clamped to the real maximum');
  assert.equal(snapshot.residents[0].bond, 100, 'bond is clamped');
  assert.equal(snapshot.legacy[0].charLevel, 61);
});

test('town: a snapshot cannot carry markup into somebody elses game', async () => {
  const townApi = await import('../api/town.js');
  const { cookie } = await seedUser('github:1001', 'Testfang the Bold');
  const res = await townApi.PUT(req('/api/town', {
    method: 'PUT', headers: { cookie, 'content-type': 'application/json' },
    body: JSON.stringify({ snapshot: {
      townName: '<b>Ok Town 3',
      legacy: [{ name: '<script>bad</script>', cycle: 1 }],
    } }),
  }));
  const { snapshot } = await res.json();
  assert.ok(!/[<>]/.test(snapshot.townName), `angle brackets survived: ${snapshot.townName}`);
  assert.ok(!/[<>]/.test(snapshot.legacy[0].name));
  assert.ok(snapshot.townName.includes('Ok Town 3'),
    `the readable part must survive: ${snapshot.townName}`);
});

test('town: visiting fetches a published town, and unknown towns are empty not errors', async () => {
  const townApi = await import('../api/town.js');
  await seedUser('github:1001', 'Testfang the Bold');

  const found = await (await townApi.GET(req('/api/town?user=github:1001'))).json();
  assert.equal(found.town.userId, 'github:1001');
  assert.equal(found.town.name, 'Testfang the Bold');
  assert.ok(found.town.snapshot.townName);

  const missing = await (await townApi.GET(req('/api/town?user=github:9999'))).json();
  assert.equal(missing.town, null, 'a town nobody has published is null, not a 500');
});

test('town: gifts land once per person per day, and claiming is not replayable', async () => {
  const townApi = await import('../api/town.js');
  const { db } = await import('../api/_lib/db.js');
  const sql = db();

  const owner = 'github:1001';
  const { cookie: giverCookie } = await seedUser('google:2002', 'Wren of Hollow');
  await seedUser(owner, 'Testfang the Bold');
  await sql`DELETE FROM town_gifts WHERE to_user = ${owner}`;

  const gift = () => townApi.POST(req(`/api/town?gift=${owner}`, {
    method: 'POST', headers: { cookie: giverCookie, 'content-type': 'application/json' },
    body: JSON.stringify({ note: 'Nice hearth.' }),
  }));

  assert.equal((await gift()).status, 200);
  assert.equal((await gift()).status, 429, 'a doorstep is not a mailbox');

  const self = await townApi.POST(req(`/api/town?gift=google:2002`, {
    method: 'POST', headers: { cookie: giverCookie, 'content-type': 'application/json' },
    body: JSON.stringify({ note: 'hi me' }),
  }));
  assert.equal(self.status, 400, 'you cannot leave a gift at your own door');

  const ownerCookie = (await seedUser(owner, 'Testfang the Bold')).cookie;
  const waiting = await (await townApi.GET(req('/api/town', { headers: { cookie: ownerCookie } }))).json();
  assert.equal(waiting.gifts.length, 1);
  assert.equal(waiting.gifts[0].from_name, 'Wren of Hollow');

  const claimed = await (await townApi.DELETE(req('/api/town', {
    method: 'DELETE', headers: { cookie: ownerCookie } }))).json();
  assert.equal(claimed.claimed.length, 1);

  // The reward is granted client-side off this list, so a second claim
  // returning the same rows would mint shards forever.
  const again = await (await townApi.DELETE(req('/api/town', {
    method: 'DELETE', headers: { cookie: ownerCookie } }))).json();
  assert.equal(again.claimed.length, 0, 'claiming twice must yield nothing the second time');
});

test('town: gifts require a session', async () => {
  const townApi = await import('../api/town.js');
  const res = await townApi.POST(req('/api/town?gift=github:1001', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }));
  assert.equal(res.status, 401);
  const del = await townApi.DELETE(req('/api/town', { method: 'DELETE' }));
  assert.equal(del.status, 401);
});

// ---------- Full reset ----------

test('reset: starts one account over, and no older save can come back', async () => {
  const saveApi = await import('../api/save.js');
  const townApi = await import('../api/town.js');
  const { sessionCookie } = await import('../api/_lib/session.js');
  const { db } = await import('../api/_lib/db.js');
  const sql = db();
  const me = 'github:3003', other = 'google:2002';
  for (const id of [me, other]) {
    await sql`INSERT INTO users (id, provider, provider_id, display_name)
              VALUES (${id}, 'x', ${id}, 'Tester') ON CONFLICT (id) DO NOTHING`;
    await sql`DELETE FROM saves WHERE user_id = ${id}`;
  }
  const cookie = id => sessionCookie({ id }).split(';')[0];
  const call = async (api, method, path, body, id = me) => {
    const res = await api[method](req(path, { method, headers: { 'content-type': 'application/json', ...(id ? { cookie: cookie(id) } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}) }));
    return { status: res.status, ...(await res.json()) };
  };
  const post = (body, id) => call(saveApi, 'POST', '/api/save', body, id);
  const publish = (body, id) => call(townApi, 'PUT', '/api/town', body, id);
  const count = async (table, id) => Number((table === 'towns'
    ? await sql`SELECT count(*) AS n FROM towns WHERE user_id = ${id}`
    : await sql`SELECT count(*) AS n FROM leaderboard WHERE user_id = ${id}`)[0].n);

  const first = await post({ save: makeSave(), force: true });
  await post({ save: makeSave(), force: true }, other);
  await publish({ snapshot: { townName: 'Old' } });
  await publish({ snapshot: { townName: 'Neighbour' } }, other);

  assert.equal((await post({ action: 'reset', confirm: 'RESET RUNEBOUND', revision: first.revision }, null)).status, 401);
  assert.equal((await post({ action: 'reset', confirm: 'yes', revision: first.revision })).status, 400);
  assert.equal((await post({ action: 'reset', confirm: 'RESET RUNEBOUND', revision: first.revision - 1 })).status, 409);
  assert.equal((await call(saveApi, 'GET', '/api/save')).save.gold, 5000, 'refusals change nothing');

  const reset = await post({ action: 'reset', confirm: 'RESET RUNEBOUND', revision: first.revision });
  assert.equal(reset.status, 200);
  assert.ok(reset.revision > first.revision);
  const stored = await call(saveApi, 'GET', '/api/save');
  assert.equal(stored.save.gold, 0);
  assert.equal(stored.save.shards, 0);
  assert.equal(stored.save.skills.woodcutting.xp, 0);
  assert.equal(stored.save.resetEpoch, reset.save.resetEpoch);
  assert.equal(await count('leaderboard', me), 0);
  assert.equal(await count('towns', me), 0);

  // A write that was already in flight, a device that has just fetched the
  // current revision, and a client too old to know about any of this.
  for (const revision of [first.revision, reset.revision, null]) {
    const stale = await post({ save: makeSave(), force: true, revision });
    assert.equal(stale.status, 409);
    assert.equal(stale.error, 'save_reset');
  }
  assert.equal((await publish({ snapshot: { townName: 'Old' } })).status, 409, 'nor can the old town');
  assert.equal(await count('towns', me), 0);

  // The new character plays on, syncs and publishes normally.
  const epoch = reset.save.resetEpoch;
  const played = await post({ save: makeSave({ gold: 7, resetEpoch: epoch }), force: true, revision: reset.revision });
  assert.equal(played.status, 200);
  assert.equal((await publish({ snapshot: { townName: 'New' }, resetEpoch: epoch })).status, 200);

  // Resetting again still moves forward.
  const again = await post({ action: 'reset', confirm: 'reset runebound', revision: played.revision });
  assert.ok(again.save.resetEpoch > epoch);

  // The neighbour never noticed, and the account itself is still there.
  assert.equal((await call(saveApi, 'GET', '/api/save', null, other)).save.gold, 5000);
  assert.equal(await count('leaderboard', other), 1);
  assert.equal(await count('towns', other), 1);
  assert.equal((await sql`SELECT 1 FROM users WHERE id = ${me}`).length, 1);
});

test('reset: works for an account with nothing saved, and a signed-out reset wins only by choice', async () => {
  const saveApi = await import('../api/save.js');
  const { sessionCookie } = await import('../api/_lib/session.js');
  const { db } = await import('../api/_lib/db.js');
  const sql = db();
  const me = 'github:3003';
  const post = async body => {
    const res = await saveApi.POST(req('/api/save', { method: 'POST',
      headers: { 'content-type': 'application/json', cookie: sessionCookie({ id: me }).split(';')[0] }, body: JSON.stringify(body) }));
    return { status: res.status, ...(await res.json()) };
  };
  await sql`DELETE FROM saves WHERE user_id = ${me}`;
  const empty = await post({ action: 'reset', confirm: 'RESET RUNEBOUND', revision: null });
  assert.equal(empty.status, 200);

  await sql`INSERT INTO towns (user_id, display_name, snapshot) VALUES (${me}, 'T', '{}') ON CONFLICT (user_id) DO NOTHING`;
  const kept = await post({ save: makeSave({ gold: 1, resetEpoch: empty.save.resetEpoch + 5000 }), force: true, revision: empty.revision });
  assert.equal(kept.status, 200);
  assert.equal((await sql`SELECT 1 FROM towns WHERE user_id = ${me}`).length, 0, 'the older town goes with it');
});

// ---------- Towns with districts ----------

test('dominion: once it is in use, an older page can neither fetch nor overwrite it', async () => {
  const saveApi = await import('../api/save.js');
  const { sessionCookie } = await import('../api/_lib/session.js');
  const { db } = await import('../api/_lib/db.js');
  const me = 'github:3003', cookie = sessionCookie({ id: me }).split(';')[0];
  const call = async (method, path, body) => {
    const res = await saveApi[method](req(path, { method, headers: { 'content-type': 'application/json', cookie }, body: body && JSON.stringify(body) }));
    return { status: res.status, ...(await res.json()) };
  };
  await db()`DELETE FROM saves WHERE user_id = ${me}`;
  const post = (dominion, client, revision) => call('POST', '/api/save', { save: makeSave(dominion ? { dominion } : {}), force: true, revision, client });
  const before = await post({ v: 1, since: 0 }, 3, null); assert.equal(before.status, 200);
  const full = { v: 1, since: 1799109901000, specialists: { mining: { rank: 2 } }, guild: { level: 2, people: { a1: { xp: 5 } }, missions: {} } };
  assert.equal((await post(full, 3, before.revision)).status, 426);
  const kept = await post(full, 4, before.revision); assert.equal(kept.status, 200);
  assert.equal((await call('GET', '/api/save?client=3')).status, 426);
  assert.equal((await post(null, 3, kept.revision)).status, 426, 'not even with a save that never had it');
  assert.deepEqual((await call('GET', '/api/save?client=4')).save.dominion, full);
});

test('realms: once somebody has been through the door, an older page can neither fetch nor overwrite', async () => {
  const saveApi = await import('../api/save.js');
  const { sessionCookie } = await import('../api/_lib/session.js');
  const { db } = await import('../api/_lib/db.js');
  const sql = db(), me = 'github:3003', cookie = sessionCookie({ id: me }).split(';')[0];
  const call = async (method, path, body) => {
    const res = await saveApi[method](req(path, { method, headers: { 'content-type': 'application/json', cookie }, body: body && JSON.stringify(body) }));
    return { status: res.status, ...(await res.json()) };
  };
  await sql`DELETE FROM saves WHERE user_id = ${me}`;
  const realms = (more = {}) => ({ v: 1, at: 'emberforge', since: 0, seen: {}, tally: {}, firstClears: {}, paid: {}, outposts: {}, depots: {}, shipments: {}, applied: [], history: [], nextShipment: 1, draft: null, ...more });

  // Before the first journey the old page still works.
  const before = await call('POST', '/api/save', { save: makeSave({ portalRealms: realms() }), force: true, revision: null, client: 2 });
  assert.equal(before.status, 200); assert.equal((await call('GET', '/api/save?client=2')).status, 200);

  const full = realms({ since: 1799109901000, firstClears: { pr_emberforge_crucible_warden: 5 }, shipments: { s1: { id: 's1', goods: { trout: 9 }, state: 'transit', left: 10 } } });
  assert.equal((await call('POST', '/api/save', { save: makeSave({ portalRealms: full }), force: true, revision: before.revision, client: 2 })).status, 426);
  const kept = await call('POST', '/api/save', { save: makeSave({ portalRealms: full }), force: true, revision: before.revision, client: 3 });
  assert.equal(kept.status, 200);
  assert.equal((await call('GET', '/api/save?client=2')).status, 426);
  // An older page's save, with the realms dropped or never there.
  assert.equal((await call('POST', '/api/save', { save: makeSave(), force: true, revision: kept.revision, client: 2 })).status, 426);
  assert.deepEqual((await call('GET', '/api/save?client=3')).save.portalRealms, full, 'every field comes back as it went');
  const tooMuch = realms({ since: 1, shipments: Object.fromEntries(Array.from({ length: 25 }, (_, i) => ['s' + i, {}])) });
  assert.equal((await call('POST', '/api/save', { save: makeSave({ portalRealms: tooMuch }), force: true, revision: kept.revision, client: 3 })).status, 400);
  await sql`DELETE FROM saves WHERE user_id = ${me}`;
});

test('town: a page too old for a long town can neither fetch it nor save over it', async () => {
  const saveApi = await import('../api/save.js');
  const townApi = await import('../api/town.js');
  const { sessionCookie } = await import('../api/_lib/session.js');
  const { db } = await import('../api/_lib/db.js');
  const sql = db();
  const me = 'github:3003', cookie = sessionCookie({ id: me }).split(';')[0];
  const call = async (api, method, path, body) => {
    const res = await api[method](req(path, { method, headers: { 'content-type': 'application/json', cookie }, body: body && JSON.stringify(body) }));
    return { status: res.status, ...(await res.json()) };
  };
  const town = n => ({ unlocked: true, plots: Array.from({ length: n }, (_, i) => ({ owned: true, building: 'inn', level: 5, stock: { trout: i }, progress: 0 })) });
  await sql`DELETE FROM saves WHERE user_id = ${me}`;

  // Nine plots: the old page works exactly as before.
  const nine = await call(saveApi, 'POST', '/api/save', { save: makeSave({ town: town(9) }), force: true, revision: null });
  assert.equal(nine.status, 200);
  assert.equal((await call(saveApi, 'GET', '/api/save')).save.town.plots.length, 9);

  // Twelve: only a page that says it can hold them.
  const twelve = makeSave({ town: town(12) });
  assert.equal((await call(saveApi, 'POST', '/api/save', { save: twelve, force: true, revision: nine.revision })).status, 426);
  const kept = await call(saveApi, 'POST', '/api/save', { save: twelve, force: true, revision: nine.revision, client: 2 });
  assert.equal(kept.status, 200);
  const refused = await call(saveApi, 'GET', '/api/save');
  assert.equal(refused.status, 426); assert.equal(refused.code, 'update_required'); assert.equal(refused.save, undefined);
  for (const save of [makeSave({ town: town(9) }), makeSave()]) {
    assert.equal((await call(saveApi, 'POST', '/api/save', { save, force: true, revision: kept.revision })).status, 426);
  }
  const back = await call(saveApi, 'GET', '/api/save?client=2');
  assert.deepEqual(back.save.town.plots, twelve.town.plots, 'every building, level and crate, unchanged');
  assert.equal((await call(saveApi, 'POST', '/api/save', { save: makeSave({ town: town(19) }), force: true, revision: kept.revision, client: 2 })).status, 400);

  // What visitors may see: eighteen plots, and never what is in them.
  const shown = await call(townApi, 'PUT', '/api/town', { snapshot: { plots: town(25).plots } });
  assert.equal(shown.snapshot.plots.length, 18);
  assert.deepEqual(Object.keys(shown.snapshot.plots[0]).sort(), ['building', 'level']);

  // A full reset is still open to anybody, and leaves nothing to protect.
  assert.equal((await call(saveApi, 'POST', '/api/save', { action: 'reset', confirm: 'RESET RUNEBOUND', revision: kept.revision })).status, 200);
  assert.equal((await call(saveApi, 'GET', '/api/save')).status, 200);
});

// =============================================================
await resetFixtures();

let pass = 0, fail = 0;
for (const { name, fn } of results) {
  try {
    await fn();
    console.log(`  ✓ ${name}`);
    pass++;
  } catch (err) {
    console.log(`  ✗ ${name}\n      ${err.message}`);
    fail++;
  }
}
console.log(`\n${pass} passed, ${fail} failed`);
const { closePool } = await import('./neon-shim.mjs');
await closePool();
process.exit(fail ? 1 : 0);
