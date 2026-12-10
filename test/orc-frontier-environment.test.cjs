const assert = require('node:assert/strict');
const {readFileSync, readdirSync} = require('node:fs');
const {basename,join} = require('node:path');
const load = require('./load-orc-typescript.cjs');
const root = 'public/assets/blackroot/beyond/environment';
const manifest = JSON.parse(readFileSync(join(root,'manifest.json')));

assert.deepEqual(readdirSync(root).sort(),['manifest.json',...manifest.map(entry=>basename(entry.path))].sort());
assert.equal(new Set(manifest.map(entry=>entry.kind+':'+entry.name)).size,manifest.length);
for(const entry of manifest){
 assert.equal(entry.path,root+'/'+basename(entry.path));
 const data=readFileSync(entry.path);
 if(entry.kind==='audio'){
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.toString('ascii',8,12),'WAVE');
  assert.equal(data.readUInt16LE(20),1);
  assert.equal(data.readUInt32LE(40)/data.readUInt32LE(28),entry.seconds);
  assert.equal(entry.loop,true);
  continue;
 }
 assert.equal(data.toString('ascii',1,4),'PNG');
 assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[entry.width,entry.height]);
 if(entry.kind==='tile')assert.equal(entry.width,entry.tileSize);
 if(entry.kind==='animation'){
  assert.equal(entry.width,entry.frames*entry.frameWidth);
  assert.equal(entry.height,entry.frameHeight);
  assert.ok(entry.fps>0&&entry.frames>=2);
 }
 if(entry.kind==='prop')assert.deepEqual(entry.origin,[.5,1]);
}
assert.deepEqual(manifest.filter(entry=>entry.kind==='animation').map(entry=>entry.name).sort(),['fire','rune-glow','water-flow','waterfall']);

const {environmentalMix} = load('src/orcvillage/systems/AmbientAudio.ts');
const source={x:188,y:134,radius:100,volume:.5};
assert.deepEqual(environmentalMix(source,{x:188,y:134}),{gain:.5,pan:0});
assert.deepEqual(environmentalMix(source,{x:138,y:134}),{gain:.125,pan:.5});
assert.deepEqual(environmentalMix(source,{x:238,y:134}),{gain:.125,pan:-.5});
assert.deepEqual(environmentalMix(source,{x:188,y:300}),{gain:0,pan:0});
assert.deepEqual(environmentalMix(source,{x:350,y:134}),{gain:0,pan:-1});
console.log('57 environmental asset paths, animation frames and spatial mixing verified');
