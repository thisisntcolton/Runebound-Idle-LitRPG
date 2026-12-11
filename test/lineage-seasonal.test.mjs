import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultState, replaceState, stageForAge, state, SAVE_VERSION } from '../src/lifesim/core/state.js';
import { ACTIVITY_POINTS, npcAge } from '../src/lifesim/core/calendar.js';
import { LEGACY_BACKUP_KEY, LS_SAVE_KEY, loadGame, migrateSave, saveGame } from '../src/lifesim/core/save.js';
import { COURSES } from '../src/lifesim/data/life.js';
import { CAREERS } from '../src/lifesim/data/specialties.js';
import { ACTIVITIES } from '../src/lifesim/data/actions.js';
import { COMMITMENTS, startCommitment, investInCommitment } from '../src/lifesim/systems/commitments.js';
import { eventCatalog, eligibleEvent, drawSeasonEvent, eventById } from '../src/lifesim/systems/events.js';
import { validateEvents } from '../src/lifesim/systems/content-validation.js';
import { finance, lifeOptions, mortgagePayment, npc } from '../src/lifesim/systems/life.js';
import { advanceSeason, configureRoutine, continueAsHeir, performActivity, performLifeOption, resolveChoice,
  startLifeFromDraft, traitPassives } from '../src/lifesim/systems/lifecycle.js';

const storage = new Map();
globalThis.localStorage = {
  getItem: key => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
};
Math.random = () => 0.5;

function fresh(age = 0) {
  storage.clear();
  loadGame();
  replaceState(defaultState());
  startLifeFromDraft({ firstName: 'Alex', lastName: 'Mercer', birthYear: 1995 });
  const c = state.character;
  Object.assign(c, { age, year: 1995 + age, seasonTick: age * 4, stage: stageForAge(age), money: 50000, traits: [] });
  if (age >= 18) c.life.education.credentials.push('highschool');
  saveGame();
  return c;
}

test('four playable seasons, stale token protection, activity budget and reload', () => {
  const c = fresh(4);
  assert.equal(c.activityPoints, ACTIVITY_POINTS);
  for (let i = 0; i < 3; i++) assert.ok(performActivity('baby_explore'));
  assert.equal(performActivity('baby_explore'), null);
  assert.equal(c.activityPoints, 0);
  const tick = c.seasonTick;
  assert.ok(advanceSeason(tick));
  assert.equal(advanceSeason(tick), null);
  assert.equal(c.age, 4);
  assert.equal(c.season, 1);
  assert.equal(c.activityPoints, ACTIVITY_POINTS);
  assert.ok(loadGame());
  assert.equal(state.character.seasonTick, tick + 1);
  for (let i = 0; i < 3; i++) assert.ok(advanceSeason());
  assert.equal(state.character.stage, 'Child');
  assert.equal(state.character.age, 5);
  assert.equal(state.character.year, 2000);
});

test('teen graduates after Winter, with adult event and playable career path', () => {
  const c = fresh(17);
  for (let i = 0; i < 4; i++) advanceSeason();
  assert.equal(c.stage, 'Adult');
  assert.ok(c.life.education.credentials.includes('highschool'));
  assert.equal(c.life.home, 'affordable');
  assert.equal(state.pendingEvents[0], 'adult_crossroads_18');
  assert.ok(resolveChoice(0));
  assert.equal(c.life.education.course, 'computing');
  assert.ok(!c.life.education.credentials.includes('computing'));
  assert.ok(lifeOptions(c).some(option => option.id.startsWith('path-start:')));
});

test('free treatment, relationship cooldowns and routine management', () => {
  const c = fresh(30);
  const parent = c.life.people[0];
  c.activityPoints = 0;
  c.life.conditions.flu = 1;
  assert.ok(performLifeOption('clinic:flu'));
  assert.ok(performLifeOption('talk:' + parent.id));
  assert.equal(performLifeOption('time:' + parent.id), false);
  assert.equal(c.activityPoints, 0);
  assert.ok(configureRoutine('exercise', 'add'));
  assert.ok(configureRoutine('study', 'add'));
  assert.ok(configureRoutine('study', 'priority'));
  assert.ok(configureRoutine('exercise', 'pause'));
  advanceSeason();
  assert.equal(c.activityPoints, 2);
  assert.equal(c.routines[0].id, 'study');
  assert.equal(c.routines[0].status, 'Completed this season');
  assert.ok(configureRoutine('study', 'cancel'));
  advanceSeason();
  assert.equal(c.activityPoints, 3);
});

test('annual salary, tax, running costs and investment income retain their scale', () => {
  const c = fresh(35);
  c.life.home = 'affordable';
  c.life.job = { name: 'Office Assistant', id: 'office', salary: 36001, years: 3, performance: 50 };
  c.life.investment = 10000;
  const annual = finance(c, traitPassives(c));
  const receipts = [];
  for (let i = 0; i < 4; i++) {
    advanceSeason();
    receipts.push(c.life.lastFinance);
  }
  for (const key of ['salary', 'taxes', 'housing', 'living', 'other', 'net']) {
    assert.equal(receipts.reduce((total, row) => total + row[key], 0), annual[key], key);
  }
  assert.equal(c.life.job.years, 4);
  assert.ok(mortgagePayment(120000, 150000, 4).payment < mortgagePayment(120000, 150000).payment / 3);
  assert.deepEqual(mortgagePayment(3, 150000, 4), {payment:3, interest:0, principal:3});
});

test('passive course and accelerated workshop can run together and survive reload', () => {
  let c = fresh(25);
  const [course, , years, tuition] = COURSES[0];
  assert.ok(performLifeOption('course:' + course));
  assert.ok(startCommitment(c, 'writing-workshop'));
  assert.ok(investInCommitment(c, 'writing-workshop'));
  assert.equal(investInCommitment(c, 'writing-workshop'), false);
  advanceSeason();
  assert.equal(c.life.lastFinance.commitments, 50);
  assert.equal(c.life.lastFinance.net, c.money - 50000);
  assert.equal(c.life.education.years, 0.25);
  assert.equal(c.life.loan + c.life.lastFinance.debt, tuition / 4);
  assert.ok(loadGame());
  c = state.character;
  for (let i = 1; i < years * 4; i++) advanceSeason();
  assert.ok(c.life.education.credentials.includes(course));
  assert.equal(c.commitments.length, 0);
  assert.ok(c.life.ambition.skills.Writing > 0);
  assert.ok(state.log.some(entry => entry.season !== undefined && entry.text.includes('Completed')));
});

test('v4 migration is deterministic and preserves the original and existing progress', () => {
  fresh(30);
  const old = structuredClone(state);
  old.version = 4;
  const c = old.character;
  for (const key of ['season', 'seasonTick', 'activityPoints', 'seasonActions', 'commitments', 'routines', 'eventHistory', 'scheduledEvents']) delete c[key];
  c.energy = 2;
  c.energyMax = 10;
  c.life.education.course = 'computing';
  c.life.education.years = 2;
  c.life.loan = 20000;
  c.paths = { discovered: { 252: c.age }, active: {} };
  old.seenOnce.lwl_0047 = true;
  const first = migrateSave(old);
  assert.deepEqual(first, migrateSave(old));
  assert.deepEqual(first, migrateSave(first));
  assert.equal(first.character.activityPoints, 1);
  assert.equal(first.character.commitments[0].progress, 8);
  assert.equal(first.character.life.loan, 20000);
  assert.deepEqual(first.character.paths.discovered, c.paths.discovered);
  assert.deepEqual(first.character.life.people, c.life.people);
  assert.equal(first.character.eventHistory.lwl_0047.count, 1);
  const serialized = JSON.stringify(old);
  storage.set(LS_SAVE_KEY, serialized);
  assert.ok(loadGame());
  assert.equal(storage.get(LEGACY_BACKUP_KEY), serialized);
  assert.equal(JSON.parse(storage.get(LS_SAVE_KEY)).version, SAVE_VERSION);
});

test('adult chain, source validation and seasonal eligibility', () => {
  const c = fresh(30);
  assert.deepEqual(validateEvents(eventCatalog), []);
  assert.ok(Object.keys(COMMITMENTS).length >= 2);
  assert.ok(Object.keys(CAREERS).length > 0);
  assert.ok(ACTIVITIES.length > 0);
  const broken = { ...eventById('lwl_0048'), minAge: 30, choices: [
    { label: 'Invalid', effects: { mystery: 1 }, schedule: { id: 'missing', after: 0 } },
  ] };
  assert.match(validateEvents([broken, broken]).join(' '), /Duplicate.*Impossible.*Invalid effect.*Broken chain/);
  c.stage = 'Child';
  c.age = 8;
  assert.equal(eligibleEvent(eventById('lwl_0048'), state, c), false);
  c.season = 3;
  assert.ok(eligibleEvent(eventById('lwl_0048'), state, c));
  c.stage = 'Adult';
  c.age = 30;
  state.pendingEvents.push('lwl_0047');
  resolveChoice(0);
  assert.equal(c.scheduledEvents[0].due, c.seasonTick + 2);
  drawSeasonEvent(state, c, () => 0);
  assert.equal(state.pendingEvents.length, 0);
  c.seasonTick += 2;
  drawSeasonEvent(state, c, () => 0);
  assert.equal(state.pendingEvents[0], 'lwl_photo_returned');
  assert.equal(c.scheduledEvents.length, 0);
});

test('elder mortality and generational continuation preserve seasonal timestamps and inheritance', () => {
  const c = fresh(90);
  c.season = 2;
  const child = { firstName: 'Jamie', lastName: c.lastName, birthYear: c.year - 25, birthSeason: 3 };
  c.children.push(child);
  const contact = npc(c, 'Friend', 28);
  assert.equal(npcAge(c, child), 24);
  assert.equal(npcAge(c, contact), 28);
  c.stats.health = 0;
  assert.equal(advanceSeason().died, true);
  assert.equal(state.dynasty.ancestors[0].deathSeason, 2);
  assert.ok(continueAsHeir());
  assert.equal(state.dynasty.generation, 2);
  assert.equal(state.character.firstName, 'Jamie');
  assert.equal(state.character.age, 24);
  assert.equal(state.character.season, 2);
  assert.ok(state.log[0].text.includes('Inherited'));
});
