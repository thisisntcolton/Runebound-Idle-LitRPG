import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
const sharp=createRequire(import.meta.url)('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),at=p=>path.join(root,p),M=JSON.parse(fs.readFileSync(at('manifest.json')));
const h=b=>createHash('sha256').update(b).digest('hex');
const raw=async p=>sharp(at(p)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
const info=async o=>{let b=fs.readFileSync(at(o.file)),m=await sharp(b).metadata();assert.equal(b.length,o.bytes,o.file);assert.equal(h(b),o.sha256,o.file);assert.deepEqual([m.width,m.height],o.dimensions,o.file)};
function fbuf(r,N,col,row){let b=Buffer.alloc(N*N*4);for(let y=0;y<N;y++){let i=((row*N+y)*r.info.width+col*N)*4;r.data.copy(b,y*N*4,i,i+N*4)}return b}
function count(b,N){let n=0,e=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(b[(y*N+x)*4+3]){n++;if(!x||!y||x===N-1||y===N-1)e++}return {n,e}}
let distinct=0,unused=0,portraitCount=0,rows={};
for(const [id,e] of Object.entries(M.actors)){
 await info(e);let r=await raw(e.file),N=e.cell[0],used=new Set(),hashes=new Set();assert.deepEqual([r.info.width,r.info.height],e.size);assert.deepEqual(e.pivot,[N/2,Math.round(N*116/128)]);
 for(const [cn,c] of Object.entries(e.clips)){
  assert(c.durations.length>0&&c.durations.every(x=>x>0));if(cn==='attack')assert.equal(c.contact,3);
  for(let i=0;i<c.durations.length;i++){
   let b=fbuf(r,N,i,c.row),q=count(b,N),s=h(b);assert(q.n>0,id+' blank '+cn+i);assert.equal(q.e,0,id+' clipped '+cn+i);assert(!hashes.has(s),id+' duplicate '+cn+i);hashes.add(s);used.add(c.row*8+i);distinct++;
  }
 }
 assert.equal(hashes.size,25,id);
 for(let y=0;y<4;y++)for(let x=0;x<8;x++)if(!used.has(y*8+x)){assert.equal(count(fbuf(r,N,x,y),N).n,0);unused++}
 rows[id]={cell:N,distinct:hashes.size,actualIdleHeight:e.actualIdleHeight};
 if(e.portrait.kind==='new-derived-idle-pose'){await info(e.portrait);const q=await raw(e.portrait.file);assert.deepEqual([q.info.width,q.info.height],[256,256]);const c=count(q.data,256);assert(c.n>0&&!c.e);portraitCount++}
}
for(const x of M.specialPortraits){await info(x);let r=await raw(x.file);assert.deepEqual([r.info.width,r.info.height],[256,256]);let c=count(r.data,256);assert(c.n>0&&!c.e);portraitCount++}
for(const s of Object.values(M.stages)){await info(s);assert.deepEqual(s.dimensions,[1536,512])}
for(const x of [...M.sources,...M.previews])await info(x);
const reg=JSON.parse(fs.readFileSync(at('registry-candidate.json'))),map=JSON.parse(fs.readFileSync(at('special-portrait-map.json')));assert.equal(Object.keys(reg.battleActors).length,Object.keys(M.actors).length);assert.equal(Object.keys(reg.battleStages).length,Object.keys(M.stages).length);assert.equal(Object.keys(reg.monsterArt).length,M.counts.newIdPortraits);assert.equal(map.selectors.length,23);assert.equal(new Set(map.selectors.map(s=>s.context+'|'+s.name)).size,23);
let engine='not run',registry='not run';
if(process.argv[2]){
 const {checkBattleArt}=await import(pathToFileURL(path.resolve(process.argv[2])).href);
 for(const [id,e] of Object.entries(reg.battleActors))assert.deepEqual(checkBattleArt(id,e),[],id);
 engine=Object.keys(M.actors).length+' entries passed exact current checkBattleArt';
}
if(process.argv[3]){
 const {ZONES}=await import(pathToFileURL(path.resolve(process.argv[3])).href);let ids=ZONES.flatMap(z=>z.monsters.map(m=>m.id)),expected=ids.filter(id=>!['slime','boar','wolf'].includes(id));
 assert.equal(ids.length,18);const included=Object.keys(M.actors).filter(id=>id!=='the_vigil');assert.deepEqual([...included,...M.pending.actors.filter(id=>id!=='the_vigil')].sort(),expected.sort());registry=included.length+' of 15 remaining zone IDs exported; 3 prior in RB-ART-002; '+(15-included.length)+' pending';
}
if(process.argv[4]){const {COLOSSUS}=await import(pathToFileURL(path.resolve(process.argv[4])).href);assert.equal(COLOSSUS.id,'the_vigil');registry+='; world-boss ID verified';}
assert.equal(distinct,Object.keys(M.actors).length*25);assert.equal(unused,Object.keys(M.actors).length*7);assert.equal(portraitCount,M.counts.newIdPortraits+23);if(M.status==='exported-for-owner-review'){assert.equal(distinct,400);assert.equal(unused,112);assert.equal(portraitCount,35);assert.equal(Object.keys(M.stages).length,7)}
console.log(JSON.stringify({distinctActorPoses:distinct,unusedTransparentCells:unused,portraitExports:portraitCount,stageCount:Object.keys(M.stages).length,zoneRegistry:registry,currentArtValidator:engine,actors:rows,sourceMasters:M.sources.length,previewFiles:M.previews.length,runtimeBytes:[...Object.values(M.actors),...Object.values(M.actors).filter(a=>a.portrait.kind==='new-derived-idle-pose').map(a=>a.portrait),...Object.values(M.stages),...M.specialPortraits].reduce((s,a)=>s+a.bytes,0)},null,2));
