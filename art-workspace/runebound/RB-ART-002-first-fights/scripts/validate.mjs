import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const sharp=createRequire(import.meta.url)('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),at=p=>path.join(root,p), M=JSON.parse(fs.readFileSync(at('manifest.json')));
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=async p=>await sharp(at(p)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
let actorFrames=0,effectFrames=0,unusedSlots=0,layerFrames=0,pixelMatch=0;const results={};
function fbuf(raw,col,row,N=128){
 const b=Buffer.alloc(N*N*4),w=raw.info.width;for(let y=0;y<N;y++){const i=((row*N+y)*w+col*N)*4;raw.data.copy(b,y*N*4,i,i+N*4)}return b;
}
function nonblank(b){let n=0;for(let i=3;i<b.length;i+=4)if(b[i])n++;return n}
function bound(b,N=128){let l=N,t=N,r=-1,d=-1,e=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(b[(y*N+x)*4+3]){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);d=Math.max(d,y);if(x===0||y===0||x===N-1||y===N-1)e++}return {box:[l,t,r-l+1,d-t+1],edge:e}}
async function verifyInfo(o){let p=at(o.file),b=fs.readFileSync(p);assert.equal(b.length,o.bytes,p);assert.equal(hash(b),o.sha256,p);const meta=await sharp(p).metadata();assert.equal(meta.width,o.dimensions[0],p);assert.equal(meta.height,o.dimensions[1],p)}
for(const o of [...Object.values(M.actors),M.hero,...Object.values(M.hero.layers),...Object.values(M.stages),...Object.values(M.effects),...Object.values(M.weapons),...M.previews,...M.sourceFiles])await verifyInfo(o);
for(const [id,o] of [...Object.entries(M.actors),['hero',M.hero]]){
 let raw=await read(o.file);assert.deepEqual([raw.info.width,raw.info.height],o.size);
 const used=new Set(),hashes=new Set(),bounds=[];
 for(const [clip,c] of Object.entries(o.clips)){
  assert(c.durations.length>0&&c.durations.every(v=>v>0));if(clip==='attack')assert.equal(c.contact,3);
  for(let i=0;i<c.durations.length;i++){const b=fbuf(raw,i,c.row);assert(nonblank(b)>0,id+' blank '+clip+i);assert.equal(bound(b).edge,0,id+' clipped '+clip+i);const h=hash(b);assert(!hashes.has(h),id+' repeated pose '+clip+i);hashes.add(h);used.add(c.row*8+i);bounds.push(bound(b).box);actorFrames++;}
 }
 for(let row=0;row<o.size[1]/128;row++)for(let col=0;col<8;col++)if(!used.has(row*8+col)){assert.equal(nonblank(fbuf(raw,col,row)),0);unusedSlots++}
 results[id]={distinct:hashes.size,boxRange:bounds.reduce((a,b)=>[Math.min(a[0],b[2]),Math.max(a[1],b[2]),Math.min(a[2],b[3]),Math.max(a[3],b[3])],[128,0,128,0])};
}
for(const [name,o] of Object.entries(M.effects)){
 const raw=await read(o.file),hashes=new Set();assert.deepEqual([raw.info.width,raw.info.height],o.size);
 for(let i=0;i<6;i++){let b=fbuf(raw,i,0);assert(nonblank(b)>0,name);assert.equal(bound(b).edge,0,name);assert(!hashes.has(hash(b)),name);hashes.add(hash(b));effectFrames++}
}
const flat=await read(M.hero.file),L={};for(const [n,o] of Object.entries(M.hero.layers)){const r=await read(o.file);assert.deepEqual([r.info.width,r.info.height],M.hero.size);L[n]=r}
for(const f of M.hero.frames){const b=fbuf(flat,f.col,f.row), layers=['body','outfit','hair','weapon-hand'].map(n=>fbuf(L[n],f.col,f.row));for(let i=0;i<b.length;i+=4){let count=0;for(const g of layers)if(g[i+3]){count++;assert(g.subarray(i,i+4).equals(b.subarray(i,i+4)))}assert.equal(count,b[i+3]?1:0);if(b[i+3])pixelMatch++}
 for(const [name,r] of Object.entries(L)){
   const buf=fbuf(r,f.col,f.row);assert(nonblank(buf)>0,name+' blank '+f.clip+f.col);assert.equal(bound(buf).edge,0);
   layerFrames++;
 }
 const [x,y]=f.grip;assert(x>=0&&x<128&&y>=0&&y<128);assert(Number.isFinite(f.angle));const hand=fbuf(L['weapon-hand'],f.col,f.row);assert(hand[(y*128+x)*4+3]>0,'grip not over hand '+f.clip+f.col);
}
assert.equal(actorFrames,117);assert.equal(effectFrames,54);assert.equal(layerFrames,252);
for(const st of Object.values(M.stages))assert.deepEqual(st.dimensions,[1536,512]);
const registry=JSON.parse(fs.readFileSync(at('registry-candidate.json'))),engine=process.argv[2];let registryResult='not run; pass exact local battle-art.js/mjs path';
if(engine){
 const {checkBattleArt}=await import(pathToFileURL(path.resolve(engine)).href);
 for(const [id,o] of [...Object.entries(registry.battleActors),...Object.entries(registry.battleHeroPreviewOnly)])assert.deepEqual(checkBattleArt(id,o),[],id);
 registryResult='4 entries passed exact current checkBattleArt';
}
function pathToFileURL(p){return new URL('file://'+p)}
console.log(JSON.stringify({actorFrames,effectFrames,unusedSlots,layerFrames,heroCompositeNontransparentPixelsMatched:pixelMatch,registryResult,actors:results,stages:Object.keys(M.stages).length,sourceFiles:M.sourceFiles.length,previewFiles:M.previews.length,runtimeBytes:[...Object.values(M.actors),M.hero,...Object.values(M.hero.layers),...Object.values(M.stages),...Object.values(M.effects),...Object.values(M.weapons)].reduce((s,x)=>s+x.bytes,0)},null,2));
