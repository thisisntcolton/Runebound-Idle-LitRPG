// Milestone 0: every way to kill counts once, and a primed Strike lands.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };

const core = await import('../src/core/state.js');
const { on } = await import('../src/core/events.js');
const { xpForLevel } = await import('../src/core/xp.js');
const combat = await import('../src/systems/combat.js');
const abilities = await import('../src/systems/abilities.js');
const classes = await import('../src/systems/classes.js');
const pets = await import('../src/systems/pets.js');
const unstable = await import('../src/systems/unstable.js');
const boss = await import('../src/systems/worldboss.js');
const { DUNGEONS, totalWaves } = await import('../src/data/dungeons.js');
core.registerClassBonus(classes.classBonus);

const realRandom = Math.random;
test.afterEach(() => { Math.random = realRandom; });

/** `roll` fixes the dice: 0 always hits for the least, .999 always misses. */
function hero({ classId = null, abilities: equipped = {}, roll = 0, era = 1 } = {}) {
  Math.random = () => roll;
  core.replaceState(core.defaultState());
  const s = core.state;
  s.era = era;
  for (const id of ['attack', 'strength', 'defense', 'hitpoints']) s.skills[id].xp = xpForLevel(70);
  s.classId = classId;
  for (const [slot, id] of Object.entries(equipped)) { s.abilities.known[id] = true; s.abilities.equipped[slot] = id; }
  // Guard and utility slots open with weapon enchants.
  s.equipment.weapon = 'iron_weapon'; s.enchants.iron_weapon = 10;
  s.pets.owned.p = { id: 'p', species: 'dog', name: 'Bracken', trait: 'greedy', xp: 6000, stage: 'adult', hunger: 92, happy: 90, careAt: Date.now(), bornAt: Date.now(), lastPlayAt: 0, lastBredAt: 0, parents: null };
  s.pets.active = 'p';
  return s;
}

const places = {
  'a rift': () => {
    core.state.unstable.offer = { id: 'u', name: 'a tear', openedAt: Date.now(), expiresAt: Date.now() + 1e6, level: 70 };
    assert.ok(unstable.enterRift());
  },
  'a zone': () => assert.ok(combat.startCombat('peaks', 'golem')),
  'a dungeon': () => assert.ok(combat.startDungeon(DUNGEONS[2].id)),
};
const waves = () => core.state.combat.unstable ? core.state.unstable.run.waves : core.state.combat.wave;

/** Arranges for one tick to kill with exactly this source, and nothing else. */
const sources = {
  swing: { setup: {}, ready(c) { c.playerTimer = 1e5; c.monsterHp = 1; } },
  burn: { setup: { classId: 'mage' }, ready(c) { c.monsterHp = 1; c.burn = { perTick: 5, ticksLeft: 3, timer: 1e4 }; } },
  bomb: { setup: { abilities: { utility: 'firebomb' } }, ready(c) { c.monsterHp = 1; } },
  companion: { setup: { classId: 'beastmaster' }, ready(c) {
    c.playerTimer = 1e5; c.monsterHp = c.monsterMaxHp = 1e6;
    const seen = []; const stop = on('combat-hit', d => seen.push(d));
    combat.tickCombat(1); stop();
    const own = seen.find(d => d.source === 'player' && !d.ability).damage;
    assert.ok(seen.some(d => d.ability === 'your companion'), 'the companion bites');
    c.playerTimer = 1e5; c.monsterHp = own + 1;
  } },
  thorns: { setup: { classId: 'warden' }, ready(c) { c.monsterTimer = 1e5; c.monsterHp = 1; } },
};

for (const [place, enter] of Object.entries(places)) for (const [source, { setup, ready }] of Object.entries(sources)) {
  test(`${source} in ${place} is one kill`, () => {
    const s = hero(setup); enter();
    s.combat.playerHp = core.maxHp();
    ready(s.combat);
    const kills = s.stats.kills, wave = waves(), gold = s.gold;
    const hits = []; const stop = on('combat-hit', d => hits.push(d));
    try { combat.tickCombat(1); } finally { stop(); }
    const last = hits.filter(h => h.source === 'player' || h.source === 'burn').at(-1);
    assert.equal(last.source === 'burn' ? 'burn' : last.ability || 'swing',
      { burn: 'burn', swing: 'swing', bomb: 'Firebomb Scroll', companion: 'your companion', thorns: 'Thornmail' }[source], 'the intended source landed the blow');
    assert.equal(s.stats.kills, kills + 1);
    if (place !== 'a zone') assert.equal(waves(), wave + 1);
    if (place !== 'a rift') assert.ok(s.gold > gold, 'it paid');
    assert.ok(s.combat.respawn > 0, 'the next one is on its way');
    combat.tickCombat(1);
    assert.equal(s.stats.kills, kills + 1, 'the pause grants nothing');
  });
}

for (const source of Object.keys(sources)) test(`a rift can be sealed by ${source} alone`, () => {
  const s = hero(sources[source].setup); places['a rift']();
  let sealed = 0; const stop = on('unstable-sealed', () => sealed++);
  try {
    for (let i = 0; i < unstable.UNSTABLE.SEAL_WAVES; i++) {
      combat.tickCombat(2000);            // finish the pause
      s.combat.playerHp = core.maxHp(); s.abilities.cooldowns = {};
      sources[source].ready(s.combat);
      combat.tickCombat(1);
    }
  } finally { stop(); }
  assert.equal(sealed, 1);
  assert.equal(s.stats.riftsSealed, 1);
  assert.equal(s.stats.kills, unstable.UNSTABLE.SEAL_WAVES);
  assert.equal(s.activity, null);
});

test('a rift and the fight you left for it do not run into each other', () => {
  const s = hero({ era: 2 });
  assert.ok(combat.startDescent()); places['a rift']();
  assert.equal(combat.currentMonster().name, unstable.waveMonsterFor(0).name, 'the rift is what you are fighting');
  assert.ok(combat.startCombat('peaks', 'golem'));
  assert.equal(combat.currentMonster().id, 'golem');
  sources.swing.ready(s.combat); combat.tickCombat(1);
  assert.equal(s.stats.kills, 1); assert.equal(s.unstable.run.waves, 0);
  assert.ok(combat.startDungeon(DUNGEONS[2].id));
  assert.equal(s.combat.unstable, false);
});

test('a dungeon finished by a burn is completed once', () => {
  const s = hero({ classId: 'mage' }); places['a dungeon']();
  s.combat.wave = totalWaves(DUNGEONS[2]) - 1;
  sources.burn.ready(s.combat); combat.tickCombat(1);
  assert.equal(s.stats.dungeonRuns, 1); assert.equal(s.combat.wave, 0);
});

for (const [source, { setup, ready }] of Object.entries(sources)) test(`the Vigil still falls to ${source}, once`, () => {
  const s = hero({ ...setup, era: 2 });
  Object.assign(boss.boss(), { up: true, hp: 1e6, maxHp: 1e6, expiresAt: Date.now() + 1e6 });
  assert.ok(combat.startBossFight());
  s.combat.playerHp = core.maxHp();
  ready(s.combat);
  boss.boss().hp = 1; if (source !== 'companion') s.combat.monsterHp = 1;
  const kills = s.stats.kills, felled = boss.boss().felled || 0;
  combat.tickCombat(1);
  assert.equal((boss.boss().felled || 0), felled + 1);
  assert.ok(s.stats.kills <= kills + 1);
  assert.equal(s.activity, null);
});

// ---------------- Manual Strike ----------------

function duel({ strike = 'heavy_blow', health = 1, primed = true, roll = 0.999 } = {}) {
  const s = hero({ abilities: { strike }, roll }); places['a zone']();
  Object.assign(s.combat, { playerTimer: 1e5, monsterHp: health * 1e6, monsterMaxHp: 1e6, playerHp: core.maxHp() });
  if (primed) assert.ok(abilities.manualTrigger());
  const hits = []; const stop = on('combat-hit', d => d.source === 'player' && hits.push(d));
  combat.tickCombat(1); stop();
  return { s, hits };
}

test('a primed Strike cannot miss, and spends itself', () => {
  assert.ok(duel({ primed: false }).hits[0].missed, 'the same swing misses unprimed');
  const { s, hits } = duel();
  assert.equal(hits[0].ability, 'Heavy Blow'); assert.ok(!hits[0].missed && hits[0].damage > 0);
  assert.equal(s.abilities.primed, false);
  assert.ok(!abilities.isReady('heavy_blow'));
  s.combat.playerTimer = 1e5;
  const after = []; const stop = on('combat-hit', d => d.source === 'player' && after.push(d)); combat.tickCombat(1); stop();
  assert.ok(after[0].missed, 'only that one swing');
});

test('every Strike in the game honours being primed', async () => {
  const { ABILITIES } = await import('../src/data/abilities.js');
  for (const a of Object.values(ABILITIES).filter(a => a.slot === 'strike')) {
    const { hits, s } = duel({ strike: a.id, health: .01 });
    assert.equal(hits[0].ability, a.name, a.id); assert.equal(s.abilities.primed, false, a.id);
  }
});

test('Execute gives no free accuracy above its threshold', () => {
  const { s, hits } = duel({ strike: 'execute', health: .9 });
  assert.ok(hits[0].missed);
  assert.ok(abilities.isReady('execute'), 'and nothing was spent');
  assert.equal(s.abilities.primed, true, 'it waits for the swing it can fire on');
  s.combat.monsterHp = 1e4; s.combat.playerTimer = 1e5;
  const after = []; const stop = on('combat-hit', d => d.source === 'player' && after.push(d)); combat.tickCombat(1); stop();
  assert.equal(after[0].ability, 'Execute'); assert.equal(s.abilities.primed, false);
});

test('an ordinary swing that lands does not use up a Strike that did not fire', () => {
  const { s, hits } = duel({ strike: 'execute', health: .9, roll: 0 });
  assert.ok(hits[0].damage > 0); assert.equal(hits[0].ability, null);
  assert.equal(s.abilities.primed, true);
});

test('changing Strike drops the readiness, and the bar can say it is primed', () => {
  const s = hero({ abilities: { strike: 'heavy_blow' } });
  s.abilities.known.cleave = true;
  abilities.manualTrigger();
  assert.equal(abilities.abilityStatus()[0].primed, true);
  assert.ok(abilities.equipAbility('strike', 'cleave'));
  assert.equal(abilities.abilityStatus()[0].primed, false);
  assert.equal(abilities.abilityStatus()[1].primed, false);
});

test('a primed Strike does not save the Ranger their opening shot', () => {
  const s = hero({ classId: 'ranger', abilities: { strike: 'heavy_blow' }, roll: .999 }); places['a zone']();
  Object.assign(s.combat, { monsterHp: 1e6, monsterMaxHp: 1e6, playerTimer: 1e5, playerHp: core.maxHp() });
  abilities.manualTrigger(); combat.tickCombat(1);
  assert.equal(s.combat.quarryUsed, true);
});
