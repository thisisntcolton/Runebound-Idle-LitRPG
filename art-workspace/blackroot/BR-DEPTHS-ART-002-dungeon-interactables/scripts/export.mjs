import fs from 'node:fs';
import path from 'node:path';
import {execFileSync as run} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),at=f=>path.join(root,f);
const sh=(...a)=>run('magick',a,{maxBuffer:80e6});
const size=p=>sh('identify','-format','%w %h\n',p).toString().trim().split('\n')[0].split(' ').map(Number);
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const info=f=>({file:f,dimensions:size(at(f)),bytes:fs.statSync(at(f)).size,sha256:hash(at(f))});
const load=p=>{let [w,h]=size(p);return{w,h,b:sh(p,'-alpha','on','-depth','8','rgba:-')}};
function blank(w,h,c=[0,0,0,0]){const b=Buffer.alloc(w*h*4);for(let i=0;i<b.length;i+=4)for(let k=0;k<4;k++)b[i+k]=c[k];return{w,h,b}}
function copy(dst,s,x,y){for(let yy=0;yy<s.h;yy++)for(let xx=0;xx<s.w;xx++){let a=(yy*s.w+xx)*4,dx=x+xx,dy=y+yy;if(dx<0||dy<0||dx>=dst.w||dy>=dst.h||!s.b[a+3])continue;s.b.copy(dst.b,(dy*dst.w+dx)*4,a,a+4)}}
function crop(s,x,y,w,h){let o=blank(w,h);for(let j=0;j<h;j++)s.b.copy(o.b,j*w*4,((y+j)*s.w+x)*4,((y+j)*s.w+x+w)*4);return o}
function nearest(s,w,h){let o=blank(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let q=(Math.min(s.h-1,Math.floor((y+.5)*s.h/h))*s.w+Math.min(s.w-1,Math.floor((x+.5)*s.w/w)))*4;s.b.copy(o.b,(y*w+x)*4,q,q+4)}return o}
function save(im,f){run('magick',['-size',im.w+'x'+im.h,'-depth','8','rgba:-','-strip','PNG32:'+at(f)],{input:im.b,maxBuffer:80e6});return info(f)}
for(let d of ['runtime','previews','design'])fs.mkdirSync(at(d),{recursive:true});
const gates=['closed','opening_1','opening_2','open'],sw=['inactive','transition_1','transition_2','active'],trap=['dormant','warning','active','recovery'],treas=['closed','opening','open_unclaimed','claimed_empty'],breaks=['intact','damaged','breaking','destroyed'],nodes=['full','partly_depleted','nearly_depleted','depleted'];
// State names and timing are a presentation contract, not registered game object IDs.
const specs=[
 ['gates',128,'gate',gates,[['iron_portcullis',112,108],['wooden_double_gate',112,108],['stone_seal',112,108],['root_gate',112,108]]],
 ['switches',128,'switch',sw,[['lever',44,44],['pressure_plate',42,36],['rune_lock',48,55],['checkpoint_dais',110,108]]],
 ['mechanical-traps',96,'trap',trap,[['spike_plate',64,64],['dart_emitter_east',74,54],['floor_blade',64,60],['rubble_fall',66,66]]],
 ['elemental-traps',96,'trap',trap,[['poison_vent',60,70],['root_snare',64,72],['pendulum_blade',80,76],['fire_vent',64,74]]],
 ['treasure',96,'treasure',treas,[['wooden_chest',50,48],['iron_chest',54,50],['boss_coffer',65,60],['stone_reliquary',80,56]]],
 ['breakables',80,'breakable',breaks,[['barrel',36,44],['crate',42,44],['urn',36,45],['root_barricade',68,54]]],
 ['harvest-nodes',80,'resource',nodes,[['copper_node',46,40],['crystal_node',46,58],['cave_mushrooms',44,42],['silk_cocoon',62,62]]],
 ['pickups-fx',64,'mixed',null,[['gold_pickup',26,26],['reward_pickup',26,26],['reward_sparkle',46,46],['hazard_warning',52,52]]]
];
const M={packId:'BR-DEPTHS-ART-002',version:'1.0.0',game:'Blackroot',chapter:'Rootbound Warrens',status:'art_ready_for_engine_pilot',mainBaseline:'7cd81fecc799218c5e8d68c1d1541f6a2deda41c',environmentPack:'BR-DEPTHS-ART-001',tileSizeHint:32,sourceMasters:[],atlases:[],objects:[],clips:[],pickups:[],previews:[],design:[],notes:['Four authored state images per object; no animation has gameplay authority.','All sprite IDs are proposed visual keys only.','Existing Blackroot Depths roadmap describes unimplemented design.','One front-facing view; dart local cue faces east, not a directional projectile atlas.']};
for(let f of fs.readdirSync(at('source-art')).sort())M.sourceMasters.push(info('source-art/'+f));
const frames=new Map(), counts={};
function splitCuts(p,dim,n){let out=[0];for(let i=1;i<n;i++){let pos=Math.round(dim*i/n),r=Math.round(dim/n*.15),best=pos,cost=Infinity;for(let k=pos-r;k<=pos+r;k++){let c=(p[k-1]||0)+(p[k]||0)+(p[k+1]||0)+Math.abs(k-pos)*.12;if(c<cost){cost=c;best=k}}out.push(best)}out.push(dim);return out}
function grids(s){let py=Array(s.h).fill(0);for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.b[(y*s.w+x)*4+3]>=140)py[y]++;
 let yc=splitCuts(py,s.h,4),out=[];
 for(let j=0;j<4;j++){let px=Array(s.w).fill(0);for(let y=yc[j];y<yc[j+1];y++)for(let x=0;x<s.w;x++)if(s.b[(y*s.w+x)*4+3]>=140)px[x]++;let xc=splitCuts(px,s.w,4);out.push(Array.from({length:4},(_,i)=>[xc[i],yc[j],xc[i+1]-xc[i],yc[j+1]-yc[j]]))}
 return out}
function extract(s,g,t,allowParticles){let q=crop(s,...g),w=q.w,h=q.h,seen=new Uint8Array(w*h),parts=[],max=0;for(let i=3;i<q.b.length;i+=4)max=Math.max(max,q.b[i]);
 // Dim FX can have low alpha: keep visible authored core, not the surrounding low-opacity matte.
 t=Math.min(t,Math.max(15,Math.floor(max*.63)));
 for(let i=0;i<w*h;i++){if(q.b[i*4+3]<t)q.b.fill(0,i*4,i*4+4);else q.b[i*4+3]=255}
 // Suppress isolated matte speckle using connected alpha components. FX retain authored particles.
 for(let i=0;i<w*h;i++){if(seen[i]||!q.b[i*4+3])continue;seen[i]=1;let arr=[i];for(let k=0;k<arr.length;k++){let a=arr[k],x=a%w,y=Math.floor(a/w);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let nx=x+dx,ny=y+dy,j=ny*w+nx;if(nx<0||ny<0||nx>=w||ny>=h||seen[j]||!q.b[j*4+3])continue;seen[j]=1;arr.push(j)}}parts.push(arr)}
 const largest=Math.max(...parts.map(a=>a.length)),min=allowParticles?3:Math.max(9,Math.round(largest*.0012));let removed=0;
 for(let p of parts)if(p.length<min){removed+=p.length;for(let i of p)q.b.fill(0,i*4,i*4+4)}
 let l=w,r=-1,top=h,b=-1,edges=0,solid=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(!q.b[(y*w+x)*4+3])continue;l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);b=Math.max(b,y);solid++;if(x===0||x===w-1||y===0||y===h-1)edges++}
 if(!solid)throw Error('empty cell '+g);let left=w,right=-1;for(let y=Math.floor(b-(b-top)*.33);y<=b;y++)for(let x=l;x<=r;x++)if(q.b[(y*w+x)*4+3]){left=Math.min(left,x);right=Math.max(right,x)}
 let pivotX=(left+right+1)/2,pivotY=b+1;
 // Horizontal anchoring uses footprint (bottom third) rather than action effect bounding box, vertically ground aligned.
 return {im:crop(q,l,top,r-l+1,b-top+1),bounds:[g[0]+l,g[1]+top,r-l+1,b-top+1],grid:g,origin:[pivotX-l,pivotY-top],threshold:t,removedPixels:removed,sourceCoreAtCut:edges,sourceMaxAlpha:max}
}
function getRow(name,src,grid,row,mw,mh,N,kind){
 let fx=name==='pickups-fx'&&row>=2, cells=[];
 for(let i=0;i<4;i++)cells.push(extract(src,grid[row][i],fx?65:142,fx||name==='mechanical-traps'||name==='elemental-traps'));
 const pivot=fx?[N/2,N/2]:[N/2,N-5];
 if(fx){ // Align effect centers to the original cell, keeping expansion/contraction in the same place.
  for(let c of cells){let [gx,gy,gw,gh]=c.grid,[bx,by]=c.bounds;c.origin=[gx+gw/2-bx,gy+gh/2-by]}
 }
 const maxW=Math.max(...cells.map(c=>c.im.w)),maxH=Math.max(...cells.map(c=>c.im.h));
 let scale=Math.min(mw/maxW,mh/maxH);
 for(let c of cells){let [ox,oy]=c.origin;for(let [d,max] of [[ox,pivot[0]-3],[c.im.w-ox,N-pivot[0]-3],[oy,pivot[1]-3],[c.im.h-oy,N-pivot[1]-3]])if(d>0)scale=Math.min(scale,max/d)}
 return cells.map((c,i)=>{let w=Math.max(1,Math.round(c.im.w*scale)),h=Math.max(1,Math.round(c.im.h*scale)),x=Math.round(pivot[0]-c.origin[0]*scale),y=Math.round(pivot[1]-c.origin[1]*scale),im=blank(N,N);copy(im,nearest(c.im,w,h),x,y);
 return {im,meta:{index:i,rect:[i*N,row*N,N,N],pivot,sourceRect:c.bounds,sourceGrid:c.grid,sourceCoreAtCut:c.sourceCoreAtCut,sourceThreshold:c.threshold,sourceNoisePixelsRemoved:c.removedPixels,sourceMaxAlpha:c.sourceMaxAlpha,scale,visualExtent:[x,y,w,h]}}})
}
// Distinct pickup sprites are individual, no shared animation scale required.
const pickupNames=['gold_coins','silver_coins','copper_ore','crystal_shard','iron_key','rune_token','rolled_parchment','treasure_sack'];
for(const [name,N,kind,states,rows] of specs){
 const srcFile='source-art/'+name+'.png',src=load(at(srcFile)),grid=grids(src),atlas=blank(4*N,4*N),file='runtime/'+name+'.png',previewRows=[];
 for(let j=0;j<4;j++){
  let [id,mw,mh]=rows[j];let row=getRow(name,src,grid,j,mw,mh,N,kind);
  if(name==='pickups-fx'&&j<2){for(let i=0;i<4;i++){let c=row[i];let key=pickupNames[j*4+i];copy(atlas,c.im,i*N,j*N);frames.set(key,[c.im]);M.pickups.push({id:'br_depths_pickup_'+key,name:key,atlas:file,...c.meta,source:srcFile,authority:'visual only; no loot ID or value'})}previewRows.push({name:'pickups '+(j+1),row:j,states:pickupNames.slice(j*4,j*4+4)});continue}
  let fx=name==='pickups-fx',rec={id:'br_depths_'+id,name:id,kind:fx?'effect':kind,atlas:file,source:srcFile,pivot:row[0].meta.pivot,frames:[],authority:'simulation chooses states; no collision, damage, reward or save authority'};
  let labels=fx?['start','rise','peak','fade']:states;
  let duration=fx?[100,110,130,160]:kind==='gate'?[0,110,110,0]:kind==='switch'?[0,120,120,0]:kind==='trap'?[0,0,0,0]:kind==='treasure'?[0,120,0,0]:kind==='breakable'?[0,0,110,0]:[0,0,0,0];
  for(let i=0;i<4;i++){let c=row[i];copy(atlas,c.im,i*N,j*N);rec.frames.push({...c.meta,state:labels[i],suggestedVisualDurationMs:duration[i]||null})}
  rec.playback=fx?'one-shot sparkle or pulse on engine request':kind==='gate'?'0 → 1 → 2 → 3 on authorized open; reverse only on authorized close':kind==='switch'?'0 → 1 → 2 → 3; restore actual saved state; reverse only where allowed':kind==='trap'?'dormant → warning → active → recovery; host owns duration and reset; rubble may stay settled':kind==='treasure'?'0 → 1 → 2, hold until claimed, then 3; never replay unclaimed after claim':kind==='resource'?'select frame from actual resource stage; do not loop':'select damage stages, hold debris until host removes or resets';
  if(fx){rec.loop=id==='hazard_warning';M.clips.push(rec)}else{rec.loop=false;M.objects.push(rec)}
  frames.set(id,row.map(c=>c.im));previewRows.push({name:id,row:j,states:labels});
 }
 M.atlases.push({...save(atlas,file),kind,cell:[N,N],grid:[4,4]});
 const out='previews/'+name+'-contact.webp';sh(at(file),'-background','#282320','-alpha','remove','-alpha','off','-filter','point','-resize','200%','-quality','92',at(out));M.previews.push({...info(out),kind:'runtime contact sheet'});
 if(name!=='pickups-fx'){
  let temps=[];for(let i=0;i<4;i++){let im=blank(4*N,N,[40,35,30,255]);for(let j=0;j<4;j++)copy(im,frames.get(rows[j][0])[i],j*N,0);let f='previews/.temp-'+name+i+'.png';save(im,f);temps.push(f)}
  let gif='previews/'+name+'-motion.gif';sh('-loop','0',...temps.flatMap((f,i)=>['-delay',String([55,20,40,70][i]),at(f)]),'-filter','point','-resize','200%',at(gif));for(let f of temps)fs.rmSync(at(f));M.previews.push({...info(gif),kind:'four-state demonstration; GIF repeats for review only'});
 }
}
// Separate FX motion preview.
let temp=[];for(let i=0;i<4;i++){let im=blank(128,64,[40,35,30,255]);for(let [j,k] of ['reward_sparkle','hazard_warning'].entries())copy(im,frames.get(k)[i],j*64,0);let f='previews/.temp-fx'+i+'.png';save(im,f);temp.push(f)}sh('-loop','0',...temp.flatMap(f=>['-delay','15',at(f)]),'-filter','point','-resize','300%',at('previews/effects-motion.gif'));for(let f of temp)fs.rmSync(at(f));M.previews.push({...info('previews/effects-motion.gif'),kind:'two effect sequences, demo timing'});
// Palette-matched context: actual previous pack terrain, not an engine screenshot. Flag dependency, no copied input file.
const envIndex=process.argv.indexOf('--environment'), env=envIndex>=0?path.resolve(process.argv[envIndex+1]):path.join(root,'../BR-DEPTHS-ART-001-rootbound-warrens');
const terrainFile=path.join(env,'runtime/terrain.png');
if(!fs.existsSync(terrainFile))throw Error('Provide BR-DEPTHS-ART-001 folder via --environment <path>');
const terrain=load(terrainFile),context=blank(1024,624,[24,20,18,255]);
const examples=[
 ['iron_portcullis',0,'chipped_flagstone','Closed passage'],['iron_portcullis',3,'chipped_flagstone','Open passage'],
 ['checkpoint_dais',0,'moss_paving','Inactive checkpoint'],['checkpoint_dais',3,'moss_paving','Earned checkpoint'],
 ['spike_plate',1,'cave_stone','Warning: spikes'],['spike_plate',2,'cave_stone','Active: spikes'],
 ['wooden_chest',2,'packed_earth','Unclaimed treasure'],['wooden_chest',3,'packed_earth','Claimed treasure'],
 ['root_snare',1,'root_mat','Snare warning'],['root_snare',2,'root_mat','Snare active'],
 ['copper_node',0,'excavation_rubble','Rich copper'],['copper_node',3,'excavation_rubble','Depleted copper']
];
const matIds=['packed_earth','chipped_flagstone','cave_stone','moss_paving','charcoal_brick','excavation_rubble','damp_slate','shallow_water','sandy_gravel','bone_soil','root_mat','wall_masonry'];
for(let i=0;i<examples.length;i++){let [id,state,mat,label]=examples[i],cell=blank(248,180,[37,30,26,255]);for(let y=0;y<5;y++)for(let x=0;x<8;x++){let r=matIds.indexOf(y===0?'wall_masonry':mat),v=(x*3+y*11+i)%4;copy(cell,crop(terrain,v*32,r*32,32,32),x*32,y*32)}
 let s=frames.get(id)[state];copy(cell,s,124-s.w/2,145-(s.h-5));copy(context,cell,(i%4)*256+4,Math.floor(i/4)*208+4)}
save(context,'previews/.context.png');const labels=examples.flatMap((e,i)=>['-annotate','+'+((i%4)*256+9)+'+'+(Math.floor(i/4)*208+195),e[3]]);sh(at('previews/.context.png'),'-font','DejaVu-Sans','-pointsize','14','-fill','#eedab9',...labels,'-quality','92',at('previews/warrens-state-showcase.webp'));fs.rmSync(at('previews/.context.png'));M.previews.push({...info('previews/warrens-state-showcase.webp'),kind:'sprites on the previous pack terrain; art mockup, not game screenshot'});
M.previewDependencies=[{pack:'BR-DEPTHS-ART-001',file:'runtime/terrain.png',sha256:hash(terrainFile)}];
const contract='design/interaction-contract.json';if(fs.existsSync(at(contract)))M.design.push({file:contract,bytes:fs.statSync(at(contract)).size,sha256:hash(at(contract))});
M.validation={stateFamilies:M.objects.length,objectFrames:M.objects.reduce((n,o)=>n+o.frames.length,0),effectClips:M.clips.length,effectFrames:M.clips.reduce((n,o)=>n+o.frames.length,0),pickups:M.pickups.length,sourceMasters:M.sourceMasters.length,atlasCount:M.atlases.length,cells:M.atlases.length*16,integrated:false};
fs.writeFileSync(at('manifest.json'),JSON.stringify(M,null,2)+'\n');console.log(M.validation);
