import test from 'node:test';
import assert from 'node:assert/strict';
import {attackNarration,compileNarration,narrationLibrary,selectNarration} from '../src/adventurersguild/core/narration.js';
import {fresh,hero,migrate} from '../src/adventurersguild/core/state.js';
import {hpOf,setHP} from '../src/adventurersguild/core/rules.js';
import {begin} from '../src/adventurersguild/systems/turns.js';
import {battleAction,choose,commitCheck,interact,restInAdventure,rollCommitted,start} from '../src/adventurersguild/systems/adventure.js';
import {guildLongRest} from '../src/adventurersguild/core/resources.js';
import {combatHistory} from '../src/adventurersguild/ui/tabletop.js';

const row={id:'test.attack.001',event:'attack',outcome:'hit',tag:'any',text:'{actor} strikes {target}.'};
const pack=rows=>({manifest:{schemaVersion:1,count:rows.length,files:{'demo.json':rows.length}},files:{'demo.json':rows}});
const reload=state=>migrate(JSON.parse(JSON.stringify(state)));
const zero=()=>0;
const high=()=>.99;

test('foundation manifest covers all 213 IDs; invalid data and missing fallbacks are rejected',()=>{
  assert.deepEqual(narrationLibrary.counts,[213,1]);
  assert.throws(()=>compileNarration([pack([row,row])]),/duplicate/);
  assert.throws(()=>compileNarration([pack([{...row,id:'bad id'}])]),/ID/);
  assert.throws(()=>compileNarration([pack([{...row,text:'{actor} {damage}'}])]),/placeholder/);
  assert.throws(()=>compileNarration([pack([{...row,text:'{actor} {target-name}'}])]),/placeholder/);
  assert.throws(()=>compileNarration([pack([{...row,text:'{actor} uses {weapon}.'}])]),/Unconfirmed/);
  assert.throws(()=>compileNarration([pack([{...row,requires:{actorRole:'viewer'}}])]),/requirement/);
  assert.throws(()=>compileNarration([pack([{...row,requires:{concealed:true}}])]),/requirement/);
  assert.throws(()=>compileNarration([pack([{...row,requires:{rest:'short'}}])]),/requirement/);
  assert.throws(()=>compileNarration([pack([{...row,tag:'halberd'}])]),/tag/);
  assert.throws(()=>compileNarration([pack([{...row,outcome:'stunned'}])]),/event\/outcome/);
  assert.throws(()=>compileNarration([{...pack([row]),manifest:{schemaVersion:1,count:2,files:{'demo.json':1}}}]),/manifest total/);
  assert.throws(()=>compileNarration([pack([row])]),/Missing generic/);
});

test('selection uses exact outcomes, confirmed tags, scalar requirements and names',()=>{
  const sword={...row,id:'test.attack.sword',tag:'sword',text:'{actor} strikes past {target_possessive} guard with {weapon}.'};
  const specific={...sword,id:'test.attack.founder',requires:{actorRole:'player'}};
  const library=compileNarration([pack([row,sword,specific])],{requireFallbacks:false});
  const context=attackNarration({name:'Avery',weapon:'Longsword',role:'player'},{name:'James'},'hit');
  assert.equal(selectNarration(context,[],zero,library).text,'Avery strikes past James’ guard with a longsword.');
  assert.equal(selectNarration(context,[],zero,library).id,specific.id);
  assert.equal(selectNarration({...context,actorRole:'companion'},[],zero,library).id,sword.id);
  assert.equal(selectNarration({...context,weaponPhrase:null},[],zero,library).id,row.id);
  assert.equal(selectNarration({...context,outcome:'miss'},[],zero,library),null);

  const wolf=attackNarration({name:'wolf 1',weapon:'Attack',range:5,kind:'wolf',role:'enemy'},{name:'Lyra'},'hit');
  assert.match(selectNarration(wolf,[],zero).id,/^creatures\.wolves/);
  assert.match(selectNarration({...wolf,tags:['melee'],creature:'hound'},[],zero).id,/^combat\.melee/);
  assert.match(selectNarration({...wolf,outcome:'miss'},[],zero).id,/^combat\.misses/);
  const defeat={event:'defeat',outcome:'unconscious',target:'Avery',continues:false};
  assert.doesNotMatch(selectNarration(defeat,[],zero).text,/continues|succumbs/);
});

test('avoid the last eight IDs, retry lower specificity, and allow repeats only when necessary',()=>{
  const sword={...row,id:'test.attack.sword',tag:'sword'};
  const context=attackNarration({name:'Avery',weapon:'Longsword'},{name:'Harl'},'hit');
  const library=compileNarration([pack([row,sword])],{requireFallbacks:false});
  assert.equal(selectNarration(context,[],zero,library).id,sword.id);
  assert.equal(selectNarration(context,[sword.id],zero,library).id,row.id);
  assert.equal(selectNarration(context,[row.id,sword.id],zero,library).id,sword.id);
  const hits=[];
  for(let i=0;i<12;i++){
    const found=selectNarration(context,hits,zero);
    assert.ok(!hits.slice(-8).includes(found.id));
    hits.push(found.id);
  }
});

test('combat receipts follow the original rolls and survive both reload and encounter completion',()=>{
  const state=fresh();
  assert.ok(start(state));
  const fighter=state.heroes[0];
  const battle=begin([fighter],['merchant_harl'],'start');
  state.run.battle=battle;
  battle.choice={scene:'start',text:'Defend yourself'};
  battle.started=true;
  battle.units[1].pos=0;
  const faces=[.9,.99];
  const received=[];
  const rng=()=>{
    assert.ok(faces.length,'narration must never request a mechanical die');
    return faces.shift();
  };
  rng.describe=receipt=>received.push(receipt);
  assert.ok(battleAction(state,'attack','e0',rng));
  assert.equal(faces.length,0);
  assert.equal(battle.units[1].hp,0);
  assert.equal(received.length,1);
  assert.match(received[0].id,/^combat\.melee/);
  assert.equal(state.narrationRecent.at(-1),received[0].id);
  const restored=reload(state);
  assert.deepEqual(restored.run.battle.narration,battle.narration);
  assert.match(combatHistory(restored.run.battle.log,restored.run.battle.narration,v=>v),/vs AC 13/);
  assert.ok(battleAction(restored,'finish',null,zero));
  assert.deepEqual(restored.run.history[0].narration,battle.narration);
  assert.ok(restored.run.history[0].combatLog.some(line=>line.includes('vs AC 13')));
});

test('healing and unconscious narration require actual changes to HP',()=>{
  const state=fresh();
  assert.ok(start(state));
  state.run.battle=begin([state.heroes[1],state.heroes[0]],['wolf'],'start');
  const battle=state.run.battle;
  battle.started=true;
  const [cleric,fighter]=battle.units;
  setHP(state.heroes[0],hpOf(state.heroes[0])-4);
  fighter.hp-=4;
  assert.ok(battleAction(state,'spell-cure',fighter.id,high));
  assert.equal(battle.narration.at(-1).event,'heal');
  assert.equal(fighter.hp,fighter.max);
  battle.action=false;
  assert.ok(battleAction(state,'spell-cure',fighter.id,high));
  assert.equal(cleric.slots,0);
  assert.equal(battle.narration.length,1);
  fighter.hp=1;
  cleric.formation=1;
  fighter.formation=0;
  assert.ok(battleAction(state,'end',null,high));
  assert.ok(battleAction(state,'end',null,high));
  assert.equal(fighter.hp,0);
  assert.ok(battle.narration.some(receipt=>receipt.event==='defeat'&&receipt.outcome==='unconscious'));
});

test('story success, failure, mixed outcomes and resumed rolls retain their authored routes',()=>{
  const state=fresh();
  assert.ok(start(state));
  state.run.scene='ferry';
  assert.ok(commitCheck(state,0,2,high));
  assert.equal(state.narrationRecent,undefined,'no description before the player rolls');
  const loaded=reload(state);
  assert.ok(rollCommitted(loaded,()=>{throw Error('no reroll');}));
  const resolved=loaded.run.pendingNarration;
  assert.equal(loaded.run.scene,'tunnel');
  assert.equal(resolved.check.narration.event,'social');
  assert.equal(resolved.check.narration.outcome,'success');
  assert.equal(reload(loaded).run.pendingNarration.check.narration.text,resolved.check.narration.text);

  const failure=fresh();
  start(failure);
  assert.ok(choose(failure,0,1,zero));
  assert.equal(failure.run.scene,'ravine');
  assert.match(failure.run.pendingNarration.check.narration.id,/^exploration\.checks/);
  assert.equal(failure.run.pendingNarration.check.narration.outcome,'failure');

  const mixed=fresh();
  start(mixed);
  assert.ok(choose(mixed,0,1,()=>.55));
  assert.equal(mixed.run.pendingNarration.check.narration,undefined);
});

test('real exploration healing and completed rests persist narration, not new gameplay',()=>{
  const state=fresh();
  assert.ok(start(state,'missing_merchant'));
  state.run.scene='mm_022';
  assert.ok(interact(state,'heal-pip',2,zero));
  assert.equal(state.heroes[1].slots,1);
  assert.equal(state.run.pendingNarration.narration.event,'heal');
  assert.ok(state.run.flags.mm_helped_pip);
  delete state.run.pendingNarration;
  state.run.scene='mm_059';
  assert.ok(restInAdventure(state,{1:0},zero));
  assert.equal(state.run.pendingNarration.narration.event,'rest');
  assert.equal(state.run.hours,1);
  assert.deepEqual(reload(state).run.history.at(-1).narration,state.run.history.at(-1).narration);
  state.run=null;
  assert.ok(guildLongRest(state));
  assert.equal(state.lastRestNarration.event,'rest');
});
