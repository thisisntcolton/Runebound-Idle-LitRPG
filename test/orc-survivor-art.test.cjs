const assert=require('node:assert/strict');
const {readFileSync,readdirSync}=require('node:fs');
const {join}=require('node:path');
const load=require('./load-orc-typescript.cjs');
const root='public/assets/blackroot/beyond/survivors';
const {assets,props}=JSON.parse(readFileSync(join(root,'manifest.json')));
const expected=['manifest.json'];
function dimensions(file,rgba=true){
 const image=readFileSync(join(root,file));
 expected.push(file);
 assert.equal(image.toString('ascii',1,4),'PNG');
 if(rgba)assert.equal(image[25],6);
 return [image.readUInt32BE(16),image.readUInt32BE(20)];
}
assert.equal(assets.length,10);
assert.equal(props.length,9);
for(const art of assets){
 assert.equal(art.sprite,art.role+'.png');
 assert.equal(art.sheet,art.role+'-motion.png');
 assert.equal(art.portrait,art.role+'-portrait.png');
 assert.deepEqual(dimensions(art.sprite),[64,80]);
 assert.deepEqual(dimensions(art.sheet),[256,320]);
 assert.deepEqual(dimensions(art.portrait,false),[80,88]);
 assert.deepEqual(art.origin,[.5,77/80]);
 assert.deepEqual(Object.values(art.animations).flat(),Array.from({length:16},(_,index)=>index));
}
for(const prop of props)assert.deepEqual(dimensions('prop-'+prop+'.png'),[112,112]);
assert.deepEqual(readdirSync(root).sort(),expected.sort());
const {survivorArtRoles}=load('src/orcvillage/data-survivor-art.ts');
const {frontierSurvivors}=load('src/orcvillage/data-frontier.ts');
for(const [id,role] of Object.entries(survivorArtRoles)){
 assert.ok(frontierSurvivors.some(person=>person.id===Number(id)));
 assert.ok(assets.some(art=>art.role===role));
}
assert.equal(new Set(Object.values(survivorArtRoles)).size,Object.keys(survivorArtRoles).length);
assert.equal(frontierSurvivors.find(person=>person.id===12003).name,'Brok Flintthumb');
assert.equal(survivorArtRoles[12003],'miner');
console.log('39 survivor PNGs, animation frames, foot anchors, props and stable role assignments verified');
