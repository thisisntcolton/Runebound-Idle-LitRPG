// Run with node --expose-gc test/orc-resident-performance.cjs for heap samples after GC.
const {performance}=require('node:perf_hooks');
const load=require('./load-orc-typescript.cjs');
const {ResidentSchedule}=load('src/orcvillage/systems/ResidentSchedule.ts');
const {hutPlot,villageCommons,villageProductionPlots}=load('src/orcvillage/systems/VillageLayout.ts');
const {buildingBlocked}=load('src/orcvillage/systems/VillageBuildings.ts');
const sites=['yard','mill','farm','quarry','smith'];
const buildings=sites.map(kind=>({kind,...villageProductionPlots[kind]}));
buildings.push({kind:'chest',...villageCommons.stock});
for(let i=0;i<13;i++)buildings.push({kind:'hut',...hutPlot(i)});
const blocked=(x,y)=>buildings.some(building=>buildingBlocked(x,y,building));

for(const count of [5,10,25,50]){
 const residents=Array.from({length:count},(_,i)=>({id:-i-1,workplace:sites[i%sites.length]}));
 const assignments=new Map(residents.map(resident=>[resident.id,resident.workplace]));
 const schedule=new ResidentSchedule(),samples=[];
 global.gc?.();
 const startingHeap=process.memoryUsage().heapUsed;
 let now=0;
 const start=performance.now();
 for(const minute of [120,436,550,1070,1180,1300])for(let frame=0;frame<600;frame++){
  now+=16.67;
  const before=performance.now();
  schedule.update(residents,assignments,minute,13,true,now,16.67,blocked);
  samples.push(performance.now()-before);
 }
 const elapsed=performance.now()-start;
 global.gc?.();
 const heapDelta=process.memoryUsage().heapUsed-startingHeap;
 samples.sort((a,b)=>a-b);
 console.log(JSON.stringify({count,updates:samples.length,simulatedMs:Math.round(now),pathRequests:schedule.pathRequests,
  elapsedMs:elapsed.toFixed(2),p95UpdateMs:samples[Math.floor(samples.length*.95)].toFixed(3),
  maxUpdateMs:samples.at(-1).toFixed(3),heapDeltaBytes:heapDelta}));
}
