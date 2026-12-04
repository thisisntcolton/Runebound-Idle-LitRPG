const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict'),m={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/systems/VillageLayout.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m);
const plots=m.villageProductionPlots;const expected=['yard','mill','quarry','smith','stockpile','farm','hall','tower','barracks','fortress'];
assert.deepEqual(Object.keys(plots).sort(),expected.sort());
assert.equal(new Set(Object.values(plots).map(p=>`${p.x},${p.y}`)).size,expected.length);
for(const p of Object.values(plots))assert(p.x>=16&&p.x<=704&&p.y>=100&&p.y<=937);
console.log('Stable village production plots passed');

const legacy={region:4,respawns:{'4:45:125':123,'5:40:135':99},farmSites:[{x:1,y:2}],farmPlots:[123,456],inventory:{wood:42}};
const a=m.migrateVillageGeometry(legacy,180,230);assert.deepEqual([a.x,a.y],[360,450]);assert.equal(a.wild.respawns['4:225:345'],123);assert.equal(a.wild.respawns['5:40:135'],99);assert.deepEqual(a.wild.farmPlots,[123,456]);assert.deepEqual(a.wild.farmSites[0],m.farmPlot(0));const b=m.migrateVillageGeometry(a.wild,a.x,a.y);assert.deepEqual(b,a);const outside=m.migrateVillageGeometry({...legacy,region:5},80,200);assert.deepEqual([outside.x,outside.y],[80,200]);
for(let i=0;i<10;i++){const p=m.farmPlot(i);assert(p.x+p.width<704&&p.y+p.height<937);for(let j=0;j<i;j++){const q=m.farmPlot(j);assert(!(p.x<q.x+q.width&&p.x+p.width>q.x&&p.y<q.y+q.height&&p.y+p.height>q.y));}}
for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=m.villageArrival(dx,dy);assert(a.x>=16&&a.x<=704&&a.y>=100&&a.y<=937);}
console.log('Village migration, farm sites and four arrivals passed');
