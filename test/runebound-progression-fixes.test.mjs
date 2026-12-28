// Regressions for the four defects confirmed by audit RB-AUD-003.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };

const core = await import('../src/core/state.js');
const { migrate } = await import('../src/core/save.js');
const { emit, on } = await import('../src/core/events.js');
const classes = await import('../src/systems/classes.js');
const { MASTERIES, CLASS_LEVEL_CURVE, MAX_CLASS_LEVEL, treeFor } = await import('../src/data/talents.js');
const prestige = await import('../src/systems/prestige.js');
const { xpForLevel } = await import('../src/core/xp.js');
const salvage = await import('../src/systems/salvage.js');
const { SITES } = await import('../src/data/salvage.js');
const quests = await import('../src/systems/quests.js');
const { MAIN_QUESTS } = await import('../src/data/quests.js');
const adventure = await import('../src/systems/adventure.js');
const road = await import('../src/data/adventure.js');
const combat = await import('../src/systems/combat.js');
const { rollLoot } = await import('../src/data/loot.js');
const { getZone, ZONES } = await import('../src/data/monsters.js');
const { getItem } = await import('../src/data/items.js');

const setInterval0 = globalThis.setInterval;
globalThis.setInterval = () => 0;           // the whisper channel is not under test
quests.initQuests();
globalThis.setInterval = setInterval0;

const fresh = () => core.replaceState(core.defaultState());
const reload = () => { core.replaceState(migrate(JSON.parse(JSON.stringify(core.state)))); classes.syncMasteries(); };
function cap(id) {
  const s = core.state;
  s.classId = id;
  classes.classProgress(id).xp = CLASS_LEVEL_CURVE(MAX_CLASS_LEVEL);
  // Buy the capstone the way a player does, tier by tier.
  for (const node of treeFor(id).filter(n => n.tier === 5)) if (classes.buyTalent(node.id, id)) return;
  assert.fail('the capstone could not be bought');
}
const readyToAscend = () => { for (const s of Object.values(core.state.skills)) s.xp = xpForLevel(99); };

test('capping, ascending, reloading and capping again earns exactly one more Mastery', () => {
  for (const id of Object.keys(MASTERIES)) {
    fresh();
    cap(id);
    assert.equal(core.state.masteries[id], 1);
    reload(); reload();
    assert.equal(core.state.masteries[id], 1, 'loading never awards');
    for (let cycle = 2; cycle <= 4; cycle++) {
      readyToAscend();
      assert.ok(prestige.ascend());
      reload(); reload();
      cap(id);
      assert.equal(core.state.masteries[id], cycle, `${id} in cycle ${cycle}`);
      const spare = treeFor(id).find(n => n.tier === 5 && classes.buyTalent(n.id, id));
      reload();
      assert.equal(core.state.masteries[id], cycle, `one award a cycle${spare ? ', even with a second capstone rank' : ''}`);
    }
  }
});

test('a save already stamped by the old loader can earn its next Mastery and keeps its count', () => {
  fresh();
  core.state.masteries = { artisan: 3 };
  classes.classProgress('artisan').masteredAt = 1;   // what the old syncMasteries wrote on every load
  reload();
  assert.equal(core.state.masteries.artisan, 3);
  cap('artisan');
  assert.equal(core.state.masteries.artisan, 4);
});

const notKansas = () => { fresh(); core.state.era = 2;
  for (const q of MAIN_QUESTS) { if (q.id === 'not_kansas') break; core.state.quests.completed[q.id] = true; } };
const scrapSite = SITES.find(s => s.haul.some(h => h.item === 'scrap_code'));
function dig() {
  const random = Math.random;
  const total = scrapSite.haul.reduce((n, h) => n + h.w, 0);
  let before = 0;
  for (const h of scrapSite.haul) { if (h.item === 'scrap_code') { before += h.w / 2; break; } before += h.w; }
  let calls = 0;
  Math.random = () => calls++ === 0 ? before / total : .999;   // pick the scrap, nothing goes wrong
  core.state.salvage.sites = [{ uid: 'x', site: scrapSite.id, foundAt: 0, expiresAt: Date.now() + 1e6 }];
  core.state.salvage.active = { uid: 'x', site: scrapSite.id, startedAt: Date.now() - scrapSite.ms - 1 };
  try { return salvage.collectDig(); } finally { Math.random = random; }
}

test('salvaged Scrap Code counts once towards Not In Kansas Anymore', () => {
  notKansas();
  quests.reconcileSalvage();
  let expected = 0;
  const report = dig();
  assert.ok(report, 'the dig finishes');
  assert.equal(report.item.id, 'scrap_code');
  expected += report.qty;
  assert.equal(core.state.quests.progress.not_kansas, expected);
  emit('loot', { itemId: 'scrap_code', qty: 1, source: 'combat' });
  assert.equal(core.state.quests.progress.not_kansas, expected + 1, 'ordinary drops still count');
  quests.reconcileSalvage(); reload(); quests.reconcileSalvage();
  assert.equal(core.state.quests.progress.not_kansas, expected + 1, 'reloading adds nothing');
});

test('scrap an older save already salvaged is credited one time', () => {
  notKansas();
  core.state.salvage.hauls.scrap_code = 12;
  delete core.state.salvage.questCredited;
  core.state.quests.progress.not_kansas = 3;
  reload(); quests.reconcileSalvage(); quests.reconcileSalvage(); reload(); quests.reconcileSalvage();
  assert.equal(core.state.quests.progress.not_kansas, 15);
  assert.equal(core.state.inventory.scrap_code || 0, 0, 'only the counter moves');
  core.state.salvage.hauls.scrap_code = 40; core.state.salvage.questCredited = false;
  quests.reconcileSalvage();
  assert.ok(core.state.quests.completed.not_kansas);
});

test('every zone enemy has usable combat numbers and loot that resolves', () => {
  for (const zone of ZONES) for (const m of zone.monsters) {
    for (const key of ['hp', 'attack', 'maxHit', 'defense', 'attackSpeed']) assert.ok(Number.isFinite(m[key]) && m[key] > 0, `${m.id}.${key}`);
    assert.ok(!Array.isArray(m.loot) && ['trash', 'elite', 'boss'].includes(m.lootProfile), `${m.id} loot`);
    for (const drop of Object.values(m.loot).flat()) assert.ok(getItem(drop.item), `${m.id} drops ${drop.item}`);
  }
});

test('Syndicate enemies hurt you and drop what their old tables promised', () => {
  const promised = { repo_clerk: ['scrap_code', 'orphaned_shard'], repo_bailiff: ['glitched_ore', 'deprecated_asset'],
    repo_auditor: ['corrupt_sigil', 'deprecated_asset', 'tome_ledger_of_debts'] };
  for (const m of getZone('repo_camp').monsters) {
    const seen = new Set();
    for (let i = 0; i < 20000; i++) for (const d of rollLoot(m)) seen.add(d.item);
    assert.deepEqual([...seen].sort(), promised[m.id].sort());
    fresh();
    core.state.era = 2;
    for (const s of ['attack', 'strength', 'defense', 'hitpoints']) core.state.skills[s].xp = xpForLevel(80);
    assert.ok(combat.startCombat('repo_camp', m.id));
    let taken = 0;
    const off = on('combat-hit', h => { if (h.source === 'enemy') { assert.ok(Number.isFinite(h.damage)); taken += h.damage; } });
    for (let i = 0; i < 600 && core.state.activity; i++) combat.tickCombat(100);
    off();
    assert.ok(taken > 0, `${m.id} lands blows`);
  }
});

test('an Adventure answer pays its written share of a combat-anchored XP unit', () => {
  fresh();
  let checked = 0;
  for (const chain of road.CHAINS) for (const [beatId, beat] of Object.entries(chain.beats)) for (const option of beat.options) {
    const xp = option.effects?.xp;
    if (option.risky || !xp) continue;
    fresh();
    core.state.adventure.active = { chainId: chain.id, beatId, offeredAt: Date.now() };
    const before = Object.fromEntries(Object.entries(core.state.skills).map(([id, s]) => [id, s.xp]));
    const level = core.combatLevel();
    adventure.choose(option.id);
    for (const [skill, share] of Object.entries(xp)) {
      const gained = core.state.skills[skill].xp - before[skill];
      const wanted = share * road.XP_SHARE * road.xpUnit(level, 1) * core.xpMultiplier();
      assert.ok(Math.abs(gained - wanted) < wanted * .02 + .01, `${chain.id}/${beatId}: ${gained} for ${wanted}`);
      checked++;
    }
  }
  assert.ok(checked > 30);
});
