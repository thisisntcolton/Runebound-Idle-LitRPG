const ts=require('typescript'),fs=require('fs'),assert=require('node:assert/strict');
const m={exports:{}};
new Function('exports',ts.transpileModule(fs.readFileSync('src/orcvillage/systems/Progression.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m.exports);
const {gear,freshProgression,restoreProgression,equip,armor,weapon}=m.exports;
const p=freshProgression(); p.owned=gear.map(g=>g.id); const owned=[...p.owned];
for(const [slot,id] of Object.entries({head:'hood',chest:'chest',hands:'gloves',legs:'legs',feet:'boots',waist:'belt',weapon:'sword',offhand:'shield'})){
 equip(p,id);assert.equal(p.equipped[slot],id);equip(p,id);assert.equal(p.equipped[slot],undefined);equip(p,id);assert.equal(p.equipped[slot],id);
}
assert.equal(armor(p),18);assert.equal(weapon(p).damage,12);
equip(p,'battleaxe');assert.equal(p.equipped.weapon,'battleaxe');assert.equal(p.equipped.offhand,undefined);assert.equal(weapon(p).damage,24);
equip(p,'shield');assert.equal(p.equipped.weapon,undefined);assert.equal(p.equipped.offhand,'shield');
const before=JSON.stringify(p);equip(p,'not-a-real-item');assert.equal(JSON.stringify(p),before);
p.owned=p.owned.filter(id=>id!=='club');const without=JSON.stringify(p);equip(p,'club');assert.equal(JSON.stringify(p),without);
p.owned=owned;p.xp.Woodcutting=1000;p.era=2;const loaded=restoreProgression(JSON.parse(JSON.stringify(p)));assert.deepEqual(loaded.equipped,p.equipped);assert.deepEqual(loaded.owned,owned);assert.equal(loaded.xp.Woodcutting,1000);assert.equal(loaded.era,2);
console.log('Character equipment, conflicts, ownership and persistence assertions passed');
