import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {scan} from './scan.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),at=p=>path.join(root,p),src=n=>at('source/'+n+'.png'),roster=JSON.parse(fs.readFileSync(at('roster.json')));
for(const dir of ['runtime/battle','runtime/bestiary','runtime/bestiary/special','preview'])fs.mkdirSync(at(dir),{recursive:true});
const overrides=fs.existsSync(at('source-grid-overrides.json'))?JSON.parse(fs.readFileSync(at('source-grid-overrides.json'))):{};
const sha=b=>createHash('sha256').update(b).digest('hex');
const info=async p=>{let b=fs.readFileSync(at(p)),m=await sharp(b).metadata();return {file:p,dimensions:[m.width,m.height],bytes:b.length,sha256:sha(b)}};
const clips={idle:{row:0,durations:Array(6).fill(120),loop:true},attack:{row:1,durations:[90,100,110,70,80,90,100,110],contact:3},hurt:{row:2,durations:[60,80,90,100]},defeat:{row:3,durations:[80,90,100,120,140,160,400]}};
const specs=Object.entries(clips).flatMap(([clip,c])=>c.durations.map((_,col)=>({clip,row:c.row,col,i:[0,6,14,18][c.row]+col})));
const median=a=>[...a].sort((a,b)=>a-b)[Math.floor(a.length/2)];
const pivotOf=N=>[N/2,Math.round(N*116/128)];
const transparent=N=>Buffer.alloc(N*N*4);
const read=async(name,c,r)=>({name,file:src(name),...(await scan(src(name),c,r,overrides[name]||{}))});
async function crop(q,s,scale){
 if(!q?.box||q.edge&&!overrides[s.name]?.acceptedEdgeCells?.includes(q.index))throw Error('empty / split overlap: '+s.name+' #'+q?.index+' edge '+q?.edge);
 const [x,y,w,h]=q.box,W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
 let input=sharp(s.file).extract({left:x,top:y,width:w,height:h}).ensureAlpha();
 if(q.componentMask){const b=await input.raw().toBuffer();for(let i=0;i<q.componentMask.length;i++)if(!q.componentMask[i])b.fill(0,i*4,i*4+4);input=sharp(b,{raw:{width:w,height:h,channels:4}})}
 if(q.mask){const b=await input.raw().toBuffer();for(let yy=0;yy<h;yy++){let cut=q.mask.points[0][1];for(const [t,v] of q.mask.points)if(y+yy>=t)cut=v;for(let xx=0;xx<w;xx++)if(q.mask.side==='right'?x+xx<cut:x+xx>=cut)b.fill(0,(yy*w+xx)*4,(yy*w+xx+1)*4)}input=sharp(b,{raw:{width:w,height:h,channels:4}})}
 const buf=await input.resize(W,H,{fit:'fill',kernel:'lanczos3'}).ensureAlpha().raw().toBuffer();
 return {buf,W,H};
}
async function frame(q,s,scale,N,pivot,dx=0,dy=0){
 const {buf,W,H}=await crop(q,s,scale),left=Math.round(pivot[0]-W/2+dx),top=Math.round(pivot[1]-H+dy);
 if(left<2||top<2||left+W>N-2||top+H>N-2)throw Error('overflow '+s.name+' #'+q.index+' '+[left,top,W,H]);
 const data=transparent(N);for(let y=0;y<H;y++)buf.copy(data,((top+y)*N+left)*4,y*W*4,(y+1)*W*4);
 return {data,source:s.name,sourceCell:q.index,sourceRect:q.box,rect:[left,top,W,H],offset:[dx,dy],sourceScale:scale}
}
async function saveRaw(b,w,h,out){await sharp(b,{raw:{width:w,height:h,channels:4}}).png({compressionLevel:9,adaptiveFiltering:true}).toFile(at(out))}
function grid(frames,N,cols=8,rows=4){
 const w=N*cols,h=N*rows,b=Buffer.alloc(w*h*4);
 for(const f of frames){for(let y=0;y<N;y++)f.data.copy(b,((f.row*N+y)*w+f.col*N)*4,y*N*4,(y+1)*N*4)}
 return {b,w,h}
}
const shift=[0,0,0,0,0,0,0,1,3,-5,-3,-1,0,0,3,3,1,0,0,1,2,2,1,0,0];
function offsets(a,i){
 const n=Math.max(1,Math.round(a.cell/128));
 let dx=shift[i]*n,dy=0;
 if(a.hover){const hover=[-16,-20,-22,-19,-16,-14,-16,-18,-22,-12,-10,-12,-15,-15,-20,-12,-16,-14,-12,-8,-4,0,0,0,0];dy=hover[i]}
 if(a.leap&&i===9)dy=-a.leap;if(a.leap&&i===10)dy=-Math.round(a.leap/2);
 return [dx,dy]
}
async function actor(a){
 const source=await read(a.id,5,5),mapping=overrides[a.id]?.frames||Array.from({length:25},(_,i)=>i),N=a.cell,pivot=pivotOf(N);
 const sel=mapping.map(i=>source.cells[i]);if(sel.length!==25||sel.some(c=>!c?.box||c.edge&&!overrides[a.id]?.acceptedEdgeCells?.includes(c.index)))throw Error('invalid source cells '+a.id+' '+sel.filter(c=>!c?.box||c.edge).map(c=>c?.index+':'+c?.edge));
 const stand=sel.slice(0,6).map(q=>q.box[3]);let scale=a.height/median(stand);
 for(let i=0;i<25;i++){let q=sel[i],[dx,dy]=offsets(a,i);scale=Math.min(scale,(N-6-2*Math.abs(dx))/q.box[2],(pivot[1]+dy-3)/q.box[3]);}
 const frames=[];for(const o of specs){const [dx,dy]=offsets(a,o.i);frames.push({...await frame(sel[o.i],source,scale,N,pivot,dx,dy),...o})}
 const out='runtime/battle/'+a.id+'.png',g=grid(frames,N);await saveRaw(g.b,g.w,g.h,out);
 let portrait;
 if(a.portrait==='new'){const p='runtime/bestiary/'+a.id+'.png';await still(source,sel[0],p);portrait={id:a.id,kind:'new-derived-idle-pose',path:'bestiary/'+a.id+'.png',...await info(p)}}
 else portrait={id:a.id,kind:'preserve-existing',path:'bestiary/'+a.existingPortrait,referenceGitBlob:a.referenceBlob};
 const entry={id:a.id,name:a.name,zone:a.zone,boss:!!a.boss,worldBoss:!!a.worldBoss,sheet:'battle/'+a.id+'.png',cell:[N,N],size:[g.w,g.h],pivot,scale:a.displayScale||1,faces:'left',clips,attackVisual:a.attack,sourceTargetHeight:a.height,actualIdleHeight:median(frames.slice(0,6).map(f=>f.rect[3])),sourceScale:scale,acceptedEdgeCells:overrides[a.id]?.acceptedEdgeCells||[],source:'source/'+a.id+'.png',portrait,frames:frames.map(({data,...rest})=>rest),...await info(out)};
 return {entry,frames};
}
async function still(s,q,p,N=256){
 const scale=Math.min((N-20)/q.box[2],(N-20)/q.box[3]),f=await frame(q,s,scale,N,[N/2,N-10]);
 await saveRaw(f.data,N,N,p);
}
async function stage(s){
 const out='runtime/battle/'+s.id+'.png';await sharp(src('stage-'+s.id)).resize(1536,512,{fit:'cover',position:'centre',kernel:'lanczos3'}).png({palette:true,quality:95,colors:256,dither:.3,compressionLevel:9}).toFile(at(out));
 return {id:s.id,name:s.name,path:'battle/'+s.id,source:'source/stage-'+s.id+'.png',floorBaselineUV:.82,heroAnchorUV:[.26,.82],enemyAnchorUV:[.74,.82],safeGroundUV:[.15,.73,.7,.17],...await info(out)}
}
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
async function specials(){
 const all=[];
 for(const g of roster.special){
  const s=await read(g.source,g.cols,g.rows);
  for(let i=0;i<g.names.length;i++){
   const [name,key]=g.names[i],index=overrides[g.source]?.frames?.[i]??i,q=s.cells[index];
   if(!q?.box||q.edge)throw Error('bad portrait '+g.source+' '+i+' '+q?.edge);
   const p='runtime/bestiary/special/'+g.context+'-'+slug(name)+'.png';await still(s,q,p);
   all.push({context:g.context,name,sourceFlavorKey:key,artSlug:slug(name),kind:'static-only',source:'source/'+g.source+'.png',sourceCell:index,path:p.replace('runtime/',''),...await info(p)});
  }
 }
 return all;
}
async function gifs(a,frames){
 const N=a.cell[0],W=Math.min(224,N+16),pad=8,dim=Math.min(208,N);
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'rb3-preview-')),args=[];
 try{
 for(let i=0;i<frames.length;i++){const f=frames[i],p=path.join(tmp,i+'.png');let im=await sharp(f.data,{raw:{width:N,height:N,channels:4}}).resize(dim,dim).png().toBuffer();
 await sharp({create:{width:W,height:W,channels:4,background:'#292622'}}).composite([{input:im,left:Math.round((W-dim)/2),top:Math.round((W-dim)/2)}]).png().toFile(p);
 args.push('-delay',String(Math.round(a.clips[f.clip].durations[f.col]/10)),p)}
 execFileSync('magick',[...args,'-loop','0','-layers','Optimize',at('preview/'+a.id+'-combat.gif')],{maxBuffer:10*1024*1024})
 }finally{fs.rmSync(tmp,{force:true,recursive:true})}
}
export {root,at,roster,info,actor,stage,specials,gifs,read,pivotOf,clips};
