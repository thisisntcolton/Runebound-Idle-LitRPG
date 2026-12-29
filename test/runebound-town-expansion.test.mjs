// The rules a town has to survive: raids that keep a building shut while the
// player is away, saves with more plots than this build expects, and Ascension,
// reset, import and cloud sync with all of that in place.
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, defaultState, replaceState } from '../src/core/state.js';
import { initTown, ensurePlots, tickTown, plotReport, processTownOffline, townLevel, assignStaff,
         upgradeBuilding, demolish } from '../src/systems/town.js';
import { processOffline } from '../src/systems/offline.js';
import { ascend } from '../src/systems/prestige.js';
import { snapshot } from '../src/systems/visiting.js';
import { migrate, exportSave, importSave } from '../src/core/save.js';
import { cloud, initCloud, pushCloudSave, resetProgress, setCloudUIHooks, forgetForReload } from '../src/core/cloud.js';
import { CLIENT_PROTOCOL, MAX_TOWN_PLOTS, UPDATE_MESSAGE, plotCountOf, protocolForPlots } from '../src/core/compat.js';
import { nextResetEpoch, resetEpochOf } from '../src/core/reset.js';
import { validateSave } from '../api/_lib/validate.js';
import { xpForLevel } from '../src/core/xp.js';
import { on } from '../src/core/events.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.document = { visibilityState: 'visible' };
globalThis.window = { location: { search: '', pathname: '/' }, history: { replaceState() {} } };
globalThis.setInterval = () => 0;
on('save-restored', initTown); on('ascended', initTown);
setCloudUIHooks({ queueModal() {}, popup() {}, renderView() {} });

const HOUR = 3600;
const worker = (id, assigned) => ({ id, name: id, icon: '', trait: 'charming', skill: 3, wage: 1, assigned });
const lot = (building, level = 3, stock = {}) => ({ owned: true, building, level, stock, progress: 0 });

/** A mature Era II town. `extra` plots follow the original nine. */
function bigTown(extra = 3) {
  const s = defaultState();
  Object.assign(s, { era: 2, ending: 'broken', ascensions: 5, gold: 5e6, lifetimeGold: 9e8 });
  for (const id of Object.keys(s.skills)) s.skills[id].xp = xpForLevel(99);
  const kinds = ['lumber_yard', 'market_stall', 'cafe', 'apothecary', 'smithy', 'inn', 'hatchery', 'herb_garden', 'quarry'];
  s.town.unlocked = true;
  s.town.plots = Array.from({ length: 9 + extra }, (_, i) => lot(kinds[i % 9], 1 + i % 5, { iron_ore: 100 + i }));
  s.town.staff = Object.fromEntries(s.town.plots.map((_, i) => [`w${i}`, worker(`w${i}`, i)]));
  return s;
}
const investment = s => s.town.plots.map(p => [p.owned, p.building, p.level, p.stock]);

// ---------- Raids ----------

function raided(hoursShut) {
  replaceState(defaultState()); initTown();
  Object.assign(state, { gold: 1e6 }); state.town.unlocked = true;
  state.town.plots[0] = lot('lumber_yard', 1);
  state.town.staff = { a: worker('a', 0) };
  state.town.plots[0].haltedUntil = Date.now() + hoursShut * HOUR * 1000;
  return state.town.plots[0];
}
const SHIFTS_AN_HOUR = 3600 / 45;

test('a raided building does not work while you are away', () => {
  raided(5);
  assert.equal(processTownOffline(4 * HOUR), null);
  assert.equal(state.inventory.oak_log, undefined);
  assert.equal(state.gold, 1e6);
});

test('it works again from the hour it reopens, and matches staying to watch', () => {
  // Shut for the first hour of a four-hour absence.
  raided(-3);
  const gains = processTownOffline(4 * HOUR);
  assert.ok(Math.abs(gains.cycles - 3 * SHIFTS_AN_HOUR) <= 1, String(gains.cycles));
  // Reopened before you left: nothing is lost.
  raided(-4.5);
  assert.equal(processTownOffline(4 * HOUR).cycles, 4 * SHIFTS_AN_HOUR);
  // Never raided.
  delete raided(0).haltedUntil;
  assert.equal(processTownOffline(4 * HOUR).cycles, 4 * SHIFTS_AN_HOUR);
});

test('the shutdown is measured from when you left, even past the offline cap', () => {
  raided(-18);                                  // away 20 h, shut for the first 2, cap 8
  const away = processOffline(20 * HOUR);
  assert.ok(away.capped);
  assert.ok(Math.abs(state.town.cycles - 6 * SHIFTS_AN_HOUR) <= 1, String(state.town.cycles));
});

test('one raided building does not stop its neighbours', () => {
  raided(9);
  state.town.plots[1] = lot('lumber_yard', 1); state.town.staff.b = worker('b', 1);
  assert.equal(processTownOffline(HOUR).cycles, SHIFTS_AN_HOUR);
  tickTown(45000);
  assert.equal(state.town.plots[0].progress, 0);
});

// ---------- Plot counts ----------

test('any number of plots survives loading, and the first nine never move', () => {
  for (const extra of [0, 1, 3, 6, 9]) {
    const s = bigTown(extra), before = structuredClone(investment(s));
    replaceState(migrate(JSON.parse(JSON.stringify(s)))); initTown(); initTown();
    assert.equal(state.town.plots.length, 9 + extra);
    assert.deepEqual(investment(state), before);
    assert.equal(Object.values(state.town.staff).every(w => state.town.plots[w.assigned]), true);
  }
});

test('a short or damaged list is filled in around what is there', () => {
  const s = defaultState();
  s.town.plots = [lot('inn', 4, { trout: 9 }), null, { owned: true, building: 'cafe', level: 2 }];
  replaceState(s); initTown();
  assert.equal(state.town.plots.length, 9);
  assert.deepEqual(state.town.plots[0], lot('inn', 4, { trout: 9 }));
  assert.equal(state.town.plots[1].owned, false);
  assert.deepEqual(state.town.plots[2], { owned: true, building: 'cafe', level: 2, stock: {} });
  ensurePlots(12);
  assert.equal(state.town.plots.length, 12);
  assert.equal(state.town.plots[0].building, 'inn');
});

test('a building from a newer version is kept, and breaks nothing', () => {
  const s = bigTown(1);
  s.town.plots[9] = { ...lot('from_the_future', 2, { oak_log: 5 }), custom: 1 };
  replaceState(s); initTown();
  assert.equal(plotReport(9), null);
  tickTown(1e5); processTownOffline(HOUR);
  assert.equal(assignStaff('w0', 9), false); assert.equal(upgradeBuilding(9), false);
  assert.deepEqual(state.town.plots[9], { ...lot('from_the_future', 2, { oak_log: 5 }), custom: 1 });
  assert.ok(townLevel() > 0); assert.ok(snapshot().plots.length === 10);
});

// ---------- Ascension ----------

test('Era II Ascension takes its toll on every plot and removes none', () => {
  replaceState(bigTown(3)); initTown();
  const before = structuredClone(state.town.plots);
  assert.equal(ascend(), true);
  assert.equal(state.town.plots.length, 12);
  state.town.plots.forEach((p, i) => {
    assert.equal(p.owned, true); assert.equal(p.building, before[i].building);
    assert.equal(p.level, Math.max(1, before[i].level - 1)); assert.deepEqual(p.stock, {});
  });
  assert.deepEqual(state.town.staff, {});
});

// ---------- Export, reset ----------

test('export and import carry the whole town', () => {
  replaceState(bigTown(3)); initTown();
  const want = structuredClone(investment(state)), text = exportSave();
  replaceState(defaultState()); initTown();
  assert.equal(importSave(text), true);
  assert.deepEqual(investment(state), want);
});

// ---------- Cloud ----------

const server = { save: null, revision: 0, last: null };
globalThis.fetch = async (path, options = {}) => {
  const reply = (status, body) => ({ ok: status < 300, status, headers: { get: () => 'application/json' }, json: async () => structuredClone(body) });
  if (path === '/api/me') return reply(200, { user: { id: 'u', name: 'T' }, providers: [] });
  if (server.refuse) return reply(426, { error: UPDATE_MESSAGE, code: 'update_required' });
  if (!options.method) { server.last = new URL(path, 'http://x').searchParams.get('client'); return reply(200, server.save ? { save: server.save, clientUpdatedAt: server.revision } : { save: null }); }
  const body = JSON.parse(options.body); server.last = body.client;
  if (body.action === 'reset') { server.save = { ...defaultState(), resetEpoch: nextResetEpoch(resetEpochOf(server.save)) }; return reply(200, { ok: true, save: server.save, revision: ++server.revision }); }
  server.save = body.save; return reply(200, { ok: true, revision: ++server.revision });
};
async function boot(local) {
  store.clear(); replaceState(local); initTown();
  store.set('runebound-save-v1', JSON.stringify(state));
  const { load } = await import('../src/core/save.js'); load();
  forgetForReload(); await initCloud(); await new Promise(r => setImmediate(r));
}

test('a twelve-plot town syncs up, and down to a blank device', async () => {
  server.save = null;
  await boot(bigTown(3));
  assert.equal(plotCountOf(server.save), 12);
  assert.equal(server.last, CLIENT_PROTOCOL);
  const want = investment(server.save);
  await boot(defaultState());
  assert.equal(server.last, String(CLIENT_PROTOCOL));
  assert.deepEqual(investment(state), want);
});

test('told it is too old, a page stops syncing and keeps its own save', async () => {
  server.save = null; await boot(bigTown(3));
  const want = structuredClone(investment(state)); server.refuse = true;
  try {
    assert.equal(await pushCloudSave({ force: true }), false);
    assert.equal(cloud.lastError, UPDATE_MESSAGE);
    assert.deepEqual(investment(state), want);
  } finally { server.refuse = false; }
});

test('a full reset of a twelve-plot account leaves an ordinary new town', async () => {
  server.save = null; await boot(bigTown(3));
  assert.deepEqual(await resetProgress(), { ok: true });
  assert.equal(state.town.plots.length, 9);
  assert.ok(state.town.plots.every(p => !p.owned && !p.building));
});

test('the server measures towns by plots and refuses only impossible ones', () => {
  assert.equal(protocolForPlots(9), 0); assert.equal(protocolForPlots(10), 2);
  assert.ok(CLIENT_PROTOCOL >= protocolForPlots(MAX_TOWN_PLOTS));
  const eighteen = validateSave(bigTown(9));
  assert.equal(eighteen.ok, true); assert.equal(eighteen.save.town.plots.length, 18);
  assert.equal(validateSave(bigTown(10)).ok, false);
});

test('demolishing on an added plot frees the plot and keeps the land', () => {
  replaceState(bigTown(3)); initTown();
  assert.equal(demolish(11), true);
  assert.deepEqual([state.town.plots.length, state.town.plots[11].owned, state.town.plots[11].building], [12, true, null]);
  assert.equal(state.town.staff.w11.assigned, null);
});
