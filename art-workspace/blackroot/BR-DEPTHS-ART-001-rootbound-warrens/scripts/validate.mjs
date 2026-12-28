import fs from 'node:fs';
import path from 'node:path';
import {execFileSync as exec} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), at=f=>path.join(root,f), read=f=>JSON.parse(fs.readFileSync(at(f),'utf8'));
const m=read('manifest.json'), sha=b=>createHash('sha256').update(b).digest('hex'), dims=p=>exec('magick',['identify','-format','%w %h\n',p]).toString().trim().split('\n')[0].split(' ').map(Number);
let files=0,rects=0,seams=0,binaryPixels=0,transparentCells=0,opaqueCells=0;
for(let rec of [...m.sourceMasters,...m.atlas,...m.previews,...m.design]){
 const b=fs.readFileSync(at(rec.file));assert.equal(sha(b),rec.sha256,rec.file+' SHA256');assert.equal(b.length,rec.bytes);if(rec.dimensions)assert.deepEqual(dims(at(rec.file)),rec.dimensions,rec.file+' dimensions');files++;
}
const atlases=new Map(m.atlas.map(a=>{let [w,h]=a.dimensions,b=exec('magick',[at(a.file),'-alpha','on','-depth','8','rgba:-'],{maxBuffer:80e6});assert.equal(b.length,w*h*4);for(let i=3;i<b.length;i+=4){assert([0,255].includes(b[i]),a.file+' nonbinary alpha');binaryPixels++}return[a.file,{w,h,b,used:new Set()}]}));
function extract(rec,kind,mask){
 const a=atlases.get(rec.atlas);assert(a,rec.atlas);const [x,y,w,h]=rec.rect;
 assert(Number.isInteger(x)&&Number.isInteger(y)&&w>0&&h>0&&x>=0&&y>=0&&x+w<=a.w&&y+h<=a.h);
 const q=Buffer.alloc(w*h*4);let solid=0,empty=0,border=0;
 for(let yy=0;yy<h;yy++)for(let xx=0;xx<w;xx++){let index=(y+yy)*a.w+x+xx;assert(!a.used.has(index),rec.atlas+' overlapped cell');a.used.add(index);a.b.copy(q,(yy*w+xx)*4,index*4,index*4+4);if(a.b[index*4+3]===255){solid++;if(xx===0||yy===0||xx===w-1||yy===h-1)border++}else empty++;}
 if(kind==='opaque'){assert.equal(empty,0,rec.id);opaqueCells++;}
 else if(kind==='overlay'&&mask===0){assert.equal(solid,0,rec.id);}
 else {assert(solid>0&&empty>0,rec.id+' expected cutout');if(kind==='sprite'||kind==='fx')assert.equal(border,0,(rec.id||rec.index)+' opaque cell boundary');transparentCells++;}
 if(rec.pivot){assert(rec.pivot[0]>=0&&rec.pivot[0]<w&&rec.pivot[1]>=0&&rec.pivot[1]<h,'pivot out of bounds')}
 rects++;return q;
}
let mats=new Map();for(let t of m.tiles){let overlay=t.atlas.includes('shoreline');let b=extract(t,overlay?'overlay':'opaque',t.edgeMask);if(t.material){let a=mats.get(t.material)||[];a.push(b);mats.set(t.material,a)}}
assert.equal(mats.size,12);
for(const [name,variants] of mats){assert.equal(variants.length,4);for(const a of variants)for(const b of variants){for(let i=0;i<32;i++)assert(a.subarray((i*32+31)*4,(i*32+32)*4).equals(b.subarray(i*32*4,i*32*4+4)),name+' horizontal edge');seams++;assert(a.subarray(31*32*4,32*32*4).equals(b.subarray(0,32*4)),name+' vertical edge');seams++;}}
for(const s of m.sprites)extract(s,'sprite');
for(const c of m.clips){assert.equal(c.frames.length,4);const unique=new Set();for(let f of c.frames){assert(Number.isFinite(f.durationMs)&&f.durationMs>0);unique.add(sha(extract({...f,atlas:c.atlas,id:c.id},'fx')))}assert.equal(unique.size,4,c.id+' duplicate frames')}
let gifFrames=exec('magick',['identify','-format','%w %h\n',at('previews/ambient-motion.gif')]).toString().trim().split('\n');assert.equal(gifFrames.length,4);
let map=read('design/layer-01-layout.json'),[w,h]=map.sizeTiles,grid=map.grid,open=(x,y)=>x>=0&&x<w&&y>=0&&y<h&&grid[y][x]!=='.'&&map.floorLegend[grid[y][x]]!=='shallow_water';assert.equal(grid.length,h);for(let row of grid){assert.equal(row.length,w);for(let k of row)assert(k in map.floorLegend)}
let seen=new Set(),queue=[map.entranceTile];while(queue.length){let [x,y]=queue.shift(),key=x+','+y;if(!open(x,y)||seen.has(key))continue;seen.add(key);queue.push([x+1,y],[x-1,y],[x,y+1],[x,y-1])}
let land=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(open(x,y))land++;
assert.equal(seen.size,land);assert(seen.has(map.descendTile.join(',')));
for(let e of map.placements){assert(m.sprites.some(s=>s.id===e.id));assert(e.anchorTile[0]>=0&&e.anchorTile[0]<w&&e.anchorTile[1]>=0&&e.anchorTile[1]<h)}
const chapter=read('design/layers-01-10.json');assert.equal(chapter.layers.length,10);assert.deepEqual(chapter.layers.filter(s=>s.checkpointCandidate).map(s=>s.layer),[5,10]);for(let s of chapter.layers){assert(mats.has(s.material)&&mats.has(s.accent));assert(m.sprites.some(a=>a.name===s.landmark)&&m.sprites.some(a=>a.name===s.prop))}
const result={status:'PASS',filesWithMatchingDigests:files,atlasRectangles:rects,binaryAlphaPixels:binaryPixels,opaqueCells,nonemptyTransparentCells:transparentCells,terrainSeamPairs:seams,animationClips:m.clips.length,gifFrames:gifFrames.length,connectedLayoutTiles:seen.size,walkableLayoutTiles:land,descendReachable:true,chapterPaletteCount:chapter.layers.length,checkpointCandidateLayers:[5,10],sourceGridCutsWithOpaquePixels:m.sprites.filter(s=>s.sourceCoreAtCut>0).map(s=>({id:s.id,pixels:s.sourceCoreAtCut})),limitations:['Tile connectivity only; actor radius, colliders, occlusion, lighting, controls and gameplay not tested.','Binary alpha export and cell bounds verified; source crops may need minor artist refinements.','No in-game build or device test, no NPC or combat content included.']};
fs.writeFileSync(at('validation.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
