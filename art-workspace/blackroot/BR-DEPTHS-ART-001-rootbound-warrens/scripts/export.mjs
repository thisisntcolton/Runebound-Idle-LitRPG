import fs from 'node:fs';
import path from 'node:path';
import {execFileSync as exec} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'), at=f=>path.join(root,f);
const sh=(...a)=>exec('magick',a,{maxBuffer:80*1024*1024});
const size=p=>sh('identify','-format','%w %h\n',p).toString().trim().split('\n')[0].split(' ').map(Number);
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const info=f=>({file:f,dimensions:size(at(f)),bytes:fs.statSync(at(f)).size,sha256:hash(at(f))});
for(const d of ['runtime','previews','design'])fs.mkdirSync(at(d),{recursive:true});
const src=name=>'source-art/'+name+'.png', image=(f)=>{let [w,h]=size(at(f));return {w,h,b:sh(at(f),'-alpha','on','-depth','8','rgba:-')}};
const blank=(w,h,c=[0,0,0,0])=>{let b=Buffer.alloc(w*h*4);for(let i=0;i<b.length;i+=4)for(let k=0;k<4;k++)b[i+k]=c[k];return {w,h,b}};
const px=(im,x,y)=>[...im.b.subarray((y*im.w+x)*4,(y*im.w+x+1)*4)];
function put(im,x,y,c){if(x<0||x>=im.w||y<0||y>=im.h)return;const p=(y*im.w+x)*4;for(let i=0;i<4;i++)im.b[p+i]=c[i]}
function copy(dst,s,x,y){for(let yy=0;yy<s.h;yy++)for(let xx=0;xx<s.w;xx++){let c=px(s,xx,yy);if(c[3]===255)put(dst,x+xx,y+yy,c);else if(c[3]){let a=c[3]/255,old=px(dst,x+xx,y+yy);put(dst,x+xx,y+yy,[...c.slice(0,3).map((v,k)=>Math.round(old[k]*(1-a)+v*a)),255])}}}
function save(im,f){exec('magick',['-size',im.w+'x'+im.h,'-depth','8','rgba:-','-strip','PNG32:'+at(f)],{input:im.b,maxBuffer:80e6});return info(f)}
function crop(s,x,y,w,h){let o=blank(w,h);for(let j=0;j<h;j++){s.b.copy(o.b,j*w*4,((y+j)*s.w+x)*4,((y+j)*s.w+x+w)*4)}return o}
function nearest(s,w,h){let q=blank(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++)put(q,x,y,px(s,Math.min(s.w-1,Math.floor((x+.5)*s.w/w)),Math.min(s.h-1,Math.floor((y+.5)*s.h/h))));return q}
const ids=['packed_earth','chipped_flagstone','cave_stone','moss_paving','charcoal_brick','excavation_rubble','damp_slate','shallow_water','sandy_gravel','bone_soil','root_mat','wall_masonry'];
const M={packId:'BR-DEPTHS-ART-001',version:'1.0.0',status:'art_ready_for_engine_pilot',game:'Blackroot',chapter:'The Rootbound Warrens',layers:[1,10],baseline:'7cd81fecc799218c5e8d68c1d1541f6a2deda41c',reference:'docs/blackroot/BLACKROOT_DEPTHS_ROADMAP.md',sourceMasters:[],tileSize:32,atlas:[],tiles:[],sprites:[],clips:[],previews:[],design:[],notes:['All IDs are proposed art identifiers, not registered gameplay keys.','Original Blackroot-style overhead pixel art; no sprite controls collision or combat.','Nearest-neighbor, binary-alpha runtime PNGs. Geometry & placement proposed until engine pilot.','Source masters retained unchanged; raw concept is not a tile map.']};
for(let f of fs.readdirSync(at('source-art')).filter(f=>f.endsWith('.png')).sort())M.sourceMasters.push(info('source-art/'+f));
const texture=image(src('ground-textures')), tiles=[], terrain=blank(4*32,12*32);
const tileMap={};
function edgeNormalize(s,base){let out=blank(32,32);for(let y=0;y<32;y++)for(let x=0;x<32;x++){let e=Math.min(x,y,31-x,31-y),w=Math.min(1,e/4),a=px(s,x,y),b=px(base,x,y);put(out,x,y,[...a.slice(0,3).map((v,k)=>Math.round(v*w+b[k]*(1-w))),255])}
 // Set first/last columns and rows byte-identical, preserving seamless arbitrary variation borders.
 for(let y=0;y<32;y++){let a=px(out,0,y),b=px(out,31,y),c=a.map((v,k)=>Math.round((v+b[k])/2));put(out,0,y,c);put(out,31,y,c)}
 for(let x=0;x<32;x++){let a=px(out,x,0),b=px(out,x,31),c=a.map((v,k)=>Math.round((v+b[k])/2));put(out,x,0,c);put(out,x,31,c)}return out}
for(let i=0;i<12;i++){
 let x=Math.floor(i%4*texture.w/4),y=Math.floor(Math.floor(i/4)*texture.h/3),cw=Math.floor(texture.w/4),ch=Math.floor(texture.h/3),margin=9;
 let s=crop(texture,x+margin,y+margin,cw-margin*2,ch-margin*2),base=nearest(s,32,32),v=[];
 const subsets=[[.00,.00,.83],[.17,.00,.83],[.00,.17,.83],[.17,.17,.83]];
 for(let j=0;j<4;j++){const [dx,dy,scale]=subsets[j],im=nearest(crop(s,Math.floor(dx*s.w),Math.floor(dy*s.h),Math.floor(scale*s.w),Math.floor(scale*s.h)),32,32),q=edgeNormalize(im,base),key=ids[i]+'_'+j;v.push(q);tileMap[key]=q;copy(terrain,q,j*32,i*32);M.tiles.push({id:'br_depths_'+key,material:ids[i],variation:j,atlas:'runtime/terrain.png',rect:[j*32,i*32,32,32],source:src('ground-textures'),sourceRect:[x+margin,y+margin,cw-margin*2,ch-margin*2],walkability:'not assigned by art'})}tiles.push(v)
}
M.atlas.push({...save(terrain,'runtime/terrain.png'),kind:'terrain',cell:[32,32],grid:[4,12]});
const walls=blank(128,128),banks=blank(128,128),wallTiles=[],bankTiles=[];
for(let mask=0;mask<16;mask++){
 let w=blank(32,32),bank=blank(32,32),base=tiles[11][0],rock=tiles[2][0];
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){
  let c=px(base,x,y),floor=px(rock,x,y),d=[y,31-x,31-y,x],vs=d.map((v,i)=>(mask&(1<<i))?v:99),edge=Math.min(...vs),factor=.72;
  if(edge<2)factor=.45;else if(edge<4)factor=1.10;else if(vs[2]<10)factor=.71+(vs[2]/10)*.14;else if(edge<7)factor=.94;
  put(w,x,y,[...c.slice(0,3).map((v)=>Math.min(255,Math.round(v*factor))),255]);
  // Shore overlays occupy only bank boundary, with jagged native pixel edge; base water stays separate.
  let width=3+((x*13+y*7+mask)%3);if(edge<width){let f=edge===0?.62:edge===1?.78:.92;put(bank,x,y,[...floor.slice(0,3).map(v=>Math.round(v*f)),255])}
 }
 copy(walls,w,mask%4*32,Math.floor(mask/4)*32);copy(banks,bank,mask%4*32,Math.floor(mask/4)*32);wallTiles.push(w);bankTiles.push(bank);
 for(let [which,kind] of [['wall-edges','wall_edge'],['shoreline-edges','shoreline_edge']])M.tiles.push({id:'br_depths_'+kind+'_'+mask,atlas:'runtime/'+which+'.png',rect:[mask%4*32,Math.floor(mask/4)*32,32,32],edgeMask:mask,bitOrder:['north','east','south','west'],meaning:which==='wall-edges'?'adjacent walkable floor':'adjacent dry bank',walkability:'not assigned by art',source:'derived from '+src('ground-textures')})
}
M.atlas.push({...save(walls,'runtime/wall-edges.png'),kind:'wall_edges',cell:[32,32],grid:[4,4]},{...save(banks,'runtime/shoreline-edges.png'),kind:'shoreline_edges',cell:[32,32],grid:[4,4]});
const arch=[
 ['wall_straight_ew',64,40,'wall'],['wall_straight_ns',32,64,'wall'],['wall_corner_l',62,62,'wall'],['wall_junction_t',72,64,'wall'],
 ['wall_ruin_gap',64,40,'wall'],['stone_pillar',34,56,'occluder'],['arch_doorway',80,80,'occluder'],['mine_support_arch',80,72,'occluder'],
 ['iron_railing',64,34,'barrier'],['timber_railing',64,40,'barrier'],['cracked_column',32,58,'occluder'],['stone_buttress',48,60,'occluder'],
 ['fallen_root_beam',64,40,'prop'],['stone_lintel',72,64,'occluder'],['masonry_rubble',54,42,'prop'],['rocky_ledge',68,50,'occluder']
];
const props=[
 ['root_cluster',60,64,'occluder'],['moss_fern',30,26,'prop'],['hanging_roots',54,60,'foreground'],['mushroom_cluster',30,30,'prop'],
 ['minecart',48,40,'prop'],['crate_stack',46,42,'prop'],['copper_node_visual',44,38,'resource_candidate'],['fallen_logs',50,36,'prop'],
 ['bone_pile',34,26,'prop'],['broken_urns',32,36,'prop'],['goblin_equipment_debris',40,38,'prop'],['pickaxe_rope',34,30,'prop'],
 ['wet_stalagmites',56,56,'occluder'],['small_shrine',48,56,'prop'],['webbed_rocks',52,52,'occluder'],['spider_eggs',40,34,'prop']
];
const landmarks=[
 ['surface_entrance',112,112,'landmark'],['stairs_down',96,94,'landmark'],['stairs_up',96,94,'landmark'],
 ['checkpoint_dais',108,112,'landmark'],['treasure_alcove',100,106,'landmark'],['timber_bridge',112,84,'bridge']
];
const sprites={};
function scan(s,C,R,threshold=100) {
 const axis=(p,count,dim,range=.17)=>{let cuts=[0];for(let i=1;i<count;i++){let pos=Math.round(dim*i/count),r=Math.round(dim/count*range),b=pos,cost=Infinity;for(let k=pos-r;k<pos+r;k++){let z=(p[k-1]||0)+(p[k]||0)+(p[k+1]||0)+Math.abs(k-pos)*.08;if(z<cost){cost=z;b=k}}cuts.push(b)}cuts.push(dim);return cuts};
 let py=Array(s.h).fill(0);for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.b[(y*s.w+x)*4+3]>=threshold)py[y]++;
 const yc=axis(py,R,s.h),out=[];
 for(let j=0;j<R;j++){let pxs=Array(s.w).fill(0);for(let y=yc[j];y<yc[j+1];y++)for(let x=0;x<s.w;x++)if(s.b[(y*s.w+x)*4+3]>=threshold)pxs[x]++;
  const xc=axis(pxs,C,s.w);
  for(let i=0;i<C;i++){let l=s.w,t=s.h,r=-1,b=-1,edges=0;
   for(let y=yc[j];y<yc[j+1];y++)for(let x=xc[i];x<xc[i+1];x++){if(s.b[(y*s.w+x)*4+3]>=threshold){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);if(x===xc[i]||x===xc[i+1]-1||y===yc[j]||y===yc[j+1]-1)edges++}}
   if(r<0)throw Error('empty '+i+' '+j);out.push({x:l,y:t,w:r-l+1,h:b-t+1,sourceGrid:[xc[i],yc[j],xc[i+1]-xc[i],yc[j+1]-yc[j]],edge:edges,col:i,row:j,index:j*C+i});
  }
 }return out
}
function masked(s,c,threshold){let q=crop(s,c.x,c.y,c.w,c.h);for(let i=0;i<q.b.length;i+=4){if(q.b[i+3]<threshold)q.b.fill(0,i,i+4);else q.b[i+3]=255}return q}
for(let [name,entries,C,R,N] of [['architecture',arch,4,4,96],['environment-props',props,4,4,80],['landmarks',landmarks,3,2,128]]){
 let s=image(src(name)),cut=scan(s,C,R,115),atlas=blank(C*N,R*N);
 for(let i=0;i<entries.length;i++){let [key,maxW,maxH,kind]=entries[i],c=cut[i],orig=masked(s,c,115),scale=Math.min(maxW/c.w,maxH/c.h),w=Math.max(1,Math.round(c.w*scale)),h=Math.max(1,Math.round(c.h*scale)),pivot=[N/2,N-4],left=Math.round(pivot[0]-w/2),top=pivot[1]-h,frame=blank(N,N),q=nearest(orig,w,h);
  copy(frame,q,left,top);copy(atlas,frame,i%C*N,Math.floor(i/C)*N);sprites[key]=frame;M.sprites.push({id:'br_depths_'+key,name:key,kind,atlas:'runtime/'+name+'.png',rect:[i%C*N,Math.floor(i/C)*N,N,N],pivot,scaleHint:1,source:src(name),sourceRect:[c.x,c.y,c.w,c.h],sourceGrid:c.sourceGrid,sourceCoreAtCut:c.edge,visualExtent:[left,top,w,h],placement:'ground-centered; foreground separate where needed',collision:'engine-owned; not inferred from alpha'});
 }
 M.atlas.push({...save(atlas,'runtime/'+name+'.png'),kind:name,cell:[N,N],grid:[C,R]});
}
// FX: preserve common row scale, x origin and vertical motion; low-alpha generated frames
// normalized to hard pixels with suggested opacity in metadata for fading.
const fsx=image(src('ambient-fx')), fxAtlas=blank(128,128), fxs=[], fxNames=['torch_flame','dripping_water','water_ripple','dust_motes'], threshold=[60,45,18,30],durations=[[150,120,125,150],[180,150,120,180],[120,130,150,210],[200,200,200,200]];
for(let j=0;j<4;j++){
 let rowBounds=[],baseY=0;
 for(let i=0;i<4;i++){let x0=Math.round(i*fsx.w/4),x1=Math.round((i+1)*fsx.w/4),y0=Math.round(j*fsx.h/4),y1=Math.round((j+1)*fsx.h/4),l=fsx.w,t=fsx.h,r=-1,b=-1;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(fsx.b[(y*fsx.w+x)*4+3]>=threshold[j]){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)}if(r<0)throw Error('effect empty '+i+' '+j);rowBounds.push({x:l,y:t,w:r-l+1,h:b-t+1,x0,x1,y0,y1});baseY=Math.max(baseY,b+1)}
 let pivot=j<2?[16,30]:[16,16],anchors=rowBounds.map(c=>[(c.x0+c.x1)/2,j<2?baseY:(c.y0+c.y1)/2]);let scale=.115;
 rowBounds.forEach((c,i)=>{let [ox,oy]=anchors[i];for(let [d,m] of [[ox-c.x,14],[c.x+c.w-ox,14],[oy-c.y,pivot[1]-2],[c.y+c.h-oy,30-pivot[1]]])if(d>0)scale=Math.min(scale,m/d)});
 let frames=[];
 for(let i=0;i<4;i++){let c=rowBounds[i],a=anchors[i],w=Math.max(1,Math.round(c.w*scale)),h=Math.max(1,Math.round(c.h*scale)),left=Math.round(pivot[0]+(c.x-a[0])*scale),top=Math.round(pivot[1]+(c.y-a[1])*scale),q=masked(fsx,c,threshold[j]),frame=blank(32,32);copy(frame,nearest(q,w,h),left,top);copy(fxAtlas,frame,i*32,j*32);fxs.push(frame);frames.push({index:i,rect:[i*32,j*32,32,32],pivot,sourceRect:[c.x,c.y,c.w,c.h],durationMs:durations[j][i]})}
 M.clips.push({id:'br_depths_fx_'+fxNames[j],atlas:'runtime/ambient-fx.png',frames,pivot,loop:true,opacity:j===2?[1,.85,.60,.32]:[1,1,1,1],source:src('ambient-fx'),sourceScale:scale,authority:'cosmetic only'});
}
M.atlas.push({...save(fxAtlas,'runtime/ambient-fx.png'),kind:'fx',cell:[32,32],grid:[4,4]});
// Derived launch/review thumbnail, no source master used at runtime.
sh(at(src('rootbound-vision')),'-resize','1280x720!','-quality','90',at('previews/rootbound-concept.webp'));M.previews.push({...info('previews/rootbound-concept.webp'),kind:'art_direction_not_gameplay'});
// One contiguous floor layout, deterministic authoring pilot, 42x28 tiles. Corridors at least 3 tiles wide.
const W=42,H=28,grid=Array.from({length:H},()=>Array(W).fill('.')),rooms=[
 {id:'threshold',rect:[3,3,10,8],material:'moss_paving',role:'entrance'},
 {id:'excavation',rect:[16,3,10,8],material:'packed_earth',role:'resource_branch'},
 {id:'flooded_alcove',rect:[30,3,9,10],material:'damp_slate',role:'optional_branch'},
 {id:'root_hollow',rect:[3,15,10,9],material:'root_mat',role:'exploration'},
 {id:'central_chamber',rect:[16,14,10,10],material:'chipped_flagstone',role:'encounter'},
 {id:'rest_alcove',rect:[30,19,9,6],material:'moss_paving',role:'safe_visual_rest'}
];
function fill(x,y,w,h,k){for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)grid[yy][xx]=k}
const materials=Object.fromEntries(ids.map((x,i)=>[x,'abcdefghijkl'[i]])),matByChar=Object.fromEntries(Object.entries(materials).map(([a,b])=>[b,a]));
for(let r of rooms)fill(...r.rect,materials[r.material]);const corridors=[
 [12,5,5,3],[25,7,6,3],[7,10,3,6],[20,10,3,5],[12,18,5,3],[25,20,6,3],[33,12,3,8],[20,23,3,3]
];for(let r of corridors)fill(...r,materials.chipped_flagstone);
fill(32,4,3,8,materials.shallow_water);
// Traversable bridge deck is semantically separate from its painted water underlay.
fill(32,7,3,2,'m');matByChar.m='bridge_deck_over_water';
const open=k=>k!==undefined&&k!=='.'&&k!==materials.shallow_water;const isWater=k=>k===materials.shallow_water||k==='m';
const entries=[
 ['stairs_up',8,6],['mine_support_arch',20,3],['minecart',18,7],['crate_stack',25,8],['copper_node_visual',24,5],
 ['root_cluster',5,17],['moss_fern',11,16],['mushroom_cluster',5,22],['hanging_roots',8,15],['fallen_root_beam',11,23],
 ['timber_bridge',33,8],['wet_stalagmites',37,9],['iron_railing',36,4],['stone_pillar',17,16],['stone_pillar',25,16],
 ['masonry_rubble',18,22],['small_shrine',34,22],['treasure_alcove',37,24],['broken_urns',31,24],['stairs_down',21,25],
 ['pickaxe_rope',17,4],['bone_pile',24,22],['webbed_rocks',5,20]
].map(([name,x,y])=>({id:'br_depths_'+name,asset:name,anchorTile:[x,y],anchorWorld:[x*32+16,y*32+24],collision:'proposed only; validate in engine'}));
const floor=blank(W*32,H*32,[22,19,17,255]);
const seed=(x,y)=>(Math.imul(x+11,73856093)^Math.imul(y+5,19349663))>>>0;
const dirs=[[0,-1],[1,0],[0,1],[-1,0]];
const neighbors=(x,y,fn)=>dirs.reduce((mask,[dx,dy],i)=>mask|((grid[y+dy]&&fn(grid[y+dy][x+dx]))?(1<<i):0),0);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){let k=grid[y][x];if(k!=='.'){let i=ids.indexOf(k==='m'?'shallow_water':matByChar[k]);copy(floor,tiles[i][seed(x,y)%4],x*32,y*32);if(isWater(k))copy(floor,bankTiles[neighbors(x,y,k=>open(k)&&k!=='m')],x*32,y*32)}
 else {let m=neighbors(x,y,k=>k!==undefined&&k!=='.');if(m)copy(floor,wallTiles[m],x*32,y*32)}}
for(let e of entries.sort((a,b)=>a.anchorWorld[1]-b.anchorWorld[1])){let q=sprites[e.asset],rec=M.sprites.find(s=>s.name===e.asset),[ox,oy]=e.anchorWorld;copy(floor,q,ox-rec.pivot[0],oy-rec.pivot[1]);}
// Optional small, restrained ambient flames located on walkable display edges. No baked dynamic lighting.
const eFx=[{clip:'torch_flame',mount:'stone_pillar',anchorTile:[17,16],anchorWorld:[17*32+16,16*32+24-56]},{clip:'torch_flame',mount:'stone_pillar',anchorTile:[25,16],anchorWorld:[25*32+16,16*32+24-56]},{clip:'water_ripple',anchorTile:[33,5]},{clip:'water_ripple',anchorTile:[33,11]},{clip:'dust_motes',anchorTile:[24,4]}];
for(let e of eFx){let ci=fxNames.indexOf(e.clip),fx=fxs[ci*4+1],p=M.clips[ci].pivot,[ox,oy]=e.anchorWorld||[e.anchorTile[0]*32+16,e.anchorTile[1]*32+21];copy(floor,fx,ox-p[0],oy-p[1])}
const layout={id:'br_depths_layer_001_preview',status:'illustrative modular art blockout, not engine collision or final level',tileSize:32,sizeTiles:[W,H],worldPixels:[W*32,H*32],floorLegend:{'.':'void',...matByChar},grid:grid.map(r=>r.join('')),rooms,corridors,placements:entries,effects:eFx,entranceTile:[8,8],descendTile:[21,24],doorways:'corridors join rooms, three tiles across; furniture footprint to review separately',bridgeNote:'m cells represent the proposed traversable deck over painted water; collision remains engine-owned',connected:'walkable tile flood fill validated',checkpointNote:'Layer 1 safe alcove is rest decoration, not permanent boss checkpoint. Checkpoint dais art reserved for layers 5 and 10.'};
fs.writeFileSync(at('design/layer-01-layout.json'),JSON.stringify(layout,null,2)+'\n');
const visited=new Set(),queue=[layout.entranceTile];while(queue.length){let [x,y]=queue.shift(),k=x+','+y;if(visited.has(k)||!grid[y]||!open(grid[y][x]))continue;visited.add(k);for(let [dx,dy] of dirs)queue.push([x+dx,y+dy])}
let available=grid.flat().filter(open).length;if(visited.size!==available||!visited.has(layout.descendTile.join(',')))throw Error('layout disconnected '+visited.size+'/'+available);
M.design.push({file:'design/layer-01-layout.json',sha256:hash(at('design/layer-01-layout.json')),bytes:fs.statSync(at('design/layer-01-layout.json')).size,validation:{walkableTiles:available,reachableTiles:visited.size,exitReachable:true}});
save(floor,'previews/layer-01-assembled.png');M.previews.push({...info('previews/layer-01-assembled.png'),kind:'assembled modular art blockout, not a gameplay screenshot'});
// Ten chapter floor-style samples; not ten playable maps.
const layerSpecs=[
 [1,'The Threshold','moss_paving','chipped_flagstone','stairs_up','moss_fern','Broad entrance, connected chambers'],
 [2,'Tangled Passage','root_mat','packed_earth','root_cluster','hanging_roots','Root-lined branching corridors'],
 [3,'Webbed Hollow','cave_stone','root_mat','webbed_rocks','spider_eggs','Silk-lined side chambers'],
 [4,'Abandoned Excavation','packed_earth','excavation_rubble','mine_support_arch','minecart','Timber supports, resource pockets'],
 [5,'Brokentooth Den','sandy_gravel','bone_soil','checkpoint_dais','goblin_equipment_debris','Wider arena; proposed mini-boss checkpoint'],
 [6,'Flooded Passage','damp_slate','shallow_water','timber_bridge','wet_stalagmites','Water channel and connected dry banks'],
 [7,'Bone Chambers','bone_soil','sandy_gravel','bone_pile','broken_urns','Small ossuary alcoves'],
 [8,'Forgotten Watch','charcoal_brick','chipped_flagstone','arch_doorway','iron_railing','Ruined sentry posts'],
 [9,'Sealed Gate','charcoal_brick','cave_stone','stone_lintel','stone_buttress','Processional approach; future gate states'],
 [10,'Heart of the Warrens','root_mat','moss_paving','checkpoint_dais','root_cluster','Large arena; proposed major-boss checkpoint']
].map(([layer,name,material,accent,landmark,prop,layoutMotif])=>({layer,name,material,accent,landmark,prop,layoutMotif,checkpointCandidate:layer===5||layer===10,encounterStatus:'proposed, gameplay not defined by art'}));
fs.writeFileSync(at('design/layers-01-10.json'),JSON.stringify({chapter:M.chapter,status:'Art direction; not actual floors or game progression',layers:layerSpecs},null,2)+'\n');
M.design.push({file:'design/layers-01-10.json',sha256:hash(at('design/layers-01-10.json')),bytes:fs.statSync(at('design/layers-01-10.json')).size});
const chapter=blank(1000,368,[30,25,22,255]);
for(let spec of layerSpecs){let i=spec.layer-1,card=blank(192,144,[25,22,20,255]);
 for(let y=0;y<4;y++)for(let x=0;x<6;x++){let material=y===0?'wall_masonry':x===4||x===5?spec.accent:spec.material;copy(card,tiles[ids.indexOf(material)][seed(x+i,y)%4],x*32,y*32+16)}
 for(let [asset,x,y] of [[spec.landmark,65,126],[spec.prop,150,125]]){let rec=M.sprites.find(s=>s.name===asset);copy(card,sprites[asset],x-rec.pivot[0],y-rec.pivot[1])}
 copy(chapter,card,(i%5)*200+4,Math.floor(i/5)*184+4);
}
save(chapter,'previews/.chapter-temp.png');
const labels=layerSpecs.flatMap((s,i)=>['-annotate','+'+((i%5)*200+8)+'+'+(Math.floor(i/5)*184+165),String(s.layer).padStart(2,'0')+'  '+s.name]);
sh(at('previews/.chapter-temp.png'),'-font','DejaVu-Sans','-pointsize','12','-fill','#e6d6b8',...labels,'-quality','93',at('previews/chapter-visual-atlas.webp'));fs.rmSync(at('previews/.chapter-temp.png'));
M.previews.push({...info('previews/chapter-visual-atlas.webp'),kind:'ten proposed floor palettes assembled from runtime assets; not final maps'});
// Native-size review sheets (magnification only in gallery), no source art mixed into exports.
for(let [name,sourceFile,zoom] of [['terrain-contact','terrain.png',3],['architecture-contact','architecture.png',2],['props-contact','environment-props.png',2],['landmarks-contact','landmarks.png',2],['fx-contact','ambient-fx.png',4],['edge-contact','wall-edges.png',4]]){
 const f='previews/'+name+'.webp';sh(at('runtime/'+sourceFile),'-background','#2a2521','-alpha','remove','-alpha','off','-filter','point','-resize',(zoom*100)+'%','-quality','92',at(f));M.previews.push({...info(f),kind:'native cell review enlarged with nearest neighbor'});
}
let frameFiles=[];for(let idx=0;idx<4;idx++){let strip=blank(128,32,[35,29,25,255]);for(let j=0;j<4;j++)copy(strip,fxs[j*4+idx],j*32,0);let f='previews/.tempfx'+idx+'.png';save(strip,f);frameFiles.push(f)}sh('-loop','0',...frameFiles.flatMap(f=>['-delay','17',at(f)]),'-filter','point','-resize','400%',at('previews/ambient-motion.gif'));for(let f of frameFiles)fs.rmSync(at(f));M.previews.push({...info('previews/ambient-motion.gif'),kind:'illustrative motion review'});
M.validation={tileCount:80,terrainVariations:48,wallEdgeMasks:16,shorelineEdgeMasks:16,modularStaticSprites:M.sprites.length,animationFrames:M.clips.reduce((s,c)=>s+c.frames.length,0),clips:4,sourceMasters:M.sourceMasters.length,connectedLayout:true,integrated:false};
fs.writeFileSync(at('manifest.json'),JSON.stringify(M,null,2)+'\n');console.log(M.validation);
