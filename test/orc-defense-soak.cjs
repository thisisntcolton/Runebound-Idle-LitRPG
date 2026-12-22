const assert=require('node:assert/strict');
const {performance}=require('node:perf_hooks');
const load=require('./load-orc-typescript.cjs');
const {ResidentSchedule}=load('src/orcvillage/systems/ResidentSchedule.ts');
const {hutPlot,villageCommons,villageProductionPlots}=load('src/orcvillage/systems/VillageLayout.ts');
const {buildingBlocked}=load('src/orcvillage/systems/VillageBuildings.ts');
const {residentAssignments,workplaces}=load('src/orcvillage/systems/Residents.ts');
const {villageProduction,productionInterval}=load('src/orcvillage/systems/VillageProduction.ts');
const {restoreRaid,tickRaid,settleRaid,raidRules}=load('src/orcvillage/systems/VillageRaid.ts');
const {creaturePath}=load('src/orcvillage/systems/CreatureNavigation.ts');
const {gateBlocked,villageBarrierBlocked}=load('src/orcvillage/systems/VillageGeometry.ts');
const sites=['yard','mill','farm','quarry','smith','barracks','tower'];
const village={built:[...sites,'fortress'],housing:51,yardLevel:10,millLevel:10};
const buildings=sites.map(kind=>({kind,...villageProductionPlots[kind]}));
buildings.push({kind:'chest',...villageCommons.stock});
for(let i=0;i<13;i++)buildings.push({kind:'hut',...hutPlot(i)});
const bounds={left:16,right:704,top:96,bottom:938};
const step=100,days=4,dayMs=3_600_000,total=days*dayMs;

for(const count of [5,10,25,50]){
 const residents=Array.from({length:count},(_,i)=>{
  const workplace=sites[i%sites.length];
  return {id:-i-1,workplace,job:workplaces[workplace].job??'wood',rarity:'Common'};
 });
 const assignments=new Map([...residentAssignments(residents,village)].flatMap(([site,crew])=>crew.map(r=>[r.id,site])));
 const schedule=new ResidentSchedule(),raid=restoreRaid(undefined);
 const samples=[];
 let storage={wood:0,stone:0,iron:0,food:1000},paid=0,retreats=0,raidPlans=0,lastPlan=-Infinity,terrainDay=0;
 const blocked=(x,y)=>villageBarrierBlocked(x,y,true)||gateBlocked(x,y,{'north':terrainDay%2===1})||
  buildings.some(building=>buildingBlocked(x,y,building));
 global.gc?.();
 const heapStart=process.memoryUsage().heapUsed;
 const start=performance.now();
 for(let now=step;now<=total;now+=step){
  const started=performance.now();
  const day=Math.floor((now-1)/dayMs);
  if(day!==terrainDay){terrainDay=day;schedule.invalidateRoutes();}
  const clock=((now/dayMs)*1440)%1440;
  tickRaid(raid,step,true,true,raidRules.approaches,assignments.size>5);
  if(raid.phase==='active'&&now-lastPlan>=3500){
   lastPlan=now;
   const origin=raid.attackers[raidPlans%raid.attackers.length];
   creaturePath(origin,raidRules.rally,blocked,bounds);raidPlans++;
  }
  const settled=settleRaid(raid);
  if(settled){assert.equal(settled.outcome,'retreat');Object.assign(raid,settled);retreats++;}
  schedule.update(residents,assignments,clock,13,true,now,step,blocked,undefined,raid.phase==='active');
  if(now%productionInterval===0){
   const result=villageProduction(residents,village,storage,true,(person,site)=>schedule.unreachable(person.id,site));
   assert.equal(result.canFund,true);
   assert.ok(result.upkeep>0&&result.woodAwarded>0);
   storage=result.next;paid++;
  }
  if(now%(20*step)===0)samples.push(performance.now()-started);
 }
 const elapsed=performance.now()-start;
 global.gc?.();
 samples.sort((a,b)=>a-b);
 assert.equal(paid,days);
 assert.ok(retreats>0);
 console.log(JSON.stringify({count,days,updates:total/step,simHours:total/3600000,elapsedMs:Math.round(elapsed),
  residentRoutes:schedule.pathRequests,raidPlans,retreats,paid,p95SampleMs:samples[Math.floor(samples.length*.95)].toFixed(3),
  sampledMaxMs:samples.at(-1).toFixed(3),postGcDeltaKiB:Math.round((process.memoryUsage().heapUsed-heapStart)/1024)}));
}
