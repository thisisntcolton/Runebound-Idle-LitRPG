const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict'),m={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/systems/VillageLayout.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m);
const plots=m.villageProductionPlots;const expected=['yard','mill','quarry','smith','stockpile','farm','hall','tower','barracks','fortress'];
assert.deepEqual(Object.keys(plots).sort(),expected.sort());
assert.equal(new Set(Object.values(plots).map(p=>`${p.x},${p.y}`)).size,expected.length);
for(const p of Object.values(plots))assert(p.x>=16&&p.x<=344&&p.y>=100&&p.y<=492);
console.log('Stable village production plots passed');
