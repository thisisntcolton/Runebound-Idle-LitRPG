const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict'),m={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/systems/VillageGeometry.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m);
assert.equal(m.villageBarrierBlocked(20,150,false),false);
assert.equal(m.villageBarrierBlocked(20,150,true),true);
for(const [x,y] of [[20,260],[340,260],[180,103],[180,485]])assert.equal(m.villageBarrierBlocked(x,y,true),false,'regional road remains open');
const p=m.safeVillagePosition(20,150,(x,y)=>m.villageBarrierBlocked(x,y,true));
assert.equal(m.villageBarrierBlocked(p.x,p.y,true),false);
assert.deepEqual(m.safeVillagePosition(180,230,()=>false),{x:180,y:230});
console.log('Village fortification openings and save relocation passed');
for(const [id,r] of Object.entries(m.gates)){
 const x=r.x+r.width/2,y=r.y+r.height/2;
 assert.equal(m.nearbyGate(x,y),id);
 assert.equal(m.gateBlocked(x,y,{}),false);
 assert.equal(m.gateBlocked(x,y,{[id]:true}),true);
 assert.equal(m.gateBlocked(x,y,{[id]:false}),false);
}
console.log('Fortress gate open and closed collision passed');
