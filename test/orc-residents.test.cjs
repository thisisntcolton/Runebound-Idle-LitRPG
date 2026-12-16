const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const {migrateResidents,moveResident,workerTotals,localResident,workplaceCapacity}=load('src/orcvillage/systems/Residents.ts');
const {restoreProgression}=load('src/orcvillage/systems/Progression.ts');
const {SaveSystem}=load('src/orcvillage/systems/SaveSystem.ts');
const village={built:['yard','mill','farm'],yardLevel:1,millLevel:1,housing:12};
const counts={wood:3,food:2,stone:0,iron:0};
const named={id:9,name:'Vasha',job:'wood',rarity:'Uncommon',trait:'Steady',relationship:3};
const residents=migrateResidents([named],counts,village);
assert.equal(residents.length,5);
assert.equal(residents[0].workplace,'yard');
assert.equal(residents[0].name,named.name);
assert.deepEqual(workerTotals(residents,village),counts);
assert.equal(new Set(residents.map(person=>person.id)).size,5);
const progression=restoreProgression(JSON.parse(JSON.stringify({
 residentVersion:1,recruits:residents,xp:{Stewardship:6200,Foraging:900},owned:['club'],equipped:{weapon:'club'},discoveries:['Found'],era:2,
})));
assert.equal(progression.residentVersion,1);
assert.deepEqual(progression.xp,{Stewardship:6200,Foraging:900});
assert.deepEqual(progression.equipped,{weapon:'club'});
assert.deepEqual(migrateResidents(progression.recruits,counts,village,1),JSON.parse(JSON.stringify(residents)));
assert.equal(moveResident(residents,-1,'yard',village),undefined);
assert.equal(moveResident(residents,112,'farm',village),undefined);
assert.equal(moveResident(residents,9,'smith',village),undefined);
const reassigned=moveResident(residents,9,'farm',village);
assert.equal(reassigned[0].id,9);
assert.equal(reassigned[0].job,'food');
assert.deepEqual(workerTotals(reassigned,village),{wood:2,food:3,stone:0,iron:0});
assert.equal(moveResident(reassigned,9,undefined,village)[0].workplace,undefined);
assert.equal(workerTotals(residents,{...village,built:['yard','farm']}).wood,1);
assert.equal(workplaceCapacity('mill',village),3);
assert.ok(localResident(residents,'wood','local').id < Math.min(...residents.map(person=>person.id)));

// Representative serialized profiles use the production v0.13.1 and v0.14 shapes.
const saves=new Map();
global.localStorage={getItem:key=>saves.get(key)??null,setItem:(key,value)=>saves.set(key,value)};
const stock={wood:310,food:73,stone:120,iron:5};
for(const profile of [
 {xp:{Woodcutting:4200,Combat:6100},discoveries:['Ancient Oak Seed']},
 {xp:{Woodcutting:6200,Stewardship:3200},recruits:[named],era:2},
]){
 const save={version:2,x:360,y:460,axeLevel:3,pickaxeLevel:2,inventory:stock,storage:stock,
  built:village.built,workers:counts,story:{fire:true,urga:true,huts:3,hall:1,elapsed:17400},
  wild:{region:4,villageLayoutVersion:1,progression:{owned:['club'],equipped:{weapon:'club'},...profile}}};
 saves.set('orc-village-v1',JSON.stringify(save));
 const loaded=SaveSystem.load(),previous=restoreProgression(loaded.wild.progression);
 const migrated=migrateResidents(previous.recruits,loaded.workers,village,previous.residentVersion);
 assert.deepEqual(loaded.storage,stock);
 assert.deepEqual(loaded.inventory,stock);
 assert.equal(loaded.story.elapsed,17400);
 assert.deepEqual(previous.xp,profile.xp);
 assert.deepEqual(previous.equipped,{weapon:'club'});
 assert.deepEqual(workerTotals(migrated,village),counts);
 assert.ok(SaveSystem.save({...loaded,wild:{...loaded.wild,progression:{...previous,recruits:migrated,residentVersion:1}}}));
 const reloaded=restoreProgression(SaveSystem.load().wild.progression);
 const serialized=JSON.parse(JSON.stringify(migrated));
 assert.deepEqual(reloaded.recruits,serialized);
 assert.deepEqual(migrateResidents(reloaded.recruits,loaded.workers,village,reloaded.residentVersion),serialized);
}
delete global.localStorage;
console.log('PASS Blackroot resident migration, old progression, worker capacity and single assignment');
