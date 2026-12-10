const assert = require('node:assert/strict');
const {readFileSync,readdirSync} = require('node:fs');
const {join} = require('node:path');
const root = 'public/assets/blackroot/beyond';
const manifest = JSON.parse(readFileSync(join(root,'manifest.json')));
const dimensions = file => {
 const buffer = readFileSync(join(root,file));
 assert.equal(buffer.subarray(1,4).toString(),'PNG');
 assert.equal(buffer[25],6,'expected an RGBA pixel-art PNG');
 return [buffer.readUInt32BE(16),buffer.readUInt32BE(20)];
};
assert.equal(manifest.length,16);
assert.equal(new Set(manifest.map(item=>item.name)).size,manifest.length);
for(const item of manifest){
 assert.equal(item.path,'creatures/'+item.name+'.png');
 assert.deepEqual(dimensions(item.path),[item.frameWidth,item.frameHeight]);
 assert.deepEqual(dimensions(item.path.replace(/\.png$/,'-motion.png')),[item.frames*item.frameWidth,item.rows.length*item.frameHeight]);
 assert.ok(item.origin.every(axis=>axis>=0&&axis<=1));
}
assert.equal(readdirSync(join(root,'creatures')).length,32);
function verifyWave(file){
 const buffer=readFileSync(join(root,file));
 assert.equal(buffer.subarray(0,4).toString(),'RIFF');
 assert.equal(buffer.subarray(8,12).toString(),'WAVE');
 assert.equal(buffer.readUInt16LE(20),1);
 assert.equal(buffer.readUInt16LE(22),1);
 assert.equal(buffer.readUInt32LE(24),22050);
 assert.equal(buffer.readUInt16LE(34),16);
 assert.equal(buffer.readUInt32LE(40),buffer.length-44);
}
const audio = readdirSync(join(root,'audio'));
assert.equal(audio.length,16);
for(const file of audio)verifyWave('audio/'+file);
const loader=readFileSync('src/orcvillage/assets/BeyondAudio.ts','utf8');
for(const file of audio)assert.ok(loader.includes(file.replace(/^(?:ambience-)?(.*)\.wav$/,'$1')),file+' has no audio catalog entry');
const advanced = JSON.parse(readFileSync(join(root,'advanced/manifest.json')));
assert.equal(advanced.animations.length,21);
assert.equal(advanced.audio.length,8);
const advancedPath = path=>{
 assert.ok(path.startsWith(root+'/advanced/'));
 return path.slice(root.length+1);
};
const advancedFiles = new Set();
for(const item of advanced.animations){
 const file=advancedPath(item.file);
 advancedFiles.add(file);
 assert.deepEqual(dimensions(file),[item.frames*item.frameWidth,item.frameHeight]);
}
for(const entry of advanced.audio){
 const file=advancedPath(entry);
 advancedFiles.add(file);
 verifyWave(file);
}
assert.equal(advancedFiles.size,29);
assert.deepEqual(dimensions('advanced/reviewed/goblin-archer.png'),[192,64]);
assert.deepEqual(dimensions('advanced/reviewed/forest-wolf-combat.png'),[256,64]);

const buildings=JSON.parse(readFileSync(join(root,'buildings/manifest.json')));
assert.equal(buildings.length,40);
for(const {id,path,width,height} of buildings){
 assert.equal(path,`${root}/buildings/${id}.png`);
 assert.deepEqual(dimensions('buildings/'+id+'.png'),[width,height]);
}
for(const [name,width,roof,wall] of [['town-hall',147,48,41],['quarry-office',107,38,37],['farmstead',139,33,28]]){
 assert.deepEqual(dimensions(`buildings/reviewed/${name}-roof.png`),[width,roof]);
 assert.deepEqual(dimensions(`buildings/reviewed/${name}-wall.png`),[width,wall]);
}
assert.deepEqual(dimensions('buildings/reviewed/barrel-pair.png'),[42,45]);

const finalAudio=JSON.parse(readFileSync(join(root,'audio7/manifest.json')));
assert.equal(finalAudio.length,42);
for(const {id,path,kind,loop,duration} of finalAudio){
 assert.equal(path,`${root}/audio7/${id}.ogg`);
 assert.equal(readFileSync(path).toString('ascii',0,4),'OggS');
 assert.equal(loop,kind!=='sfx');
 assert.ok(duration>0);
}
const fallbackNames=readdirSync(join(root,'audio7/aac')).sort();
assert.equal(fallbackNames.length,19);
for(const name of fallbackNames){
 assert.ok(finalAudio.some(entry=>entry.id+'.m4a'===name));
 assert.equal(readFileSync(join(root,'audio7/aac',name)).toString('ascii',4,8),'ftyp');
}
const load=require('./load-orc-typescript.cjs');
const {musicFor,ambienceFor}=load('src/orcvillage/systems/AudioProfile.ts');
assert.deepEqual([4,9,3,5,6,7,10].map(region=>musicFor(region,false,false)),['village','village','meadows','copper-creek','forgotten-ruins','briarwood','exploration']);
assert.equal(musicFor(5,true,false),'combat');
assert.equal(musicFor(5,true,true),'boss');
assert.equal(musicFor(5,false,true),'boss');
assert.equal(ambienceFor(4,false,false),'village-day');
assert.equal(ambienceFor(4,true,false),'village-night');
assert.equal(ambienceFor(7,true,false),'forest-night');
assert.equal(ambienceFor(4,true,true),'forge-room');
console.log('Beyond artwork dimensions, audio formats, and regional audio profiles verified');
