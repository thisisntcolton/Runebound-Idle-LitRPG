// The device's half of "Reset Runebound progress": nothing is erased until it
// is safe to, and an older save is never handed back without being asked for.
import test from 'node:test';
import assert from 'node:assert/strict';
import { defaultState, state, replaceState } from '../src/core/state.js';
import { phraseMatches, nextResetEpoch, resetEpochOf } from '../src/core/reset.js';
import * as saves from '../src/core/save.js';
import { cloud, initCloud, resetProgress, pushCloudSave, resolveConflict, setCloudUIHooks, forgetForReload } from '../src/core/cloud.js';
import { ascend } from '../src/systems/prestige.js';
import { xpForLevel } from '../src/core/xp.js';
import { on } from '../src/core/events.js';
import { initTown } from '../src/systems/town.js';

const KEY = 'runebound-save-v1';
const store = new Map();
let full = false;
globalThis.localStorage = {
  getItem: k => store.get(k) ?? null,
  setItem(k, v) { if (full) throw new Error('full'); store.set(k, String(v)); },
  removeItem: k => store.delete(k),
};
globalThis.document = { visibilityState: 'visible' };
globalThis.window = { location: { search: '', pathname: '/runebound.html' }, history: { replaceState() {} } };
globalThis.setInterval = () => 0;
on('save-restored', initTown);

const modals = [];
setCloudUIHooks({ queueModal: m => modals.push(m), popup() {}, renderView() {} });

/** A stand-in account with the server's rules about revisions and resets. */
const server = { save: null, revision: 0, fail: null, resets: 0, signedIn: true, user: 'u1' };
globalThis.fetch = async (path, options = {}) => {
  const reply = (status, body) => ({ ok: status < 300, status, headers: { get: () => 'application/json' }, json: async () => structuredClone(body) });
  if (path === '/api/me') return reply(200, { user: server.signedIn ? { id: server.user, name: 'T' } : null, providers: [] });
  if (!options.method) return reply(200, server.save ? { save: server.save, clientUpdatedAt: server.revision } : { save: null });
  const body = JSON.parse(options.body);
  if (server.fail) { const f = server.fail; server.fail = null; if (typeof f === 'number') return reply(f, { error: 'x' }); throw new Error('offline'); }
  const known = server.save ? server.revision : null;
  if (body.action === 'reset') {
    if (body.revision !== known) return reply(409, { error: 'save_conflict' });
    server.resets++;
    server.save = { ...defaultState(), resetEpoch: nextResetEpoch(resetEpochOf(server.save)) };
    return reply(200, { ok: true, save: server.save, revision: ++server.revision });
  }
  if (resetEpochOf(body.save) < resetEpochOf(server.save)) return reply(409, { error: 'save_reset' });
  if (body.revision !== known) return reply(409, { error: 'save_conflict' });
  server.save = body.save;
  return reply(200, { ok: true, revision: ++server.revision });
};

function veteran(epoch = 0) {
  const s = defaultState();
  Object.assign(s, { gold: 9000, lifetimeGold: 9e5, shards: 40, ascensions: 3, resetEpoch: epoch, settings: { logCollapsed: true } });
  s.skills.mining.xp = 1e6;
  s.activity = { type: 'combat' };
  return s;
}
/** Boot this device with a local save, against whatever the account holds. */
async function boot(local, { signedIn = true } = {}) {
  store.clear(); modals.length = 0; full = false;
  store.set('another-game', 'mine'); store.set('runebound-battle-view', 'simple');
  replaceState(defaultState());
  if (local) store.set(KEY, JSON.stringify(local));
  assert.equal(saves.load(), !!local);
  server.signedIn = signedIn;
  forgetForReload();
  await initCloud();
  await new Promise(r => setImmediate(r));
}

/** A new page load: storage is kept, module memory is not. */
async function bootKeeping(local, memory) {
  store.clear(); modals.length = 0;
  store.set(KEY, JSON.stringify(local)); store.set('runebound-cloud-synced', memory);
  assert.equal(saves.load(), true);
  server.signedIn = true;
  forgetForReload();
  await initCloud();
  await new Promise(r => setImmediate(r));
}

test('the phrase must be typed', () => {
  assert.ok(phraseMatches('RESET RUNEBOUND') && phraseMatches('  reset  runebound '));
  for (const no of ['', 'RESET', 'yes', null, 'RESET RUNEBOUND!']) assert.equal(phraseMatches(no), false);
  assert.ok(nextResetEpoch(5e13, 1000) > 5e13, 'a slow clock still moves forward');
});

test('signed out: a fresh character, a backup, and nothing else touched', async () => {
  server.save = null;
  await boot(veteran(), { signedIn: false });
  const before = store.get(KEY);
  assert.deepEqual(await resetProgress(), { ok: true });
  assert.equal(state.gold, 0); assert.equal(state.shards, 0); assert.equal(state.activity, null);
  assert.equal(state.skills.mining.xp, 0); assert.equal(state.ascensions, 0);
  assert.equal(state.settings.logCollapsed, true, 'display settings stay');
  assert.equal(state.town.plots.length, 9, 'the new town is laid out');
  assert.equal(store.get(`${KEY}-backup-before-reset`), before);
  assert.equal(store.get('another-game'), 'mine');
  assert.equal(store.get('runebound-battle-view'), 'simple');
  // Survives a reload, with nothing left over for offline progress to settle.
  assert.equal(saves.load(), true);
  assert.equal(state.gold, 0);
  assert.ok(Date.now() - state.lastSeen < 5000);
  assert.equal(server.resets, 0);
});

test('a browser that cannot store the backup resets nothing', async () => {
  server.save = null;
  await boot(veteran(), { signedIn: false });
  full = true;
  assert.equal((await resetProgress()).ok, false);
  assert.equal(state.gold, 9000);
});

test('signed in: the account confirms first, then this device follows', async () => {
  server.save = null; server.resets = 0;
  await boot(veteran());
  assert.equal(server.save.gold, 9000);
  assert.deepEqual(await resetProgress(), { ok: true });
  assert.equal(server.resets, 1);
  assert.equal(state.gold, 0);
  assert.equal(state.resetEpoch, server.save.resetEpoch);
  assert.equal(await pushCloudSave({ force: true }), true, 'and syncing carries on');
  assert.equal(server.save.gold, 0);
});

for (const [what, fail] of [['the network drops', 'offline'], ['the server errors', 500], ['the session has expired', 401], ['another device got there first', 409]]) {
  test(`signed in: if ${what}, this device keeps its progress`, async () => {
    server.save = null; server.resets = 0;
    await boot(veteran());
    server.fail = fail;
    const result = await resetProgress();
    assert.equal(result.ok, false);
    assert.ok(result.error.length > 20);
    assert.equal(state.gold, 9000);
    assert.equal(JSON.parse(store.get(KEY)).gold, 9000);
    assert.equal(server.save.gold, 9000);
  });
}

test('a device that slept through the reset is told, and cannot undo it', async () => {
  server.save = { ...defaultState(), resetEpoch: 500 }; server.revision = 9;
  await boot(veteran());
  assert.equal(modals.length, 1);
  assert.match(modals[0], /You started over/);
  assert.match(modals[0], /<textarea[^>]+readonly[^>]*>[A-Za-z0-9+/=]{100,}</, 'with a backup to take');
  assert.equal(await pushCloudSave({ force: true }), false, 'syncing waits');
  assert.equal(server.save.gold, 0);
  resolveConflict('remote');
  assert.equal(state.gold, 0);
  assert.equal(state.town.plots.length, 9);
  assert.equal(JSON.parse(store.get(`${KEY}-backup-before-cloud-restore`)).gold, 9000);
});

test('a reset made while signed out is not quietly reversed by signing in', async () => {
  server.save = veteran(); server.revision = 3;
  await boot({ ...defaultState(), resetEpoch: 700 });
  assert.equal(state.gold, 0, 'the old character was not handed back');
  assert.match(modals[0], /Your account remembers/);
  resolveConflict('local');
  await new Promise(r => setTimeout(r, 5));
  assert.equal(server.save.gold, 0);
  assert.equal(server.save.resetEpoch, 700);
});

test('playing on and reloading is not a save conflict, but another device\'s progress is', async () => {
  server.save = null; server.user = 'u2';
  const mine = veteran();
  await boot(mine);
  const seen = store.get('runebound-cloud-synced');
  assert.ok(seen, 'remembers what it synced');
  /** Come back later, having played on, with whatever memory of the last sync. */
  const comeBack = async (memory, change = () => {}) => {
    const later = structuredClone(mine); later.gold += 50;
    change(later);
    await bootKeeping(later, memory);
  };
  await comeBack(seen);
  assert.equal(modals.length, 0);
  assert.equal(state.gold, 9050, 'the newer local progress is what stays');
  assert.equal(await pushCloudSave({ force: true }), true);
  assert.equal(server.save.gold, 9050);

  const now = store.get('runebound-cloud-synced');
  server.save = { ...structuredClone(server.save), gold: 77 }; server.revision++;      // played elsewhere
  await comeBack(now);
  assert.match(modals[0], /Two Timelines/);

  server.user = 'u3';                                                                 // somebody else signs in
  await comeBack(JSON.stringify({ user: 'u2', revision: server.revision }));
  assert.match(modals[0], /Two Timelines/);
});

test('importing an old backup on purpose brings it back, and it syncs', async () => {
  server.save = null;
  await boot(veteran());
  const backup = saves.exportSave();
  await resetProgress();
  assert.equal(saves.importSave(backup), true);
  assert.equal(state.gold, 9000);
  assert.equal(await pushCloudSave({ force: true }), true);
  assert.equal(server.save.gold, 9000);
});

test('Ascension keeps the marker, so a reset character can go on syncing', async () => {
  server.save = null;
  await boot({ ...veteran(700), ascensions: 0, activity: null });
  for (const id of Object.keys(state.skills)) state.skills[id].xp = xpForLevel(40);
  assert.equal(ascend(), true);
  assert.equal(state.resetEpoch, 700);
  initTown();      // main.js does this on 'ascended'
  assert.equal(state.town.plots.length, 9);
  assert.ok(state.town.plots.every(p => !p.owned && !p.building), 'Era I still razes the town');
});

test('a save from before any of this loads as it always did', async () => {
  const old = veteran(); delete old.resetEpoch;
  server.save = structuredClone(old); server.revision = 4;
  await boot(old);
  assert.equal(state.gold, 9000);
  assert.equal(state.resetEpoch, 0);
  assert.equal(modals.filter(m => /started over|remembers/.test(m)).length, 0);
});
