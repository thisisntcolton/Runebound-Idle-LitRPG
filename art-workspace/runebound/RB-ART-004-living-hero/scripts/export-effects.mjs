import fs from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp'),root=dirname(dirname(fileURLToPath(import.meta.url)));
const source='source/advanced-class-effects.webp',src=join(root,source),s=await sharp(src).metadata();
const h=(p)=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const ids=['shaman-totem','druid-verdant','artificer-charge'],output=join(root,'runtime/fx');
fs.mkdirSync(output,{recursive:true});
const meta={pack:'RB-ART-004',source:{file:source,sha256:h(src),size:[s.width,s.height]},cell:[160,160],pivot:[80,80],effects:[]};
for(let row=0;row<3;row++){
 const images=[],rects=[],id=ids[row];
 for(let col=0;col<5;col++){
  const left=Math.round(col*s.width/5),top=Math.round(row*s.height/3),width=Math.round((col+1)*s.width/5)-left,height=Math.round((row+1)*s.height/3)-top;
  const rect={left,top,width,height};rects.push(rect);
  const {data,info}=await sharp(src).extract(rect).ensureAlpha().resize(152,152,{fit:'contain',background:'#00000000'}).raw().toBuffer({resolveWithObject:true});
  // Preserve effect proportions and phase sizes; gently fade only cell boundary haze.
  for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++){const i=(y*info.width+x)*4;const d=Math.min(x,y,info.width-1-x,info.height-1-y);const t=Math.min(1,d/12);data[i+3]=Math.round(data[i+3]*t*t*(3-2*t));}
  images.push({input:await sharp(data,{raw:info}).png().toBuffer(),left:col*160+4,top:4});
 }
 const file='runtime/fx/'+id+'.png',p=join(root,file);
 await sharp({create:{width:800,height:160,channels:4,background:'#00000000'}}).composite(images).png().toFile(p);
 meta.effects.push({id,file,sha256:h(p),size:[800,160],frames:5,cell:[160,160],pivot:[80,80],durationMs:700,contactFrame:id==='druid-verdant'?3:2,loop:false,sourceRects:rects,usage:'Presentation only; use authoritative event timing, skip nonessential animation with reduced motion'});
}
fs.writeFileSync(join(output,'manifest.json'),JSON.stringify(meta,null,2)+'\n');
await sharp({create:{width:800,height:480,channels:4,background:'#28242d'}}).composite(meta.effects.map((e,i)=>({input:join(root,e.file),left:0,top:i*160}))).webp({quality:91}).toFile(join(root,'previews','planned-class-effects.webp'));
console.log(JSON.stringify(meta.effects.map(e=>({id:e.id,frames:e.frames,size:e.size}))));
