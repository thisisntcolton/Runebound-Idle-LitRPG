import test from 'node:test';
import assert from 'node:assert/strict';
import authored from '../src/adventurersguild/data/missing-merchant.json' with {type: 'json'};
import {missingMerchantScenes as scenes} from '../src/adventurersguild/data/missing-merchant.js';
import {fresh, hero, migrate} from '../src/adventurersguild/core/state.js';
import {starterGear} from '../src/adventurersguild/core/origins.js';
import {available, battleAction, choose, settle, start} from '../src/adventurersguild/systems/adventure.js';

const contract = 'missing_merchant';
const endings = ['mm_155', 'mm_156', 'mm_157', 'mm_158', 'mm_159', 'mm_160'];
const classes = ['Fighter', 'Rogue', 'Wizard', 'Cleric', 'Ranger'];

function solo(type) {
  const state = fresh();
  const adventurer = hero(type, 1);
  starterGear(adventurer, 0);
  Object.assign(state, {heroes: [adventurer], party: [1]});
  assert.ok(start(state, contract));
  return state;
}

function resume(state) {
  return migrate(JSON.parse(JSON.stringify(state)));
}

// Explore actual choices and both extreme die rolls using one representative
// save for each combination of facts that affects access.
function explore(type, {combat = false} = {}) {
  const relevant = new Set(Object.values(scenes).flatMap(scene => [
    ...(scene.requiresAll || []),
    ...scene.choices.flatMap(choice => [choice.requires, choice.unless]),
  ]).filter(Boolean));
  const initial = solo(type);
  const queue = [initial];
  const seen = new Set();
  const reached = new Map();
  const recorded = new Set();
  for (let head = 0; head < queue.length; head++) {
    const state = queue[head];
    const run = state.run;
    const key = run.scene + Object.keys(run.flags).filter(flag => relevant.has(flag)).sort().join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    reached.set(run.scene, state);
    if (scenes[run.scene].ending) continue;
    const options = available(run, state);
    assert.ok(options.length, run.scene + ' is a dead end with ' + Object.keys(run.flags));
    options.forEach((option, index) => {
      if (option.foes && !combat) return;
      for (const value of option.outcomes ? [0.001, 0.999] : [0.999]) {
        const next = resume(state);
        assert.ok(choose(next, index, 1, () => value));
        if (next.run.battle) fight(next);
        delete next.run.pendingNarration;
        recorded.add(run.scene + ':' + option.text + ':' + next.run.scene);
        queue.push(next);
      }
    });
  }
  return {reached, recorded};
}

function fight(state) {
  const high = () => 0.999;
  const low = () => 0;
  const battle = state.run.battle;
  // Roll high for the hero's initiative and low for the opponent.
  let index = 0;
  assert.ok(battleAction(state, 'initiative', null, () => index++ === 0 ? 0.9 : 0));
  for (let round = 0; round < 4 && battle.units.some(unit => unit.side && unit.hp); round++) {
    const [player, foe] = battle.units;
    if (Math.abs(player.pos - foe.pos) > player.range) assert.ok(battleAction(state, 'move', foe.id, high));
    assert.ok(battleAction(state, 'attack', foe.id, high));
    if (foe.hp) assert.ok(battleAction(state, 'end', null, low));
  }
  assert.ok(battleAction(state, 'finish', null, high));
}

test('all authored scenes, chapters, endings and choice slots are integrated', () => {
  assert.equal(Object.keys(scenes).length, 160);
  assert.equal(Object.values(authored.scenes).reduce((count, scene) => count + scene.choices.length, 0), 295);
  for (const [id, scene] of Object.entries(authored.scenes)) {
    assert.equal(scenes[id].title, scene.title);
    assert.equal(scenes[id].chapter, scene.chapter);
    assert.equal(scenes[id].ending, scene.ending);
    assert.ok(scenes[id].choices.length >= scene.choices.length);
  }
  assert.deepEqual(Object.keys(scenes).filter(id => scenes[id].ending), endings);
});

test('legitimate play reaches every scene and all six endings, including without combat', () => {
  const {reached, recorded} = explore('Fighter', {combat: true});
  assert.deepEqual(Object.keys(scenes).filter(id => !reached.has(id)), []);
  assert.ok([...recorded].some(route => route.includes('Defend yourself:mm_101')));
  assert.ok([...recorded].some(route => route.startsWith('mm_014:Read the tracks:mm_015')));
  assert.ok([...recorded].some(route => route.startsWith('mm_014:Read the tracks:mm_016')));
  for (const type of classes) {
    const {reached: peaceful, recorded: choices} = explore(type);
    for (const ending of endings) assert.ok(peaceful.has(ending), type + ' cannot reach ' + ending + ' without combat');
    assert.ok([...choices].some(route => route.includes('as a ' + type) || type === 'Rogue' && route.includes('Rogue’s')));
  }
});

test('endings retain prerequisites and settle once after a save and reload', () => {
  const {reached} = explore('Rogue');
  for (const [offset, ending] of endings.entries()) {
    const result = resume(reached.get(ending));
    const {flags} = result.run;
    if (offset !== 1) assert.ok(flags.mm_rescued);
    if (offset === 2 || offset === 5) assert.ok(flags.mm_ledger && flags.mm_submitted);
    if (offset >= 3) assert.ok(flags.mm_medicine && flags.mm_quarry_delivery);
    const gold = result.gold;
    assert.ok(settle(result));
    const saved = resume(result);
    assert.equal(saved.gold, gold + (offset === 1 ? 0 : 30));
    assert.equal(saved.heroes[0].level, offset === 1 ? 1 : 2);
    assert.equal(saved.adventureHistory[0].ending, ending);
    assert.equal(settle(saved), false);
    saved.run = null;
    assert.equal(start(saved, contract), offset === 1);
  }
  const invalid = solo('Rogue');
  invalid.run.scene = 'mm_160';
  assert.equal(settle(invalid), false);
});
