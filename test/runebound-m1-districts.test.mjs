// Milestone 1: districts, civic projects, the Warehouse and the Emberforge chain.
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, defaultState, replaceState, registerTownBuff, actionOpen, projectDone } from '../src/core/state.js';
import * as town from '../src/systems/town.js';
import * as projects from '../src/systems/projects.js';
import * as wh from '../src/systems/warehouse.js';
import { startSkillAction } from '../src/systems/skills.js';
import { SKILLS } from '../src/data/skills.js';
import { ITEMS, getItem } from '../src/data/items.js';
import { PROJECTS, DISTRICTS, reservedFor } from '../src/data/districts.js';
import { BUILDINGS, BUILDING_LIST, CIVIC_LIST, WORK_ORDERS } from '../src/data/town.js';
import { sellAllOfType } from '../src/systems/inventory.js';
import { processOffline } from '../src/systems/offline.js';
import { residentBonus } from '../src/systems/npcs.js';
import { ascend } from '../src/systems/prestige.js';
import { migrate, exportSave, importSave } from '../src/core/save.js';
import { initCloud, resetProgress, setCloudUIHooks, forgetForReload } from '../src/core/cloud.js';
import { nextResetEpoch, resetEpochOf } from '../src/core/reset.js';
import { protocolForPlots, MAX_TOWN_PLOTS } from '../src/core/compat.js';
import { validateSave } from '../api/_lib/validate.js';
import { xpForLevel } from '../src/core/xp.js';
import { on } from '../src/core/events.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.document = { visibilityState: 'visible' };
globalThis.window = { location: { search: '', pathname: '/' }, history: { replaceState() {} } };
globalThis.setInterval = () => 0;
on('save-restored', town.initTown); on('ascended', town.initTown);
setCloudUIHooks({ queueModal() {}, popup() {}, renderView() {} });
registerTownBuff(town.townBuff);

const HOUR = 3600, HALL = 9, STORE = 10, SPARE = 11;
const worker = (id, assigned, trait = 'charming') => ({ id, name: id, icon: '', trait, skill: 3, wage: 1, assigned });
const lot = (building, level = 1, stock = {}) => ({ owned: true, building, level, stock, progress: 0 });
const finished = ids => Object.fromEntries(ids.map(id => [id, { given: { ...PROJECTS.find(p => p.id === id).needs }, doneAt: 1 }]));

/** Era II with money and goods, and whichever projects are already finished. */
function start(done = [], extra = {}) {
  const s = defaultState();
  Object.assign(s, { era: 2, ending: 'broken', ascensions: 5, gold: 1e8, lifetimeGold: 9e8 });
  for (const id of Object.keys(s.skills)) s.skills[id].xp = xpForLevel(99);
  s.town.unlocked = true; s.town.projects = finished(done);
  replaceState(s); town.initTown(); Object.assign(state, extra);
  return state;
}
const give = needs => { for (const [id, n] of Object.entries(needs)) if (id !== 'gold') state.inventory[id] = (state.inventory[id] || 0) + n; };
/** Everything built and finished: smithy on 0, hall, warehouse. */
function mature() {
  start(['freehold_charter', 'cinderworks_gate', 'great_warehouse']);
  state.town.plots[HALL] = lot('pr_town_hall'); state.town.plots[STORE] = lot('pr_warehouse');
}
const everywhere = id => (state.inventory[id] || 0) + (state.town.warehouse.stock[id] || 0) + state.town.plots.reduce((n, p) => n + (p.stock[id] || 0), 0);

// ---------- Districts ----------

test('districts cover the plot list exactly, in order', () => {
  let next = 0;
  for (const d of DISTRICTS) { assert.equal(d.first, next); next += d.plots; }
  assert.equal(next, MAX_TOWN_PLOTS);
});

test('Era I sees and can do none of it', () => {
  start(); state.era = 1;
  assert.deepEqual(projects.visibleDistricts().map(d => d.id), ['old_hearthwick']);
  assert.equal(projects.contribute('freehold_charter', 'gold'), 0);
  assert.equal(state.gold, 1e8);
});

test('the charter takes goods at any pace, exactly once, and opens three plots', () => {
  start(); const p = PROJECTS[0];
  assert.equal(town.build(HALL, 'pr_town_hall'), false);
  state.gold = 1000; assert.equal(projects.contribute(p.id, 'gold'), 1000); assert.equal(state.gold, 0);
  state.gold = 1e7; give(p.needs); give(p.needs);
  assert.equal(projects.contribute(p.id, 'yew_log', 50), 50);
  assert.equal(state.town.plots.length, 9);
  projects.contributeAll(p.id);
  assert.equal(state.gold, 1e7 - (p.needs.gold - 1000));
  for (const [id, n] of Object.entries(p.needs)) if (id !== 'gold') assert.equal(state.inventory[id], n, `${id}: only what was needed`);
  assert.ok(projectDone(p.id));
  assert.equal(state.town.plots.length, 12);
  assert.ok(state.town.plots.slice(9).every(x => x.owned && !x.building));
  assert.equal(projects.contributeAll(p.id), 0);
});

test('a project refuses what it did not ask for, and nonsense amounts', () => {
  start(); state.inventory.oak_log = 5; give({ yew_log: 5 });
  assert.equal(projects.contribute('freehold_charter', 'oak_log'), 0);
  for (const n of [0, -5, NaN, 0.5]) assert.equal(projects.contribute('freehold_charter', 'yew_log', n), 0);
  assert.equal(projects.contribute('nothing', 'gold'), 0);
  assert.deepEqual([state.inventory.oak_log, state.inventory.yew_log, state.gold], [5, 5, 1e8]);
});

test('projects wait for their building and for each other', () => {
  start(['freehold_charter']);
  assert.match(projects.projectBlocked(PROJECTS[1]), /Town Hall/);
  assert.equal(projects.contribute('cinderworks_gate', 'gold'), 0);
  give(CIVIC_LIST[0].cost.items); assert.equal(town.build(HALL, 'pr_town_hall'), true);
  assert.equal(projects.projectBlocked(PROJECTS[1]), null);
  assert.match(projects.projectBlocked(PROJECTS[2]), /Cinderworks Gate/);
});

test('every project can be paid with goods that exist by then', () => {
  for (const p of PROJECTS) for (const id of Object.keys(p.needs)) assert.ok(id === 'gold' || getItem(id), id);
  assert.ok(!Object.keys(PROJECTS[0].needs).some(id => id.startsWith('pr_')));
  assert.ok(!Object.keys(PROJECTS[1].needs).some(id => id.startsWith('pr_')));
});

test('a save that finished the charter but lost its plots gets them back', () => {
  start(['freehold_charter']); state.town.plots.length = 9; town.initTown();
  assert.equal(state.town.plots.length, 12); assert.ok(state.town.plots[11].owned);
});

// ---------- Civic buildings ----------

test('civic buildings: one each, only in the Quarter, no staff, no levels', () => {
  start(['freehold_charter']); state.town.plots[0].owned = true;
  for (let k = 0; k < 3; k++) for (const c of CIVIC_LIST) give(c.cost.items);
  assert.equal(town.build(0, 'pr_town_hall'), false);
  assert.equal(town.build(HALL, 'pr_town_hall'), true);
  assert.equal(town.build(SPARE, 'pr_town_hall'), false);
  assert.equal(town.build(STORE, 'pr_warehouse'), true);
  assert.equal(town.upgradeBuilding(HALL), false);
  state.town.staff.a = worker('a', null);
  assert.equal(town.assignStaff('a', HALL), false);
  const gold = state.gold; town.tickTown(1e6); town.processTownOffline(HOUR); assert.equal(state.gold, gold);
  assert.equal(town.plotStatus(HALL), 'open');
});

test('two parcels are kept for the civic buildings, whatever is finished or pulled down', () => {
  start(PROJECTS.map(p => p.id)); state.gold = 1e12;
  for (let i = 0; i < 9; i++) { state.town.plots[i] = lot('inn', 5); assert.equal(reservedFor(i), null); }
  for (const b of [...BUILDING_LIST, ...CIVIC_LIST]) for (let k = 0; k < 9; k++) give(b.cost.items);
  const ward = Array(6).fill(null);   // every parcel of the newer districts is kept too
  for (let i = 12; i < 18; i++) assert.ok(reservedFor(i));
  const businesses = () => { for (const i of [HALL, STORE, SPARE]) for (const b of BUILDING_LIST) town.build(i, b.id); return state.town.plots.slice(9).map(p => p.building); };
  assert.deepEqual(businesses(), [null, null, 'lumber_yard', ...ward]);
  assert.equal(town.build(HALL, 'pr_warehouse'), false); assert.equal(town.build(STORE, 'pr_town_hall'), false);
  assert.equal(town.build(HALL, 'pr_town_hall'), true); assert.equal(town.build(STORE, 'pr_warehouse'), true);
  town.demolish(HALL); town.demolish(STORE);
  assert.deepEqual(businesses(), [null, null, 'lumber_yard', ...ward], 'pulling the civic buildings down frees nothing for a business');
  assert.equal(town.build(HALL, 'pr_town_hall'), true, 'and they can be put back');
});

test('a district that keeps nothing back is open to any business', () => {
  for (const d of DISTRICTS) {
    const kept = Array.from({ length: d.plots }, (_, k) => reservedFor(d.first + k)).filter(Boolean);
    assert.deepEqual(kept, d.reserved || []); assert.ok(kept.every(id => CIVIC_LIST.some(c => c.id === id)));
  }
  assert.deepEqual(CIVIC_LIST.filter(c => !DISTRICTS.some(d => d.reserved?.includes(c.id))), [], 'every civic building has a parcel');
  assert.equal(reservedFor(99), null);
});

test('a business already on a kept parcel stays and works; only new building is refused', () => {
  start(['freehold_charter']); state.town.plots[HALL] = lot('market_stall', 3, { iron_ore: 500 }); state.town.staff.a = worker('a', HALL);
  town.initTown(); town.tickTown(1e5);
  assert.equal(state.town.plots[HALL].building, 'market_stall'); assert.ok(state.town.cycles > 0);
  town.demolish(HALL); assert.equal(town.build(HALL, 'market_stall'), false);
});

test('businesses in the Quarter never stack their town bonus on the old town', () => {
  start(['freehold_charter']);
  const at = (i, level) => { state.town.plots[i] = lot('cafe', level); state.town.staff[`c${i}`] = worker(`c${i}`, i); };
  at(0, 2); at(1, 2); const old = town.townBuff('xp') - residentBonus('xp');
  at(HALL, 1); at(STORE, 1); at(SPARE, 1);
  assert.ok(Math.abs(town.townBuff('xp') - residentBonus('xp') - old) < 1e-9);
  at(HALL, 5); assert.ok(Math.abs(town.townBuff('xp') - residentBonus('xp') - BUILDINGS.cafe.buff.value * 5) < 1e-9);
});

// ---------- Warehouse ----------

test('goods go in and come out whole; gear, eggs and unknown things do not go in', () => {
  mature(); state.inventory.iron_ore = 70;
  const gear = Object.values(ITEMS).find(i => i.type === 'equipment').id; state.inventory[gear] = 1;
  assert.equal(wh.deposit('iron_ore', 50), 50); assert.equal(wh.deposit('iron_ore', 'all'), 20);
  assert.equal(wh.deposit('iron_ore'), 0); assert.equal(wh.deposit(gear), 0); assert.equal(wh.deposit('no_such_item'), 0);
  for (const n of [-1, 0, NaN]) assert.equal(wh.withdraw('iron_ore', n), 0);
  assert.equal(wh.withdraw('iron_ore', 1e9), 70);
  assert.deepEqual([state.inventory.iron_ore, state.town.warehouse.stock], [70, {}]);
});

test('no Warehouse, no deposits', () => { start(); state.inventory.iron_ore = 5; assert.equal(wh.deposit('iron_ore'), 0); assert.equal(state.inventory.iron_ore, 5); });

test('what is kept back is kept from businesses, not from you', () => {
  mature(); state.town.plots[0] = lot('market_stall', 1); state.town.staff.a = worker('a', 0);
  state.inventory.iron_ore = 100; wh.deposit('iron_ore'); wh.setKeep('iron_ore', 95);
  assert.equal(town.sendFromWarehouse(0), 5);
  assert.equal(wh.shelved('iron_ore'), 95);
  assert.equal(town.sendFromWarehouse(0), 0);
  assert.equal(wh.withdraw('iron_ore'), 95);
});

test('it works by hand before the Great Warehouse, and by itself after', () => {
  mature(); delete state.town.projects.great_warehouse;
  state.town.plots[0] = lot('market_stall', 1); state.town.staff.a = worker('a', 0);
  state.inventory.iron_ore = 1000; wh.deposit('iron_ore');
  town.tickTown(1e5); assert.equal(state.town.cycles || 0, 0); assert.equal(town.plotStatus(0), 'starved');
  assert.ok(town.sendFromWarehouse(0) > 0); town.tickTown(1e5); assert.ok(state.town.cycles > 0);
  state.town.plots[0].stock = {}; state.town.projects = finished(PROJECTS.map(p => p.id)); const before = state.town.cycles;
  assert.equal(town.plotStatus(0), 'working');
  town.tickTown(1e5); assert.ok(state.town.cycles > before);
  // Paused for this business, or shut by a raid: nothing moves.
  for (const stop of [() => wh.setRoute(0, { on: false }), () => { wh.setRoute(0, { on: true }); state.town.plots[STORE].haltedUntil = Date.now() + 1e6; }]) {
    state.town.plots[0].stock = {}; stop(); const shelf = wh.shelved('iron_ore'), n = state.town.cycles;
    town.tickTown(1e5); assert.deepEqual([wh.shelved('iron_ore'), state.town.cycles], [shelf, n]);
  }
});

test('while away: refills happen, and wait for a raided Warehouse to reopen', () => {
  const run = halted => {
    mature(); state.town.plots[0] = lot('market_stall', 1); state.town.staff.a = worker('a', 0);
    state.inventory.iron_ore = 1e6; wh.deposit('iron_ore'); state.town.plots[STORE].haltedUntil = halted;
    processOffline(4 * HOUR); return state.town.cycles || 0;
  };
  const all = run(0), late = run(Date.now() - 2 * HOUR * 1000), none = run(Date.now() + HOUR * 1000);
  assert.ok(all > 100); assert.ok(Math.abs(late - all / 2) <= 2, `${late} of ${all}`); assert.equal(none, 0);
});

test('gathering businesses can feed others through the shelves, watched or not', () => {
  const setup = () => {
    mature(); wh.setCollect(true);
    state.town.plots[0] = lot('market_stall', 1); state.town.plots[1] = lot('quarry', 5);     // the consumer comes first
    state.town.staff.a = worker('a', 0); state.town.staff.b = worker('b', 1);
  };
  setup(); for (let t = 0; t < 4 * HOUR; t++) town.tickTown(1000); const seen = state.town.cycles;
  setup(); processOffline(4 * HOUR); const away = state.town.cycles;
  assert.ok(seen > 300); assert.ok(Math.abs(seen - away) / seen < 0.03, `${seen} watched, ${away} away`);
});

test('a thousand random moves create and destroy nothing', () => {
  mature(); let n = 20261228; const rnd = k => { n = (Math.imul(n, 1103515245) + 12345) >>> 0; return n % k; };
  const goods = ['iron_ore', 'coal', 'elder_log', 'trout', 'pr_emberforge_ember_steel'];
  goods.forEach(id => { state.inventory[id] = 5000; });
  ['market_stall', 'smithy', 'cafe', 'inn'].forEach((b, i) => { state.town.plots[i] = lot(b, 1 + i); });
  const totals = () => goods.map(everywhere), want = totals();
  for (let k = 0; k < 1000; k++) {
    const id = goods[rnd(goods.length)], plot = rnd(4), qty = rnd(3) ? rnd(700) : 'all';
    [() => wh.deposit(id, qty), () => wh.withdraw(id, qty), () => wh.setKeep(id, rnd(900)), () => town.sendFromWarehouse(plot),
     () => town.stockBuilding(plot, id, qty), () => town.withdrawStock(plot, id), () => town.setOrder(1, rnd(2) ? 'caravan_frame' : null)][rnd(7)]();
    assert.deepEqual(totals(), want, `after move ${k}`);
    for (const list of [state.inventory, state.town.warehouse.stock, ...state.town.plots.map(p => p.stock)]) assert.ok(Object.values(list).every(v => Number.isInteger(v) && v >= 0));
  }
  town.demolish(STORE); assert.deepEqual(state.town.warehouse.stock, {}); assert.deepEqual(totals(), want);
});

// ---------- Emberforge ----------

test('the Emberforge work is closed until the gate opens', () => {
  start(['freehold_charter']);
  const gated = Object.entries(SKILLS).flatMap(([s, d]) => (d.actions || []).filter(a => a.requires).map(a => [s, a]));
  assert.equal(gated.length, 3);
  for (const [s, a] of gated) { assert.equal(actionOpen(a), false); assert.equal(startSkillAction(s, a.id), false); }
  state.town.projects = finished(['freehold_charter', 'cinderworks_gate']);
  assert.ok(gated.every(([, a]) => actionOpen(a)));
  startSkillAction('mining', 'cinder_iron'); assert.equal(state.activity.actionId, 'cinder_iron');
});

test('a Caravan Frame order takes exact goods, pays wages and earns nothing', () => {
  start(['freehold_charter']); state.town.plots[0] = lot('smithy', 2); state.town.staff.a = worker('a', 0);
  assert.equal(town.setOrder(0, 'caravan_frame'), false);
  state.town.projects = finished(['freehold_charter', 'cinderworks_gate']);
  assert.equal(town.setOrder(0, 'something_else'), false); assert.equal(town.setOrder(0, 'caravan_frame'), true);
  state.town.plots[0].stock = { pr_emberforge_ember_steel: 8, elder_log: 100, steel_bar: 50 };
  const r = town.plotReport(0), gold = state.gold;
  assert.equal(r.revenuePerCycle, 0); assert.ok(r.wagePerCycle > 0); assert.equal(r.commissionPerCycle, 0);
  town.tickTown(r.cycleMs + 1);
  assert.equal(state.inventory.pr_bridge_caravan_frame, r.makes);
  assert.equal(state.gold, gold - Math.round(r.wagePerCycle));
  assert.deepEqual(state.town.plots[0].stock, { pr_emberforge_ember_steel: 8 - r.needs.pr_emberforge_ember_steel, elder_log: 100 - r.needs.elder_log, steel_bar: 50 });
  town.setOrder(0, null); assert.ok(town.plotReport(0).revenuePerCycle > 0);
  sellAllOfType('all'); assert.equal(state.inventory.pr_bridge_caravan_frame, r.makes);
});

test('nothing in the chain sells for more than the goods in it plus a fair margin', () => {
  const v = id => getItem(id).sell, o = WORK_ORDERS.smithy;
  const worth = input => Object.entries(input).reduce((n, [id, q]) => n + v(id) * q, 0);
  const steel = SKILLS.smithing.actions.find(a => a.id === 'ember_steel');
  assert.ok(v('pr_emberforge_ember_steel') <= worth(steel.input) * 1.25);
  assert.ok(v(o.makes) <= worth(o.inputs), 'frames are for building with, not for selling');
});

test('the whole chain, from an empty Quarter to a Warehouse that works by itself', () => {
  start(); const did = [];
  for (const p of PROJECTS.filter(x => !x.quest && !x.dominion)) {   // the rest: test/runebound-portal-realms.test.mjs and runebound-dominion.test.mjs
    if (p.building && !projects.hasBuilding(p.building)) assert.notEqual(projects.projectBlocked(p), null);
    for (const [i, c] of CIVIC_LIST.slice(0, 2).entries()) if (projectDone('freehold_charter') && !projects.hasBuilding(c.id)) { give(c.cost.items); assert.ok(town.build(9 + i, c.id)); }
    if (p.id === 'great_warehouse') {
      state.town.plots[0] = lot('smithy', 1); state.town.staff.a = worker('a', 0); assert.ok(town.setOrder(0, WORK_ORDERS.smithy.id));
      state.town.plots[0].stock = { pr_emberforge_ember_steel: 200, elder_log: 200 };
      for (let k = 0; k < 400 && (state.inventory.pr_bridge_caravan_frame || 0) < 20; k++) town.tickTown(60000);
      give({ pr_emberforge_ember_steel: 20, elder_log: 150 });
    } else give(p.needs);
    projects.contributeAll(p.id); assert.ok(projectDone(p.id), p.id); did.push(p.id);
  }
  assert.equal(did.length, 3); assert.ok(wh.automatic());
});

// ---------- Saves ----------

test('an older save gains the new fields and loses nothing', () => {
  start(); const old = JSON.parse(JSON.stringify(state)); delete old.town.projects; delete old.town.warehouse;
  old.town.plots[0] = lot('inn', 4, { trout: 9 });
  replaceState(migrate(old)); town.initTown();
  assert.deepEqual(state.town.plots[0], lot('inn', 4, { trout: 9 }));
  assert.equal(state.town.plots.length, 9); assert.deepEqual(state.town.projects, {}); assert.deepEqual(wh.warehouse().stock, {});
});

test('Ascension empties the shelves and keeps land, buildings, projects and settings', () => {
  mature(); state.inventory.iron_ore = 50; wh.deposit('iron_ore'); wh.setKeep('coal', 100); wh.setRoute(0, { shifts: 100 });
  state.town.projects.great_warehouse = { given: { gold: 777 }, doneAt: null };
  assert.equal(ascend(), true);
  assert.deepEqual(state.town.warehouse.stock, {}); assert.equal(wh.keptBack('coal'), 100); assert.equal(wh.routeOf(0).shifts, 100);
  assert.ok(projectDone('cinderworks_gate')); assert.equal(state.town.projects.great_warehouse.given.gold, 777);
  assert.deepEqual(state.town.plots.slice(9).map(p => [p.owned, p.building]), [[true, 'pr_town_hall'], [true, 'pr_warehouse'], [true, null]]);
});

const server = { save: null, revision: 0 };
globalThis.fetch = async (path, options = {}) => {
  const reply = body => ({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => structuredClone(body) });
  if (path === '/api/me') return reply({ user: { id: 'u', name: 'T' }, providers: [] });
  if (!options.method) return reply(server.save ? { save: server.save, clientUpdatedAt: server.revision } : { save: null });
  const body = JSON.parse(options.body);
  server.save = body.action === 'reset' ? { ...defaultState(), resetEpoch: nextResetEpoch(resetEpochOf(server.save)) } : body.save;
  return reply({ ok: true, save: server.save, revision: ++server.revision });
};
async function boot(local) {
  store.clear(); replaceState(local); town.initTown(); store.set('runebound-save-v1', JSON.stringify(state));
  const { load } = await import('../src/core/save.js'); load(); forgetForReload(); await initCloud(); await new Promise(r => setImmediate(r));
}
const civics = () => structuredClone([state.town.plots, state.town.projects, state.town.warehouse]);

test('export, import, the server and a second device all carry it; a reset clears it', async () => {
  mature(); state.inventory.coal = 40; wh.deposit('coal'); wh.setKeep('coal', 5); wh.setCollect(true);
  const mine = structuredClone(state), want = civics(), text = exportSave();
  replaceState(defaultState()); assert.equal(importSave(text), true); assert.deepEqual(civics(), want);
  const checked = validateSave(structuredClone(mine)); assert.equal(checked.ok, true);
  assert.deepEqual([checked.save.town.plots, checked.save.town.projects, checked.save.town.warehouse], want);
  assert.equal(protocolForPlots(mine.town.plots.length), 2);
  server.save = null; await boot(mine); assert.equal(server.save.town.plots.length, 12);
  await boot(defaultState()); assert.deepEqual(civics(), want);
  assert.deepEqual(await resetProgress(), { ok: true });
  assert.equal(state.town.plots.length, 9); assert.deepEqual(state.town.projects, {}); assert.deepEqual(state.town.warehouse.stock, {});
});
