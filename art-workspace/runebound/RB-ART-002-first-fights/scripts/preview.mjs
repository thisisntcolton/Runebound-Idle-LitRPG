import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {cell,at,entries,png} from './export.mjs';
const sharp=createRequire(import.meta.url)('sharp');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'runebound-preview-'));
function blit(dest,W,H,src,w,h,dx,dy){
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const X=x+dx,Y=y+dy;if(X<0||X>=W||Y<0||Y>=H)continue;
 const i=(y*w+x)*4,j=(Y*W+X)*4,a=src[i+3]/255;if(!a)continue;
 const da=dest[j+3]/255,oa=a+da*(1-a);for(let c=0;c<3;c++)dest[j+c]=Math.round((src[i+c]*a+dest[j+c]*da*(1-a))/oa);dest[j+3]=Math.round(oa*255);
 }
}
const weapon=await sharp(at('runtime/battle/weapons/bronze-sword.png')).ensureAlpha().raw().toBuffer();
function weaponAt(dest,W,H,grip,angle,scale=.82){
 const srcGrip=[15.5,47.5],base=-44,rad=(angle-base)*Math.PI/180,cs=Math.cos(rad),sn=Math.sin(rad);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const a=(x-grip[0])/scale,b=(y-grip[1])/scale;
 const sx=Math.round(srcGrip[0]+cs*a+sn*b),sy=Math.round(srcGrip[1]-sn*a+cs*b);
 if(sx<0||sx>=64||sy<0||sy>=64)continue;const i=(sy*64+sx)*4;
 if(!weapon[i+3])continue;
 const p=weapon.subarray(i,i+4);blit(dest,W,H,p,1,1,x,y)
 }
}
function paintHero(dest,W,H,h,allLayers,x,y,armed=true){
 const idx=allLayers.body.findIndex(f=>f.row===h.row&&f.col===h.col);
 for(const n of ['body','outfit','hair'])blit(dest,W,H,allLayers[n][idx].data,128,128,x,y);
 if(armed&&h.showWeapon)weaponAt(dest,W,H,[x+h.grip[0],y+h.grip[1]],h.angle);
 blit(dest,W,H,allLayers['weapon-hand'][idx].data,128,128,x,y);
}
const matte=(W,H)=>{const data=Buffer.alloc(W*H*4);for(let i=0;i<data.length;i+=4){data[i]=39;data[i+1]=36;data[i+2]=32;data[i+3]=255}return data};
async function gif(p,frames,W,H,delays){
 let args=[];for(let i=0;i<frames.length;i++){const f=path.join(tmp,`f${i}.png`);await sharp(frames[i],{raw:{width:W,height:H,channels:4}}).png().toFile(f);args.push('-delay',String(Math.max(3,Math.round(delays[i]/10))),f)}
 execFileSync('magick',[...args,'-loop','0','-layers','Optimize',at(p)],{maxBuffer:8*1024*1024});
}
function clipFrames(frames,clip){return frames.filter(f=>f.clip===clip)}
async function previews(actorFrames,heroData){
 const {frames:hero,layers}=heroData;
 for(const [id,frames] of Object.entries(actorFrames)){
  const matteFrames=frames.map(f=>{const d=matte(144,144);blit(d,144,144,f.data,128,128,8,8);return d});
  const delays=frames.map(f=>entries.actors[id].clips[f.clip].durations[f.col]);
  await gif('preview/'+id+'-combat.gif',matteFrames,144,144,delays);
 }
 const heroOrder=['idle','attack','hurt','guard','cast','victory','defeat'].flatMap(c=>clipFrames(hero,c));
 const hFrames=heroOrder.map(f=>{const d=matte(224,152);paintHero(d,224,152,f,layers,48,15);return d});
 await gif('preview/hero-sword-pilot.gif',hFrames,224,152,heroOrder.map(f=>entries.hero.clips[f.clip].durations[f.col]));
 const effectFrames=Object.keys(entries.effects).map(async name=>await sharp(at('runtime/battle/effects/'+name+'.png')).flatten({background:'#252225'}).png().toBuffer());
 const eff=await Promise.all(effectFrames);
 await sharp({create:{width:768,height:128*eff.length,channels:4,background:'#252225'}}).composite(eff.map((input,i)=>({input,left:0,top:i*128}))).jpeg({quality:90}).toFile(at('preview/effect-contact-sheet.jpg'));
 // Review mockups only: composited art, not the running game. 3:1 area;
 // set actors near each other to show the drawn silhouettes and weapon read.
 for(const [scene,enemy] of [['meadow','boar'],['forest','wolf']]){
  const W=960,H=320,base=await sharp(at('runtime/battle/'+scene+'.png')).resize(W,H).ensureAlpha().raw().toBuffer();
  const make=(hf,ef,close=0)=>{const d=Buffer.from(base),ground=Math.round(H*.82);
   paintHero(d,W,H,hf,layers,Math.round(W*.40)-64+close,ground-116);
   blit(d,W,H,ef.data,128,128,Math.round(W*.61)-64-close,ground-116);
   return d};
  await sharp(make(hero[0],actorFrames[enemy][0]),{raw:{width:W,height:H,channels:4}}).png().toFile(at('preview/'+scene+'-showcase.png'));
  // Motion mockup: attack and hurt on the corresponding contact frame.
  const ha=clipFrames(hero,'attack'),eh=clipFrames(actorFrames[enemy],'hurt'),ea=clipFrames(actorFrames[enemy],'attack'),hh=clipFrames(hero,'hurt'),seq=[],delays=[];
  for(let i=0;i<ha.length;i++){seq.push(make(ha[i],i>=3&&i<7?eh[i-3]:actorFrames[enemy][i%6],i>=2&&i<=5?19:0));delays.push(entries.hero.clips.attack.durations[i])}
  for(let i=0;i<ea.length;i++){seq.push(make(i>=3&&i<7?hh[i-3]:hero[i%6],ea[i],i>=2&&i<=5?19:0));delays.push(entries.actors[enemy].clips.attack.durations[i])}
  const resized=await Promise.all(seq.map(d=>sharp(d,{raw:{width:W,height:H,channels:4}}).resize(720,240).raw().toBuffer()));
  await gif('preview/'+scene+'-motion.gif',resized,720,240,delays);
 }
 // Show only genuine source colours; recolour mask pilot is provided separately.
 const f=hero[0],columns=[f.data,...['body','outfit','hair','weapon-hand','skin-tint-mask','cloth-tint-mask'].map(n=>layers[n][0].data)];
 const d=matte(columns.length*128,128);for(let i=0;i<columns.length;i++)blit(d,columns.length*128,128,columns[i],128,128,i*128,0);await sharp(d,{raw:{width:columns.length*128,height:128,channels:4}}).png().toFile(at('preview/appearance-layers.png'));
 fs.rmSync(tmp,{recursive:true,force:true});
}
export {previews};
