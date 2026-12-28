import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync as exec} from 'node:child_process';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), tmp=fs.mkdtempSync(path.join(os.tmpdir(),'emberforge-'));
const sh=(...args)=>exec('magick',args,{maxBuffer:64*1024*1024});
const rel=p=>path.relative(root,p), at=p=>path.join(root,p), source=s=>at('source/'+s+'.png');
const size=p=>sh('identify','-format','%w %h',p).toString().trim().split(' ').map(Number);
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const info=p=>({file:rel(p),dimensions:size(p),bytes:fs.statSync(p).size,sha256:hash(p)});
const prefix='pr_emberforge_', id=s=>prefix+s.replaceAll('-','_');
const M={packId:'PR-ART-002',version:'1.0.0',status:'exported_for_review',realm:'emberforge',catalogReference:'../CATALOG.md',artDirectionReference:'../ART-PRODUCTION.md',previousPack:'../PR-ART-001-hearthwick-portals',sources:[],backgrounds:[],actors:{},atlases:[],sprites:{},regionalFx:{},previews:[],notes:['All IDs are proposed art keys; enemy and achievement IDs match the catalog exactly; item slugs are proposed until registry reconciliation.','Runtime WebP backgrounds, lossless WebP atlases and individually exported PNG icons. Original PNG masters remain unchanged.','No game logic, rewards, timer or new inventory registration is included. Visual timing is suggested only.','Hero left, enemy right, canonical enemy art faces left. No automatic mirror for asymmetric frames. All rects are x,y,w,h, pivots local pixels, frame index zero-based.']};
for(const dir of ['runtime/backgrounds','runtime/actors','runtime/atlases','runtime/icons','runtime/portraits','runtime/outposts','previews'])fs.mkdirSync(at(dir),{recursive:true});
for(const f of fs.readdirSync(at('source')).filter(f=>f.endsWith('.png')).sort())M.sources.push(info(at('source/'+f)));
const sceneInfo=[
 ['cinderwake-foundry','safe_hub',{locations:{smelting_halls:[.15,.40,.26,.25],basalt_survey:[.43,.28,.24,.30],outpost:[.76,.37,.21,.28]},clearCourt:[.25,.62,.50,.32]}],
 ['basalt-survey','work_site',{resource:'Cinder Iron',hotspotUV:[.15,.15,.48,.45],workAnchorUV:[.52,.78]}],
 ['smelting-halls','work_site',{resource:'Ember Steel',hotspotUV:[.56,.17,.34,.46],workAnchorUV:[.42,.79]}],
 ['crucible-depths','combat',{groundBaselineUV:.80,heroAnchorUV:[.25,.80],enemyAnchorUV:[.75,.80],safeFloorUV:[0,.65,1,.35]}],
 ['warden-sanctum','boss_combat',{groundBaselineUV:.80,heroAnchorUV:[.24,.80],enemyAnchorUV:[.73,.80],safeFloorUV:[0,.74,1,.26]}]
];
for(const [name,kind,geometry] of sceneInfo){const p=at('runtime/backgrounds/'+name+'.webp');sh(source(name),'-resize','1280x720!','-quality','86','-strip',p);M.backgrounds.push({id:id(name),name,kind,...info(p),source:'source/'+name+'.png',geometry,geometryStatus:'proposed UI anchors; validate aspect-fit and responsive layout'});}
for(const [role,dims] of [['splash','960x540!'],['journal','640x360!'],['thumbnail','320x180!']]){
 const p=at('runtime/backgrounds/emberforge-'+role+'.webp');sh(source('cinderwake-foundry'),'-resize',dims,'-quality','86','-strip',p);M.backgrounds.push({id:id(role),kind:role,...info(p),source:'source/cinderwake-foundry.png',geometryStatus:'derived from safe hub; atlas map thumbnail in PR-ART-001 remains canonical unless intentionally replaced'});
}
const specs={
 'cinder-mite':[5,5], 'basalt-shell':[5,5], 'forge-wraith':[5,5], 'brass-jackal':[5,5], 'crucible-warden':[5,6],
 'outposts':[3,1],props:[4,4],npc:[3,2],equipment:[4,3],resources:[5,2],provisions:[4,2],'emblems-trophy':[3,2],'regional-fx':[4,4],'forged-in-fire':[1,1]
};
const scans={};
function scan(name){
 if(scans[name])return scans[name];
 const src=source(name),[w,h]=size(src),[cols,rows]=specs[name],a=sh(src,'-alpha','extract','-depth','8','gray:-');
 const ys=Array(h).fill(0);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[y*w+x]>=92)ys[y]++;
 const cut=(n,pj,dim,range=.18)=>{const o=[0];for(let k=1;k<n;k++){let ideal=Math.round(dim*k/n),r=Math.round(dim/n*range),best=ideal,cost=Infinity;for(let x=ideal-r;x<=ideal+r;x++){let v=0;for(let j=-2;j<=2;j++)v+=pj[x+j]||0;v+=Math.abs(x-ideal)*.20;if(v<cost){cost=v;best=x}}o.push(best)}o.push(dim);return o;};
 const yc=cut(rows,ys,h);if(name==='npc')yc[1]=544;
 const cells=[];
 for(let j=0;j<rows;j++){
  let xs=Array(w).fill(0);for(let y=yc[j];y<yc[j+1];y++)for(let x=0;x<w;x++)if(a[y*w+x]>=92)xs[x]++;
  const xc=name==='outposts'?[0,505,1203,w]:cut(cols,xs,w,.20);
  for(let i=0;i<cols;i++){
   let l=w,t=h,r=-1,b=-1,cl=w,ct=h,cr=-1,cb=-1,edge=0,n=0;
   const [x0,x1,y0,y1]=[xc[i],xc[i+1],yc[j],yc[j+1]];
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){let v=a[y*w+x];if(v>=24){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)}if(v>=92){cl=Math.min(cl,x);ct=Math.min(ct,y);cr=Math.max(cr,x);cb=Math.max(cb,y);n++;if(x===x0||x===x1-1||y===y0||y===y1-1)edge++}}
   if(!n)throw Error('empty source '+name+' '+i+' '+j);
   const pad=3,l2=Math.max(x0,l-pad),t2=Math.max(y0,t-pad),r2=Math.min(x1,r+1+pad),b2=Math.min(y1,b+1+pad);
   cells.push({row:j,col:i,sourceIndex:j*cols+i,gridRect:[x0,y0,x1-x0,y1-y0],sourceRect:[l2,t2,r2-l2,b2-t2],core:[cl,ct,cr-cl+1,cb-ct+1],edge,n});
  }
 }
 return scans[name]={src,w,h,cols,rows,cells};
}
const coreThreshold=24, qa=[];
function verify(p,N){
 const a=sh(p,'-alpha','extract','-depth','8','gray:-');if(a.length!==N*N)throw Error('size '+p);
 let n=0,edge=0,l=N,r=-1,t=N,b=-1;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const v=a[y*N+x];if(v>=coreThreshold){n++;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}if((x===0||x===N-1||y===0||y===N-1)&&v>0)edge++}
 if(!n||edge)throw Error('bad output alpha '+p+' '+n+' '+edge);
 return {corePixels:n,alphaBounds:[l,t,r-l+1,b-t+1],borderAlphaPixels:edge};
}
function buildFrame(name,c,N,scale,anchor,mode,opts={}){
 const [x,y,w,h]=c.sourceRect, [gx,gy,gw,gh]=c.gridRect;
 const [ax,ay]=anchor;
 let left,top;
 // Source-space anchor: preserve original within-row position for motion; other objects center on alpha bbox.
 if(mode==='actor'||mode==='fx'){
  const [ox,oy]=opts.sourceAnchor;
  left=Math.round(ax+(x-ox)*scale);top=Math.round(ay+(y-oy)*scale);
 }else{
  const [cx,cy,cw,ch]=c.core;
  left=Math.round(ax+(x-(cx+cw/2))*scale);
  top=Math.round(ay+(y-(mode==='ground'?cy+ch:cy+ch/2))*scale);
 }
 const ow=Math.max(1,Math.round(w*scale)),oh=Math.max(1,Math.round(h*scale));
 if(left<3||top<3||left+ow>N-3||top+oh>N-3)throw Error('frame bounds '+name+' '+c.sourceIndex+' '+[left,top,ow,oh,N]);
 const out=path.join(tmp,name+'-'+c.sourceIndex+'-'+N+'.png');
 // Technical alpha cleanup of low-opacity color noise; keep soft glow/steam with lower threshold.
 const trimLevel=(name==='regional-fx'||name==='forge-wraith')?'2%,100%':'5%,100%';
 sh(source(name),'-crop',w+'x'+h+'+'+x+'+'+y,'+repage','-channel','A','-level',trimLevel,'+channel','-resize',ow+'x'+oh+'!','-background','none','-gravity','NorthWest','-extent',N+'x'+N+'-'+left+'-'+top,'-strip','PNG32:'+out);
 // Remove a disconnected fragment of the adjoining badge from the trophy crop.
 if(name==='emblems-trophy'&&c.sourceIndex===5&&N===320){
   const cleaned=out+'.clean.png';
   sh(out,'(','+clone','-alpha','extract','-fill','black','-draw','rectangle 12,147 36,180',')','-alpha','off','-compose','CopyOpacity','-composite','-strip','PNG32:'+cleaned);
   fs.renameSync(cleaned,out);
 }
 const v=verify(out,N);
 return {out,source:'source/'+name+'.png',sourceIndex:c.sourceIndex,sourceRect:c.sourceRect,sourceCoreBounds:c.core,sourceCoreAtCut:c.edge,sourceScale:Math.round(scale*10000)/10000,pivot:anchor,...v};
}
function atlas(file,frames,cols,rows,N){
 const args=['-size',cols*N+'x'+rows*N,'xc:none'];for(let i=0;i<frames.length;i++){args.push(frames[i].out,'-geometry','+'+(i%cols*N)+'+'+(Math.floor(i/cols)*N),'-composite')}
 // Lossless WebP; transparency preserved; each image separate from source masters.
 args.push('-strip','-define','webp:lossless=true','-define','webp:method=5','-quality','100',file);sh(...args);
 if(size(file).join()!==[cols*N,rows*N].join())throw Error('atlas dimensions '+file);
 return info(file);
}
function exportPng(frame,p){fs.copyFileSync(frame.out,p);return info(p)}
function previewGif(name,frames,N,ms){
 const p=at('previews/'+name+'.gif');const args=['-loop','0'];
 for(let i=0;i<frames.length;i++)args.push('-delay',String(Math.max(1,Math.round(ms[i]/10))),frames[i].out);
 args.push('-background','#302b27','-alpha','remove','-alpha','off','-resize',N+'x'+N+'!',p);sh(...args);
 M.previews.push({file:rel(p),bytes:fs.statSync(p).size,sha256:hash(p),dimensions:[N,N],notes:'isolated sequence preview; not live combat'});
}
function clip(frames,durations,other={}){return {frames,durationMs:durations,loop:false,...other}}
const actorSpecs=[
 ['cinder-mite','Cinder Mite',256,62,'ember spit',false],
 ['basalt-shell','Basalt Shell',256,98,'head ram, shell guard',false],
 ['forge-wraith','Forge Wraith',256,112,'ember cast',false],
 ['brass-jackal','Brass Jackal',256,91,'crouch and pounce',false],
 ['crucible-warden','Crucible Warden',320,186,'furnace fist and heat pulse',true]
];
const actorFrames={};
for(const [name,title,N,height,attack,boss] of actorSpecs){
 const s=scan(name),pivot=[N/2,N-(boss?24:20)],rowBottom=[];
 for(let row=0;row<s.rows;row++)rowBottom.push(Math.max(...s.cells.filter(c=>c.row===row).map(c=>c.core[1]+c.core[3])));
 // Use one source-to-runtime scale, row ground baselines and nominal cell centers. Never scale frame by frame.
 const anchors=s.cells.map(c=>[(c.col+.5)*s.w/s.cols,rowBottom[c.row]]);
 let scale=Infinity;
 s.cells.forEach((c,i)=>{const [x,y,w,h]=c.sourceRect,[ox,oy]=anchors[i];for(const [distance,limit] of [[ox-x,pivot[0]-10],[x+w-ox,N-pivot[0]-10],[oy-y,pivot[1]-10],[y+h-oy,N-pivot[1]-8]])if(distance>0)scale=Math.min(scale,limit/distance);});
 const frames=s.cells.map((c,i)=>buildFrame(name,c,N,scale,pivot,'actor',{sourceAnchor:anchors[i]}));actorFrames[name]=frames;
 const p=at('runtime/actors/'+name+'.webp'),a=atlas(p,frames,s.cols,s.rows,N);
 const rec={id:id(name),name:title,kind:boss?'boss':'creature',...a,source:'source/'+name+'.png',cell:[N,N],grid:[s.cols,s.rows],pivot,sourceScale:scale,baseline:'row-level source alpha-core bottoms; no per-frame scaling',facing:'left',mirrorPolicy:'not enabled by default; canonical enemy on right',displayHeightReferencePx:height,heroHeightReferencePx:112,attackDescription:attack,frames:frames.map(({out,...f},i)=>({...f,index:i,rect:[i%s.cols*N,Math.floor(i/s.cols)*N,N,N]})),clips:{
 idle:clip([0,1,2,3,4],[180,160,200,160,180],{loop:true}),
 approach:clip([5,6,7,8,9],[125,125,125,125,125],{loop:true}),
 attack:clip([10,11,12,13,14],[115,140,170,100,180],{contactIndex:3,windupIndices:[0,1,2],recoveryIndices:[4],event:'authoritative_hit'}),
 ...(boss?{telegraph:clip([15,16,17],[200,220,230],{event:'authoritative_special_warning'}),special:clip([15,16,17,18,19],[170,190,190,140,200],{contactIndex:3,event:'authoritative_special_hit'}),cooldown:clip([19,20,21],[200,240,240],{holdLast:true}),hurt:clip([22,23,24],[110,150,160]),defeat:clip([25,26,27,28,29],[150,180,200,230,600],{holdLast:true})}:{guard:clip([15,16],[140,240],{holdLast:true}),hurt:clip([17,18,19],[100,130,170]),defeat:clip([20,21,22,23,24],[140,160,180,200,550],{holdLast:true})})
 },effects:boss?{special:'heat_pulse'}:name==='forge-wraith'||name==='cinder-mite'?{attack:'forge_sparks'}:{attack:null},qa:{geometry:'validated alpha borders and nonempty cells',identity:'reviewed source sheet',runtime:'not integrated or tested'}};
 const portrait=at('runtime/portraits/'+name+'.png');const c=s.cells[0],ps=Math.min(108/c.sourceRect[2],108/c.sourceRect[3]);const pf=buildFrame(name,c,128,ps,[64,64],'center');rec.portrait=exportPng(pf,portrait);M.actors[rec.id]=rec;
 const seq=boss?[...rec.clips.idle.frames,...rec.clips.approach.frames,...rec.clips.attack.frames,...rec.clips.special.frames,...rec.clips.cooldown.frames,...rec.clips.hurt.frames,...rec.clips.defeat.frames]:[...rec.clips.idle.frames,...rec.clips.approach.frames,...rec.clips.attack.frames,...rec.clips.guard.frames,...rec.clips.hurt.frames,...rec.clips.defeat.frames];
 previewGif(name+'-motion',seq.map(i=>frames[i]),192,seq.map((i,k)=>k===seq.length-1?650:140));
 qa.push([name,frames.length,frames.reduce((r,f)=>r+f.sourceCoreAtCut,0)]);
 console.log('Actor',name,frames.length,a.bytes);
}
const groups=[
 {name:'equipment',kind:'item_icon',N:128,cols:4,items:['Cindersteel Sword','Basalt Hammer','Brassbolt Bow','Furnace Staff','Forge Spark Wand','Crucible Helm','Smelter Coat','Basalt Legguards','Riveted Gloves','Ashstep Boots','Ember Loop','Coalheart Pendant']},
 {name:'resources',kind:'item_icon',N:128,cols:5,items:['Cinder Iron','Ember Steel','Basalt Plate','Slag Pearl','Heatstone','Brass Cog','Smelter Flux','Furnace Glass','Warden Core','Ashglass Stabilizer']},
 {name:'provisions',kind:'item_icon',N:128,cols:4,items:['Tome of Furnace Strike','Tome of Heat Ward','Tome of Tempered Resolve','Cinderwake Insignia','Founder’s Crucible Token','Crucible Coolant','Ashward Tonic','Forgehand Skillet']},
 {name:'props',kind:'prop',N:192,cols:4,items:['Basalt Boulder','Iron Ore Node','Ore Minecart','Ore Basket','Brass Gear Machinery','Forge Bellows','Iron Anvil','Tongs Tool Rack','Small Furnace','Brass Brazier','Pipe Assembly','Slag Trough','Coolant Barrel','Smith Workbench','Timber Barricade','Steel Walkway']},
 {name:'outposts',kind:'outpost',N:384,cols:3,items:['Camp','Staffed Workshop','Improved Outpost'],uniform:true},
];
const slug=t=>t.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,'_').replace(/_$/,'');
const framesByGroup={};
function spriteId(g,t){return prefix+(g.kind==='prop'?'prop_':g.kind==='outpost'?'outpost_':'')+slug(t)}
function group(g){const s=scan(g.name),N=g.N,pad=N===128?9:16,ground=g.kind==='prop'||g.kind==='outpost',pivot=ground?[N/2,N-pad]:[N/2,N/2],scale0=Math.min(...s.cells.map(c=>Math.min((N-2*pad)/c.sourceRect[2],(N-2*pad)/c.sourceRect[3])));
 const frames=s.cells.map(c=>buildFrame(g.name,c,N,g.uniform?scale0:Math.min((N-2*pad)/c.sourceRect[2],(N-2*pad)/c.sourceRect[3]),pivot,ground?'ground':'center'));
 framesByGroup[g.name]=frames;
 const p=at('runtime/atlases/'+g.name+'.webp'),a=atlas(p,frames,g.cols,Math.ceil(frames.length/g.cols),N);M.atlases.push({id:g.name,kind:g.kind,...a,cell:[N,N],grid:[g.cols,Math.ceil(frames.length/g.cols)]});
 frames.forEach(({out,...f},i)=>{const t=g.items[i],k=spriteId(g,t),rec={id:k,name:t,kind:g.kind,atlas:rel(p),rect:[i%g.cols*N,Math.floor(i/g.cols)*N,N,N],...f};
 if(g.kind==='item_icon')rec.individual=exportPng(frames[i],at('runtime/icons/'+k+'.png'));
 if(g.kind==='outpost')rec.individual=exportPng(frames[i],at('runtime/outposts/'+k+'.png'));
 M.sprites[k]=rec;});
 qa.push([g.name,frames.length,frames.reduce((s,f)=>s+f.sourceCoreAtCut,0)]);console.log('Atlas',g.name,frames.length,a.bytes);
}
for(const g of groups)group(g);
// Dedicated body and portrait atlases. Body scale shared across all three (drawn identity).
const npc=scan('npc'),npcs=['Guide','Smelting Specialist','Trader'];for(const [row,N,kind] of [[0,256,'npc_body'],[1,192,'npc_portrait']]){
 const cells=npc.cells.filter(c=>c.row===row),pad=12,w=kind==='npc_body'?N-24:N-24,scale0=Math.min(...cells.map(c=>Math.min(w/c.sourceRect[2],w/c.sourceRect[3])));
 const pivot=row?[N/2,N/2]:[N/2,N-pad],frames=cells.map(c=>buildFrame('npc',c,N,row?Math.min(w/c.sourceRect[2],w/c.sourceRect[3]):scale0,pivot,row?'center':'ground'));
 const p=at('runtime/atlases/'+kind+'.webp'),a=atlas(p,frames,3,1,N);
 M.atlases.push({id:kind,kind,...a,cell:[N,N],grid:[3,1]});framesByGroup[kind]=frames;
 frames.forEach(({out,...f},i)=>{const k=prefix+'npc_'+slug(npcs[i])+(row?'_portrait':'_body');M.sprites[k]={id:k,name:npcs[i],kind,atlas:rel(p),rect:[i*N,0,N,N],...f,roleId:prefix+'npc_'+slug(npcs[i]),identityStatus:'proposed role; no canonical name assigned'};if(row)M.sprites[k].individual=exportPng(frames[i],at('runtime/portraits/'+k+'.png'))});
}
// Achievement #4 replaced with creature-specific art; source atlas retained as master.
const em=scan('emblems-trophy'),replacement=scan('forged-in-fire'),emNames=['First Heat','Steel in the Ash','A Furnace Never Sleeps','Forged in Fire','Furnacebreaker'];
const emFrames=emNames.map((t,i)=>{const name=i===3?'forged-in-fire':'emblems-trophy',cell=i===3?replacement.cells[0]:em.cells[i],N=128;return buildFrame(name,cell,N,Math.min(108/cell.sourceRect[2],108/cell.sourceRect[3]),[64,64],'center')});
const ep=at('runtime/atlases/achievements.webp'),einfo=atlas(ep,emFrames,5,1,128);M.atlases.push({id:'achievements',kind:'achievement',...einfo,cell:[128,128],grid:[5,1]});framesByGroup.achievements=emFrames;
emFrames.forEach(({out,...f},i)=>{const k='pr_a'+String(i+6).padStart(3,'0');M.sprites[k]={id:k,name:emNames[i],kind:'achievement_emblem',atlas:rel(ep),rect:[i*128,0,128,128],...f,individual:exportPng(emFrames[i],at('runtime/icons/'+k+'.png'))}});
const tc=em.cells[5],tf=buildFrame('emblems-trophy',tc,320,Math.min(290/tc.sourceRect[2],290/tc.sourceRect[3]),[160,304],'ground');
M.sprites[prefix+'warden_trophy']={id:prefix+'warden_trophy',name:'Crucible Warden trophy',kind:'placeable_trophy',...(({out,...f})=>f)(tf),individual:exportPng(tf,at('runtime/outposts/warden-trophy.png')),notInventoryItem:true};
framesByGroup.trophy=[tf];
// FX: common scale and source-space frame centers per row to preserve expansion, no normalization by size.
const fx=scan('regional-fx'),fxNames=['mining_impact','forge_sparks','quench_steam','heat_pulse'],fn=192,fxFrames=[];
for(let row=0;row<4;row++){
 const cells=fx.cells.filter(c=>c.row===row),pivot=[96,96],anchors=cells.map(c=>[c.gridRect[0]+c.gridRect[2]/2,c.gridRect[1]+c.gridRect[3]/2]);
 let scale=Infinity;cells.forEach((c,i)=>{const [x,y,w,h]=c.sourceRect,[ox,oy]=anchors[i];for(const d of [ox-x,x+w-ox,oy-y,y+h-oy])if(d>0)scale=Math.min(scale,84/d)});
 const f=cells.map((c,i)=>buildFrame('regional-fx',c,fn,scale,pivot,'fx',{sourceAnchor:anchors[i]}));fxFrames.push(...f);
 M.regionalFx[fxNames[row]]={id:prefix+'fx_'+fxNames[row],frames:f.map((r,j)=>({index:row*4+j,rect:[j*fn,row*fn,fn,fn],...(({out,...v})=>v)(r)})),durationMs:[110,130,160,180],loop:false,reducedMotion:'use peak still or omit',eventOnly:true};
 previewGif(fxNames[row]+'-fx',f,160,[110,130,160,180]);}
const fxP=at('runtime/atlases/regional-fx.webp'),a=atlas(fxP,fxFrames,4,4,fn);M.atlases.push({id:'regional-fx',kind:'fx',...a,cell:[fn,fn],grid:[4,4]});for(const v of Object.values(M.regionalFx))v.atlas=rel(fxP);framesByGroup['regional-fx']=fxFrames;
// Build readable review sheets. Actual sprites displayed on flat neutral without hidden transparent RGB.
const preview=(file,files,cols,geometry,bg='#38332e')=>{const p=at('previews/'+file);sh('montage',...files,'-background',bg,'-alpha','remove','-alpha','off','-tile',cols+'x','-geometry',geometry+'+6+6','-quality','87',p);M.previews.push({...info(p),notes:'art preview; not live-game screenshot'});};
preview('inventory-48px.webp',[...framesByGroup.equipment,...framesByGroup.resources,...framesByGroup.provisions].map(f=>f.out),6,'48x48');
preview('inventory-128px.webp',[...framesByGroup.equipment,...framesByGroup.resources,...framesByGroup.provisions].map(f=>f.out),6,'128x128');
preview('npc-kits.webp',[...framesByGroup.npc_body,...framesByGroup.npc_portrait].map(f=>f.out),3,'192x192');
preview('outpost-stages.webp',framesByGroup.outposts.map(f=>f.out),3,'300x300');
preview('emblems-trophy.webp',[...emFrames,tf].map(f=>f.out),3,'192x192');
preview('creature-roster.webp',actorSpecs.map(([k])=>actorFrames[k][0].out),5,'192x192');
preview('environment-overview.webp',M.backgrounds.slice(0,5).map(x=>at(x.file)),2,'480x270');
preview('props.webp',framesByGroup.props.map(f=>f.out),4,'192x192');
// Stage placement mockups: no hero proxy, enemy alone on proposed baseline.
for(const [actor,stage,cellSize,x] of [['brass-jackal','crucible-depths',245,.75],['crucible-warden','warden-sanctum',400,.73]]){
 const bg=at('runtime/backgrounds/'+stage+'.webp'),f=actorFrames[actor][0],p=at('previews/'+actor+'-stage.webp'),d=path.join(tmp,actor+'-stage.png'),N=actor==='crucible-warden'?320:256;
 sh(f.out,'-resize',cellSize+'x'+cellSize+'!',d);
 sh(bg,d,'-geometry','+'+Math.round(1280*x-f.pivot[0]*cellSize/N)+'+'+Math.round(720*.80-f.pivot[1]*cellSize/N),'-composite','-quality','88',p);M.previews.push({...info(p),notes:'art-only composition for baseline review; missing real hero/controls intentionally'});
}
M.validation={actorCount:Object.keys(M.actors).length,actorFrameCount:Object.values(M.actors).reduce((sum,a)=>sum+a.frames.length,0),inventoryIcons:Object.values(M.sprites).filter(s=>s.kind==='item_icon').length,achievementEmblems:Object.values(M.sprites).filter(s=>s.kind==='achievement_emblem').length,props:Object.values(M.sprites).filter(s=>s.kind==='prop').length,npcKits:3,fxClips:Object.keys(M.regionalFx).length,sourceCoreAtCut:qa,frameAlphaBorder:'verified for each exported cell',integrated:false};
fs.writeFileSync(at('manifest.json'),JSON.stringify(M,null,2)+'\n');
console.log('Finished',M.validation);
fs.rmSync(tmp,{recursive:true,force:true});
