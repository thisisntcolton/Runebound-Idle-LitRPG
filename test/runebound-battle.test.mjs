// The arena may watch a fight. It may not change one.
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };

const core = await import('../src/core/state.js');
const { on } = await import('../src/core/events.js');
const { xpForLevel } = await import('../src/core/xp.js');
const combat = await import('../src/systems/combat.js');
const { tickAbilities } = await import('../src/systems/abilities.js');
const classes = await import('../src/systems/classes.js');
const pets = await import('../src/systems/pets.js');
const { CLASSES } = await import('../src/data/classes.js');
const { DUNGEONS } = await import('../src/data/dungeons.js');
const { ZONES } = await import('../src/data/monsters.js');
const { BattleModel, LINGER_MS, MAX_EFFECTS, cosmeticRandom, sheetFrame, standIn } = await import('../src/ui/battle-model.js');
const { battleActors, battleHeroes, checkBattleArt } = await import('../src/data/battle-art.js');
const { COLOSSUS } = await import('../src/data/worldboss.js');

core.registerClassBonus(classes.classBonus);
core.registerPetBonus(pets.petBonus);
const EVENTS = ['combat-hit', 'combat-crit', 'loot', 'death', 'theft-lost', 'dungeon-complete', 'unstable-sealed'];
const realRandom = Math.random, realNow = Date.now;

function hero({ level = 60, classId = 'rogue', strike = 'heavy_blow', guard = 'parry', utility = 'firebomb', food = 400 } = {}) {
  core.replaceState(core.defaultState());
  const s = core.state;
  for (const id of ['attack', 'strength', 'defense', 'hitpoints']) s.skills[id].xp = xpForLevel(level);
  s.classId = CLASSES[classId] ? classId : null;
  Object.assign(s.inventory, { trout: food, iron_weapon: 1 });
  s.equipment.weapon = 'iron_weapon';
  s.abilities.known = Object.fromEntries([strike, guard, utility].map(id => [id, true]));
  s.abilities.equipped = { ...s.abilities.equipped, strike, guard, utility };
  s.pets.owned.p = { id: 'p', species: 'dog', name: 'Bracken', trait: 'greedy', xp: 6000, stage: 'adult', hunger: 92, happy: 90, careAt: 1e12, bornAt: 1e12, lastPlayAt: 0, lastBredAt: 0, parents: null };
  s.pets.active = 'p';
}

/** Runs one fight from a fixed seed and clock, with or without a model attached. */
function run(setup, begin, { watched, ticks = 3000, frames = 6 }) {
  const dice = cosmeticRandom(99);
  let rolls = 0, clock = 1e12;
  Date.now = () => clock;
  Math.random = () => { rolls++; return dice(); };
  setup();
  const tally = {};
  const model = watched ? new BattleModel() : null, off = [];
  let calls = 0;
  const quiet = fn => {          // the model must not roll, or touch the save
    const before = rolls, save = JSON.stringify(core.state);
    fn(); calls++;
    assert.equal(rolls, before, 'the arena rolled the game dice');
    if (calls % 50 === 0) assert.equal(JSON.stringify(core.state), save, 'the arena changed the save');
  };
  for (const name of EVENTS) {
    off.push(on(name, d => { tally[name] = (tally[name] || 0) + 1; if (d?.damage && d.source) tally[d.source] = (tally[d.source] || 0) + d.damage; }));
    if (model) off.push(on(name, d => quiet(() => model.note(name, d, 'Firebomb'))));
  }
  const seen = new Set();
  try {
    begin();
    for (let i = 0; i < ticks; i++) {
      clock += 100;
      combat.tickCombat(100); tickAbilities(100);
      const c = core.state.combat, m = core.state.activity ? combat.currentMonster() : null;
      if (model) {
        quiet(() => model.sync(m && { key: `${m.id || m.name}|${c.wave}`, down: c.respawn > 0, opening: false, warded: false,
          heroTimer: c.playerTimer, heroInterval: core.attackInterval(), foeTimer: c.monsterTimer, foeInterval: m.attackSpeed }));
        for (let f = 0; f < frames; f++) quiet(() => { model.step(100 / frames); seen.add('hero:' + model.view('hero').clip).add('foe:' + model.view('foe').clip); });
        assert.ok(model.effects.length <= MAX_EFFECTS);
      }
      if (!core.state.activity) begin();
    }
  } finally { off.forEach(stop => stop()); Math.random = realRandom; Date.now = realNow; }
  return { save: structuredClone(core.state), rolls, tally, seen };
}

const fights = [
  ['a slime', () => hero({ level: 5 }), () => combat.startCombat('meadow', 'slime')],
  ['a fight that kills you', () => hero({ level: 24, food: 5 }), () => { core.state.activity || combat.startCombat('caves', ZONES[2].monsters.at(-1).id); }],
  ['a mage burning', () => hero({ classId: 'mage' }), () => combat.startCombat('peaks', 'golem')],
  ['a beastmaster and companion', () => hero({ classId: 'beastmaster' }), () => combat.startCombat('peaks', 'golem')],
  ['a warden in thorns', () => hero({ classId: 'warden', guard: 'thornmail' }), () => combat.startCombat('caves', ZONES[2].monsters[0].id)],
  ['a rift', () => hero({ level: 80 }), () => combat.startDungeon(DUNGEONS[0].id)],
  ['Aurelion', () => hero({ level: 99, food: 5000 }), () => combat.startCombat('dragonspire', 'aurelion')],
  ['the Descent', () => { hero({ level: 90 }); core.state.era = 2; }, () => combat.startDescent()],
];
for (const [name, setup, begin] of fights) test(`watching ${name} changes nothing`, () => {
  const plain = run(setup, begin, { watched: false }), watched = run(setup, begin, { watched: true });
  assert.deepEqual(watched.save, plain.save);
  assert.equal(watched.rolls, plain.rolls);
  assert.deepEqual(watched.tally, plain.tally);
  assert.ok(plain.tally['combat-hit'] > 50, 'a real fight took place');
  assert.ok(watched.seen.has('hero:strike') && watched.seen.has('hero:windup') && watched.seen.has('foe:hurt'), [...watched.seen].join());
});

const fight = (extra = {}) => ({ key: 'a', down: false, opening: true, warded: false, heroTimer: 0, heroInterval: 2600, foeTimer: 0, foeInterval: 3000, ...extra });

test('a windup follows the engine timer and only a reported hit becomes a strike', () => {
  const m = new BattleModel();
  m.sync(fight({ opening: false }));
  assert.equal(m.view('hero').clip, 'idle');
  m.sync(fight({ heroTimer: 2400 }));
  assert.equal(m.view('hero').clip, 'windup');
  m.step(900);
  assert.deepEqual([m.view('hero').clip, m.view('hero').progress], ['windup', 1], 'it waits instead of guessing');
  m.note('combat-hit', { source: 'player', damage: 12 });
  assert.equal(m.view('hero').clip, 'strike');
  assert.equal(m.view('foe').clip, 'hurt');
  m.sync(fight({ heroTimer: 0 })); m.step(400);
  assert.equal(m.view('hero').clip, 'idle');
});

test('each kind of blow has its own reading', () => {
  const read = (data, before = () => {}) => { const m = new BattleModel(); m.sync(fight()); before(m); m.note('combat-hit', data, 'Firebomb'); return m; };
  const kinds = m => m.effects.map(e => e.kind);
  let m = read({ source: 'player', damage: 0, missed: true });
  assert.equal(m.view('hero').clip, 'strike'); assert.notEqual(m.view('foe').clip, 'hurt'); assert.equal(m.effects[0].text, 'MISS');
  m = read({ source: 'player', damage: 40, ability: 'Firebomb' });
  assert.notEqual(m.view('hero').clip, 'strike'); assert.ok(kinds(m).includes('projectile'));
  m = read({ source: 'player', damage: 4, ability: 'your companion' });
  assert.equal(m.petAt, 0); assert.notEqual(m.view('hero').clip, 'strike');
  assert.ok(kinds(read({ source: 'heal', damage: 9 })).includes('heal'));
  assert.ok(kinds(read({ source: 'burn', damage: 9 })).includes('burn'));
  m = read({ source: 'parry', damage: 0 });
  assert.equal(m.view('hero').clip, 'guard'); assert.equal(m.effects.find(e => e.kind === 'text').text, 'PARRY');
  m = read({ source: 'enemy', damage: 9 }, x => x.sync(fight({ warded: true })));
  assert.equal(m.view('hero').clip, 'guard');
  assert.equal(read({ source: 'enemy', damage: 9 }).view('hero').clip, 'hurt');
});

test('a fallen enemy stays down for the engine pause and is replaced once', () => {
  const m = new BattleModel();
  m.sync(fight({ opening: false }));
  m.sync(fight({ key: 'b', down: true }));
  assert.equal(m.view('foe').clip, 'defeat'); assert.equal(m.key, 'a', 'the next wave is not shown early');
  m.step(5000);
  assert.deepEqual([m.view('foe').clip, m.view('foe').progress], ['defeat', 1]);
  m.sync(fight({ key: 'b', down: true })); assert.equal(m.view('foe').progress, 1, 'it falls once');
  m.sync(fight({ key: 'b' }));
  assert.equal(m.view('foe').clip, 'enter'); assert.equal(m.key, 'b');
});

test('defeat is shown, then lets go, and a new fight cuts it short', () => {
  const m = new BattleModel();
  m.sync(fight()); m.note('death'); m.sync(null);
  assert.ok(m.lingering); assert.equal(m.view('hero').clip, 'defeat');
  m.sync(fight({ key: 'c' }));
  assert.ok(!m.lingering); assert.notEqual(m.view('hero').clip, 'defeat');
  m.note('death'); m.sync(null);
  let ended = 0;
  for (let t = 0; t < LINGER_MS + 500; t += 50) if (m.step(50)) ended++;
  assert.equal(ended, 1); assert.ok(!m.lingering);
  m.sync(fight()); m.sync(null);
  assert.ok(!m.lingering, 'a retreat ends at once');
});

test('very fast attackers get shorter poses and numbers still add up', () => {
  const m = new BattleModel();
  let dealt = 0, shown = 0;
  const texts = new Map();
  for (let i = 0; i < 200; i++) {
    m.sync(fight({ heroInterval: 120, heroTimer: 0, opening: false }));
    m.note('combat-hit', { source: 'player', damage: 7 }); dealt += 7;
    assert.ok(m.hero.length <= 120);
    for (const e of m.effects) if (e.kind === 'text') texts.set(e.id, e.amount);
    m.step(40);
    assert.ok(m.effects.length <= MAX_EFFECTS);
  }
  for (const amount of texts.values()) shown += amount;
  assert.equal(shown, dealt);
});

const sample = { sheet: 'battle/sample.png', cell: [128, 128], size: [768, 640], pivot: [64, 116], scale: 1, faces: 'left', clips: {
  idle: { row: 0, durations: [120, 120, 120, 120], loop: true }, attack: { row: 1, durations: [90, 110, 70, 80, 120, 90], contact: 3 },
  hurt: { row: 2, durations: [60, 90, 90] }, defeat: { row: 3, durations: [90, 120, 160, 400] } } };

test('a delivered sheet lands its contact frame on the engine hit', () => {
  assert.deepEqual(checkBattleArt('sample', sample), []);
  const at = (clip, progress, age = 0) => sheetFrame(sample, { clip, progress, age });
  for (let p = 0; p <= 1; p += .01) assert.ok(at('windup', p).column < 3);
  assert.deepEqual(at('strike', 0), { row: 1, column: 3 });
  assert.deepEqual(at('strike', 1), { row: 1, column: 5 });
  assert.deepEqual(at('defeat', 1), { row: 3, column: 3 });
  assert.deepEqual(at('idle', 0, 480 * 7 + 130), { row: 0, column: 1 });
  assert.equal(at('victory', .5, 0).row, 0, 'a pose with no clip stands');
});

test('the manifest refuses art that could not be drawn, and what is registered can be', () => {
  const broken = change => checkBattleArt('x', { ...sample, ...change }).length;
  assert.ok(checkBattleArt('x', undefined).length);
  assert.ok(broken({ pivot: [64, 200] })); assert.ok(broken({ size: [256, 640] })); assert.ok(broken({ faces: 'north' }));
  assert.ok(broken({ clips: { ...sample.clips, hurt: undefined } }));
  assert.ok(broken({ clips: { ...sample.clips, attack: { row: 1, durations: [90, 90] } } }));
  const enemies = new Set([...ZONES.flatMap(z => z.monsters.map(m => m.id)), COLOSSUS.id]);
  assert.ok(!battleActors.aurelion, 'Aurelion keeps the look it has until the new one is approved');
  assert.deepEqual(battleHeroes, {}, 'the player is always drawn as the player made them');
  for (const m of ZONES.find(z => z.id === 'emberforge').monsters) assert.ok(battleActors[m.id], m.id);
  for (const [id, art] of Object.entries(battleActors)) { assert.ok(enemies.has(id), id); assert.deepEqual(checkBattleArt(id, art), []); }
  for (const [id, art] of Object.entries(battleHeroes)) { assert.ok(id === 'default' || CLASSES[id], id); assert.deepEqual(checkBattleArt(id, art), []); }
});

test('stand-in poses start and end where standing does', () => {
  const rest = standIn({ clip: 'idle', progress: 0, age: 0 });
  for (const clip of ['hurt', 'guard']) for (const progress of [0, 1]) {
    const pose = standIn({ clip, progress, age: 0 });
    for (const key of Object.keys(rest)) assert.ok(Math.abs(pose[key] - rest[key]) < .01, clip + key);
  }
  const windup = standIn({ clip: 'windup', progress: 1, age: 0 }), strike = standIn({ clip: 'strike', progress: 0, age: 0 });
  assert.ok(Math.abs(windup.forward - strike.forward) < .01);
});

const forge = extra => ({ ...fight(), opening: false, foeInterval: 3000, ...extra });
test('a creature of Emberforge is shown doing what the engine says it is doing', () => {
  const warden = battleActors.pr_emberforge_crucible_warden, shell = battleActors.pr_emberforge_basalt_shell;
  const m = new BattleModel(), cell = art => { const f = sheetFrame(art, m.view('foe')); return f.row * 5 + f.column; };
  m.sync(forge({ stance: 'tell', foeTimer: 2900 }));
  assert.equal(m.view('foe').clip, 'telegraph'); assert.ok([15, 16, 17].includes(cell(warden)));
  m.note('combat-hit', { source: 'enemy', damage: 90, special: 'pulse' });
  assert.equal(m.view('foe').clip, 'special'); assert.equal(cell(warden), 18, 'the pulse lands on its contact frame');
  assert.ok(m.effects.some(e => e.kind === 'pulse'));
  m.sync(forge({ stance: 'open' })); m.step(900);
  assert.equal(m.view('foe').clip, 'open'); assert.equal(cell(warden), 22, 'and it slumps for as long as it is cooling');
  m.step(4000); assert.equal(cell(warden), 22);
  m.sync(forge({ stance: 'shut' })); m.step(700);
  m.note('combat-hit', { source: 'player', damage: 12 });
  assert.equal(m.view('foe').clip, 'shut', 'a shut shell does not flinch'); assert.equal(cell(shell), 16);
  assert.ok(m.effects.some(e => e.kind === 'ward' && e.target === 'foe'));
  m.sync(forge({ stance: null })); assert.equal(m.view('foe').clip, 'idle');
  // Sheets with only the four ordinary clips stand in for all of it.
  for (const clip of ['telegraph', 'special', 'shut', 'open', 'enter']) for (const progress of [0, .5, 1]) assert.ok(sheetFrame(battleActors.slime, { clip, progress, age: 0 }).column >= 0, clip);
  for (const clip of ['telegraph', 'special', 'shut', 'open']) assert.ok(Object.values(standIn({ clip, progress: .5, age: 0 })).every(Number.isFinite), clip);
});

test('the portrait comes from who it is and where it is met', async () => {
  const { namedPortrait, monsterIcon, NAMED } = await import('../src/ui/realm-art.js');
  const { deepMonster, DEEP } = await import('../src/data/deep.js');
  for (const d of DUNGEONS) assert.ok(namedPortrait(d.boss), d.boss.name);
  for (let i = 0; i < 8; i++) assert.ok(namedPortrait(deepMonster(1, i)), 'denizen ' + i);
  for (let i = 1; i <= 4; i++) assert.ok(namedPortrait(deepMonster(DEEP.WARDEN_EVERY * i)), 'warden ' + i);
  assert.equal(namedPortrait({ id: 'slime', name: 'The Rat King', boss: true }), null, 'a name alone is not enough');
  assert.equal(Object.keys(NAMED.unstable).length, 6);
  hero(); core.state.look = { ...core.state.look, hair: 3, cloth: 2 };
  const it = deepMonster(DEEP.WARDEN_EVERY * 5); assert.equal(it.name, 'The Understudy');
  const { heroBust } = await import('../src/ui/heroart.js');
  assert.ok(monsterIcon(it).includes(heroBust(core.state.look, 116)), 'it wears the face the player made');
  const before = monsterIcon(it); core.state.look = { ...core.state.look, hair: 5, skin: 4 }; assert.notEqual(monsterIcon(it), before);
});
