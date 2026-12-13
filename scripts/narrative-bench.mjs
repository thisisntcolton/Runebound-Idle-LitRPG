import {performance} from 'node:perf_hooks';
import {createNarrativeRegistry} from '../src/shared/narrative/registry.js';
import {createNarrativeAdapter} from '../src/shared/narrative/engine.js';

const scopes=['adventurers-guild','blackroot','lineage','gods-pit','runebound'];
const perGame=20000;
const pack=scope=>{
  const rows=Array.from({length:perGame},(_,i)=>({
    id:scope.replaceAll('-','_')+'.synthetic.'+i,event:'event-'+Math.floor(i/1000),
    outcome:'resolved',tag:'family/'+('group-'+i%100),text:'{actor.name} resolves the action.',
    weight:1+i%4,
  }));
  return {manifest:{schemaVersion:2,id:scope+'-synthetic',scope,count:rows.length,files:{'synthetic.json':rows.length}},
    files:{'synthetic.json':rows}};
};

const packs=scopes.map(pack);
const start=performance.now();
const registry=createNarrativeRegistry(packs);
const registrationMs=performance.now()-start;
const adapter=createNarrativeAdapter({game:'adventurers-guild',registry,random:()=>.42});
const request={type:'event-7',outcome:'resolved',tags:['family/group-41/leaf'],actor:{name:'Fixture'}};
const indexedCount=registry.candidates('adventurers-guild',request.type,request.outcome,new Set(['family','family/group-41','family/group-41/leaf'])).length;
const categoryCount=registry.candidates('adventurers-guild',request.type,request.outcome).length;
for(let i=0;i<200;i++) adapter.select(request);
const iterations=4000;
const timing=[];
for(let i=0;i<iterations;i++){
  const begin=performance.now();
  if(!adapter.select(request)) throw Error('Benchmark found no result');
  timing.push(performance.now()-begin);
}
timing.sort((a,b)=>a-b);
console.log(JSON.stringify({node:process.version,entries:scopes.length*perGame,registrationMs,
  categoryCount,indexedCount,iterations,p50Ms:timing[Math.floor(iterations*.5)],p95Ms:timing[Math.floor(iterations*.95)],
  processHeapMiB:process.memoryUsage().heapUsed/1024**2},null,2));
