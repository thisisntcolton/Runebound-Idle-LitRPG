import fs from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
const sharp=createRequire(import.meta.url)('sharp'),root=dirname(dirname(fileURLToPath(import.meta.url)));
const tiers=[['01-bronze-copperweave','bronze','Bronze','copperweave','Copperweave'],['02-iron-ironmail','iron','Iron','ironmail','Ironmail'],['03-steel-steelmail','steel','Steel','steelmail','Steelmail'],['04-mythril-silverweave','mythril','Mythril','silverweave','Silverweave'],['05-runic-runemail','runite','Runic','runemail','Runemail'],['06-adamant-cinderweave','adamant','Adamant','cinderweave','Cinderweave'],['07-starfall-celestial','starfall','Starfall','celestial','Celestial Mail']];
const parts=['helmet','torso','pelvis','upper-arm','forearm','thigh','shin','boot'];
const slots={helmet:['helmet'],chest:['torso','pelvis','upper-arm','forearm'],legs:['thigh','shin'],boots:['boot']};
const anchors={helmet:[.35,.7],torso:[.5,.94],pelvis:[.5,.25],'upper-arm':[.5,.1],forearm:[.5,.1],thigh:[.5,.1],shin:[.5,.1],boot:[.38,.2]};
const geometry={
 helmet:{neckRelative:[-14,-30,28,30],overlayTopFraction:.40,how:'rear helmet under full head, cap above hair; optional hide'},
 torso:{hipRelative:[-17,-32,34,34],widthScale:'build',how:'replace wardrobe only if exact chest known'},
 pelvis:{hipRelative:[-14,-4,28,15],widthScale:'build'},
 'upper-arm':{boneRelative:[-5,-2,10,16],widthScale:'build'},
 forearm:{boneRelative:[-4.5,-2,9,16],widthScale:'build'},
 thigh:{boneRelative:[-5,-2,10,21],widthScale:'build'},
 shin:{boneRelative:[-4.5,-2,9,20],widthScale:'build'},
 boot:{ankleRelative:[-7,-2,14,10],widthScale:'build',angle:0}
};
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=p=>sha(fs.readFileSync(join(root,p)));
const png=(w,h)=>({create:{width:w,height:h,channels:4,background:'#00000000'}});
const meta={schema:1,pack:'Armory/RB-ART-005',status:'art-only; 28 exact legacy IDs; 28 proposed mail IDs unregistered',rig:{dependency:'RB-ART-004',cell:[208,184],pivot:[104,160],facing:'right',geometry},tileSize:[128,128],iconSize:[96,96],sources:[],atlases:{},sets:{},items:{},parts:{}};
for(const d of ['runtime/atlases','runtime/icons','previews'])fs.mkdirSync(join(root,d),{recursive:true});
function components(p){const out=execFileSync('magick',[p,'-alpha','extract','-threshold','50%','-define','connected-components:verbose=true','-connected-components','8','null:'],{maxBuffer:16*1024*1024}).toString();return out.split('\n').map(l=>l.match(/^\s*(\d+): (\d+)x(\d+)\+(\d+)\+(\d+) ([\d.]+),([\d.]+) ([\de+.-]+) srgb\(255,255,255\)/)).filter(Boolean).map(m=>({x:+m[4],y:+m[5],w:+m[2],h:+m[3],cx:+m[6],cy:+m[7],area:+m[8]})).filter(x=>x.area>3000).sort((a,b)=>a.cy-b.cy);}
async function bounds(buf){const {data,info:{width,height}}=await sharp(buf).ensureAlpha().raw().toBuffer({resolveWithObject:true});let x0=width,y0=height,x1=-1,y1=-1,pixels=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]>32){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);pixels++;}return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1,pixels};}
async function fit(buf,w,h){return sharp(buf).resize(w,h,{fit:'contain',background:'#00000000'}).png().toBuffer()}
async function fill(buf,w,h){return sharp(buf).resize(w,h,{fit:'fill'}).png().toBuffer()}
async function createIcon(slot,art){let layers;
 if(slot==='helmet')layers=[{input:await fit(art.helmet,82,82),left:7,top:7}];
 if(slot==='boots')layers=[{input:await fit(art.boot,80,80),left:8,top:8}];
 if(slot==='chest')layers=[
 {input:await fill(art['upper-arm'],23,37),left:12,top:16},
 {input:await fill(art['forearm'],18,28),left:12,top:42},
 {input:await fill(art.torso,51,51),left:25,top:12},
 {input:await fill(art.pelvis,46,29),left:27,top:55},
 {input:await fill(art['upper-arm'],24,37),left:62,top:15},
 {input:await fill(art['forearm'],18,28),left:66,top:43}];
 if(slot==='legs')layers=[
 {input:await fill(art.thigh,27,43),left:19,top:8},
 {input:await fill(art.shin,24,43),left:20,top:43},
 {input:await fill(art.thigh,27,43),left:50,top:8},
 {input:await fill(art.shin,24,43),left:51,top:43}];
 return sharp(png(96,96)).composite(layers).png().toBuffer();
}
for(let tierIndex=0;tierIndex<tiers.length;tierIndex++){
 const [slug,pk,pname,mk,mname]=tiers[tierIndex],src='source/'+slug+'.webp',path=join(root,src),{width,height}=await sharp(path).metadata(),c=components(path);if(c.length!==16)throw Error(slug+' detected '+c.length+' components');
 meta.sources.push({file:src,size:[width,height],sha256:hash(src),components:16,original:'Original generated PNG retained in ChatGPT Library; downscaled alpha-preserving source master'});
 const pieces=[],icons=[];
 for(let row=0;row<2;row++){
  const bs=c.slice(row*8,row*8+8).sort((a,b)=>a.cx-b.cx),family=row?'mail':'plate',key=row?mk:pk,name=row?mname:pname,set=family+'/'+key;
  meta.sets[set]={family,tier:tierIndex+1,key,name,atlas:slug,items:{}};
  const art={};for(let col=0;col<8;col++){
   const b=bs[col],x=Math.max(0,b.x-5),y=Math.max(0,b.y-5),w=Math.min(width,b.x+b.w+5)-x,h=Math.min(height,b.y+b.h+5)-y;
   const piece=parts[col],p=await sharp(path).extract({left:x,top:y,width:w,height:h}).ensureAlpha().resize(114,114,{fit:'contain',background:'#00000000'}).extend({top:7,bottom:7,left:7,right:7,background:'#00000000'}).png().toBuffer();
   const q=await bounds(p);if(q.x<3||q.y<3||q.x+q.w>125||q.y+q.h>125)throw Error('insufficient alpha padding '+set+'/'+piece);
   const crop=[q.x-2,q.y-2,q.w+4,q.h+4];
   art[piece]=await sharp(p).extract({left:crop[0],top:crop[1],width:crop[2],height:crop[3]}).png().toBuffer();
   const id=set+'/'+piece;meta.parts[id]={atlas:slug,cellRect:[col*128,row*128,128,128],crop:[col*128+crop[0],row*128+crop[1],crop[2],crop[3]],sourceRect:[x,y,w,h],opaquePixels:q.pixels,pivotUV:anchors[piece],piece};pieces.push({input:p,left:col*128,top:row*128});
  }
  for(const [i,slot] of Object.keys(slots).entries()){
   const id=family==='plate'?key+'_'+slot:'arm_mail_'+key+'_'+slot;
   const file='runtime/icons/'+id+'.png',icon=await createIcon(slot,art);fs.writeFileSync(join(root,file),icon);const q=await bounds(icon);if(q.pixels<300||q.x<2||q.y<2||q.x+q.w>94||q.y+q.h>94)throw Error(id+' icon alpha/size '+JSON.stringify(q));
   meta.items[id]={id,name:name+' '+slot[0].toUpperCase()+slot.slice(1),family,tier:tierIndex+1,set,slot,status:family==='plate'?'legacy-id-visual-candidate':'proposed-id-unregistered',parts:Object.fromEntries(slots[slot].map(p=>[p,set+'/'+p])),icon:{file,size:[96,96],sha256:hash(file)}};
   meta.sets[set].items[slot]=id;icons.push({input:icon,left:i*96,top:row*96});
  }
 }
 const file='runtime/atlases/'+slug+'.png';await sharp(png(1024,256)).composite(pieces).png().toFile(join(root,file));meta.atlases[slug]={file,size:[1024,256],grid:[8,2],sha256:hash(file)};
 await sharp({create:{width:384,height:192,channels:4,background:'#29252c'}}).composite(icons).webp({quality:92}).toFile(join(root,'previews',slug+'-icons.webp'));
 console.log(slug,'16 pieces, 8 icons');
}
fs.writeFileSync(join(root,'manifest.json'),JSON.stringify(meta,null,2)+'\n');fs.writeFileSync(join(root,'runtime','armor-map.mjs'),'// Generated by scripts/export.mjs. Proposed Mail IDs are NOT a game registry.\nexport const ARMORY = '+JSON.stringify(meta,null,2)+';\n');
console.log(JSON.stringify({sets:Object.keys(meta.sets).length,parts:Object.keys(meta.parts).length,icons:Object.keys(meta.items).length,sourceBoards:meta.sources.length}));
