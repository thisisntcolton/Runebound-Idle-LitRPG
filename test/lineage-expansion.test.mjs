import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultState, replaceState, stageForAge, state } from '../src/lifesim/core/state.js';
import { LS_SAVE_KEY, LEGACY_BACKUP_KEY, loadGame, saveGame } from '../src/lifesim/core/save.js';
import { advanceSeason, continueAsHeir, finalizeDeath, resolveChoice, startLifeFromDraft } from '../src/lifesim/systems/lifecycle.js';
import { eventCatalog, eventById, pickSeasonEvent, buildEventIndex, triggerEvent } from '../src/lifesim/systems/events.js';
import { expandedCatalogue, performExpandedActivity } from '../src/lifesim/systems/expanded-actions.js';
import { expansion, openIncident, operationQuote, applyOperations } from '../src/lifesim/systems/expansion.js';
import { npc } from '../src/lifesim/systems/life.js';
import { paths } from '../src/lifesim/systems/paths.js';
import { validateExpansion } from './validate-lineage-expansion.mjs';

const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) };
Math.random = () => 0.5;
function fresh(age = 25) {
  storage.clear();
  loadGame();
  replaceState(defaultState());
  startLifeFromDraft({ birthYear: 1995 });
  const c = state.character;
  Object.assign(c, { age, year: 1995 + age, stage: stageForAge(age), seasonTick: age * 4, money: 24000, traits: [] });
  if (age >= 18) {
    c.life.home = 'affordable';
    c.life.education.credentials.push('highschool');
  }
  saveGame();
  return c;
}

function start(id) {
  assert.ok(triggerEvent(state, state.character, id, 'random'), id);
  saveGame();
}
function take(index) {
  assert.ok(resolveChoice(index), 'Choice ' + index + ' in ' + state.pendingEvents[0]);
}
function next(seasons, event) {
  for (let i = 0; i < seasons; i++) assert.ok(advanceSeason(), 'Season step ' + i + ' toward ' + event);
  if (event) assert.equal(state.pendingEvents[0], event);
}

test('authored catalogue and 24 arc eligibility and terminal structure', () => {
  assert.deepEqual(validateExpansion(eventCatalog), []);
  assert.equal(expandedCatalogue.length, 123);
  const pilot = eventCatalog.filter(event => event.pilot);
  assert.equal(pilot.length, 96);
  for (const root of pilot.filter(event => event.pilot.index === 0)) {
    const id = root.pilot.arc;
    const records = pilot.filter(event => event.pilot.arc === id);
    assert.deepEqual(records.map(event => event.pilot.index), [0, 1, 2, 3]);
    assert.ok(records[3].choices.every(choice => !choice.schedule));
    assert.ok(records.every(event => event.choices.length));
  }
});

test('childhood art arc persists and waits for teen eligibility', () => {
  let c = fresh(12);
  start('a01_1');
  take(0);
  next(2, 'a01_2');
  take(0);
  next(1, 'a01_3');
  take(0);
  assert.ok(loadGame());
  c = state.character;
  assert.equal(expansion(c).history.length, 3);
  next(1, 'a01_4');
  assert.equal(c.age, 13);
  take(0);
  assert.ok(expansion(c).memberships.artsProgram);
  assert.equal(expansion(c).arcs.a01.status, 'resolved');
});

test('employment depends on preparation and pays once each season', () => {
  const c = fresh(16);
  start('a04_1');
  take(0);
  next(1, 'a04_2');
  take(0);
  assert.equal(c.activityPoints, 2);
  next(1, 'a04_3');
  take(0);
  assert.equal(c.life.job.id, 'retail');
  const tick = c.seasonTick;
  assert.ok(advanceSeason(tick));
  assert.equal(c.life.lastFinance.salary, 7000);
  const cash = c.money;
  assert.equal(advanceSeason(tick), null);
  assert.equal(c.money, cash);
  next(1, 'a04_4');
  take(0);
  assert.ok(c.commitments.some(item => item.id === 'pilot:professional'));
});

test('relationship choices bind the same NPC and a deceased contact ends the chain', () => {
  const c = fresh();
  start('a06_1');
  take(0);
  const id = expansion(c).arcs.a06.npcId;
  const person = c.life.people.find(candidate => candidate.id === id);
  next(1, 'a06_2');
  take(0);
  assert.equal(person.role, 'Partner');
  next(2, 'a06_3');
  take(0);
  next(4, 'a06_4');
  take(0);
  assert.equal(person.role, 'Spouse');
  assert.ok(expansion(c).history.every(receipt => receipt.npcId === id));

  const second = fresh();
  start('a06_1');
  take(0);
  const contact = second.life.people.find(candidate => candidate.id === expansion(second).arcs.a06.npcId);
  contact.status = 'deceased';
  next(1);
  assert.equal(expansion(second).arcs.a06.status, 'ended');
  assert.equal(second.scheduledEvents.length, 0);
});

test('insured theft removes the owned item and settles the claim exactly once across reload', () => {
  let c = fresh();
  c.life.ambition.vehicle = { id: 0, value: 2500 };
  c.life.car = true;
  assert.ok(performExpandedActivity('policy'));
  next(1);
  start('a09_1');
  assert.equal(c.life.ambition.vehicle, null);
  take(0);
  next(1, 'a09_2');
  take(0);
  assert.ok(loadGame());
  c = state.character;
  next(1, 'a09_3');
  const before = c.money;
  const coverage = expansion(c).cases.theft.covered;
  take(0);
  assert.equal(c.money, before + coverage);
  assert.equal(resolveChoice(0), null);
  assert.ok(operationQuote(c, [['claim', 'theft']]).reason);
  next(2, 'a09_4');
  take(1);
  assert.equal(expansion(c).arcs.a09.status, 'resolved');
});

test('uninsured losses cannot be claimed retroactively', () => {
  const c = fresh();
  c.life.ambition.vehicle = { id: 0, value: 1000 };
  openIncident(c, 'theft');
  applyOperations(c, [['report', 'theft']]);
  assert.ok(performExpandedActivity('policy'));
  assert.ok(operationQuote(c, [['claim', 'theft']]).reason);
  assert.equal(expansion(c).cases.theft.covered, 0);
});

test('free activity caps, balance transfers and AP preflight prevent duplicate benefits', () => {
  const c = fresh();
  assert.ok(performExpandedActivity('save'));
  assert.equal(performExpandedActivity('save'), false);
  assert.equal(expansion(c).savings, 100);
  assert.ok(performExpandedActivity('withdraw'));
  assert.equal(expansion(c).savings, 0);
  assert.equal(performExpandedActivity('withdraw'), false);
  assert.ok(performExpandedActivity('appreciate'));
  assert.equal(performExpandedActivity('appreciate'), false);
  c.activityPoints = 0;
  const prior = structuredClone(c);
  assert.equal(performExpandedActivity('weekend'), false);
  assert.deepEqual(c, prior);
});

test('release, working business settlement, displacement and pension', () => {
  let c = fresh(40);
  paths(c).sentence = 1;
  assert.ok(performExpandedActivity('parole'));
  assert.equal(c.paths.sentence, 1);
  c.season = 3;
  next(1);
  assert.equal(c.paths.sentence, 0);
  assert.ok(expansion(c).released != null);
  c.paths.active[81] = { rank: 2, capital: 500, condition: 80, years: 0 };
  const prior = c.money;
  applyOperations(c, [['closeBusiness']]);
  assert.equal(c.money, prior + 200);
  assert.equal(c.paths.active[81], undefined);

  c = fresh(30);
  c.money = 0;
  c.life.home = 'rent';
  paths(c).sentence = 2;
  next(3);
  assert.equal(c.life.home, 'shelter');
  assert.ok(expansion(c).arrears >= 900);

  c = fresh(65);
  start('a22_1');
  take(0);
  next(1, 'a22_2');
  assert.equal(c.life.lastFinance.pension, 4500);
  assert.equal(c.life.job, null);
});

test('v5 migration preserves legacy backup and v6 inheritance settles recorded estate once', () => {
  const c = fresh(40);
  const old = structuredClone(state);
  old.version = 5;
  delete old.character.expansion;
  const original = JSON.stringify(old);
  storage.set(LEGACY_BACKUP_KEY, 'existing legacy backup');
  storage.set(LS_SAVE_KEY, original);
  assert.ok(loadGame());
  assert.equal(storage.get(LS_SAVE_KEY + '-before-v6'), original);
  assert.equal(storage.get(LEGACY_BACKUP_KEY), 'existing legacy backup');
  const life = state.character;
  const child = npc(life, 'Child', 13);
  life.children.push({ firstName: child.name, lastName: life.lastName, birthYear: child.birthYear, npcId: child.id });
  expansion(life).arcs.a23 = { beat: 2, status: 'active' };
  finalizeDeath('Test mortality');
  saveGame();
  assert.ok(continueAsHeir());
  assert.equal(continueAsHeir(), false);
  assert.equal(expansion(state.character).history.filter(event => event.event === 'a23_4').length, 1);
  assert.equal(state.character.seasonTick, (c.age - 27) * 4);
});

test('profile selection against a synthetic 30,000-event catalogue', () => {
  const c = fresh();
  const synthetic = Array.from({ length: 30000 }, (_, i) => ({
    id: 'synthetic_' + i, stages: [i % 2 ? 'Teen' : 'Adult'], minAge: i % 6 ? 25 : 35,
    seasons: [['Spring'], ['Summer'], ['Autumn'], ['Winter']][i % 4], weight: 1,
  }));
  const build = performance.now();
  const index = buildEventIndex(synthetic);
  const selection = performance.now();
  for (let i = 0; i < 100; i++) assert.ok(pickSeasonEvent(index, state, c, () => 0.3));
  console.log('Synthetic event profile: index ' + (selection - build).toFixed(1) + ' ms; mean draw ' + ((performance.now() - selection) / 100).toFixed(2) + ' ms.');
});

test('a rare fatal incident uses the existing death transition and clears the pending card', () => {
  const c = fresh(30);
  c.stats.health = 88;
  const pick = buildEventIndex(eventCatalog);
  c.season = 1;
  let probability;
  for (let i = 0; i < 10000; i++) {
    if (pickSeasonEvent(pick, state, c, () => i / 10000)?.id === 'a16_1') {
      probability = i / 10000;
      break;
    }
  }
  assert.notEqual(probability, undefined);
  c.season = 0;
  const rolls = [0.9, probability, 0];
  const previous = Math.random;
  Math.random = () => rolls.shift() ?? 0.5;
  try {
    assert.ok(advanceSeason().died);
    assert.equal(c.alive, false);
    assert.equal(state.pendingEvents.length, 0);
    assert.equal(state.dynasty.ancestors.length, 1);
    assert.equal(expansion(c).arcs.a16.reason, 'Fatal incident');
  } finally {
    Math.random = previous;
  }
});
