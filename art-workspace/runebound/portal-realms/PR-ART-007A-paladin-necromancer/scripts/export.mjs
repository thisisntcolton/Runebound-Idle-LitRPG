import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const temp=mkdtempSync(join(tmpdir(),'pr007a-'));
const mag=(...args)=>execFileSync('magick',args,{maxBuffer:48*1024*1024});
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const dims=p=>mag('identify','-format','%w %h',p).toString().split(' ').map(Number);
const source=id=>join(root,'source',id+'.webp');
const assets=[], checks=[], manifest={schema:1,pack:'PR-ART-007A',version:'0.1.0',status:'exported-for-review',target:'Runebound Portal Realms Milestone 4',sourceReference:'RB-ART-002-first-fights/source/hero-a.png and CLASSES-SKILLS.md, ART-PRODUCTION.md',sourceMasters:[],classes:[],effects:[],limitations:['Baked class archetypes; not an independently customizable body or a universal hero renderer. Use only for class concept review, not replacement of state.look.','No weapon or physical shield drawn; signature effects are external event overlays. No weapon-family or face/build/skin compatibility claimed.','Art does not register classes, mechanics, equipment slots, pets, rewards or skills.','Five-frame actor clips are reference poses; they do not use existing 8-column battle contract unchanged. Browser/playtest and class balance pending.']};
for(const d of ['runtime/actors','runtime/icons','runtime/portraits','runtime/fx','previews'])mkdirSync(join(root,d),{recursive:true});
function bnd(file,threshold=50){const b=mag(file,'-alpha','extract','-threshold',threshold+'%','-trim','-format','%wx%h%O','info:').toString();const m=b.match(/^(\d+)x(\d+)\+(\d+)\+(\d+)$/); if(!m)throw Error('bounds '+file+': '+b);return {x:+m[3],y:+m[4],w:+m[1],h:+m[2]};}
function comp(file){const raw=mag(file,'-alpha','extract','-threshold','50%','-define','connected-components:verbose=true','-connected-components','8','null:').toString();return raw.split('\n').map(l=>l.match(/^\s*(\d+): (\d+)x(\d+)\+(\d+)\+(\d+) ([\d.]+),([\d.]+) ([\de+.-]+) srgb\(255,255,255\)/)).filter(Boolean).map(m=>({x:+m[4],y:+m[5],w:+m[2],h:+m[3],cx:+m[6],cy:+m[7],area:+m[8]})).filter(x=>x.area>10000).sort((a,b)=>a.cy-b.cy);}
function cropFrame(src,rect,cell,scale,anchor,localPivot,dst,threshold=50){
 const crop=dst+'.crop.png',rw=Math.round(rect.w*scale),rh=Math.round(rect.h*scale),dx=Math.round(localPivot[0]-(anchor[0]-rect.x)*scale),dy=Math.round(localPivot[1]-(anchor[1]-rect.y)*scale);
 if(dx<0||dy<0||dx+rw>cell||dy+rh>cell)throw Error('crop fit '+dst+' '+JSON.stringify({rect,rw,rh,dx,dy,cell}));
 mag(src,'-crop',rect.w+'x'+rect.h+'+'+rect.x+'+'+rect.y,'+repage','-filter','Lanczos','-resize',rw+'x'+rh+'!','PNG32:'+crop);
 mag('-size',cell+'x'+cell,'xc:none',crop,'-geometry','+'+dx+'+'+dy,'-compose','Over','-composite','PNG32:'+dst);
 const opaque=bnd(dst,threshold); if(opaque.x<1||opaque.y<1||opaque.x+opaque.w>cell-1||opaque.y+opaque.h>cell-1)throw Error('clipped '+dst+' '+JSON.stringify(opaque));
 return {sourceRect:rect,placement:[dx,dy,rw,rh],opaqueBounds:opaque,sha256:hash(dst)};
}
function atlas(rows,cell,out){
 const rowFiles=rows.map((row,i)=>{let p=join(temp,'row-'+i+'.png');mag(...row,'+append','PNG32:'+p);return p});
 mag(...rowFiles,'-append','PNG32:'+out);const [w,h]=dims(out);
 if(w!==rows[0].length*cell||h!==rows.length*cell)throw Error('atlas geometry '+out);return {width:w,height:h,sha256:hash(out)};
}
function addAsset(rel,kind){const p=join(root,rel);const [w,h]=dims(p);assets.push({file:rel,kind,width:w,height:h,sha256:hash(p)});}
function gif(frames,out,delay=12){mag('-delay',String(delay),'-loop','0',...frames,'-background','#241e22','-alpha','remove','-alpha','off','-layers','Optimize',out);}
function contact(src,out){mag(src,'-background','#26222b','-alpha','remove','-alpha','off','-quality','90',out);}
try{
 for(const id of ['paladin','necromancer','class-identity','signature-fx']){const p=source(id);const [width,height]=dims(p);manifest.sourceMasters.push({file:'source/'+id+'.webp',width,height,sha256:hash(p),type:'alpha-preserving high-quality WebP review master; original PNG retained separately'});}
 const cell=160,pivot=[80,148],scale=.48;
 for(const id of ['paladin','necromancer']){
  const src=source(id),[W,H]=dims(src),b=comp(src);if(b.length!==25)throw Error(id+' expected 25 connected bodies; got '+b.length);
  const rows=[],frames=[];for(let r=0;r<5;r++){const row=[];const bb=b.slice(r*5,r*5+5).sort((a,b)=>a.cx-b.cx);
   for(let c=0;c<5;c++){const v=bb[c],l=Math.max(0,v.x-5),t=Math.max(0,v.y-5),rr=Math.min(W,v.x+v.w+5),bt=Math.min(H,v.y+v.h+5);
    const rect={x:l,y:t,w:rr-l,h:bt-t};
    const dst=join(temp,id+'-'+r+'-'+c+'.png');
    const a=cropFrame(src,rect,cell,scale,[v.x+v.w/2,v.y+v.h],pivot,dst);
    const ground=a.opaqueBounds.y+a.opaqueBounds.h;
    if(Math.abs(ground-pivot[1])>2)throw Error('ground mismatch '+id+' '+r+' '+c);
    frames.push({index:r*5+c,row:r,column:c,rect:[c*cell,r*cell,cell,cell],ground,...a});row.push(dst);
   }rows.push(row);
  }
  const rel='runtime/actors/'+id+'-archetype.png',out=join(root,rel),meta=atlas(rows,cell,out);addAsset(rel,'review-only-class-archetype');
  const clips={idle:{frames:[0,1,2,3,4],ms:[130,130,130,130,130],loop:true},attack:{frames:[5,6,7,8,9],ms:[100,110,110,80,120],contactIndex:id==='paladin'?3:2,loop:false},guardHurt:{frames:[10,11,12,13,14],ms:[80,100,100,100,100],loop:false},cast:{frames:[15,16,17,18,19],ms:[100,110,80,110,120],contactIndex:2,loop:false},defeat:{frames:[20,21,22,23,24],ms:[110,120,130,180,400],loop:false,holdLast:true}};
  // Distinct guard and hurt subranges, do not replay an entire mixed row for either event.
  clips.guard={frames:[10,11,12,14],ms:[80,100,120,100],loop:false};
  clips.hurt={frames:id==='paladin'?[13,14]:[12,13,14],ms:id==='paladin'?[90,100]:[80,90,100],loop:false};delete clips.guardHurt;
  manifest.classes.push({id,role:'class identity illustration, not live player equipment',portrait:'runtime/portraits/'+id+'.png',masteryCrest:'runtime/icons/'+id+'-mastery.png',actor:{file:rel,...meta,cell:[cell,cell],pivot,faces:'right',rows:5,columns:5,sourceScale:scale,frames,clips,registration:'review-only; do not map to battleHeroes[classId]'}});
  checks.push({id,kind:'actor',frames:frames.length,distinct:new Set(frames.map(x=>x.sha256)).size,sourceComponents:b.length,groundMaxError:Math.max(...frames.map(f=>Math.abs(f.ground-pivot[1]))),minMargin:Math.min(...frames.map(f=>Math.min(f.opaqueBounds.x,f.opaqueBounds.y,cell-f.opaqueBounds.x-f.opaqueBounds.w,cell-f.opaqueBounds.y-f.opaqueBounds.h)))});
  contact(out,join(root,'previews',id+'-contact.webp'));gif([...rows[0].slice(0,2),...rows[1],...rows[2],...rows[3],...rows[4]],join(root,'previews',id+'-combat.gif'));
 }
 // Class identity artwork: a carefully separated quadrant crop; each portrait and crest has centered padding.
 const ident=source('class-identity'),[iw,ih]=dims(ident);
 for(const [id,r,c] of [['paladin',0,0],['necromancer',0,1],['paladin',1,0],['necromancer',1,1]]){
  const x0=Math.round(iw*c/2),x1=Math.round(iw*(c+1)/2),y0=r===0?0:619,y1=r===0?619:ih;
  const size=r===0?384:128, pad=r===0?8:8;
  const rel=r===0?'runtime/portraits/'+id+'.png':'runtime/icons/'+id+'-mastery.png',p=join(root,rel);
  const q=join(temp,id+'-identity-'+r+'.png');
  mag(ident,'-crop',(x1-x0)+'x'+(y1-y0)+'+'+x0+'+'+y0,'+repage','PNG32:'+q);
  // trim based on thresholded alpha bounds with a small margin; preserve disconnected details within the crop.
  const b=bnd(q,6);const l=Math.max(0,b.x-3),t=Math.max(0,b.y-3),rw=Math.min(x1-x0,b.x+b.w+3)-l,rh=Math.min(y1-y0,b.y+b.h+3)-t;
  mag(q,'-crop',rw+'x'+rh+'+'+l+'+'+t,'+repage','-resize',(size-2*pad)+'x'+(size-2*pad),'-background','none','-gravity','center','-extent',size+'x'+size,'PNG32:'+p);
  addAsset(rel,r===0?'class-portrait':'mastery-crest');
  const bb=bnd(p,6);checks.push({id,kind:r===0?'portrait':'crest',bounds:bb,size,minMargin:Math.min(bb.x,bb.y,size-bb.x-bb.w,size-bb.y-bb.h)});
 }
 // Effects preserve source-relative size and centers: a small seed stays small. Manually reviewed cuts for wraith row.
 const fxSrc=source('signature-fx'),[fw,fh]=dims(fxSrc),fxCell=160,fxPivot=[80,80],fxScale=.46;
 const names=['paladin-aegis','paladin-radiant-pulse','necromancer-soul-mark','necromancer-spectral-followup'];
 const xBase=[0,280,561,841,1122,1402],xWraith=[0,280,540,825,1132,1402],yCuts=[0,290,560,843,1122];
 const allFx=[];
 if(fw!==1402||fh!==1122)throw Error('FX source changed');
 for(let r=0;r<4;r++){
  const xx=r===3?xWraith:xBase,row=[],fs=[];
  for(let c=0;c<5;c++){
   const rect={x:xx[c],y:yCuts[r],w:xx[c+1]-xx[c],h:yCuts[r+1]-yCuts[r]};
   const anchor=[(xx[c]+xx[c+1])/2,(yCuts[r]+yCuts[r+1])/2],dst=join(temp,'fx-'+r+'-'+c+'.png');
   const a=cropFrame(fxSrc,rect,fxCell,fxScale,anchor,fxPivot,dst,12);
   row.push(dst);fs.push({index:c,rect:[c*fxCell,0,fxCell,fxCell],...a});
  }
  allFx.push(row);
  const rel='runtime/fx/'+names[r]+'.png',out=join(root,rel),meta=atlas([row],fxCell,out);addAsset(rel,'signature-effect');
  const durationMs=r===3?[90,100,100,100,150]:[80,90,110,110,130];
  manifest.effects.push({id:names[r],file:rel,...meta,cell:[fxCell,fxCell],pivot:fxPivot,frames:fs,durationMs,loop:false,contactIndex:r===3?3:2,kind:'cosmetic event overlay',reducedMotion:'single still at visual peak or omit; never affects game results'});
  checks.push({id:names[r],kind:'fx',frames:5,distinct:new Set(fs.map(f=>f.sha256)).size,minMargin:Math.min(...fs.map(f=>Math.min(f.opaqueBounds.x,f.opaqueBounds.y,fxCell-f.opaqueBounds.x-f.opaqueBounds.w,fxCell-f.opaqueBounds.y-f.opaqueBounds.h)))});
  gif(row,join(root,'previews',names[r]+'.gif'),10);
 }
 const fxContact=join(temp,'fx-contact.png');atlas(allFx,fxCell,fxContact);contact(fxContact,join(root,'previews','signature-fx-contact.webp'));
 manifest.assets=assets;
 const summary={classArchetypes:2,actorFrames:50,effectSequences:4,effectFrames:20,portraits:2,masteryCrests:2,assets:assets.length,allFrameCountsMatch:true,uniqueActorFrames:checks.filter(x=>x.kind==='actor').reduce((n,x)=>n+x.distinct,0),uniqueEffectFrames:checks.filter(x=>x.kind==='fx').reduce((n,x)=>n+x.distinct,0),geometryChecksPassed:checks.every(x=>x.minMargin>=1&&(!x.frames||x.frames===x.distinct))};
 if(!summary.geometryChecksPassed)throw Error('geometry checks failed '+JSON.stringify(checks));
 writeFileSync(join(root,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');writeFileSync(join(root,'validation.json'),JSON.stringify({summary,checks,limitations:manifest.limitations},null,2)+'\n');console.log(JSON.stringify(summary,null,2));
}finally{rmSync(temp,{recursive:true,force:true})}
