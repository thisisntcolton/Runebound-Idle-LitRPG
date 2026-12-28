import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {execFileSync as run} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),at=f=>path.join(root,f),read=f=>JSON.parse(fs.readFileSync(at(f),'utf8')),sha=b=>createHash('sha256').update(b).digest('hex');
const m=read('manifest.json'),contract=read('design/interaction-contract.json');let hashes=0,pixels=0,cells=0,gifs=0;
const dims=p=>run('magick',['identify','-format','%w %h\n',p]).toString().trim().split('\n');
for(let a of [...m.sourceMasters,...m.atlases,...m.previews,...m.design]){const b=fs.readFileSync(at(a.file));assert.equal(b.length,a.bytes,a.file);assert.equal(sha(b),a.sha256,a.file);if(a.dimensions)assert.deepEqual(dims(at(a.file))[0].split(' ').map(Number),a.dimensions);if(a.file.endsWith('.gif')){assert.equal(dims(at(a.file)).length,4,a.file);gifs++}hashes++}
let atlas=new Map();for(let a of m.atlases){let [w,h]=a.dimensions,b=run('magick',[at(a.file),'-alpha','on','-depth','8','rgba:-'],{maxBuffer:80e6});assert.equal(b.length,w*h*4);for(let i=3;i<b.length;i+=4){assert([0,255].includes(b[i]),a.file+' nonbinary alpha');pixels++}atlas.set(a.file,{w,h,b,used:new Set()})}
const ids=new Set(),sourceCuts=[];function frame(rec,atlasFile,id){let a=atlas.get(atlasFile),[x,y,w,h]=rec.rect;assert(a&&[x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=a.w&&y+h<=a.h,id+' bounds');assert(rec.pivot[0]>=0&&rec.pivot[0]<w&&rec.pivot[1]>=0&&rec.pivot[1]<h,id+' pivot');
 let b=Buffer.alloc(w*h*4),solid=0,empty=0,border=0;for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){let i=(y+yy)*a.w+x+xx;assert(!a.used.has(i),id+' overlap');a.used.add(i);a.b.copy(b,(yy*w+xx)*4,i*4,i*4+4);if(a.b[i*4+3]){solid++;if(xx===0||yy===0||xx===w-1||yy===h-1)border++}else empty++}
 assert(solid>0&&empty>0,id+' no transparent object');assert.equal(border,0,id+' cut at cell edge');if(rec.sourceCoreAtCut)sourceCuts.push({id,frame:rec.index,corePixels:rec.sourceCoreAtCut});cells++;return sha(b)}
for(let o of [...m.objects,...m.clips]){assert(!ids.has(o.id));ids.add(o.id);assert.equal(o.frames.length,4);assert.equal(new Set(o.frames.map(f=>f.scale)).size,1,o.id+' scale');assert(o.frames.every(f=>JSON.stringify(f.pivot)===JSON.stringify(o.pivot)),o.id+' pivot');if(o.kind!=='effect')assert.deepEqual(o.frames.map(f=>f.state),contract.stateMapping[o.kind].states);assert.equal(new Set(o.frames.map(f=>frame(f,o.atlas,o.id))).size,4,o.id+' duplicate')}
for(let o of m.pickups){assert(!ids.has(o.id));ids.add(o.id);frame(o,o.atlas,o.id)}
for(let a of atlas.values())assert.equal(a.used.size,a.w*a.h,'unregistered atlas pixels');
assert.equal(cells,128);assert.equal(m.objects.length,28);assert.equal(m.clips.length,2);assert.equal(m.pickups.length,8);assert.equal(m.atlases.length,8);assert.equal(gifs,8);
const result={status:'PASS',verifiedFiles:hashes,atlasCount:m.atlases.length,validatedCells:cells,binaryAlphaPixels:pixels,objectFamilies:m.objects.length,objectStateFrames:112,effectClips:2,effectFrames:8,pickups:8,uniqueStateFramesPerFamily:4,consistentPerFamilyScaleAndPivot:true,gifPreviews:gifs,sourceGridCutsWithOpaqueCores:sourceCuts,engineIntegration:false,limitations:['No runtime map, collision, actual timing, loot, persistence, input, accessibility or mobile test.','Visual four-state sequences, not high-frame-count continuous motion.','One front-facing gate view; east dart cue only; the full projectile and hazard area require engine art/implementation.']};
fs.writeFileSync(at('validation.json'),JSON.stringify(result,null,2)+'\n');console.log(result)
