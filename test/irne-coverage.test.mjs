import test from 'node:test';
import assert from 'node:assert/strict';
import fixtures from '../scripts/narrative-coverage-fixtures.json' with {type:'json'};
import {createNarrativeAdapter} from '../src/shared/narrative/engine.js';
import {createNarrativeRegistry} from '../src/shared/narrative/registry.js';
import {createNarrationBatches} from '../src/shared/narrative/batch.js';
import {registerGuildNarration} from '../src/adventurersguild/core/narration.js';
import {fresh} from '../src/adventurersguild/core/state.js';
import {begin} from '../src/adventurersguild/systems/turns.js';
import {battleAction,start,interact} from '../src/adventurersguild/systems/adventure.js';
import {blackrootEvents,describeBlackrootEvent,registerBlackrootNarration} from '../src/orcvillage/systems/narration.js';
import {runeboundEvents,runeboundEvent,describeRuneboundEvent,registerRuneboundNarration} from '../src/systems/narration.js';
import {lifeOutcomeEvents,snapshotLife,describeLineageEvent,registerLineageNarration} from '../src/lifesim/systems/narration.js';
import {pitExchangeEvent,describePitEvent,registerPitNarration} from '../src/godspit/narration.js';

function pack(scope,rows,id='coverage-test'){
  return {manifest:{schemaVersion:2,id,scope,version:'1.0.0',count:rows.length,files:{'example.json':rows.length}},
    files:{'example.json':rows}};
}

test('preview fixtures resolve as schema v2 and cover each source mapping',()=>{
  for(const {game,event} of fixtures){
    const row={id:'fixture.preview',event:event.type,outcome:event.outcome,tag:event.tags[0]||'any',text:'{type}: {outcome}.'};
    const adapter=createNarrativeAdapter({game,registry:createNarrativeRegistry([pack(game,[row])])});
    assert.equal(adapter.select(event)?.id,row.id,JSON.stringify(event));
  }
  for(const [game,mapping] of [['blackroot',blackrootEvents],['runebound',runeboundEvents]]){
    for(const [key,[type,outcome,tag]] of Object.entries(mapping)){
      assert.ok(fixtures.some(x=>x.game===game&&x.event.type===type&&x.event.outcome===outcome&&x.event.tags.includes(game==='blackroot'?key:tag)),key);
    }
  }
  for(const register of [registerGuildNarration,registerBlackrootNarration,registerRuneboundNarration,registerPitNarration,registerLineageNarration]){
    assert.throws(()=>register(pack('unrelated-game',[])),/scope|Foreign/i);
  }
});

test('idle batches count only newly confirmed samples and keep bounded keys',()=>{
  const collect=createNarrationBatches({windowMs:10,maxKeys:2});
  assert.deepEqual(collect('loot',3,100),{count:1,total:3});
  assert.equal(collect('loot',2,101),null);
  assert.equal(collect('loot',5,102),null);
  assert.deepEqual(collect('loot',1,110),{count:3,total:8});
  collect('skill',1,111);
  collect('combat',1,112);
  assert.deepEqual(collect('loot',1,113),{count:1,total:1});
  const road=runeboundEvent('adventure-outcome',{chain:{id:'road'},option:{id:'wait'},chosen:false,ended:true});
  assert.deepEqual(road,{type:'adventure',outcome:'completed',tags:['road'],metadata:{chainId:'road',optionId:'wait',chosen:false}});
});

test('arena uses HP deltas rather than announced overkill and never invents blocked damage in v1',()=>{
  const player={name:'A',classId:'knight'},enemy={name:'B',classId:'berserker'};
  const save={pending:{player,enemy},wins:1,losses:0,draws:0};
  const previous={enemy:{hp:2}},current={enemy:{hp:0,maxHp:20}};
  const event={side:'player',target:'enemy',kind:'critical',tick:1,label:'Critical sword strike',amount:50};
  const resolved=pitExchangeEvent(event,previous,current,save,1);
  assert.equal(resolved.metadata.damage,2);
  assert.equal(resolved.metadata.critical,true);
  assert.equal(resolved.action.weaponFamily,'sword');
  const block=pitExchangeEvent({...event,kind:'block',amount:undefined},previous,current,save,1);
  assert.equal(block.metadata.prevented,undefined);
  assert.equal(block.outcome,'block');
});

test('Lineage reports only actual state differences including relationship and completed credentials',()=>{
  const c={firstName:'A',lastName:'Vale',age:30,stage:'Adult',year:2030,money:100,stats:{health:60},children:[],
    life:{education:{credentials:[]},people:[{id:'1',name:'B',role:'Partner',score:85}]}};
  const before=snapshotLife(c,{});
  assert.deepEqual(lifeOutcomeEvents(c,before,{},'option','marry:1'),[]);
  c.life.people[0].role='Spouse';
  c.life.education.credentials.push('highschool');
  c.money-=25;
  const events=lifeOutcomeEvents(c,before,{},'option','marry:1');
  assert.deepEqual(events.map(e=>e.outcome),['completed','loss','married']);
  assert.equal(events.at(-1).target.role,'Spouse');
  assert.equal(events.at(-1).history.age,30);
});

test('Guild receipts reflect actual damage and a critical independently, and persist through JSON',()=>{
  registerGuildNarration(pack('adventurers-guild',[
    {id:'fixture.guild.critical',event:'attack',outcome:'critical',tag:'any',requires:{'metadata.critical':true},
      text:'{metadata.damage} / {metadata.calculatedDamage} ({metadata.severity}); {target.hp}.'},
    {id:'fixture.guild.defeat',event:'defeat',outcome:'enemy-defeated',tag:'any',text:'{target.name}: {target.hp} HP.'},
    {id:'fixture.guild.discovery',event:'exploration',outcome:'discovered',tag:'interaction',text:'{metadata.interactionId}.'},
  ]));
  const state=fresh();
  assert.ok(start(state));
  state.run.battle=begin([state.heroes[0]],['merchant_harl'],'start');
  const battle=state.run.battle;
  battle.started=true;
  battle.units[1].pos=0;
  battle.units[1].hp=1;
  const rolls=[.999,.999,.999];
  assert.ok(battleAction(state,'attack','e0',()=>{assert.ok(rolls.length);return rolls.shift();}));
  assert.equal(rolls.length,0);
  assert.match(battle.narration[0].text,/^1 \/ \d+ \(light\); 0\.$/);
  assert.equal(battle.narration[1].outcome,'enemy-defeated');
  assert.deepEqual(JSON.parse(JSON.stringify(state)).run.battle.narration,battle.narration);
  state.run.battle=null;
  state.run.scene='mm_013';
  assert.ok(interact(state,'inspect-box',null));
  assert.equal(state.run.history.at(-1).narration[0].text,'Inspect-box.');
  assert.equal(interact(state,'inspect-box',null),false);
});

test('independent packs are consulted by the non-Guild gameplay adapters',()=>{
  const examples=[
    ['blackroot',registerBlackrootNarration,'gather','collected','fishing',
      ()=>describeBlackrootEvent('fishing',4,{fishId:'perch',amount:1})],
    ['lineage',registerLineageNarration,'education','completed','season',
      ()=>describeLineageEvent({type:'education',outcome:'completed',tags:['season']})],
    ['gods-pit',registerPitNarration,'defense','block','block',
      ()=>describePitEvent({type:'defense',outcome:'block',tags:['block']})],
    ['runebound',registerRuneboundNarration,'achievement','unlocked','achievement',
      ()=>describeRuneboundEvent('achievement',{id:'example'})],
  ];
  for(const [game,register,event,outcome,tag,describe] of examples){
    const id='fixture.registration.'+game.replaceAll('-','_');
    register(pack(game,[{id,event,outcome,tag,text:'{outcome}.'}]));
    assert.equal(describe()?.id,id);
  }
});
