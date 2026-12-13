import test from 'node:test';
import assert from 'node:assert/strict';
import {createNarrativeAdapter,createNarrativeMemory,createNarrativeRandom} from '../src/shared/narrative/engine.js';
import {createNarrativeRegistry} from '../src/shared/narrative/registry.js';
import {createEntityRegistry} from '../src/shared/narrative/entities.js';
import {createNarrativeHistory} from '../src/shared/narrative/history.js';
import {describeGatherReaction} from '../src/orcvillage/systems/narration.js';
import {describeResolvedRisk} from '../src/lifesim/systems/narration.js';
import {describeDuel} from '../src/godspit/narration.js';
import {describeCharacterLevel} from '../src/systems/narration.js';

const line=(id,text,extra={})=>({id,event:'sighting',outcome:'confirmed',text,...extra});
const pack=(rows,scope='demo')=>({manifest:{schemaVersion:2,id:scope+'-test',scope,version:'1.2.0',count:rows.length,files:{'example.json':rows.length}},files:{'example.json':rows}});
const event={type:'sighting',outcome:'confirmed'};

test('scoped profiles are extensible; runtime facts override names, relationship and capabilities',()=>{
  const entities=createEntityRegistry();
  entities.register('demo',[{id:'tide-warden',name:'Ari',title:'Captain',kind:'npc',family:'folk/coastal',
    capabilities:['swim'],personality:{temper:'calm'},relationship:{trust:'low'},proper:true}]);
  const registry=createNarrativeRegistry([pack([
    line('demo.safe','The encounter is recorded.'),
    line('demo.trust','{actor.displayName} {actor.bePast} seen.{?environment.note}',{
      tag:'actor/family/folk',requires:{'actor.relationship.trust':'high','actor.personality.temper':'calm'},
    }),
    line('demo.swim','Swimming is mentioned.',{tag:'actor/capability/swim'}),
  ])]);
  const client=createNarrativeAdapter({game:'demo',registry,entities,random:()=>0});
  const request={...event,actor:{profileId:'tide-warden',name:'Bea',relationship:{trust:'high'},capabilities:[]}};
  assert.equal(client.select(request).text,'Captain Bea was seen.');
  assert.equal(client.select({...request,environment:{note:' At the quay.'}}).text,'Captain Bea was seen. At the quay.');
  assert.equal(client.inspect(request).fallback,'hierarchical');
  assert.ok(client.inspect(request).candidates.find(row=>row.id==='demo.swim').reasons.includes('tag not matched'));
  assert.equal(entities.resolve('lineage',{profileId:'tide-warden'}).name,undefined);
  assert.throws(()=>entities.register('demo',[{id:'tide-warden',kind:'npc'}]),/duplicate/);
});

test('articles are overridable and unknown required phrases fall back',()=>{
  const entities=createEntityRegistry();
  entities.register('demo',[{id:'heir',kind:'npc',name:'honest merchant',article:'an'}]);
  const registry=createNarrativeRegistry([pack([
    line('demo.fallback','An encounter was recorded.'),
    line('demo.named','You meet {target.indefinite}.',{tag:'target/kind/npc'}),
    line('demo.with_note','You meet {target.indefinite} at {environment.location}.',{tag:'target/kind/npc/place'}),
  ])]);
  const client=createNarrativeAdapter({game:'demo',registry,entities,random:()=>0});
  assert.equal(client.select({...event,target:{profileId:'heir'}}).text,'You meet an honest merchant.');
  assert.equal(client.select({...event,tags:['target/kind/npc/place'],target:{profileId:'heir'}}).id,'demo.named');
  assert.ok(client.inspect({...event,tags:['target/kind/npc/place'],target:{profileId:'heir'}})
    .candidates.find(row=>row.id==='demo.with_note').reasons.includes('missing environment.location'));
});

test('weighted variation is local to finalists, and narration has its own seedable stream',()=>{
  const rows=[
    line('demo.light','Light.',{weight:1,tag:'theme'}),
    line('demo.heavy','Heavy.',{weight:3,tag:'theme'}),
    line('demo.fallback','Fallback.',{weight:100}),
  ];
  const registry=createNarrativeRegistry([pack(rows)]);
  const pick=(value,recent=[])=>createNarrativeAdapter({game:'demo',registry,random:()=>value})
    .select({...event,tags:['theme']},recent).id;
  assert.equal(pick(.2499),'demo.light');
  assert.equal(pick(.25),'demo.heavy');
  assert.equal(pick(.99,['demo.heavy']),'demo.light');
  assert.equal(pick(.99,['demo.heavy','demo.light']),'demo.fallback');
  const a=createNarrativeRandom(100),b=createNarrativeRandom(100);
  assert.deepEqual(Array.from({length:6},a),Array.from({length:6},b));
  assert.throws(()=>createNarrativeRegistry([pack([line('demo.invalid','Invalid.',{weight:0})])]),/weight/);
});

test('host history indexes bounded confirmed facts and exposes no invented records',()=>{
  const records=[
    {id:'old',type:'discovery',subjects:['avery']},
    {id:'meeting-1',type:'conversation',subjects:['avery','gruk'],metadata:{place:'gate'}},
    {id:'win-1',type:'victory',subjects:['avery']},
  ];
  const history=createNarrativeHistory(records,2);
  assert.deepEqual(history.query({type:'discovery'}),[]);
  assert.deepEqual(history.query({subject:'avery',limit:1}).map(record=>record.id),['win-1']);
  assert.deepEqual(history.query({type:'conversation',subject:'gruk'}).map(record=>record.id),['meeting-1']);
  assert.deepEqual(history.query({limit:0}),[]);
  const registry=createNarrativeRegistry([pack([line('demo.memory','They have spoken before.',{
    requires:{'history.met':true},
  })])]);
  const memory=createNarrativeMemory({readRecent:()=>[],writeRecent:()=>{},history});
  const client=createNarrativeAdapter({game:'demo',registry,adapt:(input,save)=>({
    ...input,history:{met:!!save?.history({type:'conversation',subject:'gruk'}).length},
  })});
  assert.equal(client.describe(event,memory).id,'demo.memory');
  assert.equal(client.select(event),null);
});

test('tag index excludes inactive scopes and unrelated leaves inside the same category',()=>{
  const registry=createNarrativeRegistry([
    pack(Array.from({length:1000},(_,i)=>line('demo.scale.'+i,'Selected.',{tag:'group/item-'+i}))),
    pack([line('foreign.only','Wrong scope.',{tag:'group/item-111'})],'lineage'),
  ]);
  assert.equal(registry.candidates('demo','sighting','confirmed').length,1000);
  assert.deepEqual(registry.candidates('demo','sighting','confirmed',new Set(['group','group/item-111'])).map(row=>row.id),['demo.scale.111']);
});

test('representative adapters describe only confirmed milestones, risk and duel results',()=>{
  assert.equal(describeGatherReaction({event:'first-tree'}).id,'blackroot.gather.first_tree');
  assert.equal(describeGatherReaction({event:'gather-wood'}),null);
  const character={stage:'Adult',year:24};
  assert.equal(describeResolvedRisk({id:'example'},false,character).outcome,'failure');
  assert.equal(describeResolvedRisk({id:'example'},undefined,character),null);
  const match={seed:1,player:{name:'Arena champion'},enemy:{name:'Opponent'}};
  assert.equal(describeDuel(match,'player').text,'Arena champion prevails in the arena.');
  assert.equal(describeDuel(match,'enemy').text,'Opponent prevails in the arena.');
  assert.equal(describeDuel(match,'draw').eventId,'duel-1');
  assert.equal(describeDuel(match,'pending'),null);
  assert.equal(describeCharacterLevel(8).text,'The System records character level 8.');
  assert.equal(describeCharacterLevel('<b>8</b>'),null);
});
