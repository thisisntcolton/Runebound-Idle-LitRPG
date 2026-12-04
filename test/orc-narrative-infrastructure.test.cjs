const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict');
function moduleAt(file){const out={};new Function('exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText)(out);return out;}
const {commitNarrativeTransaction:commit}=moduleAt('src/orcvillage/systems/NarrativeTransaction.ts');
const base={flags:{},receipts:{},resources:{wood:5,stone:0,iron:0,food:0},relationships:{'1':10},objectives:{quest:{talk:0}}};
const effects=[{kind:'resource',resource:'wood',amount:3},{kind:'relationship',npc:1,amount:5},{kind:'quest',id:'quest',objective:'talk',amount:1},{kind:'flag',id:'done',value:true}];
assert.equal(commit(base,'grant',effects,()=>false),null);assert.equal(base.resources.wood,5);let saved;
const result=commit(base,'grant',effects,c=>{saved=JSON.stringify(c);return true});assert.equal(result.resources.wood,8);assert.equal(result.relationships['1'],15);assert.equal(result.objectives.quest.talk,1);assert.equal(commit(JSON.parse(saved),'grant',effects,()=>true),null);
assert.equal(commit(base,'bad',[{kind:'resource',resource:'wood',amount:-6}],()=>true),null);
const {NarrativeEventDispatcher}=moduleAt('src/orcvillage/systems/NarrativeEvents.ts');
const state={occurrences:{},lastShown:{}}, dispatcher=new NarrativeEventDispatcher([{id:'low',event:'hut',text:'low',priority:1,once:false,cooldownMs:100},{id:'high',event:'hut',text:'high',priority:2,once:true,cooldownMs:0}],state);
dispatcher.dispatch('hut',0);dispatcher.dispatch('hut',0);assert.equal(dispatcher.next(0,false),undefined);assert.equal(dispatcher.next(0,true).id,'high');assert.equal(dispatcher.next(0,true).id,'low');dispatcher.dispatch('hut',50);assert.equal(dispatcher.next(50,true),undefined);dispatcher.dispatch('hut',100);assert.equal(dispatcher.next(100,true).id,'low');
console.log('Narrative transaction and event assertions passed');
const q=moduleAt('src/orcvillage/systems/SideQuests.ts'), quests={}, def={id:'test.quest',objectives:[{id:'wood',event:'harvest.wood',target:2}]};
assert.deepEqual(q.validateSideQuests([def]),[]);assert.equal(q.acceptSideQuest(quests,def),true);assert.equal(q.acceptSideQuest(quests,def),false);q.recordSideQuestEvent(quests,[def],'harvest.wood');assert.equal(quests[def.id].status,'active');q.recordSideQuestEvent(quests,[def],'harvest.wood');assert.equal(quests[def.id].status,'complete');assert.ok(q.validateSideQuests([{id:'bad',objectives:[{id:'x',event:'harvest',target:0}]}]).length);
