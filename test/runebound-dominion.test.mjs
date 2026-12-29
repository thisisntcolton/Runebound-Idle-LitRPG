// The Age of Dominion: what is paid, what is handed over, once, and what a save keeps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, defaultState, replaceState, buyPrice, actionTime, projectDone, goldMultiplier, sellPriceMultiplier } from '../src/core/state.js';
import { migrate } from '../src/core/save.js';
import { CLIENT_PROTOCOL, protocolFor, dominionSince } from '../src/core/compat.js';
import { validateSave } from '../api/_lib/validate.js';
import { HIRELINGS } from '../src/data/upgrades.js';
import { PROJECTS, DISTRICTS } from '../src/data/districts.js';
import { getAction, TRAINABLE_SKILLS, SKILLS } from '../src/data/skills.js';
import { getItem } from '../src/data/items.js';
import * as data from '../src/data/dominion.js';
import { xpForLevel } from '../src/core/xp.js';
import { initTown, build, siteBlocked } from '../src/systems/town.js';
import { contributeAll, contribute, grantLand, workStage, hasBuilding } from '../src/systems/projects.js';
import { initPortals, tally, door } from '../src/systems/portals.js';
import { initQuests } from '../src/systems/quests.js';
import { initDominion, playDominion, settleDominion } from '../src/systems/dominion.js';
import * as staff from '../src/systems/workforce.js';
import * as works from '../src/systems/works.js';
import * as guild from '../src/systems/guild.js';
import { books } from '../src/systems/finance.js';
import { processOffline } from '../src/systems/offline.js';
import { ascend } from '../src/systems/prestige.js';
import { raidTown } from '../src/systems/unstable.js';

const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
globalThis.document = { visibilityState: 'visible' };
globalThis.window = { location: { search: '', pathname: '/' }, history: { replaceState() {} } };

globalThis.setInterval = () => 0; globalThis.setTimeout = () => 0;   // the game's own clocks stay still here

const reload = () => { replaceState(migrate(JSON.parse(JSON.stringify(state)))); initTown(); initPortals(); initDominion(); };
const HALLS = ['pr_expedition_hall', 'pr_weapons_foundry', 'pr_artificers_workshop', 'pr_arcane_academy', 'pr_trade_guild', 'pr_caravan_depot'];
function town({ built = true, gold = 1e9, stages = [] } = {}) {
  replaceState(defaultState()); initTown(); initQuests();
  Object.assign(state, { era: 2, ending: 'broken', ascensions: 5, gold });
  state.town.unlocked = true;
  for (const id in state.skills) state.skills[id].xp = xpForLevel(90);
  for (const h of HIRELINGS) state.hirelings[h.id] = 3;
  if (built) {
    for (const id of [...PROJECTS.filter(p => !p.work).map(p => p.id), ...stages]) state.town.projects[id] = { given: {}, doneAt: 1 };
    grantLand();
    state.town.plots[9].building = 'pr_town_hall'; state.town.plots[10].building = 'pr_warehouse';
    HALLS.forEach((id, i) => { state.town.plots[12 + i].building = id; });
  }
  initPortals(); initDominion();
}
const party = n => { while (guild.signed().length < n) { if (!guild.guild().board.length) { guild.guild().boardAt = 0; guild.refreshBoard(); } assert.ok(guild.recruit(guild.guild().board[0].id)); } return guild.signed().map(p => p.id); };
const home = m => { m.readyAt = Date.now() - 1; };

test('every id the new content names is real', () => {
  const items = [...data.RECIPES.flatMap(r => [...Object.keys(r.input), ...Object.keys(r.output)]), ...data.ORDER_KINDS.flatMap(k => Object.keys(k.goods)), ...data.MISSIONS.flatMap(m => [...Object.keys(m.haul), ...Object.keys(m.needs)]),
    ...data.RARE_FINDS, ...data.MISSION_FOOD.flatMap(f => Object.keys(f.items)), ...data.GREAT_WORKS.flatMap(w => w.stages.flatMap(s => Object.keys(s.needs).filter(k => k !== 'gold')))];
  for (const id of items) assert.ok(getItem(id), id);
  assert.equal(data.SPECIALISTS.length, 9); assert.deepEqual(data.SPECIALISTS.map(s => s.skill).sort(), [...TRAINABLE_SKILLS].sort());
  assert.ok(data.ROLES.length >= 7 && data.MISSIONS.length >= 12 && data.DOMINION_QUESTS.length === 15 && data.DOMINION_ACHIEVEMENTS.length === 10);
  assert.ok(data.DOMINION_QUESTS.every(q => !q.reward.shards), 'no Fate Shards from any of it');
});

test('specialists: the gate, the fee and the ranks', () => {
  town(); const h = staff.hirelingOf('mining');
  state.era = 1; assert.equal(staff.sign('mining'), false);
  state.era = 2; state.hirelings[h.id] = 2; assert.equal(staff.sign('mining'), false);
  state.hirelings[h.id] = 3; state.skills.mining.xp = xpForLevel(49); assert.equal(staff.sign('mining'), false);
  state.skills.mining.xp = xpForLevel(90);
  const fee = buyPrice(h.baseCost * 1000); assert.equal(staff.feeFor('mining'), fee); assert.ok(staff.sign('mining'));
  assert.equal(state.dominion.books.wages, fee);
  assert.ok(staff.onStaff('mining').paused, 'nobody is paid before being asked to work');
  assert.ok(staff.sign('mining') && staff.sign('mining')); assert.equal(staff.sign('mining'), false); assert.equal(staff.rateOf('mining'), .25);
  state.gold = 10; assert.equal(staff.sign('fishing'), false); assert.equal(state.gold, 10);
});

test('specialists: wages, materials, limits and no free work', () => {
  town(); staff.sign('smithing'); staff.assign('smithing', SKILLS.smithing.actions[0].id);
  const s = staff.onStaff('smithing'), a = getAction('smithing', s.action), xp = state.skills.smithing.xp;
  for (const id in a.input) state.inventory[id] = a.input[id] * 7;
  staff.setPaused('smithing', false);
  const gold = state.gold; staff.runSpecialists(actionTime('smithing', a) / .15 * 50);
  assert.equal(s.worked, 7, 'stops when the materials do'); assert.equal(gold - state.gold, 7 * staff.wageFor(a));
  for (const id in a.input) assert.equal(state.inventory[id] || 0, 0);
  assert.equal(state.skills.smithing.xp, xp, 'no experience'); assert.equal(staff.statusOf('smithing'), 'materials');
  for (const id in a.input) state.inventory[id] = 1e6;
  state.gold = staff.wageFor(a) * 2.5; staff.runSpecialists(1e9);
  assert.ok(state.gold >= 0 && state.gold < staff.wageFor(a)); assert.equal(staff.statusOf('smithing'), 'unpaid');
  state.gold = 1e8; staff.setLimit('smithing', 100_000); staff.runSpecialists(1e9);
  assert.ok(s.spent <= 100_000); assert.equal(staff.statusOf('smithing'), 'budget');
  assert.equal(staff.setLimit('smithing', 5), undefined); assert.equal(s.limit, 100_000);
  assert.equal(staff.assign('mining', 'x'), false);
  const realm = SKILLS.mining.actions.find(x => x.realm); staff.sign('mining'); assert.equal(staff.assign('mining', realm.id), false, 'not through the door');
});

test('specialists earn the same away as watched', () => {
  const run = f => { town(); staff.sign('mining'); staff.setPaused('mining', false); const id = Object.keys(getAction('mining', staff.onStaff('mining').action).output)[0]; f(); return staff.onStaff('mining').worked; };
  const watched = run(() => { for (let i = 0; i < 3600; i++) playDominion(1000); });
  const away = run(() => { processOffline(3600); });
  assert.ok(watched > 0 && Math.abs(watched - away) <= 1, `${watched} watched, ${away} away`);
});

test('districts open in turn and keep what was there', () => {
  town({ built: false, gold: 1e9 });
  Object.assign(state.town.plots[0], { owned: true, building: 'lumber_yard', level: 7, stock: { oak_log: 3 } });
  const stock = p => { for (const k in p.needs) if (k !== 'gold') state.inventory[k] = 1e6; };
  const kept = JSON.stringify(state.town.plots[0]), order = ['freehold_charter', 'cinderworks_gate', 'great_warehouse', 'craftsmens_charter', 'arcane_charter'];
  assert.equal(contributeAll('craftsmens_charter'), 0, 'not before the ones ahead of it');
  for (const p of PROJECTS.filter(p => !p.work)) { stock(p); if (p.quest) state.quests.completed[p.quest] = 1; }
  for (let round = 0; round < 6; round++) for (const p of PROJECTS.filter(x => !x.work)) { contributeAll(p.id); if (projectDone('freehold_charter')) { state.town.plots[9].building = 'pr_town_hall'; state.town.plots[10].building = 'pr_warehouse'; } state.gold = 1e9; }
  for (const id of order) assert.ok(projectDone(id), id);
  assert.equal(state.town.plots.length, 18); assert.equal(JSON.stringify(state.town.plots[0]), kept);
  for (const id in data.DOMINION_CIVIC['pr_expedition_hall'].cost.items) state.inventory[id] = 1e5;
  assert.ok(build(12, 'pr_expedition_hall')); assert.equal(tally('dom.built.pr_expedition_hall'), 1);
  assert.ok(siteBlocked(13, data.DOMINION_CIVIC.pr_expedition_hall)); reload();
  assert.equal(state.town.plots.length, 18); assert.ok(hasBuilding('pr_expedition_hall'));
});

test('Great Works take goods once, and do what they say', () => {
  town(); const [one, two] = data.getWork('wall').stages;
  for (const s of [one, two]) for (const k in s.needs) if (k !== 'gold') state.inventory[k] = 1e5;
  assert.equal(contributeAll(two.id), 0);
  const gold = state.gold, logs = state.inventory.oak_log; contributeAll(one.id);
  assert.equal(gold - state.gold, one.needs.gold); assert.equal(logs - state.inventory.oak_log, one.needs.oak_log);
  assert.equal(contributeAll(one.id), 0); assert.equal(workStage('wall'), 1); assert.equal(tally('dom.stages'), 1);
  contribute(two.id, 'gold', 500); reload(); assert.equal(state.town.projects[two.id].given.gold, 500); assert.equal(tally('dom.stages'), 1, 'not counted again');
  const hold = door().hold; state.town.projects.gw_caravans_1 = { given: {}, doneAt: 1 }; assert.equal(door().hold, door().slots ? hold + 120 : hold);
  Object.assign(state.town.plots[0], { owned: true, building: 'lumber_yard', level: 3, stock: { oak_log: 100 } });
  for (const id of ['gw_wall_2', 'gw_wall_3']) state.town.projects[id] = { given: {}, doneAt: 1 };
  const purse = state.gold; raidTown?.(1); assert.equal(state.gold, purse); assert.equal(state.town.plots[0].stock.oak_log, 100);
});

test('workshop batches: paid once, delivered once', () => {
  town(); const r = data.getRecipe('beam'); for (const k in r.input) state.inventory[k] = 1000;
  assert.ok(works.startBatch('beam', 5)); assert.equal(state.inventory.maple_log, 1000 - 60); assert.equal(works.startBatch('beam', 1), false);
  assert.equal(works.startBatch('nothing', 1), false);
  works.runBatches(r.ms * 5 - 1); reload(); assert.equal(state.inventory.dom_seasoned_beam || 0, 0);
  works.runBatches(2); assert.equal(state.inventory.dom_seasoned_beam, 5); works.runBatches(1e9); reload(); works.runBatches(1e9); assert.equal(state.inventory.dom_seasoned_beam, 5);
  for (const k in data.getRecipe('mail_cinderweave_chest').input) state.inventory[k] = 1000;
  assert.equal(works.startBatch('mail_cinderweave_chest', 1), false, 'needs the Crown Mould');
});

test('orders: filled once, limited, and no loop to be had', () => {
  town(); const o = state.dominion.orders; works.refreshOrders(); assert.equal(o.list.length, 4);
  const shown = JSON.stringify(o.list); works.refreshOrders(); reload(); assert.equal(JSON.stringify(state.dominion.orders.list), shown, 'looking again changes nothing');
  const first = state.dominion.orders.list[0]; assert.equal(works.deliver(first.id), false);
  for (const [id, n] of Object.entries(first.items)) state.inventory[id] = n * 2;
  const said = works.orderPays(first), purse = state.gold, stall = Object.entries(first.items).reduce((n, [id, q]) => n + getItem(id).sell * q, 0) * sellPriceMultiplier() * goldMultiplier();
  assert.ok(Math.abs(said - stall * data.ORDERS.PAYS) <= 1 + goldMultiplier() * sellPriceMultiplier(), 'fifteen in the hundred over the stall');
  assert.ok(works.deliver(first.id)); assert.equal(state.dominion.books.orders, said, 'pays what the card says'); assert.ok(state.gold >= purse + said); assert.equal(works.deliver(first.id), false); works.refreshOrders(); assert.equal(state.dominion.orders.list.length, 4);
  for (const [id, n] of Object.entries(first.items)) assert.equal(state.inventory[id], n);
  for (const r of data.RECIPES) { const val = g => Object.entries(g).reduce((n, [id, q]) => n + getItem(id).sell * q, 0); assert.ok(val(r.output) * data.ORDERS.PAYS <= val(r.input) + r.fee, `${r.id} turned a profit`); }
});

test('missions: paid as they leave, settled then, collected once', () => {
  town(); const ids = party(3); state.inventory.bread = 500;
  const plan = { missionId: 'm_hedgerow', party: ids }, view = guild.plan(plan); assert.equal(view.why, null);
  const gold = state.gold, out = guild.dispatch(plan); assert.ok(out);
  assert.equal(gold - state.gold, view.price.gold); assert.equal(state.inventory.bread, 500 - view.price.items.bread);
  assert.equal(guild.dispatch({ missionId: 'm_boarrun', party: ids }), null, 'nobody is in two places');
  assert.equal(guild.collect(out.id), null, 'not before they are back');
  const fixed = JSON.stringify(out.outcome); reload(); assert.equal(JSON.stringify(guild.guild().missions[out.id].outcome), fixed);
  home(guild.guild().missions[out.id]); const xp = JSON.stringify(state.skills), bags = { ...state.inventory }, purse = state.gold;
  const report = guild.collect(out.id); assert.ok(report); assert.equal(guild.collect(out.id), null); assert.equal(tally('dom.missions'), 1);
  for (const [id, n] of Object.entries(report.haul)) assert.equal(state.inventory[id], (bags[id] || 0) + n);
  // The first party home finishes a quest once it has been offered; the mission itself pays no gold.
  assert.ok(state.gold - purse === 0 || state.quests.completed.dom_q08); assert.equal(JSON.stringify(state.skills), xp, 'the hero learns nothing');
  assert.equal(Object.keys(guild.guild().people).length, 3);
  state.gold = 0; assert.equal(guild.dispatch({ missionId: 'm_boarrun', party: ids }), null); assert.equal(state.gold, 0);
});

test('missions respect the world, and no haul pays for itself', () => {
  town(); const ids = party(3); state.gold = 1e9;
  assert.match(guild.plan({ missionId: 'm_cinderwake', party: ids }).why, /not list/);
  for (const m of data.MISSIONS) { const worth = Object.entries(m.haul).reduce((n, [id, q]) => n + getItem(id).sell * q, 0) * 1.5 * 1.6; assert.ok(worth < m.fee * .7 + 3 * 8000 * m.hours, `${m.id}: ${worth} against ${m.fee}`); }
  let odds = guild.plan({ missionId: 'm_boarrun', party: ids, risk: 'bold', food: 'none' }).chance; assert.ok(odds < guild.plan({ missionId: 'm_boarrun', party: ids, risk: 'cautious' }).chance);
});

test('Ascension ends contracts and keeps institutions', () => {
  town({ stages: ['gw_wall_1'] }); const ids = party(3); state.inventory.bread = 500; staff.sign('mining');
  for (const k in data.getRecipe('beam').input) state.inventory[k] = 100; works.startBatch('beam', 1);
  guild.guild().level = 2; guild.guild().found.m_hedgerow = 5; guild.guild().people[ids[0]].xp = 400; guild.dispatch({ missionId: 'm_hedgerow', party: ids });
  state.town.projects.gw_wall_2 = { given: { gold: 77 }, doneAt: null };
  assert.ok(ascend()); initDominion();
  const d = state.dominion; assert.deepEqual([d.specialists, d.batches, d.guild.missions], [{}, {}, {}]);
  assert.equal(d.guild.level, 2); assert.equal(d.guild.found.m_hedgerow, 5); assert.equal(d.guild.people[ids[0]].xp, 400);
  assert.ok(guild.people().length === 3 && !guild.signed().length); assert.ok(projectDone('gw_wall_1')); assert.equal(state.town.projects.gw_wall_2.given.gold, 77); assert.ok(d.since);
  assert.equal(state.inventory.dom_seasoned_beam || 0, 0);
  state.gold = 1e8; const who = guild.people()[0]; assert.ok(guild.resign(who.id)); assert.equal(guild.resign(who.id), false);
});

test('old saves, damaged saves, old clients and the server', () => {
  town({ built: false }); state.dominion = undefined; const old = JSON.parse(JSON.stringify(state)); old.gold = 55; old.town.plots[0].stock = { oak_log: 4 };
  const now = migrate(old); assert.equal(now.gold, 55); assert.equal(now.dominion.since, 0); assert.equal(now.town.plots[0].stock.oak_log, 4); assert.equal(protocolFor({ plots: 9, dominion: dominionSince(now) }), 0, 'a save that has none of it asks nothing new');
  town(); staff.sign('mining'); assert.equal(CLIENT_PROTOCOL, 4); assert.equal(protocolFor({ dominion: dominionSince(state) }), 4);
  assert.equal(validateSave(JSON.parse(JSON.stringify(state))).ok, true);
  for (const bad of [[], 'x', { specialists: Object.fromEntries(Array(10).fill(0).map((_, i) => [i, {}])) }, { guild: { missions: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } } }]) assert.equal(validateSave({ ...JSON.parse(JSON.stringify(state)), dominion: bad }).ok, false);
  for (const bad of [{ guild: null, orders: 3 }, { guild: { people: [], board: 'x', level: 99 } }, []]) { state.dominion = bad; settleDominion(); assert.ok(guild.guild().level <= 3 && state.dominion.orders.list); playDominion(5000); }
});

test('the books show the wages that are charged', () => {
  town(); staff.sign('mining'); staff.setPaused('mining', false); const b = books(), s = staff.onStaff('mining'), gold = state.gold;
  staff.runSpecialists(3_600_000); assert.ok(Math.abs((gold - state.gold) - b.workforce) <= staff.wageFor(getAction('mining', s.action)) * 1.01, `${gold - state.gold} charged, ${b.workforce} shown`);
  assert.ok(Math.abs(b.cash - (b.gross - b.wages - b.workforce)) < 1e-6); assert.ok(DISTRICTS.length === 4);
});
