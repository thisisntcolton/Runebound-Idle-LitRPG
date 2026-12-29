// Milestones 2 and 3: the door, Emberforge, cargo, the outpost and what a save keeps of them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, defaultState, replaceState, pendingShards, registerAbilityBonus, realmOpen, actionOpen, maxHp } from '../src/core/state.js';
import * as portals from '../src/systems/portals.js';
import * as cargo from '../src/systems/cargo.js';
import * as post from '../src/systems/outpost.js';
import * as heat from '../src/systems/heat.js';
import { playRealms } from '../src/systems/realmclock.js';
import { startSkillAction, completeAction, setHirelingTask, hirelingTask, stopActivity } from '../src/systems/skills.js';
import { startCombat, startDescent, tickCombat, stopCombat } from '../src/systems/combat.js';
import { setOut } from '../src/systems/adventure.js';
import { enterRift } from '../src/systems/unstable.js';
import { initQuests, questProgress, activeRealmQuests } from '../src/systems/quests.js';
import { initAchievements, shownAchievements, checkAchievements } from '../src/systems/achievements.js';
import { initCodex, checkDiscoveries } from '../src/systems/codex.js';
import { initTown } from '../src/systems/town.js';
import { abilityBonus, learnTome, rollTome } from '../src/systems/abilities.js';
import { contributeAll } from '../src/systems/projects.js';
import { ascend } from '../src/systems/prestige.js';
import { processOffline } from '../src/systems/offline.js';
import { sellAllOfType } from '../src/systems/inventory.js';
import { migrate } from '../src/core/save.js';
import { CLIENT_PROTOCOL, protocolFor, portalSince } from '../src/core/compat.js';
import { validateSave } from '../api/_lib/validate.js';
import { REALMS, HOME, CARGO, OUTPOSTS, PORTAL_TIERS } from '../src/data/realms.js';
import * as ef from '../src/data/emberforge.js';
import { SKILLS, getAction } from '../src/data/skills.js';
import { getItem, ITEMS } from '../src/data/items.js';
import { PROJECTS } from '../src/data/districts.js';
import { ALL_QUESTS, getQuest } from '../src/data/quests.js';
import { ABILITY_LIST } from '../src/data/abilities.js';
import { WORK_ORDERS } from '../src/data/town.js';
import { xpForLevel } from '../src/core/xp.js';
import { on } from '../src/core/events.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.document = { visibilityState: 'visible' };
globalThis.window = { location: { search: '', pathname: '/' }, history: { replaceState() {} } };
globalThis.setInterval = () => 0; globalThis.setTimeout = () => 0;
registerAbilityBonus(abilityBonus);

const E = 'pr_emberforge_', IRON = E + 'cinder_iron', STEEL = E + 'ember_steel', FLUX = E + 'smelter_flux';
const QUESTS = ef.REALM_QUESTS.map(q => q.id);

/** Era II, everything at 99, rich, with these realm quests behind them. */
function start(done = [], { era = 2, seen = true, level = 99 } = {}) {
  const s = defaultState();
  Object.assign(s, { era, ending: era > 1 ? 'broken' : null, ascensions: 5, gold: 1e8, lifetimeGold: 9e8 });
  for (const id of Object.keys(s.skills)) s.skills[id].xp = xpForLevel(level);
  for (const q of ALL_QUESTS) if (!q.place || done.includes(q.id)) s.quests.completed[q.id] = true;
  if (done.includes('pr_q001') && seen) Object.assign(s.portalRealms, { since: 1, seen: { emberforge: 1 } });
  s.combat.playerHp = 9999;
  replaceState(s); initTown();
  return state;
}
const give = goods => { for (const [id, n] of Object.entries(goods)) if (n) state.inventory[id] = (state.inventory[id] || 0) + n; };
start(); initQuests(); initAchievements(); initCodex(); portals.initPortals();
const reload = () => { replaceState(migrate(JSON.parse(JSON.stringify(state)))); initTown(); portals.initPortals(); };
const minutes = n => playRealms(n * 60_000);

// ---------- The door ----------

test('level 99 alone opens nothing, and an Era I player is told nothing', () => {
  start([], { era: 1 });
  assert.equal(realmOpen('emberforge'), false); assert.equal(portals.travel('emberforge'), false);
  portals.lookAtDoor(); assert.equal(portals.tally('door.look'), 0);
  assert.equal(activeRealmQuests().length, 0);
  assert.ok(!shownAchievements().some(a => a.id.startsWith('pr_')));
  state.quests.completed.pr_q001 = true;                       // even a quest flag is not enough inside the box
  assert.equal(realmOpen('emberforge'), false);
});

test('The Door That Stayed is three deliberate steps', () => {
  start(); give({ coal: 200, rune_shard: 10 });
  assert.equal(portals.portalTier(), 0);
  portals.askAboutDoor(); assert.equal(portals.tally('door.ask'), 0, 'nothing to ask about before looking');
  portals.lookAtDoor(); portals.askAboutDoor();
  assert.equal(questProgress(getQuest('pr_q001')).cur, 2);
  assert.equal(portals.handOver('pr_q001'), true);
  assert.equal(state.inventory.coal, undefined);
  assert.ok(state.quests.completed.pr_q001); assert.equal(portals.portalTier(), 1);
  assert.equal(portals.handOver('pr_q001'), false, 'never asked for twice');
});

test('a town that braced the Cinderworks Gate is not charged for the door again', () => {
  start(); state.town.projects = { cinderworks_gate: { given: {}, doneAt: 1 } }; portals.initPortals();
  portals.lookAtDoor(); portals.askAboutDoor();
  assert.ok(state.quests.completed.pr_q001);
});

// ---------- Travel ----------

test('travel is free, keeps everything, and only goes where it can', () => {
  start(['pr_q001'], { seen: false }); give({ oak_log: 5 });
  const gold = state.gold;
  for (const r of REALMS.filter(r => r.later)) assert.equal(portals.travel(r.id), false);
  assert.equal(portals.travel('nowhere'), false); assert.equal(portals.travel(HOME), false, 'already here');
  assert.equal(portals.travel('emberforge'), true);
  assert.equal(portals.here(), 'emberforge'); assert.ok(state.portalRealms.since > 0);
  assert.equal(state.gold, gold); assert.equal(state.inventory.oak_log, 5);
  assert.equal(portals.tally('site.foundry'), 1);
  assert.equal(portals.goHome(), true); assert.equal(portals.here(), HOME);
});

test('one hero, one place, one job', () => {
  start(QUESTS); const wood = SKILLS.woodcutting.actions[0].id;
  startSkillAction('woodcutting', wood);
  assert.equal(portals.travel('emberforge'), true); assert.equal(state.activity, null);
  assert.ok(startSkillAction('mining', 'pr_cinder_iron')); assert.equal(portals.here(), 'emberforge');
  assert.ok(startCombat('emberforge', E + 'cinder_mite')); tickCombat(100); tickCombat(2000);
  assert.equal(portals.goHome(), true);
  assert.equal(state.activity, null); assert.equal(state.combat.guard, null);
  for (const begin of [() => startSkillAction('woodcutting', wood), startDescent, setOut, () => startCombat('meadow', 'slime')]) {
    portals.travel('emberforge'); begin();
    assert.equal(portals.here(), HOME, String(begin)); assert.ok(state.activity);
  }
  portals.travel('emberforge'); state.unstable.offer = { id: 'x', name: 'x', expiresAt: Date.now() + 9e5, level: 90 };
  assert.ok(enterRift()); assert.equal(portals.here(), HOME);
  assert.ok(portals.travel('emberforge')); assert.equal(state.unstable.run, null, 'leaving a rift ends it');
  assert.equal(state.combat.unstable, false); assert.equal(portals.here(), 'emberforge');
  // Bench work comes with you.
  const bench = SKILLS.cooking.actions.find(a => a.input && !a.realm); give(bench.input); assert.ok(startSkillAction('cooking', bench.id));
  assert.equal(portals.here(), 'emberforge');
});

test('hirelings never go through the door', () => {
  start(QUESTS);
  assert.equal(setHirelingTask('mining', 'pr_cinder_iron'), false);
  startSkillAction('mining', 'pr_cinder_iron');
  assert.ok(!getAction('mining', hirelingTask('mining')).realm);
  state.hirelingTask.mining = 'pr_cinder_iron';
  assert.ok(!getAction('mining', hirelingTask('mining')).realm);
});

test('a save that names somewhere impossible wakes at home with its data', () => {
  for (const at of ['atlantis', 'verdantia', null, 7]) {
    start(QUESTS); state.portalRealms.at = at; state.portalRealms.outposts.verdantia = { licensedAt: 5, level: 1, crew: [] };
    reload(); playRealms(600_000);
    assert.equal(portals.here(), HOME); assert.equal(state.portalRealms.outposts.verdantia.licensedAt, 5);
  }
  start(QUESTS); startSkillAction('mining', 'pr_cinder_iron'); reload();
  assert.equal(portals.here(), 'emberforge'); assert.equal(state.activity.actionId, 'pr_cinder_iron');
  state.portalRealms.at = HOME; reload(); assert.equal(portals.here(), 'emberforge', 'the work says where');
});

// ---------- Quests ----------

test('ten quests, no circles, every reward real, every step reachable', () => {
  assert.deepEqual(QUESTS.sort(), ['pr_q001', 'pr_q005', ...Array.from({ length: 8 }, (_, i) => `pr_q01${i + 1}`)].sort());
  const done = new Set();
  for (let round = 0; round < 12; round++) for (const q of ef.REALM_QUESTS) {
    if ([q.when.requires, ...(q.when.also || [])].every(id => !id || done.has(id))) done.add(q.id);
  }
  assert.equal(done.size, 10);
  for (const q of ef.REALM_QUESTS) for (const id of Object.keys({ ...q.reward.items, ...q.give?.items })) assert.ok(getItem(id), id);
});

test('the whole of Emberforge, by nothing but playing it', t => {
  // Fixed dice: who turns up to be hired decides how much the crew uses.
  let n = 7; t.mock.method(Math, 'random', () => (n = (n * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  start([], { level: 99 }); give({ coal: 3000, rune_shard: 20, iron_ore: 500, steel_bar: 100, maple_log: 150, bread: 70, herb_kingsleaf: 20, elder_log: 100, cooked_trout: 50, runite_bar: 5 });
  const done = id => assert.ok(state.quests.completed[id], id), work = (skill, action, n) => { assert.ok(startSkillAction(skill, action), action); for (let i = 0; i < n; i++) assert.ok(completeAction(skill, getAction(skill, action)), action); };
  const slay = (id, n) => { for (let i = 0; i < n; i++) { assert.ok(startCombat('emberforge', E + id)); state.combat.monsterHp = 1; const t = state.stats.kills; for (let k = 0; state.stats.kills === t && k < 999; k++) { state.combat.playerHp = 9999; tickCombat(100); } } };
  portals.lookAtDoor(); portals.askAboutDoor(); portals.handOver('pr_q001'); done('pr_q001');
  assert.equal(startSkillAction('mining', 'pr_basalt'), false, 'you have to walk through first');
  assert.ok(portals.travel('emberforge')); assert.equal(portals.visitSite('halls'), false);
  assert.ok(portals.meet('guide')); work('mining', 'pr_basalt', 25); done('pr_q011');
  assert.ok(portals.visitSite('halls')); assert.equal(startCombat('emberforge', ef.WARDEN), false);
  cargo.setRoute(HOME); cargo.pack('iron_ore', 60); assert.ok(cargo.reserve()); minutes(7); done('pr_q005');
  assert.equal(cargo.depot('emberforge').stock.iron_ore, 60);
  work('mining', 'pr_cinder_iron', 90); work('smithing', 'pr_flux', 40); work('smithing', 'pr_ember_steel', 40); done('pr_q012');
  assert.ok(portals.handOver('pr_q013')); done('pr_q013');
  work('mining', 'pr_heatstone', 10); work('smithing', 'pr_riveted_gloves' in {} ? '' : E + 'riveted_gloves', 1);
  slay('cinder_mite', 40); give({ [E + 'slag_pearl']: 10 }); work('alchemy', 'pr_coolant', 5); done('pr_q014');
  slay('basalt_shell', 40); slay('forge_wraith', 40); done('pr_q016');
  for (let i = 0; i < 40 && !state.quests.completed.pr_q015; i++) slay('brass_jackal', 5); done('pr_q015');
  slay('crucible_warden', 1); done('pr_q018');
  const first = state.portalRealms.firstClears[ef.WARDEN], cores = state.inventory[E + 'warden_core']; assert.ok(first); assert.ok(cores >= 2);
  const gold = getQuest('pr_q018').reward.gold; assert.ok(gold); slay('crucible_warden', 3);
  assert.equal(state.portalRealms.firstClears[ef.WARDEN], first, 'once'); assert.ok(portals.trophyShown());
  portals.travel('emberforge'); work('mining', 'pr_basalt', 40);
  assert.ok(post.improve('emberforge')); const o = post.outpost('emberforge');
  assert.ok(post.hireCrew('emberforge', o.applicants[0].id));
  cargo.setRoute(HOME); cargo.pack('bread', 20); assert.ok(cargo.reserve()); minutes(45);
  assert.ok(portals.tally('shift.emberforge') >= 5);
  // Goods that were gathered by hand go into the bags; only the shed ships. So the crew has to pour ten.
  assert.ok(post.setJob('emberforge', 'smelt')); work('smithing', 'pr_flux', 12); cargo.setRoute(HOME); cargo.pack('coal', 34); cargo.pack(FLUX, 26); cargo.pack(IRON, 40); assert.ok(cargo.reserve(), cargo.quote().why);
  for (let i = 0; i < 60 && (cargo.depot('emberforge').stock[STEEL] || 0) < 20; i++) {
    minutes(5);
    if (i === 30) { cargo.setRoute(HOME); cargo.pack('coal', 16); cargo.pack(FLUX, 12); cargo.pack(IRON, 20); assert.ok(cargo.reserve(), cargo.quote().why); } // a strong hire uses more: send some more
  }
  assert.ok(cargo.depot('emberforge').stock[STEEL] >= 20, JSON.stringify([post.shiftPlan('emberforge').status, cargo.depot('emberforge').stock]));
  cargo.setRoute('emberforge'); cargo.pack(STEEL, 20); assert.ok(cargo.reserve()); minutes(12); done('pr_q017');
  assert.equal(portals.portalTier(), 3);
  for (let i = 0; i < 40; i++) checkDiscoveries();
  checkAchievements();
  for (const id of ['pr_a006', 'pr_a009', 'pr_a010']) assert.ok(state.achievements[id], id);
  for (const id of ['pr_a007', 'pr_a008']) assert.ok(!state.achievements[id], id);
});

test('work done before it was asked for counts, and nothing is paid twice', () => {
  start(['pr_q001', 'pr_q011']); state.portalRealms.tally = { [`got.${IRON}`]: 80, [`made.${STEEL}`]: 20, 'ship.first': 1 };
  const gold = state.gold; portals.note('site.foundry');
  assert.ok(state.quests.completed.pr_q012 && state.quests.completed.pr_q005);
  const after = state.gold; assert.ok(after > gold); portals.note('site.survey'); reload(); portals.note('site.halls');
  assert.equal(state.gold, after);
});

test('contracts pay once and the trader needs Insignia', () => {
  start(QUESTS); portals.travel('emberforge');
  const c = ef.CONTRACTS[0]; give(c.items); give(c.items);
  assert.ok(portals.fulfil(c.id)); assert.equal(portals.fulfil(c.id), false);
  assert.equal(state.inventory[E + 'cinderwake_insignia'], c.insignia);
  assert.ok(portals.trade('cogs')); portals.goHome(); assert.equal(portals.trade('cogs'), false, 'he is in Emberforge');
});

// ---------- Items ----------

test('thirty catalogue items: each has a source and a use', () => {
  const { shipped, added } = ef.EMBERFORGE_30; assert.equal(shipped.length, 3); assert.equal(added.length, 27);
  assert.equal(new Set([...shipped, ...added]).size, 30);
  const made = new Set(), used = new Set(), from = o => Object.keys(o || {});
  for (const s of Object.values(SKILLS)) for (const a of s.actions || []) { from(a.output).forEach(i => made.add(i)); from(a.input).forEach(i => used.add(i)); }
  for (const m of ef.EMBERFORGE_ZONE.monsters) for (const tier of Object.values(m.loot)) for (const d of tier) { assert.ok(getItem(d.item), d.item); made.add(d.item); }
  for (const t of ef.TRADES) { from(t.gives).forEach(i => made.add(i)); from(t.price).forEach(i => used.add(i)); }
  for (const c of ef.CONTRACTS) from(c.items).forEach(i => used.add(i));
  for (const p of PROJECTS) from(p.needs).forEach(i => used.add(i));
  for (const l of OUTPOSTS.emberforge.levels) from(l.cost.items).forEach(i => used.add(i));
  for (const w of Object.values(WORK_ORDERS)) from(w.inputs).forEach(i => used.add(i));
  for (const id of [...shipped, ...added]) {
    const it = getItem(id); assert.ok(it, id); assert.ok(made.has(id), `${id} comes from nowhere`);
    assert.ok(used.has(id) || ['equipment', 'tome', 'potion', 'food'].includes(it.type), `${id} is only for selling`);
    if (it.type === 'tome') assert.ok(ef.EMBERFORGE_ABILITIES[it.teaches], id);
  }
});

test('realm tomes stay out of every pool outside the realm, and teach', () => {
  assert.ok(!ABILITY_LIST.some(a => a.realm));
  start(); for (let i = 0; i < 400; i++) { const t = rollTome('vigil'); assert.ok(!t || !t.startsWith('pr_')); }
  give({ [E + 'tome_of_heat_ward']: 1 }); assert.ok(learnTome(E + 'tome_of_heat_ward')); assert.ok(state.abilities.known.heat_ward);
});

test('a bulk sale keeps what cannot be replaced', () => {
  start(); give({ [E + 'warden_core']: 1, [E + 'cinderwake_insignia']: 3, [E + 'founders_crucible_token']: 1, [IRON]: 4 });
  sellAllOfType('resources');
  assert.equal(state.inventory[E + 'warden_core'], 1); assert.equal(state.inventory[E + 'cinderwake_insignia'], 3); assert.equal(state.inventory[E + 'founders_crucible_token'], 1);
  assert.equal(state.inventory[IRON], undefined);
});

// ---------- Combat ----------

test('heat is turned aside by gear, drink and learning, up to a ceiling', () => {
  start(); assert.equal(heat.heatWard().total, 0);
  state.equipment.ring = E + 'riveted_gloves'; state.equipment.chest = E + 'smelter_coat';
  state.buffs.x = { expiresAt: Date.now() + 1e6, effects: { heat: .25 } };
  assert.ok(Math.abs(heat.heatWard().total - .51) < 1e-9); assert.equal(heat.softenHeat(100), 49);
  state.buffs.x.effects.heat = 5; assert.equal(heat.heatWard().total, heat.WARD_CAP);
});

test('creatures keep their habits and the rest of the world has none', () => {
  start(QUESTS); const of = id => ef.EMBERFORGE_ZONE.monsters.find(m => m.id.endsWith(id));
  const fight = id => { startCombat('emberforge', of(id).id); return of(id); };
  let m = fight('basalt_shell');
  for (let i = 0; i < 3; i++) heat.foeSwung(m, heat.foeSwing(m));
  assert.equal(heat.foeStance(m), 'shut'); assert.equal(heat.foeTakes(m), .45); assert.equal(heat.foeTakes(m, true), 1);
  assert.equal(heat.foeTime(1000, m), 0); assert.equal(heat.foeTime(2700, m), 500); assert.equal(heat.foeTakes(m), 1);
  m = fight('crucible_warden'); assert.equal(state.combat.tactic, undefined, 'a fresh one starts afresh');
  assert.equal(heat.habitNow(m).every, 4); state.combat.monsterHp = m.hp * .5; assert.equal(heat.habitNow(m).every, 3); state.combat.monsterHp = m.hp * .2; assert.equal(heat.habitNow(m).mult, 2.2);
  heat.foeSwung(m, heat.foeSwing(m)); assert.equal(heat.foeStance(m), 'tell');
  const move = heat.foeSwing(m); assert.ok(move.special && move.heat); heat.foeSwung(m, move);
  assert.equal(heat.foeStance(m), 'open'); assert.equal(heat.foeTakes(m), 1.4);
  stopCombat({ silent: true }); startCombat('meadow', 'slime'); for (let i = 0; i < 200; i++) tickCombat(100);
  assert.equal(state.combat.tactic, undefined);
});

// ---------- Cargo ----------

test('a shipment is reserved, can be called off for exactly what it cost, or arrives once', () => {
  start(['pr_q001']); give({ coal: 50 }); state.town.warehouse.stock.coal = 20; state.town.plots[0] = { owned: true, building: 'pr_warehouse', level: 1, stock: {}, progress: 0 };
  const gold = state.gold; cargo.setRoute(HOME); cargo.pack('coal', 999); assert.equal(cargo.draft().goods.coal, 60, 'held to the hold');
  const s = cargo.reserve(); assert.ok(s); assert.equal(state.gold, gold - s.fee); assert.equal(state.inventory.coal, undefined); assert.equal(state.town.warehouse.stock.coal, 10);
  give({ coal: 5 }); assert.equal(cargo.reserve({ from: HOME, to: 'emberforge', goods: { coal: 5 } }), null, 'one slot');
  assert.ok(cargo.cancel(s.id)); assert.equal(state.gold, gold); assert.equal(state.inventory.coal, 65); assert.equal(cargo.cancel(s.id), false);
  const t = cargo.reserve({ from: HOME, to: 'emberforge', goods: { coal: 30 } }); playRealms(CARGO.LOADING_MS);
  assert.equal(t.state, 'transit'); assert.equal(cargo.cancel(t.id), false);
  playRealms(PORTAL_TIERS[1].transitMs - 1); assert.equal(cargo.depot('emberforge').stock.coal, undefined);
  playRealms(1); assert.equal(cargo.depot('emberforge').stock.coal, 30);
  state.portalRealms.shipments[t.id] = { ...t, left: 1 }; playRealms(1000);        // an echo of a crate already paid out
  assert.equal(cargo.depot('emberforge').stock.coal, 30); assert.equal(cargo.shipments().length, 0);
  assert.deepEqual(state.portalRealms.history.map(h => h.outcome), ['delivered', 'cancelled']);
});

test('what cannot be sent is refused with nothing touched', () => {
  start(['pr_q001']); give({ coal: 50, bronze_sword: 1 }); cargo.depot('emberforge'); const before = JSON.stringify(state);
  for (const goods of [{}, { coal: 51 }, { coal: -5 }, { coal: 1.5 }, { coal: NaN }, { bronze_sword: 1 }, { nothing: 1 }, { coal: 61 }])
    assert.equal(cargo.reserve({ from: HOME, to: 'emberforge', goods }), null, JSON.stringify(goods));
  for (const route of [{ from: HOME, to: HOME }, { from: HOME, to: 'verdantia' }, { from: 'emberforge', to: 'emberforge' }]) assert.equal(cargo.reserve({ ...route, goods: { coal: 1 } }), null);
  state.gold = 0; assert.equal(cargo.reserve({ from: HOME, to: 'emberforge', goods: { coal: 1 } }), null); state.gold = 1e8;
  assert.equal(JSON.stringify(state), before);
});

test('Emberforge steel shipped home finishes a real Hearthwick project', () => {
  start(QUESTS); state.town.unlocked = true; state.town.projects = { freehold_charter: { given: {}, doneAt: 1 }, cinderworks_gate: { given: {}, doneAt: 1 } }; initTown();
  state.town.plots[9].building = 'pr_town_hall'; state.town.plots[9].level = 1;
  const p = PROJECTS.find(x => x.id === 'foundry_road'); const { gold, ...goods } = p.needs; const local = { elder_log: goods.elder_log }; delete goods.elder_log;
  give(local); cargo.depot('emberforge').stock = { ...goods };
  const half = f => Object.fromEntries(Object.entries(goods).map(([id, n]) => [id, f(n / 2)]).filter(([, n]) => n));
  for (const f of [Math.floor, Math.ceil]) { assert.ok(cargo.reserve({ from: 'emberforge', to: HOME, goods: half(f) }), cargo.quote({ from: 'emberforge', to: HOME, goods: half(f) }).why); minutes(12); }
  contributeAll(p.id); assert.ok(state.town.projects.foundry_road.doneAt);
  assert.equal(portals.door().look, 'expanded'); assert.equal(portals.door().hold, 480);
});

// ---------- The outpost ----------

const crewOf = (n, wage = 40) => Array.from({ length: n }, (_, i) => ({ id: `w${i}`, name: `W${i}`, trait: 'nobody', skill: 2, wage }));
const camp = (level = 1, crew = 1, stock = {}) => { state.portalRealms.outposts.emberforge = { licensedAt: 1, level, crew: crewOf(crew), applicants: [], job: 'survey', progress: 0, paused: false, shifts: 0 }; cargo.depot('emberforge').stock = { ...stock }; return post.outpost('emberforge'); };

test('a shift happens whole or not at all', () => {
  start(QUESTS); const o = camp(), stock = () => cargo.depot('emberforge').stock, gold = state.gold;
  minutes(30); assert.equal(o.status, 'hungry'); assert.equal(state.gold, gold); assert.deepEqual(stock(), {});
  stock().bread = 1; minutes(5); assert.equal(o.shifts, 1); assert.equal(stock().bread, undefined); assert.ok(stock()[IRON] > 0); assert.ok(state.gold < gold);
  const paid = state.gold; minutes(60); assert.equal(state.gold, paid, 'nobody is paid to be hungry');
  post.setJob('emberforge', 'smelt'); stock().bread = 5; minutes(1); assert.equal(o.status, 'short');
  post.setJob('emberforge', 'survey'); state.gold = 1; minutes(9); assert.equal(o.status, 'unpaid'); assert.equal(state.gold, 1); state.gold = 1e6;
  stock().coal = 230; minutes(9); assert.equal(o.status, 'full');
  delete stock().coal; post.setPaused('emberforge', true); minutes(9); assert.equal(o.shifts, 1); post.setPaused('emberforge', false); minutes(6); assert.equal(o.shifts, 2);
});

test('it earns no gold and no XP, and a day alone is bounded by its shed', () => {
  start(QUESTS); camp(3, 3, { bread: 900 }); const xp = JSON.stringify(state.skills), gold = state.gold;
  minutes(24 * 60); const use = cargo.shedUse('emberforge');
  assert.ok(use.stored <= use.size); assert.equal(JSON.stringify(state.skills), xp); assert.ok(state.gold < gold);
});

test('away and watched come to the same thing', () => {
  const run = play => { start(QUESTS); camp(2, 2, { bread: 40, coal: 60, [FLUX]: 60, [IRON]: 100 }); post.setJob('emberforge', 'smelt'); give({ coal: 90 }); cargo.reserve({ from: HOME, to: 'emberforge', goods: { coal: 90 } }); play();
    const { shipments, applied, outposts, depots } = state.portalRealms; return JSON.stringify([Object.keys(shipments), applied, outposts.emberforge.shifts, depots, state.gold]); };
  const watched = run(() => { for (let i = 0; i < 4 * 3600; i++) playRealms(1000); });
  assert.equal(run(() => processOffline(4 * 3600)), watched);
  assert.equal(run(() => { for (let i = 0; i < 48; i++) { processOffline(300); reload(); } }), watched);
});

// ---------- 1,500 random lives ----------

test('1,500 random sequences of shipping, travel, work, reloads and absence lose and make nothing', () => {
  let seed = 20261229; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32, pick = a => a[Math.floor(rnd() * a.length)], real = Math.random;
  const GOODS = ['coal', 'iron_ore', 'bread', IRON, FLUX, STEEL, E + 'basalt_plate', 'bronze_bar', 'steel_bar', E + 'brass_cog'];
  let net = {}, wages = 0, arrivals = new Map(), rounds = 0, shifts = 0;
  on('outpost-shift', e => { shifts++; wages += e.wages; for (const [k, n] of Object.entries(e.makes)) net[k] = (net[k] || 0) + n; for (const [k, n] of Object.entries(e.used)) net[k] = (net[k] || 0) - n; });
  on('cargo-delivered', e => arrivals.set(e.id, (arrivals.get(e.id) || 0) + 1));
  Math.random = rnd;
  try {
    for (let life = 0; life < 1500; life++) {
      start(QUESTS); state.town.unlocked = false; state.gold = Math.floor(rnd() * 4e5);
      if (rnd() < .7) camp(1 + Math.floor(rnd() * 3), Math.floor(rnd() * 4), rnd() < .8 ? { bread: 30 } : {});
      give(Object.fromEntries(GOODS.map(g => [g, Math.floor(rnd() * 300)])));
      net = {}; wages = 0; arrivals = new Map(); let fees = 0; const live = new Map();
      const total = id => (state.inventory[id] || 0) + (state.town.warehouse.stock[id] || 0) + (cargo.depot('emberforge').stock[id] || 0) + cargo.shipments().reduce((n, s) => n + (s.goods[id] || 0), 0);
      const first = Object.fromEntries(GOODS.map(g => [g, total(g)])), gold = state.gold;
      for (let step = 0; step < 25; step++) {
        const r = rnd();
        if (r < .3) { const from = pick([HOME, 'emberforge']), goods = {}; for (let i = 0; i < 3; i++) goods[pick(GOODS)] = Math.floor(rnd() * 90) - 2; const s = cargo.reserve({ from, to: from === HOME ? 'emberforge' : HOME, goods }); if (s) { fees += s.fee; live.set(s.id, s.fee); } }
        else if (r < .4) { const s = pick(cargo.shipments()); if (s && cargo.cancel(s.id)) fees -= s.fee; }
        else if (r < .55) playRealms(Math.floor(rnd() * 900_000));
        else if (r < .65) processOffline(Math.floor(rnd() * 5400) - 600);
        else if (r < .75) reload();
        else if (r < .85) portals.travel(pick(REALMS).id);
        else if (r < .93) post.setJob('emberforge', pick(['survey', 'flux', 'smelt', 'cogs']));
        else { state.portalRealms.at = pick(['emberforge', 'x', HOME]); reload(); }
        for (const g of GOODS) assert.equal(total(g), first[g] + (net[g] || 0), `life ${life} step ${step} ${g}`);
        assert.equal(state.gold, gold - fees - wages); assert.ok(state.gold >= 0);
        for (const n of Object.values(cargo.depot('emberforge').stock)) assert.ok(Number.isInteger(n) && n > 0);
        for (const n of Object.values(state.inventory)) assert.ok(n > 0);
        const u = cargo.shedUse('emberforge'); assert.ok(u.stored + u.coming + u.loading <= u.size);
        assert.ok([...arrivals.values()].every(n => n === 1)); assert.ok(cargo.shipments().length <= 3);
        rounds++;
      }
    }
  } finally { Math.random = real; }
  assert.equal(rounds, 37500); assert.ok(shifts > 1000, `only ${shifts} shifts`);
});

// ---------- Saves ----------

test('old saves gain the door and lose nothing', () => {
  const old = defaultState(); delete old.portalRealms; old.era = 2; old.gold = 77;
  const now = migrate(old); assert.equal(now.gold, 77); assert.deepEqual(now.portalRealms, defaultState().portalRealms);
  assert.equal(portalSince(now), 0);
  replaceState(migrate({ ...old, portalRealms: { at: 'emberforge', tally: [], applied: {}, nextShipment: 'x', future: { kept: 1 } } })); portals.initPortals();
  assert.deepEqual(state.portalRealms.applied, []); assert.equal(state.portalRealms.nextShipment, 1); assert.equal(state.portalRealms.future.kept, 1);
});

test('a page too old for the door is told so, and only then', () => {
  assert.equal(protocolFor({ plots: 9 }), 0); assert.equal(protocolFor({ plots: 12 }), 2); assert.equal(protocolFor({ plots: 9, since: 5 }), 3); assert.ok(CLIENT_PROTOCOL >= 3);
  start(QUESTS); assert.ok(validateSave(state).ok);
  assert.equal(validateSave({ ...state, portalRealms: [] }).ok, false);
  assert.equal(validateSave({ ...state, portalRealms: { shipments: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i, {}])) } }).ok, false);
});

test('Ascending with goods on the road comes to exactly the same as never having sent them', () => {
  const setUp = () => {
    start([...QUESTS]); camp(3, 3, { [STEEL]: 90, [IRON]: 40 }); give({ coal: 80, trout: 30 });
    state.town.warehouse = { stock: { coal: 50 }, keep: {}, routes: {}, collect: false }; state.gold = 5e6;
    // Nothing the cargo might earn is allowed to be there already.
    delete state.portalRealms.tally['ship.first']; delete state.portalRealms.tally['cargo.delivered'];
  };
  const life = send => {
    setUp(); const shards = pendingShards(), gold = state.gold, lifetime = state.lifetimeGold;
    let heard = 0; const off = on('cargo-delivered', () => heard++);
    let before;
    if (send) {
      const a = cargo.reserve({ from: 'emberforge', to: HOME, goods: { [STEEL]: 60 } }); cargo.moveCargo(CARGO.LOADING_MS + 1000);
      const b = cargo.reserve({ from: HOME, to: 'emberforge', goods: { coal: 100 } });
      assert.equal(a.state, 'transit'); assert.equal(b.state, 'reserved'); assert.ok(state.gold < gold);
      before = [a, b].map(s => JSON.parse(JSON.stringify(s)));
      const saved = JSON.stringify(state);
      assert.equal(cargo.recallAll(), 2); assert.equal(state.gold, gold); assert.equal(state.lifetimeGold, lifetime);
      assert.equal(state.inventory.coal + state.town.warehouse.stock.coal, 130); assert.equal(cargo.depot('emberforge').stock[STEEL], 90);
      assert.equal(cargo.recallAll(), 0); assert.equal(state.gold, gold, 'the fee comes back once');
      replaceState(JSON.parse(saved));
    }
    assert.equal(pendingShards(), shards); assert.ok(ascend()); if (typeof off === 'function') off();
    assert.equal(heard, 0, 'nothing counts as delivered');
    return { before, state: JSON.parse(JSON.stringify(state)) };
  };
  const plain = s => { const c = JSON.parse(JSON.stringify(s, (k, v) => /At$|^at$|^since$|lastSeen|createdAt/.test(k) && typeof v === 'number' || v > 1.7e12 ? 0 : v)); for (const k of ['applied', 'history', 'nextShipment']) delete c.portalRealms[k]; delete c.log; return c; };
  const dice = Math.random; let quiet, sent;
  try { Math.random = () => 0.5; quiet = life(false); sent = life(true); } finally { Math.random = dice; }
  assert.deepEqual(plain(sent.state), plain(quiet.state));
  assert.deepEqual(sent.state.portalRealms.history.map(h => h.outcome), ['recalled', 'recalled']);
  // A copy of either shipment, from another tab or an old save, brings nothing.
  const copy = JSON.stringify([state.inventory, state.gold, state.portalRealms.depots]);
  for (const s of sent.before) state.portalRealms.shipments[s.id] = { ...s, state: 'transit', left: 1 };
  cargo.moveCargo(5000); assert.equal(JSON.stringify([state.inventory, state.gold, state.portalRealms.depots]), copy);
  for (const s of sent.before) state.portalRealms.shipments[s.id] = { ...s };
  assert.equal(cargo.recallAll(), 0); assert.equal(JSON.stringify([state.inventory, state.gold, state.portalRealms.depots]), copy);
});

test('an Ascension that is refused leaves the road alone', () => {
  start(QUESTS, { level: 1 }); state.lifetimeGold = 0; give({ coal: 30 }); assert.ok(cargo.reserve({ from: HOME, to: 'emberforge', goods: { coal: 30 } }));
  const before = JSON.stringify(state); assert.equal(ascend(), false); assert.equal(JSON.stringify(state), before);
});

test('a realm can be shut in a later release without losing anything', () => {
  start(QUESTS); camp(2, 2, { trout: 50 }); portals.travel('emberforge');
  Object.assign(state.portalRealms.firstClears, { [ef.WARDEN]: 9 });
  const realm = REALMS.find(r => r.id === 'emberforge'), keep = JSON.stringify([state.portalRealms.outposts, state.portalRealms.depots, state.portalRealms.firstClears]), gold = state.gold;
  try {
    realm.later = 'Shut while something is mended.'; reload();
    assert.equal(portals.here(), HOME); assert.equal(portals.travel('emberforge'), false);
    minutes(600); assert.equal(state.gold, gold, 'no wages');
    assert.equal(JSON.stringify([state.portalRealms.outposts, state.portalRealms.depots, state.portalRealms.firstClears]), keep);
    assert.ok(ascend()); assert.equal(state.portalRealms.firstClears[ef.WARDEN], 9); assert.ok(state.portalRealms.outposts.emberforge.licensedAt);
  } finally { delete realm.later; }
  reload(); assert.ok(portals.travel('emberforge'));
});

test('Ascension keeps what was learned and strains what was built', () => {
  start(QUESTS); camp(3, 3, { [STEEL]: 50 }); give({ coal: 30 }); cargo.reserve({ from: HOME, to: 'emberforge', goods: { coal: 30 } });
  portals.travel('emberforge'); Object.assign(state.portalRealms, { firstClears: { [ef.WARDEN]: 9 }, paid: { pr_c01: 1 } }); const next = state.portalRealms.nextShipment;
  assert.ok(ascend());
  const p = state.portalRealms; assert.equal(p.at, HOME); assert.equal(p.outposts.emberforge.level, 2); assert.deepEqual(p.outposts.emberforge.crew, []);
  assert.deepEqual(p.depots.emberforge.stock, {}); assert.deepEqual(p.shipments, {}); assert.equal(p.firstClears[ef.WARDEN], 9); assert.equal(p.paid.pr_c01, 1); assert.equal(p.nextShipment, next);
  assert.ok(realmOpen('emberforge')); assert.ok(actionOpen(getAction('mining', 'pr_cinder_iron')));
});
