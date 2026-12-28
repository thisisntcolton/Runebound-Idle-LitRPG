import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {scan} from './scan.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const at=p=>path.join(root,p), ensure=p=>fs.mkdirSync(at(p),{recursive:true});
for(const d of ['runtime/battle','runtime/battle/hero','runtime/battle/effects','preview'])ensure(d);
const info=async p=>{const f=at(p),m=await sharp(f).metadata(),b=fs.readFileSync(f);return {file:p,dimensions:[m.width,m.height],bytes:b.length,sha256:createHash('sha256').update(b).digest('hex')}};
const src=n=>at('source/'+n+'.png');
const read=async(n,cols,rows,overrides={})=>({name:n,file:src(n),...(await scan(src(n),cols,rows,overrides))});
const cell=128, pivot=[64,116];
const baseClips={idle:{row:0,durations:Array(6).fill(120),loop:true},attack:{row:1,durations:[90,100,110,70,80,90,100,110],contact:3},hurt:{row:2,durations:[60,80,90,100]},defeat:{row:3,durations:[80,90,100,120,140,160,400]}};
const heroClips={...baseClips,guard:{row:4,durations:[70,90,120,120]},victory:{row:5,durations:Array(6).fill(120)},cast:{row:6,durations:Array(7).fill(90),contact:3}};
const median=a=>{a=[...a].sort((x,y)=>x-y);return a[Math.floor(a.length/2)]};
function transparent(n=cell){return Buffer.alloc(n*n*4)}
async function png(data,w,h,p){await sharp(data,{raw:{width:w,height:h,channels:4}}).png({compressionLevel:9,adaptiveFiltering:true}).toFile(at(p))}
async function frame(s,i,scale,{mode='ground',dx=0,dy=0,n=cell}={}){
 const q=s.cells[i];if(!q?.box)throw Error('empty '+s.name+' '+i);
 if(q.edge>0)throw Error('source frame touches split '+s.name+' '+i+' '+q.edge);
 const [x,y,w,h]=q.box;const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
 const buf=await sharp(s.file).extract({left:x,top:y,width:w,height:h}).resize(W,H,{fit:'fill',kernel:'lanczos3'}).ensureAlpha().raw().toBuffer();
 const ax=mode==='center'?n/2:pivot[0],ay=mode==='center'?n/2:pivot[1];
 const left=Math.round(ax-W/2+dx), top=Math.round(ay-(mode==='center'?H/2:H)+dy);
 if(left<2||top<1||left+W>n-2||top+H>n-1)throw Error('frame overflow '+s.name+' '+i+' '+[left,top,W,H]);
 const canvas=transparent(n);
 for(let j=0;j<H;j++)for(let k=0;k<W;k++){let j0=(j*W+k)*4,j1=((j+top)*n+k+left)*4;buf.copy(canvas,j1,j0,j0+4)}
 return {data:canvas,source:s.name,sourceCell:i,sourceBox:q.box,rect:[left,top,W,H],scale,offset:[dx,dy]};
}
function grid(frames,rows,cols=8,n=cell){
 const w=cols*n,h=rows*n,buf=Buffer.alloc(w*h*4);
 for(const frame of frames){let {row,col,data}=frame;for(let y=0;y<n;y++){const from=y*n*4, to=((row*n+y)*w+col*n)*4;data.copy(buf,to,from,from+n*4)}}
 return {data:buf,w,h};
}
async function saveGrid(frames,rows,cols,out){const g=grid(frames,rows,cols);await png(g.data,g.w,g.h,out);return g}
function safeScale(scans,sourceIndices,target,standing,dx=0){const all=scans.flatMap(s=>sourceIndices[s.name].map(i=>s.cells[i].box));const maxW=Math.max(...all.map(x=>x[2])),maxH=Math.max(...all.map(x=>x[3]));return Math.min(target/median(standing), (122-2*dx)/maxW,114/maxH)}
const entries={packId:'RB-ART-002',version:'1.0.0',status:'exported-for-review',actors:{},hero:{},stages:{},effects:{},sourceFiles:[],notes:[]};
async function effects(){
 const names=['slash','ability-slash','critical','ward','heal','burn','fire-bolt','miss','loot'];
 const s1=await read('effects',6,7),s2=await read('effects-extra',6,2);
 for(let i=0;i<names.length;i++){
  let s=i<7?s1:s2,r=i<7?i:i-7,indices=Array.from({length:6},(_,j)=>r*6+j);
  let max=Math.max(...indices.flatMap(k=>s.cells[k].box.slice(2))),sc=112/max;
  let frames=[];for(let j=0;j<6;j++)frames.push({...await frame(s,indices[j],sc,{mode:'center'}),row:0,col:j});
  const out='runtime/battle/effects/'+names[i]+'.png';await saveGrid(frames,1,6,out);
  entries.effects[names[i]]={sheet:'battle/effects/'+names[i]+'.png',cell:[128,128],size:[768,128],pivot:[64,64],durations:Array(6).fill(50),loop:false,source:s.name,sourceCells:indices,...await info(out)};
 }
}
async function scenes(){
 for(const name of ['meadow','forest']){
  const input=src(name),out='runtime/battle/'+name+'.png';
  await sharp(input).resize(1536,512,{fit:'cover',position:'centre',kernel:'lanczos3'}).png({palette:true,quality:95,colors:256,dither:.3,compressionLevel:9}).toFile(at(out));
  entries.stages[name]={id:name,path:'battle/'+name,source:'source/'+name+'.png',floorBaselineUV:.82,heroAnchorUV:[.26,.82],enemyAnchorUV:[.74,.82],safeGroundUV:[.15,.73,.7,.17],...await info(out)};
 }
}
const mapBase=Object.entries(baseClips).flatMap(([clip,c])=>c.durations.map((_,col)=>({clip,row:c.row,col,index:[0,6,14,18][c.row]+col})));
async function actor(name,target,indices=Array.from({length:25},(_,i)=>i),overrides={}){
 const s=await read(name,5,5,overrides);
 const standing=indices.slice(0,6).map(i=>s.cells[i].box[3]);
 const scale=safeScale([s],{[s.name]:indices},target,standing,5);
 const shift=[0,0,0,0,0,0, 0,1,3,-5,-3,-1,0,0, 3,3,1,0, 0,1,2,2,1,0,0];
 const frames=[];for(const o of mapBase){let f=await frame(s,indices[o.index],scale,{dx:shift[o.index],dy:name==="wolf"&&o.index===9?-7:name==="wolf"&&o.index===10?-3:0});frames.push({...f,...o});}
 const out='runtime/battle/'+name+'.png';await saveGrid(frames,4,8,out);
 entries.actors[name]={sheet:'battle/'+name+'.png',cell:[128,128],size:[1024,512],pivot,scale:1,faces:'left',clips:baseClips,frames:frames.map(({data,...rest})=>rest),...await info(out)};
 return frames;
}
export {root,at,entries,read,frame,png,saveGrid,grid,info,src,cell,pivot,baseClips,heroClips,mapBase,safeScale,median,actor,effects,scenes,transparent};
