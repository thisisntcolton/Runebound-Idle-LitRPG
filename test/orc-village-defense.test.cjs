const test=require('node:test');
const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const {restoreFactions,factionStanding,addFactionAction,goblinAction}=load('src/orcvillage/systems/Factions.ts');
const {restoreRaid,raidRules,tickRaid,resolveRaid,settleRaid,raidEligible}=load('src/orcvillage/systems/VillageRaid.ts');
const {gateBlocked,restoreVillageGates,villageBarrierBlocked}=load('src/orcvillage/systems/VillageGeometry.ts');
const {creaturePath}=load('src/orcvillage/systems/CreatureNavigation.ts');
const {ResidentSchedule,residentStepClear}=load('src/orcvillage/systems/ResidentSchedule.ts');
const {residentAssignments,moveResident,workerTotals}=load('src/orcvillage/systems/Residents.ts');
const {villageProduction}=load('src/orcvillage/systems/VillageProduction.ts');
const roundTrip=state=>restoreRaid(JSON.parse(JSON.stringify(state)));
const advance=(state,ms,atVillage=true,lookout=false)=>{
 for(let left=ms;left>0;left-=1000)tickRaid(state,Math.min(left,1000),true,atVillage,raidRules.approaches,lookout);
};

test('confirmed goblin actions reach Hated without importing legacy counters',()=>{
 const state=restoreFactions({goblins:500,raids:20});
 assert.equal(factionStanding(state,'goblins').hostility,0);
 assert.equal(goblinAction('fixture.goblin-scout'),undefined);
 for(let i=0;i<6;i++)addFactionAction(state,'goblins','scout');
 assert.equal(factionStanding(state,'goblins').current.label,'Hostile');
 assert.equal(addFactionAction(state,'goblins','king'),true);
 assert.equal(factionStanding(state,'goblins').current.label,'Hated');
 for(let i=0;i<50;i++)addFactionAction(state,'goblins','scout');
 const restored=factionStanding(restoreFactions(state),'goblins');
 assert.equal(restored.hostility,1000);
 assert.equal(restored.counts.scout,56);
 assert.equal(restored.recent.length,6);
});

test('raid eligibility, warning, partial defeat and reward receipt survive reload',()=>{
 assert.equal(raidEligible(true,0,true),false);
 assert.equal(raidEligible(true,1,false),false);
 assert.equal(raidEligible(false,5,true),false);
 assert.equal(raidEligible(true,1,true),true);
 let raid=restoreRaid(undefined);
 advance(raid,1000);raid=roundTrip(raid);
 assert.equal(raid.phase,'eligible');
 advance(raid,1000,true,true);
 assert.equal(raid.remaining,90_000);
 raid=roundTrip(raid);
 advance(raid,90_000,false);
 assert.equal(raid.phase,'warning');
 advance(raid,1000);
 assert.equal(raid.phase,'active');
 raid.attackers[0].hp=0;raid.attackers[1].hp=13;
 raid=roundTrip(raid);
 assert.deepEqual(raid.attackers.map(a=>a.hp),[0,13]);
 const remaining=raid.remaining;
 advance(raid,45_000,false);
 assert.equal(raid.remaining,remaining);
 raid.attackers[1].hp=0;advance(raid,1000);
 assert.equal(raid.outcome,'victory');
 resolveRaid(raid,'defeat');
 const settled=roundTrip(settleRaid(roundTrip(raid)));
 assert.equal(settled.wins,1);
 assert.equal(settled.outcome,'victory');
 assert.equal(settleRaid(settled),undefined);
 advance(settled,raidRules.cooldownMs-1000);
 assert.equal(settled.phase,'cooldown');
 advance(settled,1000);
 assert.equal(settled.phase,'inactive');
});

test('defeat and unreachable fights resolve without victory rewards',()=>{
 for(const outcome of ['defeat','retreat']){
  const raid=restoreRaid(undefined);
  advance(raid,62_000);
  assert.equal(raid.phase,'active');
  if(outcome==='defeat')resolveRaid(raid,'defeat');
  else advance(raid,raidRules.activeMs);
  const cooldown=settleRaid(roundTrip(raid));
  assert.equal(cooldown.outcome,outcome);
  assert.equal(cooldown.wins,0);
  assert.deepEqual(cooldown.attackers,[]);
 }
});

test('persisted gates exclude unsupported keys and change valid North Road routes',()=>{
 const narrow={left:320,right:400,top:96,bottom:230};
 const closed=restoreVillageGates(JSON.parse('{"north":true,"west":1,"unknown":true}'));
 assert.deepEqual(closed,{north:true});
 const blocked=(x,y)=>x<narrow.left||x>narrow.right||y<narrow.top||y>narrow.bottom||
  villageBarrierBlocked(x,y,true)||gateBlocked(x,y,closed);
 const outside={x:360,y:96},inside={x:360,y:229};
 assert.equal(creaturePath(outside,inside,blocked,narrow),undefined);
 assert.equal(residentStepClear(outside,inside,blocked),false);
 delete closed.north;
 assert.ok(creaturePath(outside,inside,blocked,narrow)?.length);
 assert.equal(residentStepClear(outside,inside,blocked),true);
});

test('defensive slots are exclusive, suppress production and use the existing schedule',()=>{
 const village={built:['barracks','tower','farm'],yardLevel:1,millLevel:1,housing:5};
 const worker=(id,workplace)=>({id,job:'food',rarity:'Common',workplace});
 let residents=[worker(1,'farm'),worker(2,'tower'),worker(3),worker(4)];
 residents=moveResident(residents,1,'barracks',village);
 residents=moveResident(residents,3,'barracks',village);
 assert.equal(moveResident(residents,4,'barracks',village),undefined);
 assert.equal(moveResident(residents,4,'tower',village),undefined);
 assert.equal(workerTotals(residents,village).food,0);
 const result=villageProduction(residents,village,{wood:0,stone:0,iron:0,food:20},true);
 assert.equal(result.upkeep,0);
 assert.equal(result.next.food,20);
 const sites=new Map([...residentAssignments(residents,village)].flatMap(([site,crew])=>crew.map(r=>[r.id,site])));
 const schedule=new ResidentSchedule();
 for(let frame=0;frame<350;frame++)schedule.update(residents,sites,540,2,true,frame*100,100,()=>false,undefined,true);
 assert.equal(schedule.view(1).activity,'Holding rally');
 assert.equal(schedule.view(2).activity,'Keeping watch');
 assert.equal(schedule.view(4).activity,'Sheltering at the commons');
 schedule.update(residents,sites,540,2,true,35100,100,()=>false);
 assert.equal(schedule.view(1).activity,'Traveling to work');
});

test('worker recovers a sealed route after reopening, including a fresh clock/roster rebuild',()=>{
 const resident={id:1,job:'wood'};
 const sites=new Map([[1,'yard']]);
 let closed=true;
 const blocked=(x)=>closed&&x>=426&&x<=434;
 const schedule=new ResidentSchedule();
 schedule.update([resident],sites,540,1,true,0,100,blocked);
 assert.equal(schedule.unreachable(1,'yard'),true);
 closed=false;schedule.invalidateRoutes();
 for(let frame=1;frame<100;frame++)schedule.update([resident],sites,540,1,true,frame*100,100,blocked);
 assert.equal(schedule.view(1).activity,'Working');
 const reloaded=new ResidentSchedule();
 for(let frame=0;frame<100;frame++)reloaded.update([resident],sites,540,1,true,frame*100,100,blocked);
 assert.deepEqual(reloaded.view(1).position,schedule.view(1).position);
 assert.equal(reloaded.view(1).activity,'Working');
});
