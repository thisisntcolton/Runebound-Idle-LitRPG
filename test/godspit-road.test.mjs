import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, prepareSave, decode, begin, beginStrategic, settle, upgrade } from '../src/godspit/progression.ts';
import { resumeDuel } from '../src/godspit/versioned-duel.ts';
import { freshRoad, validRoad, equip, equippedChampion, ascend, ascensionRequirements, trials, items, rollAward } from '../src/godspit/road.ts';
import { rivalOffer } from '../src/godspit/rivals.ts';
import { tacticsFor } from '../src/godspit/strategy.ts';

const fight = s => {
  const loaded = decode(JSON.stringify(s));
  assert.ok(loaded);
  const result = resumeDuel(loaded.pending).run();
  assert.deepEqual(result, resumeDuel(s.pending).run());
  assert.ok(result.tick <= 600);
  return settle(loaded, loaded.pending.seed, result.outcome, result);
};

test('legacy progress and pending battles survive road migration without retrospective loot', () => {
  for (const version of [undefined, 2, 3]) {
    const old = version === 3 ? beginStrategic(fresh('knight'), 'practice') : begin(fresh('knight'));
    old.pending.engineVersion = version;
    if (version === undefined) delete old.pending.engineVersion;
    delete old.pending.award;
    delete old.road;
    const before = resumeDuel(old.pending).run();
    const migrated = prepareSave(decode(JSON.stringify(old)));
    assert.deepEqual(migrated.pending, old.pending);
    assert.deepEqual(resumeDuel(migrated.pending).run(), before);
    const paid = settle(migrated, migrated.pending.seed, before.outcome, before);
    assert.deepEqual(paid.road, freshRoad());
    assert.equal(paid.champion.weapon, old.champion.weapon);
  }
});

test('corrupt or future road schemas and mismatched championship awards are preserved as unreadable', () => {
  const s = prepareSave(fresh());
  for (const mutate of [r => r.version = 2, r => r.rank = 4, r => r.owned = ['missing'], r => r.equipped.weapon = 'victor-sword', r => r.divinity = -1, r => r.completed = ['mortalTrial', 'mortalTrial']]) {
    const value = structuredClone(s); mutate(value.road);
    assert.equal(decode(JSON.stringify(value)), null);
  }
  const pending = beginStrategic(s, 'practice');
  pending.pending.award.trial = 'championTrial';
  assert.equal(decode(JSON.stringify(pending)), null);
});

test('owned matching gear changes frozen combat stats without changing purchased ranks', () => {
  let s = prepareSave(fresh('knight'));
  s.road.owned = ['victor-sword', 'victor-heavy'];
  s = equip(equip(s, 'victor-sword', 'weapon'), 'victor-heavy', 'armor');
  const start = beginStrategic(s, 'practice');
  assert.equal(start.pending.player.weapon, 2);
  assert.equal(start.pending.player.armor, 2);
  assert.equal(s.champion.weapon, 0);
  const actual = resumeDuel(start.pending).snapshot().player;
  const base = resumeDuel(beginStrategic(prepareSave(fresh('knight')), 'practice').pending).snapshot().player;
  assert.equal(actual.damage - base.damage, 4);
  assert.equal(actual.maxHp - base.maxHp, 8);
  assert.equal(actual.defense - base.defense, 6);
  assert.equal(equip(start, null, 'weapon'), start);
  assert.equal(equip(s, 'victor-axe', 'weapon'), s);
  s.kit.weaponId = 'axe';
  assert.equal(equippedChampion(s).weapon, 0);
  s.champion.armor = 19;
  assert.equal(equippedChampion(s).armor, 20);
  assert.ok(validRoad(s.road));
});

test('loot schedule is deterministic, bounded, and selects only unowned items', () => {
  const s = prepareSave(fresh());
  const awards = Array.from({length: 100}, (_, n) => rollAward(s, 'practice', Math.imul(n + 1, 2654435761) >>> 0));
  assert.equal(awards.filter(a => a.item).length, 25);
  assert.deepEqual(rollAward(s, 'practice', 12), rollAward(s, 'practice', 12));
  s.road.owned = items.map(i => i.id);
  assert.equal(rollAward(s, 'mortalTrial', 12).item, null);
});

test('overmatched farming has no loot; losing a trial never awards completion or Divinity', () => {
  const veteran = prepareSave(fresh('knight'));
  veteran.champion.level = 30;
  veteran.nextMatch = 4;
  assert.equal(beginStrategic(veteran, 'practice').pending.award.item, null);
  const contender = prepareSave(fresh('knight'));
  contender.champion.level = 2;
  contender.wins = 3;
  const begun = beginStrategic(contender, 'mortalTrial');
  Object.assign(begun.pending.enemy, { level: 100, weapon: 20, armor: 20 });
  const paid = fight(begun);
  assert.equal(paid.report.outcome, 'enemy');
  assert.deepEqual(paid.road, freshRoad());
  assert.equal(rivalOffer('gladiatorTrial', { ...veteran, wins: 100 }).available, false);
});

test('fresh champion can earn all three championships and reach Legendary without injected currency or resets', () => {
  let s = prepareSave(fresh('knight'));
  s.kit.tactics = tacticsFor('defensive');
  let battles = 0, firstWins = 0;
  assert.equal(beginStrategic(s, 'mortalTrial'), s);
  for (; battles < 180 && s.road.rank < 3; battles++) {
    for (const slot of ['weapon', 'armor']) s = upgrade(s, slot);
    for (const id of s.road.owned) {
      const item = items.find(i => i.id === id);
      if ((item.slot === 'weapon' && item.profile === s.kit.weaponId) || (item.slot === 'armor' && item.profile === s.kit.armorId)) s = equip(s, id, item.slot);
    }
    const nextTrial = trials.find(id => !s.road.completed.includes(id) && rivalOffer(id, s).available);
    const before = beginStrategic(s, nextTrial ?? 'practice');
    assert.ok(before.pending);
    const paid = fight(before);
    assert.equal(settle(paid, before.pending.seed, paid.report.outcome, resumeDuel(before.pending).run()), paid);
    if (paid.road.divinity > s.road.divinity) firstWins++;
    s = ascend(paid);
  }
  assert.equal(s.road.rank, 3, JSON.stringify({ battles, level:s.champion.level, wins:s.wins, road:s.road, needs:ascensionRequirements(s) }));
  assert.equal(firstWins, 3);
  assert.equal(s.road.divinity, 3);
  assert.deepEqual(s.road.completed, [...trials]);
  assert.equal(ascend(s), s);
  const before = s;
  for (const id of trials) s = fight(beginStrategic(s, id));
  assert.equal(s.road.divinity, 3);
  assert.equal(s.road.rank, 3);
  assert.ok(s.champion.level >= before.champion.level);
  assert.ok(s.wins >= before.wins);
  assert.equal(decode(JSON.stringify(s)).road.rank, 3);
  console.log(`Road journey: ${battles} battles, level ${s.champion.level}, ${s.wins} wins, ${s.road.owned.length} acquired items; replay rewards unchanged.`);
});
