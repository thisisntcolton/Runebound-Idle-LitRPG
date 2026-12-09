const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), ts=require('typescript');
const modules=new Map();
function load(file){
 const name=path.resolve(file);
 if(modules.has(name))return modules.get(name);
 const exports={};
 modules.set(name,exports);
 const {outputText}=ts.transpileModule(fs.readFileSync(name,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
 new Function('exports','require',outputText)(exports,id=>load(path.resolve(path.dirname(name),id+'.ts')));
 return exports;
}
const {buildingBlocked,buildingFootprints,buildingDoor,roofOccludes}=load('src/orcvillage/systems/VillageBuildings.ts');
const {VILLAGE,hutPlot,villageProductionPlots}=load('src/orcvillage/systems/VillageLayout.ts');
const {gates,gateBlocked,villageBarrierBlocked}=load('src/orcvillage/systems/VillageGeometry.ts');
const {hutBlocked,hutEntry,roomAction,roomFixtures,roomStations}=load('src/orcvillage/systems/HutInterior.ts');
const {villageRoads,villageFeatures,settlementStage}=load('src/orcvillage/systems/VillageDistricts.ts');
const keys=Object.keys(buildingFootprints).filter(key=>key!=='chest');
const flood=(start,bounds,blocked)=>{
 const cells=[start],seen=new Set([start.join(',')]);
 for(const [x,y] of cells)for(const [dx,dy] of [[2,0],[-2,0],[0,2],[0,-2]]){
  const nx=x+dx,ny=y+dy,key=nx+','+ny;
  if(nx<bounds[0]||nx>bounds[2]||ny<bounds[1]||ny>bounds[3]||seen.has(key)||blocked(nx,ny))continue;
  seen.add(key);cells.push([nx,ny]);
 }
 return cells;
};
for(const building of [undefined,...keys.filter(key=>key!=='hut')]){
 const reachable=flood([hutEntry.x,hutEntry.y],[72,172,288,430],(x,y)=>hutBlocked(x,y,building));
 assert.equal(roomAction(hutEntry.x,hutEntry.y,building),'LEAVE HUT');
 for(const fixture of roomFixtures(building))assert.ok(hutBlocked(fixture.x+fixture.width/2,fixture.y+fixture.height/2,building));
 for(const station of roomStations(building))assert.ok(reachable.some(([x,y])=>roomAction(x,y,building)===station.label),(`${building} ${station.label} unreachable`));
}
assert.deepEqual(roomStations('hall').map(s=>s.label),['WORK STATION','COOKBOOK']);
assert.deepEqual(roomStations('stockpile').map(s=>s.label),['STORAGE']);
const plots=[...Array.from({length:13},(_,i)=>({kind:'hut',...hutPlot(i)})),...Object.entries(villageProductionPlots).map(([kind,position])=>({kind,...position}))];
const blockage=(x,y)=>villageBarrierBlocked(x,y,true)||plots.some(plot=>buildingBlocked(x,y,plot))||Math.hypot(x-villageFeatures.well.x,y-villageFeatures.well.y)<12;
const bounds=[VILLAGE.left,VILLAGE.north,VILLAGE.right,VILLAGE.south];
const open=flood([360,450],bounds,blockage);
const closed=Object.fromEntries(Object.keys(gates).map(id=>[id,true]));
const locked=flood([360,450],bounds,(x,y)=>blockage(x,y)||gateBlocked(x,y,closed));
for(const [code,match] of Object.entries({
 north:(x,y)=>y===100&&Math.abs(x-360)<=38,
 south:(x,y)=>y>=936&&Math.abs(x-360)<=38,
 west:(x,y)=>x===16&&Math.abs(y-510)<=38,
 east:(x,y)=>x===704&&Math.abs(y-510)<=38,
})){
 assert.ok(open.some(point=>match(...point)),code+' open route');
 assert.ok(!locked.some(point=>match(...point)),code+' closed gate bypass');
}
for(const plot of plots){
 const door=buildingDoor(plot);
 assert.ok(open.some(([x,y])=>Math.hypot(x-door.x,y-door.y)<7),plot.kind+' has no route');
 assert.ok(!buildingBlocked(plot.x,plot.y+3,plot),'door recess blocked');
 assert.ok(roofOccludes(plot.x,plot.y-buildingFootprints[plot.kind].back-3,plot));
}
assert.deepEqual([settlementStage(false,0,0,false),settlementStage(true,0,0,false),settlementStage(true,1,0,false),settlementStage(true,1,1,false),settlementStage(true,1,1,true)],[0,1,2,3,4]);
for(const kind of ['farm','stone','gravel','road'])assert.ok(villageRoads.some(road=>road.kind===kind&&road.points.length>1));
console.log('All occupied room stations, village approaches, closed gate boundaries and settlement stages passed');
