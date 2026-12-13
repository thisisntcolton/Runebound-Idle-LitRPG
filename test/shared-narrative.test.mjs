import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativeAdapter,createNarrativeMemory} from '../src/shared/narrative/engine.js';
import {createNarrativeRegistry,assertFallbacks} from '../src/shared/narrative/registry.js';
import {styleProfile} from '../src/shared/narrative/language.js';
import {universalNarration} from '../src/shared/narrative/universal.js';

const zero=()=>0;
const line=(id,text,extra={})=>({id,event:'meeting',outcome:'resolved',text,...extra});
const pack=(scope,rows,id=scope+'-test')=>({
  manifest:{schemaVersion:2,id,scope,count:rows.length,files:{'events.json':rows.length}},
  files:{'events.json':rows},
});
const adapter=(game,registry,config={})=>createNarrativeAdapter({game,registry,random:zero,...config});
const meeting={type:'meeting',outcome:'resolved',actor:{name:'Mara'},target:{name:'James'}};

test('universal and independent game libraries are scoped; game content overrides by context',()=>{
  const global=line('universal.001','The meeting concludes.');
  const registry=createNarrativeRegistry([
    universalNarration,pack('universal',[global]),pack('adventurers-guild',[line('guild.001','Mara returns to the guild.')]),
    pack('blackroot',[line('blackroot.001','A Blackroot reaction.')]),pack('lineage',[line('lineage.001','A Lineage reflection.')]),
    pack('gods-pit',[line('pit.001','A God’s Pit reflection.')]),pack('runebound',[line('runebound.001','A Runebound reflection.')]),
  ]);
  for(const [game,id] of Object.entries({
    'adventurers-guild':'guild.001',blackroot:'blackroot.001',lineage:'lineage.001','gods-pit':'pit.001',runebound:'runebound.001',
  })){
    const client=adapter(game,registry);
    assert.equal(client.select({...meeting,game:'blackroot'}).id,id);
    assert.equal(client.select(meeting,[id]).id,global.id);
  }
  const newGame=adapter('new-game',registry);
  assert.equal(newGame.select(meeting).id,global.id);
  assert.equal(newGame.select({type:'action',outcome:'resolved'}).id,'universal.action.resolved');
  assert.equal(newGame.select({...meeting,outcome:'failed'}),null);
});

test('hierarchical tags and confirmed context fall back on missing data without inventing details',()=>{
  const registry=createNarrativeRegistry([pack('blackroot',[
    line('blackroot.generic','The meeting concludes.'),
    line('blackroot.regional','{actor.name} acknowledges {target.possessive} arrival.',{tag:'region'}),
    line('blackroot.river','{actor.name} greets {target.name} at {environment.location}.',{
      tag:'region/river',requires:{'actor.characteristics.local':true,'action.id':'greet','history.metBefore':true,'metadata.chapter':2},
    }),
  ])]);
  const client=adapter('blackroot',registry);
  const event={...meeting,actor:{name:'Mara',characteristics:{local:true}},tags:['region/river/landing'],
    action:{id:'greet'},environment:{location:'the quay'},history:{metBefore:true},metadata:{chapter:2}};
  assert.equal(client.select(event).text,'Mara greets James at the quay.');
  assert.equal(client.select({...event,environment:{}}).text,'Mara acknowledges James’ arrival.');
  assert.equal(client.select({...event,target:{}}).id,'blackroot.generic');
  assert.equal(client.select({...event,metadata:{chapter:'2'}}).id,'blackroot.regional');
});

test('perspective, custom pronouns and grammatical agreement come from the selected profile',()=>{
  const registry=createNarrativeRegistry([pack('lineage',[
    line('lineage.001','{actor.subject} {actor.be} ready to greet {target.object}.',{styles:['diary'],tones:['reflective']}),
    line('lineage.002','{actor.subject} greet{actor.verbSuffix} {target.object}.'),
  ])]);
  const event={...meeting,viewerId:1,actor:{id:1,name:'Avery'},target:{name:'Sam',pronouns:{object:'them'}}};
  const first=adapter('lineage',registry,{style:styleProfile({id:'diary',tone:'reflective',perspective:'first'})});
  assert.equal(first.select(event).text,'I am ready to greet them.');
  const second=adapter('lineage',registry,{style:styleProfile({perspective:'second'})});
  assert.equal(second.select(event).text,'You greet them.');
  const third=adapter('lineage',registry);
  assert.equal(third.select(event).text,'Avery greets them.');
  assert.equal(third.select({...event,actor:{name:'Avery',pronouns:{subject:'they',plural:true}}}).text,'They greet them.');
});

test('memory belongs to the adapter host; receipt replay and repetition survive round trips',()=>{
  const registry=createNarrativeRegistry([pack('lineage',[
    line('lineage.first','First.'),line('lineage.second','Second.'),
  ])]);
  let save={recent:[],receipts:{}};
  const makeMemory=()=>createNarrativeMemory({
    readRecent:()=>save.recent,writeRecent:recent=>{save.recent=recent;},
    readReceipt:id=>save.receipts[id],writeReceipt:(id,receipt)=>{save.receipts[id]=receipt;},
  });
  const client=adapter('lineage',registry,{style:styleProfile({recentLimit:1})});
  const first=client.describe({...meeting,id:'event-a'},makeMemory());
  const second=client.describe({...meeting,id:'event-b'},makeMemory());
  assert.equal(first.id,'lineage.first');
  assert.equal(second.id,'lineage.second');
  save=JSON.parse(JSON.stringify(save));
  const replay=adapter('lineage',registry,{random:()=>{throw Error('A saved receipt must not select again');}});
  assert.deepEqual(replay.describe({...meeting,id:'event-a'},makeMemory()),first);
  assert.deepEqual(save.recent,[second.id]);
  assert.equal(client.select(meeting).id,first.id,'a separate host does not inherit recent selections');
});

test('validation rejects malformed packs and paths without partially registering a pack',()=>{
  const registry=createNarrativeRegistry([pack('blackroot',[line('blackroot.base','Safe.')])]);
  assert.throws(()=>registry.register(pack('lineage',[line('lineage.partial','Never register.'),line('blackroot.base','Duplicate.')])),/duplicate/i);
  assert.equal(adapter('lineage',registry).select(meeting),null);
  assert.throws(()=>registry.register(pack('blackroot',[])),/Duplicate narration library/);
  assert.throws(()=>registry.register(pack('lineage',[line('bad.field','{actor.constructor.name}')])),/placeholder/);
  assert.throws(()=>registry.register(pack('lineage',[line('bad.req','Arrival.',{requires:{'history.seen':[]}})])),/requirement/);
  assert.throws(()=>registry.register(pack('universal',[line('bad.leak','{metadata.lore}')])),/private context/);
  assert.throws(()=>assertFallbacks(registry,'lineage',{meeting:['resolved']}),/Missing generic/);
});
