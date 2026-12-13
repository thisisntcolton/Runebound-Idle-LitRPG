import test from 'node:test';
import assert from 'node:assert/strict';
import {migrate,fresh,hero} from '../src/adventurersguild/core/state.js';
import {die,d20,hpOf,setHP,sheet,equipmentProficient} from '../src/adventurersguild/core/rules.js';
import {slots} from '../src/adventurersguild/core/spells.js';
import {shortRest,guildLongRest,hitDiceLeft} from '../src/adventurersguild/core/resources.js';
import {armorClass,applyDamage,begin,deathSave,turn} from '../src/adventurersguild/systems/turns.js';
import {start,choose,battleAction,commitCheck,rollCommitted,contextualActions,interact,usePotion,settle} from '../src/adventurersguild/systems/adventure.js';
import {items,potionId} from '../src/adventurersguild/data/content.js';

const high=()=>.99;
const low=()=>0;
const sequence=(...faces)=>()=>faces.shift()??0;
const reload=state=>migrate(JSON.parse(JSON.stringify(state)));

function combat(types,foes=['wolf']){
  const state=fresh();
  state.heroes=types.map((type,i)=>hero(type,i+1));
  state.party=state.heroes.map(hero=>hero.id);
  assert.ok(start(state));
  const battle=begin(state.heroes,foes,'start');
  battle.started=true;
  battle.units.forEach(unit=>{unit.hp=unit.max=40;unit.pos=5;});
  state.run.battle=battle;
  return {state,battle};
}

test('advantage and disadvantage cancel; ordinary checks use totals, not natural faces',()=>{
  assert.deepEqual(d20(sequence(0,.99),true,true),{dice:[1],edge:null,roll:1});
  assert.equal(d20(sequence(.99,0),false,true).roll,1);
  const state=fresh();
  state.heroes[2].scores[4]=32;
  assert.ok(start(state));
  assert.ok(choose(state,0,3,low));
  assert.equal(state.run.pendingNarration.check.roll,1);
  assert.equal(state.run.scene,'tracks');
});

test('a committed choice survives reload, navigation and a second roll request',()=>{
  const state=fresh();
  assert.ok(start(state));
  assert.ok(commitCheck(state,0,1,low));
  assert.equal(state.run.scene,'start');
  assert.equal(commitCheck(state,0,1,high),false);
  assert.equal(choose(state,1,null,high),false);
  const loaded=reload(state);
  const calls=[];
  const noReroll=()=>{throw Error('A committed dice result must not reroll');};
  noReroll.record=(sides,value)=>calls.push([sides,value]);
  assert.ok(rollCommitted(loaded,noReroll));
  assert.deepEqual(calls,[[20,1]]);
  assert.equal(loaded.run.scene,'ravine');
  assert.equal(rollCommitted(reload(loaded),high),false);
});

test('Fighter recovery and Action Surge do not spend the wrong action',()=>{
  const {battle}=combat(['Fighter']);
  const [actor,foe]=battle.units;
  actor.level=2;
  actor.hp=12;
  assert.ok(turn(battle,'wind',null,low));
  assert.equal(actor.hp,15);
  assert.equal(battle.bonus,true);
  assert.ok(turn(battle,'attack',foe.id,high));
  assert.equal(turn(battle,'attack',foe.id,high),false);
  assert.ok(turn(battle,'surge',null,high));
  assert.ok(turn(battle,'attack',foe.id,high));
  assert.equal(turn(battle,'surge',null,high),false);
});

test('Rogue Sneak Attack requires eligibility and Cunning Action uses one bonus action',()=>{
  const {battle}=combat(['Rogue','Fighter']);
  const [rogue,ally,foe]=battle.units;
  rogue.level=2;
  const before=foe.hp;
  assert.ok(turn(battle,'attack',foe.id,sequence(.8,0,0)));
  assert.equal(foe.hp,before-2-rogue.damage);
  assert.ok(battle.log.some(line=>line.includes('Sneak Attack')));
  assert.ok(turn(battle,'cunning-disengage'));
  assert.equal(turn(battle,'cunning-dash'),false);
  battle.action=false;
  assert.ok(turn(battle,'attack',foe.id,sequence(.8,0,0)));
  assert.equal(battle.log.filter(line=>line.includes('Sneak Attack')).length,1);
  ally.pos=30;
  battle.turnNumber++;
  battle.action=false;
  assert.ok(turn(battle,'attack',foe.id,sequence(.8,0,0)));
  assert.equal(battle.log.filter(line=>line.includes('Sneak Attack')).length,1);
});

test('Help grants one attack advantage; Ready triggers once after entry',()=>{
  const {battle}=combat(['Fighter','Rogue']);
  const [fighter,rogue,foe]=battle.units;
  assert.ok(turn(battle,'help',rogue.id));
  assert.ok(turn(battle,'end',null,high));
  assert.ok(turn(battle,'attack',foe.id,sequence(0,.8,0,0)));
  assert.ok(battle.log.some(line=>line.includes('advantage, kept 17')));
  assert.equal(fighter.help,undefined);

  const ready=combat(['Fighter']).battle;
  const [watcher,wolf]=ready.units;
  wolf.pos=15;
  assert.ok(turn(ready,'ready',null,high));
  assert.ok(turn(ready,'end',null,high));
  assert.ok(ready.log.some(line=>line.includes('uses their readied strike')));
  assert.equal(watcher.readyStrike,undefined);
  assert.equal(watcher.reactionSpent,false); // refreshed at the start of the next turn
});

test('opportunity reactions survive a save and are not spent a second time',()=>{
  const {state,battle}=combat(['Fighter']);
  const [actor,foe]=battle.units;
  actor.pos=0;
  foe.pos=5;
  assert.ok(turn(battle,'away',null,sequence(.75,0)));
  const loaded=reload(state).run.battle;
  assert.ok(loaded.units[1].reactionSpent);
  loaded.units[0].pos=0;
  assert.ok(turn(loaded,'away',null,()=>{throw Error('A spent reaction must not roll');}));
});

test('Cleric concentration raises AC, survives save, and can break on damage',()=>{
  const {state,battle}=combat(['Cleric']);
  const [cleric,foe]=battle.units;
  assert.ok(turn(battle,'spell-shieldFaith',cleric.id,high));
  assert.equal(armorClass(battle,cleric),cleric.ac+2);
  assert.equal(cleric.slots,1);
  assert.equal(turn(battle,'spell-cure',cleric.id,high),false);
  const loaded=reload(state).run.battle;
  const caster=loaded.units[0];
  assert.equal(armorClass(loaded,caster),caster.ac+2);
  assert.ok(turn(loaded,'end',null,sequence(.99,0,0,0)));
  assert.equal(caster.concentration,undefined);
  assert.equal(armorClass(loaded,caster),caster.ac);
  assert.ok(loaded.log.some(line=>line.includes('concentration')&&line.includes('lost')));
});

test('Wizard temporary HP does not stack and absorbs damage first',()=>{
  const {battle}=combat(['Wizard']);
  const [wizard]=battle.units;
  assert.ok(turn(battle,'spell-falseLife',wizard.id,high));
  assert.equal(wizard.tempHP,8);
  battle.action=false;
  assert.ok(turn(battle,'spell-falseLife',wizard.id,low));
  assert.equal(wizard.tempHP,8);
  const hp=wizard.hp;
  applyDamage(wizard,10);
  assert.equal(wizard.hp,hp-2);
  assert.equal(wizard.tempHP,0);
});

test('Ranger long range and nearby threats impose disadvantage; archers fight at range',()=>{
  const {battle}=combat(['Ranger'],['archer']);
  const [ranger,archer]=battle.units;
  ranger.pos=0;
  archer.pos=200;
  assert.ok(turn(battle,'attack',archer.id,sequence(.99,0)));
  assert.equal(archer.hp,40);
  assert.ok(battle.log.some(line=>line.includes('disadvantage, kept 1')));
  archer.pos=60;
  const pos=archer.pos;
  assert.ok(turn(battle,'end',null,high));
  assert.equal(archer.pos,pos);
  assert.ok(battle.log.some(line=>line.includes('archer 1 attacks')));
});

test('death saves stabilize or revive without forcing a death',()=>{
  const actor={name:'Rogue',hp:0,max:8,side:0};
  for(let i=0;i<3;i++) deathSave(actor,()=>.6,[]);
  assert.equal(actor.stable,true);
  assert.equal(actor.hp,0);
  deathSave(actor,high,[]);
  assert.equal(actor.hp,1);
  assert.equal(actor.stable,false);
});

test('secure short rest spends chosen dice once and recovers class resources',()=>{
  const state=fresh();
  const wizard=hero('Wizard',4);
  state.heroes.push(wizard);
  state.party.push(4);
  wizard.slots=0;
  state.heroes[0].wind=state.heroes[0].surge=true;
  setHP(state.heroes[0],3);
  assert.ok(start(state));
  state.run.scene='shrine';
  assert.ok(shortRest(state,{1:1},low));
  assert.equal(state.run.hours,1);
  assert.equal(state.heroes[0].wind,false);
  assert.equal(state.heroes[0].surge,false);
  assert.equal(hitDiceLeft(state.heroes[0]),0);
  assert.equal(slots(wizard),1);
  assert.equal(shortRest(reload(state),{},high),false);
  state.run=null;
  assert.ok(guildLongRest(state));
  assert.equal(hitDiceLeft(state.heroes[0]),1);
  assert.equal(hpOf(state.heroes[0]),sheet(state.heroes[0]).max);
  const then=state.clockMinutes;
  assert.ok(guildLongRest(state));
  assert.equal(state.clockMinutes-then,1440);
});

test('contextual clue, limited revisit, and spell prerequisites persist',()=>{
  const state=fresh();
  assert.ok(start(state,'missing_merchant'));
  state.run.scene='mm_013';
  assert.ok(interact(state,'inspect-box'));
  const restored=reload(state);
  assert.match(restored.run.exploration.entries['inspect-box'],/money box/);
  delete restored.run.pendingNarration;
  assert.equal(interact(restored,'inspect-box'),false);
  restored.run.scene='mm_017';
  assert.ok(interact(restored,'revisit-wagon'));
  assert.equal(restored.run.scene,'mm_013');
  restored.run.scene='mm_022';
  state.heroes[1].slots=0;
  restored.heroes[1].slots=0;
  assert.deepEqual(contextualActions(restored),[]);
  restored.heroes[1].slots=1;
  assert.ok(interact(restored,'heal-pip',2));
  assert.equal(restored.heroes[1].slots,0);
  assert.equal(restored.run.flags.mm_helped_pip,true);
});

test('consumables, progression receipts, and gear requirements cannot be bypassed by reload',()=>{
  const {state,battle}=combat(['Fighter']);
  state.inventory=[potionId];
  battle.units[0].hp=1;
  assert.ok(battleAction(state,'potion',1,low));
  assert.equal(battle.units[0].hp,5);
  assert.equal(battle.action,true);
  const restored=reload(state);
  assert.equal(usePotion(restored,1,high),false);
  assert.equal(restored.inventory.length,0);
  assert.equal(equipmentProficient(hero('Wizard',1),items[8]),false);
  assert.equal(equipmentProficient(hero('Ranger',1),items[21]),true);
  delete restored.run.battle;
  restored.run.scene='saved';
  restored.heroes[0].xp=250;
  assert.ok(settle(restored,low));
  assert.equal(restored.run.receipt.levels[0].level,2);
  assert.equal(settle(reload(restored),high),false);
});

test('full-party defeat preserves the authored destination without guaranteeing survival',()=>{
  const {state,battle}=combat(['Fighter']);
  battle.units[0].hp=0;
  assert.ok(battleAction(state,'finish',null,low));
  assert.equal(state.run.scene,'defeat');
  assert.equal(state.heroes[0].dead,true);
  assert.equal(state.party.length,0);
});
