// Release check: this build beside the one it replaces.
//
//   RB_ROLLBACK_ROOT=<checkout of production> npm run test:release
//
// Both games are loaded into one process with the same clock and the same
// dice, so any rule that moved shows up as a difference. Nothing here touches
// a browser profile, a backend or a real save.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.env.RB_ROLLBACK_ROOT;
const skip = ROOT ? false : 'set RB_ROLLBACK_ROOT to a checkout of production';
const HOUR = 3600;

let memory = new Map();                           // the disk of whichever game is running
globalThis.localStorage = { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, String(v)), removeItem: k => memory.delete(k) };
globalThis.document = { visibilityState: 'visible', getElementById: () => null, querySelector: () => null };
globalThis.window = { location: { search: '', pathname: '/' }, history: { replaceState() {} } };
globalThis.setInterval = () => 0;

let clock = Date.UTC(2027, 0, 5);
globalThis.Date = class extends Date { constructor(...a) { super(...(a.length ? a : [clock])); } static now() { return clock; } };
function seed(n) { Math.random = () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/** One whole game, wired the way main.js wires it, without the page. */
async function game(root) {
  seed(1);                                        // some modules roll as they load
  const get = f => import(pathToFileURL(resolve(root, 'src', f)).href);
  const names = ['town', 'skills', 'offline', 'combat', 'classes', 'npcs', 'pets', 'prestige', 'encounters', 'unstable', 'repo', 'salvage', 'codex', 'quests',
    'achievements', 'ledger', 'deep', 'worldboss', 'adventure', 'home', 'legacy', 'abilities', 'potions', 'inventory', 'projects', 'warehouse'];
  const g = { disk: new Map(), core: await get('core/state.js'), save: await get('core/save.js'), xp: await get('core/xp.js'), events: await get('core/events.js') };
  for (const n of names) g[n] = await get(`systems/${n}.js`).catch(e => { if (e.code !== 'ERR_MODULE_NOT_FOUND') throw e; });
  const c = g.core;
  c.registerTownBuff(g.town.townBuff); c.registerHomeBonus(g.home.homeBonus); c.registerLegacyRate(g.legacy.legacyRate);
  c.registerPetBonus(g.pets.petBonus); c.registerClassBonus(g.classes.classBonus); c.registerLedgerBonus(g.ledger.ledgerBonus);
  c.registerRepoPenalty(g.repo.repoPenalty); c.registerDeepBonus(g.deep.deepBonus); c.registerBossBonus(g.worldboss.bossBonus); c.registerAbilityBonus(g.abilities.abilityBonus);
  g.events.on('save-restored', g.town.initTown); g.events.on('ascended', g.town.initTown);
  g.quests.initQuests(); g.achievements.initAchievements(); g.codex.initCodex(); g.classes.initClasses(); g.encounters.initEncounters(); g.salvage.initSalvage();
  g.repo.initRepo(); g.deep.initDeep(); g.worldboss.initBoss(); g.skills.initSkills(); g.combat.initCombat(); g.adventure.initAdventure(); g.ledger.initLedger();
  g.play = (seconds, step = 1000) => { // core/loop.js, on this file's clock
    for (let ms = 0; ms < seconds * 1000; ms += step) {
      clock += step;
      g.skills.tickActiveSkill(step); g.skills.tickHirelings(step); g.combat.tickCombat(step); g.abilities.tickAbilities(step); g.town.tickTown(step);
      g.unstable.tickUnstable(step); g.pets.tickPets(step); g.codex.tickCodex(step); g.salvage.tickSalvage(step); g.ledger.tickLedger(step); g.worldboss.tickBoss(step); g.adventure.tickAdventure(step);
      if (ms % 4000 === 0) { g.npcs.tickNpcs(); g.encounters.tickEncounters(); g.repo.tickRepo(); }
      if (ms % 5000 === 0) g.potions.cleanupBuffs();
    }
  };
  g.away = seconds => { g.core.state.lastSeen = clock; clock += seconds * 1000; return g.offline.processOffline(); };
  return g;
}
const now = await game(resolve(import.meta.dirname, '..')), live = ROOT ? await game(ROOT) : null;
const { SKILLS } = await import('../src/data/skills.js');
const { PROJECTS } = await import('../src/data/districts.js');
const { HIRELINGS } = await import('../src/data/upgrades.js');
const HIRED = Object.fromEntries(HIRELINGS.map(h => [h.id, 2]));

const worker = (id, assigned, trait = 'charming') => ({ id, name: id, icon: '', trait, skill: 3, wage: 20, assigned });
const lot = (building, level = 1, stock = {}) => ({ owned: true, building, level, stock, progress: 0 });
const finished = ids => Object.fromEntries(ids.map(id => [id, { given: { ...PROJECTS.find(p => p.id === id).needs }, doneAt: 1 }]));
const plain = v => JSON.parse(JSON.stringify(v));

// ---------- Nothing else moved ----------

/** Everything the save holds, except the fields the Portal Realms milestones and the Age of Dominion introduce. */
const comparable = s => { const c = JSON.parse(JSON.stringify(s), (_, v) => typeof v === 'number' ? Number(v.toPrecision(12)) : v); delete c.town.projects; delete c.town.warehouse; delete c.portalRealms;
  assert.ok(!c.dominion?.since, 'nobody in this life has touched the Age of Dominion'); delete c.dominion;
  // Which achievements, not the second they were noticed: the new listeners make it look a little sooner.
  for (const id of Object.keys(c.achievements || {})) c.achievements[id] = true;
  return c; };

/** A long, varied life. Returns the save after every chapter. */
function life(g, era, start) {
  const out = [], s = () => g.core.state, note = what => out.push([what, comparable(s())]);
  memory = g.disk; clock = Date.UTC(2027, 0, 5); seed(era * 77 + 5);
  g.core.replaceState(g.core.defaultState()); g.town.initTown(); start?.(s(), g);
  const work = (skill, action, seconds) => { g.skills.startSkillAction(skill, action); g.play(seconds); note(`${skill} ${action}`); };
  work('woodcutting', 'oak', 900); work('mining', SKILLS.mining.actions[0].id, 900); work('fishing', SKILLS.fishing.actions[0].id, 900);
  Object.assign(s().inventory, { oak_log: 3000, willow_log: 3000, maple_log: 3000, yew_log: 3000, iron_ore: 5000, coal: 5000, trout: 900, iron_bar: 900, steel_bar: 900, mythril_bar: 900, herb_sagewort: 900 });
  s().gold = 5e8;
  for (const [id, xp] of Object.entries({ mining: 2e6, smithing: 2e6, woodcutting: 4e5, cooking: 4e5 })) s().skills[id].xp = Math.max(s().skills[id].xp, xp);
  s().town.unlocked = true;
  for (let i = 0; i < 9; i++) { g.town.buyPlot(i); for (const b of ['inn', 'quarry', 'smithy', 'herb_garden', 'apothecary', 'cafe', 'hatchery', 'market_stall', 'lumber_yard'].filter(b => !s().town.plots.some(p => p.building === b))) if (g.town.build(i, b)) { g.town.upgradeBuilding(i); break; } }
  s().town.plots.forEach((p, i) => { if (!p.building) return; s().town.staff[`w${i}`] = worker(`w${i}`, i, ['charming', 'swift', 'thrifty', 'diligent'][i % 4]); g.town.upgradeBuilding(i); p.stock = { iron_ore: 400, trout: 300, steel_bar: 300, herb_sagewort: 300 }; });
  note('town built'); assert.ok(s().town.plots.filter(p => p.building).length >= 8, 'the scenario really builds a town');
  s().hirelings = { ...HIRED };
  work('smithing', 'steel_bar', 1800); g.play(HOUR); note('an hour in town');
  // Businesses now take turns through an absence, so they draw the same dice in another order. Level dice show the rules alone.
  // An Era II debt is settled first: which shift pays its last coin also depends on whose turn it is (50 gold in 2.8 million).
  if (s().ledger) s().ledger.settled = true;
  Math.random = () => 0.5; for (const h of [0.5, 8, 30]) { g.away(h * HOUR); note(`${h} h away`); } seed(era);
  s().skills.attack.xp = s().skills.strength.xp = s().skills.defense.xp = s().skills.hitpoints.xp = 5e5;
  g.combat.startCombat('meadow', undefined); g.play(600, 100); note('ten minutes of combat');
  s().lifetimeGold += 1e9; for (const id of Object.keys(s().skills)) s().skills[id].xp = Math.max(s().skills[id].xp, 1.4e7);
  note(`ascended ${g.prestige.ascend()}`); g.play(600); note('after ascending');
  return out;
}
for (const [name, era, start] of [
  ['Era I', 1, null],
  ['Era II, before the Charter', 2, s => { Object.assign(s, { era: 2, ending: 'broken', ascensions: 5, shards: 80, gold: 1e7 }); for (const id of Object.keys(s.skills)) s.skills[id].xp = 2e7; }],
]) test(`${name}: the same life, second by second, as in production`, { skip }, () => {
  const a = life(live, era, start), b = life(now, era, start);
  assert.ok(b.some(([w]) => w === 'ascended true'), 'the scenario reaches Ascension');
  for (let i = 0; i < a.length; i++) assert.deepEqual(b[i], a[i], `after: ${a[i][0]}`);
  assert.equal(b.length, a.length);
});

test('what every existing action, item, building and multiplier is worth has not changed', { skip }, async () => {
  const both = f => Promise.all([ROOT, resolve(import.meta.dirname, '..')].map(r => import(pathToFileURL(resolve(r, 'src/data', f)).href)));
  const [a, b] = await both('skills.js');
  for (const [id, d] of Object.entries(a.SKILLS)) assert.deepEqual(plain((b.SKILLS[id].actions || []).filter(x => d.actions.some(y => y.id === x.id) || !(x.id.startsWith('pr_') || x.requires))), plain(d.actions || []), id);
  const [ia, ib] = await both('items.js'); for (const [id, it] of Object.entries(ia.ITEMS)) assert.deepEqual(ib.ITEMS[id], it, id);
  for (const id of Object.keys(ib.ITEMS)) assert.ok(ia.ITEMS[id] || /^(pr_|dom_|arm_mail_)/.test(id), `${id} is new and not marked as from the realms or the Dominion`);
  const [ta, tb] = await both('town.js'); assert.deepEqual(tb.BUILDINGS, ta.BUILDINGS);
  for (const f of ['monsters.js', 'upgrades.js', 'talents.js']) { const [x, y] = (await both(f)).map(plain); if (y.ZONES) y.ZONES = y.ZONES.filter(z => !z.realm || x.ZONES.some(o => o.id === z.id)); assert.deepEqual(y, x, f); }
  for (const shards of [0, 50, 300, 1000]) for (const g of [live, now]) { g.core.replaceState({ ...g.core.defaultState(), shards }); g.m = [g.core.xpMultiplier(), g.core.goldMultiplier()]; if (g === now) assert.deepEqual(now.m, live.m); }
});

// ---------- An open production tab, and a rollback ----------

/** Milestone 1 with everything in the middle of happening. */
function midway() {
  const g = now; clock = Date.UTC(2027, 0, 5); seed(9);
  const s = g.core.defaultState();
  Object.assign(s, { era: 2, ending: 'broken', ascensions: 5, shards: 60, gold: 5e7, lifetimeGold: 9e8, lastSeen: clock });
  for (const id of Object.keys(s.skills)) s.skills[id].xp = g.xp.xpForLevel(101);
  s.town.unlocked = true; s.town.projects = { ...finished(['freehold_charter', 'cinderworks_gate']), great_warehouse: { given: { gold: 777, pr_bridge_caravan_frame: 6 }, doneAt: null } };
  g.core.replaceState(s); g.town.initTown();
  const t = g.core.state.town;
  t.plots[0] = { ...lot('smithy', 3, { pr_emberforge_ember_steel: 40, elder_log: 60, steel_bar: 90 }), order: 'caravan_frame' };
  t.plots[1] = lot('market_stall', 2, { iron_ore: 200, pr_emberforge_cinder_iron: 30 });
  t.plots[9] = lot('pr_town_hall'); t.plots[10] = { ...lot('pr_warehouse'), haltedUntil: clock + 5e6 }; t.plots[11] = lot('inn', 4, { trout: 50, iron_ore: 40 });
  t.staff = { a: worker('a', 0), b: worker('b', 1), c: worker('c', 11) };
  t.warehouse = { stock: { coal: 40, pr_emberforge_ember_steel: 25 }, keep: { coal: 5 }, routes: { 1: { on: true, shifts: 100 } }, collect: true };
  Object.assign(g.core.state.inventory, { pr_emberforge_cinder_iron: 500, pr_emberforge_smelter_flux: 200, coal: 900, pr_emberforge_ember_steel: 12, pr_bridge_caravan_frame: 7 });
  g.core.state.activity = { type: 'skill', skillId: 'smithing', actionId: 'ember_steel', progress: 10 };
  g.core.state.lastAction = { smithing: 'ember_steel', mining: 'cinder_iron' }; g.core.state.hirelingTask = { mining: 'cinder_iron' };
  g.core.state.hirelings = { ...HIRED };
  g.core.state.repo = { ...g.core.state.repo, nextAt: 1e15 };   // nobody comes to take a level in the middle of the test
}
const through = (from, to) => { memory = new Map(); memory.set('runebound-save-v1', JSON.stringify(from.core.state)); assert.equal(from.save.load(), true); assert.equal(from.save.save(), true); assert.equal(to.save.load(), true); to.town.initTown(); };

test('production can hold a Milestone 1 save for hours and hand all of it back', { skip }, () => {
  midway(); const before = plain(now.core.state);
  through(now, live);
  live.play(HOUR); live.away(8 * HOUR); live.play(600);
  const s = live.core.state;
  for (const list of [s.inventory, ...s.town.plots.map(p => p.stock)]) for (const [id, n] of Object.entries(list)) assert.ok(Number.isFinite(n) && n >= 0, `${id} ${n}`);
  assert.ok(Number.isFinite(s.gold)); assert.deepEqual(plain(live.save.migrate(plain(s))), plain(s), 'nothing in it is unreadable');
  through(live, now); const after = now.core.state;
  assert.deepEqual(after.town.projects, before.town.projects); assert.deepEqual(after.town.warehouse, before.town.warehouse);
  assert.deepEqual(after.town.plots.map(p => [p.owned, p.building, p.level]), before.town.plots.map(p => [p.owned, p.building, p.level]));
  assert.equal(after.town.plots[0].order, 'caravan_frame');
  // A production that knows these goods goes on working with them. One that does not must leave them alone.
  if (!live.projects) for (const id of ['pr_emberforge_cinder_iron', 'pr_emberforge_smelter_flux', 'pr_emberforge_ember_steel', 'pr_bridge_caravan_frame']) assert.equal(after.inventory[id], before.inventory[id], id);
  const frames = now.core.state.inventory.pr_bridge_caravan_frame; now.play(HOUR); assert.ok(live.projects || now.core.state.inventory.pr_bridge_caravan_frame > frames, 'and the forge picks its order up again');
});

test('production can hold an Emberforge save and hand all of it back', { skip }, () => {
  midway(); const E = 'pr_emberforge_', s = now.core.state;
  Object.assign(s.quests.completed, { pr_q001: 1, pr_q011: 2, pr_q012: 3, pr_q014: 4 });
  s.portalRealms = { ...s.portalRealms, since: clock, at: 'emberforge', seen: { emberforge: clock }, tally: { 'site.foundry': 1, [`slew.${E}cinder_mite`]: 7 }, firstClears: { [E + 'crucible_warden']: clock }, paid: { pr_c01: clock },
    outposts: { emberforge: { licensedAt: clock, level: 2, crew: [worker('z', null)], applicants: [], job: 'survey', progress: 9, paused: false, shifts: 4 } }, depots: { emberforge: { stock: { trout: 9 } } },
    shipments: { s4: { id: 's4', from: 'emberforge', to: 'hearthwick', goods: { [E + 'ember_steel']: 9 }, fee: 500, state: 'transit', left: 6e5, transitMs: 6e5, reservedAt: clock } }, applied: ['s1'], history: [], nextShipment: 5 };
  Object.assign(s.inventory, { [E + 'warden_core']: 2, [E + 'crucible_coolant']: 5, [E + 'cindersteel_sword']: 1 }); s.equipment.ring = E + 'riveted_gloves'; s.abilities.known.furnace_strike = true;
  s.combat.zoneId = 'emberforge'; s.combat.monsterId = E + 'cinder_mite'; s.activity = { type: 'combat' };
  const before = plain(s); through(now, live); live.play(HOUR); live.away(8 * HOUR);
  assert.ok(Number.isFinite(live.core.state.gold)); through(live, now); const after = plain(now.core.state);
  // A production that knows the realms goes on with them, so the shipment lands. One that does not must leave them alone.
  const knows = !!live.core.defaultState().portalRealms, a = after.portalRealms, b = before.portalRealms;
  for (const key of ['since', 'seen', 'firstClears', 'paid', 'nextShipment', ...(knows ? [] : ['tally', 'outposts', 'depots', 'shipments', 'applied'])]) assert.deepEqual(a[key], b[key], key);
  if (knows) {
    for (const [key, n] of Object.entries(b.tally)) assert.ok(a.tally[key] >= n, key);
    assert.ok(a.applied.includes('s1') && a.applied.filter(x => x === 's4').length === 1 && !a.shipments.s4, 'delivered once'); assert.equal(a.outposts.emberforge.level, 2);
  }
  for (const id of ['warden_core', 'crucible_coolant', 'cindersteel_sword']) assert.equal(after.inventory[E + id], before.inventory[E + id], id);
  assert.equal(after.equipment.ring, before.equipment.ring); assert.equal(after.quests.completed.pr_q014, 4); assert.equal(after.abilities.known.furnace_strike, true);
});

test('production can hold a Dominion save and hand all of it back', { skip }, () => {
  midway(); const s = now.core.state;
  s.town.projects.gw_wall_1 = { given: {}, doneAt: 5 }; s.town.projects.craftsmens_charter = { given: { gold: 9 }, doneAt: null }; now.projects.grantLand();
  Object.assign(s.dominion, { since: 5, specialists: { mining: { rank: 2, action: 'copper', carry: 0, paused: false, limit: 0, spent: 0, made: {}, paid: 1, worked: 1 } }, batches: { pr_weapons_foundry: { recipe: 'fitting', count: 1, ms: 5, left: 5 } } });
  Object.assign(s.dominion.guild, { level: 2, people: { a1: { id: 'a1', role: 'mage', xp: 7, signed: true } }, missions: { m2: { id: 'm2', mission: 'm_boarrun', party: ['a1'], startedAt: 1, readyAt: 2, outcome: { tier: 'success', haul: {} } } } });
  Object.assign(s.inventory, { dom_civic_girder: 3, arm_mail_runemail_chest: 1 });
  const before = plain(s); through(now, live); live.play(HOUR); live.away(8 * HOUR); assert.ok(Number.isFinite(live.core.state.gold));
  through(live, now); const after = plain(now.core.state);
  assert.deepEqual(after.dominion, before.dominion); assert.deepEqual(after.town.projects, before.town.projects);
  for (const id of ['dom_civic_girder', 'arm_mail_runemail_chest']) assert.equal(after.inventory[id], before.inventory[id], id);
});

test('an Ascension on the production build does not cost the Quarter', { skip }, () => {
  midway(); const before = plain(now.core.state.town); through(now, live);
  assert.equal(live.prestige.ascend(), true); through(live, now);
  assert.deepEqual(now.core.state.town.projects, before.projects);
  assert.deepEqual(now.core.state.town.plots.slice(9).map(p => p.building), ['pr_town_hall', 'pr_warehouse', 'inn']);
});

// ---------- Watched or away: every item and every coin ----------

/** Mine, refine, smelt, build frames and run a stall from the Warehouse, for `hours`. */
function chain(hours, away) {
  const g = now; clock = Date.UTC(2027, 0, 5); seed(3);
  const s0 = g.core.defaultState(); Object.assign(s0, { era: 2, ending: 'broken', ascensions: 5, gold: 1e7, lifetimeGold: 1e9, lastSeen: clock });
  for (const id of Object.keys(s0.skills)) s0.skills[id].xp = g.xp.xpForLevel(99);
  s0.town.unlocked = true; s0.town.projects = finished(PROJECTS.map(p => p.id)); g.core.replaceState(s0); g.town.initTown();
  const s = g.core.state, t = s.town;
  t.plots[0] = { ...lot('smithy', 2), order: 'caravan_frame' }; t.plots[1] = lot('market_stall', 3); t.plots[2] = lot('quarry', 2); t.plots[9] = lot('pr_town_hall'); t.plots[10] = lot('pr_warehouse');
  t.staff = { a: worker('a', 0), b: worker('b', 1, 'swift'), c: worker('c', 2) };
  t.warehouse = { stock: { pr_emberforge_ember_steel: 5000, elder_log: 5000, iron_ore: 9000 }, keep: { iron_ore: 100 }, routes: {}, collect: true };
  t.nextVisitorAt = 1e15;
  Object.assign(s.inventory, { pr_emberforge_cinder_iron: 40000, pr_emberforge_smelter_flux: 20000, coal: 90000 });
  s.hirelings = { [HIRELINGS.find(h => h.skill === 'mining').id]: 2 };
  s.hirelingTask = { mining: 'cinder_iron' }; s.activity = { type: 'skill', skillId: 'smithing', actionId: 'ember_steel', progress: 0 };
  const all = id => (s.inventory[id] || 0) + (t.warehouse.stock[id] || 0) + t.plots.reduce((n, p) => n + (p.stock[id] || 0), 0);
  const ids = ['pr_emberforge_cinder_iron', 'pr_emberforge_smelter_flux', 'pr_emberforge_ember_steel', 'pr_bridge_caravan_frame', 'elder_log', 'coal', 'iron_ore'];
  const begin = Object.fromEntries(ids.map(id => [id, all(id)])), gold = s.gold, tally = { loot: {}, done: {}, shifts: {}, coins: 0 };
  const offs = [g.events.on('loot', e => { tally.loot[e.itemId] = (tally.loot[e.itemId] || 0) + e.qty; }),
    g.events.on('action-done', e => { tally.done[e.actionId] = (tally.done[e.actionId] || 0) + 1; }),
    g.events.on('town-cycle', e => { tally.shifts[e.plotIndex] = (tally.shifts[e.plotIndex] || 0) + 1; tally.coins += e.gained; })];
  const frame = plain(g.town.plotReport(0)), quarry = plain(g.town.plotReport(2));
  const payFrame = Math.round(frame.wagePerCycle), payQuarry = Math.round(quarry.wagePerCycle);
  if (away) g.away(hours * HOUR); else for (let sec = 0; sec < hours * HOUR; sec++) { clock += 1000; g.skills.tickActiveSkill(1000); g.skills.tickHirelings(1000); g.town.tickTown(1000); }
  offs.forEach(f => f());
  const change = Object.fromEntries(ids.map(id => [id, all(id) - begin[id]])), n = k => tally.shifts[k] || 0, did = k => tally.done[k] || 0, got = k => tally.loot[k] || 0;
  // What the numbers must be, from what was seen to happen.
  assert.equal(change.pr_emberforge_cinder_iron, got('pr_emberforge_cinder_iron') - 2 * did('ember_steel'), 'Cinder Iron');
  assert.equal(change.pr_emberforge_smelter_flux, 0 - did('ember_steel'), 'Smelter Flux');
  assert.equal(change.pr_emberforge_ember_steel, got('pr_emberforge_ember_steel') - n(0) * frame.needs.pr_emberforge_ember_steel, 'Ember Steel');
  assert.equal(change.elder_log, 0 - n(0) * frame.needs.elder_log, 'Elderwood');
  assert.equal(change.pr_bridge_caravan_frame, n(0) * frame.makes, 'Caravan Frames');
  const paid = tally.coins - (s.gold - gold);
  assert.ok(paid >= n(0) * payFrame + n(2) * payQuarry, 'wages were paid for every shift');
  assert.ok(g.warehouse.shelved('iron_ore') >= 100, 'what was kept back is still there');
  return { change, shifts: tally.shifts, gold: s.gold - gold, xp: s.skills.smithing.xp, frames: change.pr_bridge_caravan_frame, steel: did('ember_steel'), mined: did('cinder_iron') };
}
test('the Emberforge chain balances to the item, and comes out the same watched or away', () => {
  const seen = chain(6, false), gone = chain(6, true);
  assert.ok(seen.frames > 100 && seen.steel > 500 && seen.mined > 0, JSON.stringify(seen));
  for (const k of ['frames', 'steel', 'gold', 'xp']) assert.ok(Math.abs(gone[k] / seen[k] - 1) < 0.03, `${k}: ${seen[k]} watched, ${gone[k]} away`);
  console.log('   six hours watched:', JSON.stringify(seen)); console.log('   six hours away:   ', JSON.stringify(gone));
});

test('one absence or many short ones: the town earns the same', () => {
  const run = parts => { chain(0, true); now.core.state.gold = 1e7; for (let i = 0; i < parts; i++) now.away(6 * HOUR / parts); return now.core.state.town.cycles; };
  const once = run(1), often = run(24); assert.ok(Math.abs(often / once - 1) < 0.06, `${once} in one absence, ${often} in twenty-four`);
});
