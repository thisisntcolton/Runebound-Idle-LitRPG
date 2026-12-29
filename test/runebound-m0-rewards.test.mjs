// RB-PR-000 (Milestone 0) regressions: a kill pays the same whoever lands it,
// and a shift that cannot be paid for takes nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { state, defaultState, replaceState, registerClassBonus, goldMultiplier } from '../src/core/state.js';
import { classBonus } from '../src/systems/classes.js';
import { startCombat, tickCombat } from '../src/systems/combat.js';
import { initTown, tickTown, plotReport, processTownOffline } from '../src/systems/town.js';
import { on } from '../src/core/events.js';
import { xpForLevel } from '../src/core/xp.js';

registerClassBonus(classBonus);

const swings = [];
on('combat-hit', e => { if (e.source === 'player') swings.push(e); });

const COMPANION = { id: 'p1', species: 'dog', name: 'Test', trait: 'greedy', xp: 6000, stage: 'adult',
  hunger: 100, happy: 100, bond: 100 };

/** One certain swing at a monster with `hp` left; returns what the swing earned. */
function oneSwing({ beastmaster, hp, style = 'attack' }) {
  const s = defaultState();
  replaceState(s);
  s.skills.attack.xp = s.skills.strength.xp = xpForLevel(60);
  s.skills.defense.xp = s.skills.hitpoints.xp = xpForLevel(60);
  if (beastmaster) {
    s.classId = 'beastmaster';
    s.pets.owned.p1 = { ...COMPANION, careAt: Date.now() };
    s.pets.active = 'p1';
  }
  assert.equal(startCombat('meadow', 'slime'), true);
  s.combat.style = style;
  s.combat.monsterHp = hp; s.combat.monsterMaxHp = hp;
  s.combat.playerTimer = 1e6; s.combat.monsterTimer = -1e6;
  const before = { style: s.skills[style].xp, hp: s.skills.hitpoints.xp, kills: s.stats.kills, gold: s.gold };
  swings.length = 0;
  const random = Math.random;
  Math.random = () => 0;                       // hits, no crit, lowest roll
  try { tickCombat(1); } finally { Math.random = random; }
  return {
    own: swings.filter(e => e.ability !== 'your companion').reduce((a, e) => a + e.damage, 0),
    pet: swings.filter(e => e.ability === 'your companion').reduce((a, e) => a + e.damage, 0),
    styleXp: s.skills[style].xp - before.style, hpXp: s.skills.hitpoints.xp - before.hp,
    kills: s.stats.kills - before.kills, gold: s.gold - before.gold, respawn: s.combat.respawn,
  };
}

for (const style of ['attack', 'strength', 'defense']) {
  test(`a companion's killing blow still pays for your swing (${style})`, () => {
    const survives = oneSwing({ beastmaster: true, hp: 1e6, style });
    assert.ok(survives.pet > 0, 'the companion bit');
    // Leave exactly enough that the weapon does not kill and the companion does.
    const petKill = oneSwing({ beastmaster: true, hp: survives.own + 1, style });
    const weaponKill = oneSwing({ beastmaster: true, hp: survives.own, style });
    assert.equal(petKill.kills, 1);
    assert.equal(weaponKill.kills, 1);
    assert.ok(survives.styleXp > 0);
    assert.equal(petKill.styleXp, survives.styleXp, 'same swing, same style XP');
    assert.equal(petKill.hpXp, survives.hpXp, 'same swing, same Hitpoints XP');
    assert.equal(petKill.styleXp, weaponKill.styleXp);
    assert.equal(petKill.gold, weaponKill.gold, 'the purse is paid exactly once');
    assert.ok(petKill.respawn > 0);
  });
}

// ---------- Payroll ----------

function stall({ gold, stock = { copper_ore: 40 }, building = 'market_stall', level = 1, wage = 30 } = {}) {
  replaceState(defaultState());
  initTown();
  state.town.unlocked = true;
  Object.assign(state.town.plots[0], { owned: true, building, level, stock: { ...stock }, progress: 0 });
  state.town.staff.w = { id: 'w', name: 'W', icon: '', trait: 'charming', skill: 3, wage, assigned: 0 };
  state.gold = gold;
  return state.town.plots[0];
}

test('a shift that cannot make payroll takes no stock and no gold', () => {
  const plot = stall({ gold: 5 });
  tickTown(30000);
  assert.deepEqual(plot.stock, { copper_ore: 40 });
  assert.equal(state.gold, 5);
  assert.equal(state.town.cycles, 0);
  assert.equal(state.town.unpaid, 1);
  // ...and it picks up again once there is money.
  state.gold = 1000;
  tickTown(30000);
  assert.deepEqual(plot.stock, { copper_ore: 36 });
  assert.equal(state.town.cycles, 1);
});

test('an unpaid shift offline leaves the storeroom alone', () => {
  const plot = stall({ gold: 0 });
  assert.equal(processTownOffline(3600), null);
  assert.deepEqual(plot.stock, { copper_ore: 40 });
});

test('a business never counts one unit of stock towards two needs', () => {
  // The Inn wants food and raw resources. Whatever overlaps is spent once.
  const plot = stall({ gold: 1e6, building: 'inn', stock: { copper_ore: 2, shrimp: 4 }, wage: 10 });
  tickTown(90000);
  assert.equal(state.town.cycles, 1);
  assert.deepEqual(plot.stock, {});
});

test('the quoted profit is what a shift really banks', () => {
  for (const shards of [0, 50]) {
    for (const debt of [0, 1e9]) {
      const plot = stall({ gold: 1e6, level: 3, stock: { iron_ore: 400 } });
      state.shards = shards;
      if (debt) { state.era = 2; Object.assign(state.ledger, { openedAt: 1, balance: debt, assessed: debt }); }
      const quote = plotReport(0);
      const random = Math.random; Math.random = () => 0.5;      // the middle of the revenue roll
      const before = state.gold;
      try { tickTown(30000); } finally { Math.random = random; }
      assert.equal(state.town.cycles, 1);
      assert.ok(Math.abs((state.gold - before) - quote.profitPerCycle) <= 3,
        `shards ${shards} debt ${debt}: quoted ${quote.profitPerCycle}, banked ${state.gold - before}`);
      assert.equal(plot.level, 3);
      assert.ok(goldMultiplier() >= 1);
    }
  }
});
