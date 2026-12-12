import test from 'node:test';import assert from 'node:assert/strict';
import {fresh,hero,migrate} from '../src/adventurersguild/core/state.js';
import {sheet,hpOf,setHP,xpThresholds} from '../src/adventurersguild/core/rules.js';
import {begin,turn,applyDamage} from '../src/adventurersguild/systems/turns.js';
import {start,choose,battleAction,settle} from '../src/adventurersguild/systems/adventure.js';
import {scenes} from '../src/adventurersguild/data/adventure.js';
test('massive damage uses excess',()=>{let u={side:0,hp:10,max:12};applyDamage(u,12);assert.equal(u.hp,0);assert.ok(!u.dead);u.hp=10;applyDamage(u,22);assert.ok(u.dead)});
test('equipment changes derived stats',()=>{let h=hero('Fighter',1);h.gear={weapon:3,armor:5};assert.equal(sheet(h).dice,4);assert.equal(sheet(h).ac,12);h.gear.weapon=13;assert.equal(sheet(h).attack,6)});
test('exact HP round trip',()=>{let h=hero('Fighter',1);setHP(h,7);assert.equal(hpOf(h),7);assert.equal(hpOf(JSON.parse(JSON.stringify(h))),7)});
test('migration idempotent',()=>{let s=fresh();delete s.stabilityVersion;s.heroes[0].level=2;s.heroes[0].xp=20;s.run={battle:begin(s.heroes,['wolf'],'start')};delete s.run.battle.units[0].spells;delete s.run.battle.units[0].pos;migrate(s);assert.equal(s.heroes[0].xp,320);assert.equal(s.run.battle.units[0].pos,0);migrate(s);assert.equal(s.heroes[0].xp,320)});
test('range, movement, labeled rolls',()=>{let b=begin([hero('Fighter',1)],['wolf'],'start');b.started=true;let r=()=>.9,labels=[];r.record=(s,v,l)=>labels.push(l);assert.equal(turn(b,'attack','e0',r),false);assert.ok(turn(b,'move','e0',r));assert.equal(b.units[0].pos,10);assert.ok(turn(b,'attack','e0',r));assert.deepEqual(labels,['Rowan — attack','Rowan — damage']);assert.equal(turn(b,'attack','e0',r),false)});
test('combat transition applies flag and history once',()=>{let s=fresh();start(s);s.run.battle=begin(s.heroes,['wolf'],'start');Object.assign(s.run.battle,{time:2,choice:{flag:'test',text:'fight',scene:'start'}});s.run.battle.units.find(u=>u.side).hp=0;assert.ok(battleAction(s,'finish'));assert.equal(s.run.flags.test,true);assert.equal(s.run.history.length,1);assert.equal(s.run.hours,2);assert.equal(battleAction(s,'finish'),false)});
test('XP cumulative threshold and settlement idempotence',()=>{let s=fresh();start(s);s.run.scene=Object.keys(scenes).find(k=>scenes[k].ending==='success');s.heroes[0].xp=200;assert.ok(settle(s,()=>0));assert.equal(s.heroes[0].xp,300);assert.equal(s.heroes[0].level,2);assert.equal(settle(s),false);assert.equal(xpThresholds[2],900)});
test('both campaigns start at valid scenes',()=>{for(const c of ['ashmere','littlebranch']){let s=fresh();assert.ok(start(s,c));assert.ok(scenes[s.run.scene]);assert.equal(start(s,c),false)}});

import {rollScore,allocate,creationOptions,starterGear} from '../src/adventurersguild/core/origins.js';
import {spellList} from '../src/adventurersguild/core/spells.js';
import {test as originTest} from 'node:test';
import assertOrigin from 'node:assert/strict';
originTest('rolled scores drop lowest and duplicate totals are allowed, duplicate indices rejected',()=>{const values=[0,.2,.5,.99];const r=rollScore(()=>values.shift());assertOrigin.deepEqual(r,{dice:[1,2,4,6],total:12});const pool=Array(6).fill(r);assertOrigin.deepEqual(allocate(pool,[0,1,2,3,4,5]),Array(6).fill(12));assertOrigin.throws(()=>allocate(pool,[0,0,2,3,4,5]));});
originTest('wizard options and selected spells persist independently of defaults',()=>{const h={type:'Wizard',level:1,scores:[8,12,12,16,10,10],gear:{}};const o=creationOptions(h);assertOrigin.equal(o.cantripCount,3);assertOrigin.equal(o.spellCount,3);h.cantrips=['ray','acid','chill'];h.preparedSpells=['missile'];assertOrigin.deepEqual(spellList(JSON.parse(JSON.stringify(h))),['ray','acid','chill','missile']);starterGear(h,0);assertOrigin.equal(h.gear.weapon,1);});

test('sacred flame save and healing word legal; slots persist',()=>{const b=begin([hero('Cleric',1)],['wolf'],'start');b.started=true;const a=b.units[0];a.slots=1;assert.ok(turn(b,'spell-sacred','e0',()=>.99));assert.equal(b.units[1].hp,11);assert.ok(turn(b,'spell-word',a.id,()=>0));assert.equal(a.slots,0);b.action=b.bonus=b.bonusSpell=b.leveledSpell=false;assert.equal(turn(b,'spell-bolt','e0',()=>.5),false);assert.ok(turn(b,'spell-sacred','e0',()=>0));});
test('critical attack doubles dice not modifier',()=>{const b=begin([hero('Fighter',1)],['wolf'],'start');b.started=true;const a=b.units[0],t=b.units[1];t.hp=t.max=100;a.pos=t.pos;const rolls=[.99,0,0];assert.ok(turn(b,'attack','e0',()=>rolls.shift()));assert.equal(t.hp,100-2-a.damage);});
test('damage at zero causes failures and death',()=>{const u={side:0,hp:0,max:12,fail:0,stable:true};applyDamage(u,1,true);assert.equal(u.fail,2);assert.equal(u.stable,false);applyDamage(u,1);assert.equal(u.dead,true);});
import {validateContent} from '../src/adventurersguild/data/validate.js';
import {combineScenes} from '../src/adventurersguild/data/adventure.js';
import {resolveCheck} from '../src/adventurersguild/core/checks.js';

test('bundled campaigns have valid references and successful completion paths', () => {
  assert.deepEqual(validateContent(), []);
  assert.throws(() => combineScenes({start: scenes.start}, {start: scenes.start}), /Duplicate scene/);
});

test('a setback keeps its roll and changes the narrative route across a save', () => {
  const state = fresh();
  assert.ok(start(state));
  assert.ok(choose(state, 0, 1, () => 0));
  const restored = migrate(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.run.scene, 'ravine');
  assert.equal(restored.run.pendingNarration.check.roll, 1);
  assert.equal(restored.run.history[0].check.roll, 1);
  assert.match(restored.run.pendingNarration.text, /ravine/);
  assert.equal(choose(restored, 0, 1, () => 0.99), false);
});

test('saving throws add the correct proficiency and select the advantaged die', () => {
  const rolls = [0, 0.5];
  const choice = {save: 0, edge: 'advantage', outcomes: [{min: 15, next: 'win'}, {min: -99, next: 'lose'}]};
  const check = resolveCheck(hero('Fighter', 1), choice, () => rolls.shift());
  assert.deepEqual(check.dice, [1, 11]);
  assert.equal(check.proficiency, 2);
  assert.equal(check.total, 16);
  assert.equal(check.outcome.next, 'win');
});

test('leaving melee reach triggers a reaction unless the mover disengages', () => {
  const battle = begin([hero('Fighter', 1)], ['wolf'], 'start');
  battle.started = true;
  const [fighter, wolf] = battle.units;
  wolf.pos = 5;
  const hp = fighter.hp;
  assert.ok(turn(battle, 'away', undefined, () => .9));
  assert.ok(fighter.hp < hp);
  assert.equal(wolf.reactionSpent, true);
  fighter.pos = 0;
  wolf.reactionSpent = false;
  assert.ok(turn(battle, 'disengage'));
  assert.ok(turn(battle, 'away'));
  assert.equal(wolf.reactionSpent, false);
});

test('completed contract cannot restart',()=>{const s=fresh();s.adventureHistory=[{contract:'ashmere',win:true}];assert.equal(start(s,'ashmere'),false);assert.ok(start(s,'littlebranch'));});
