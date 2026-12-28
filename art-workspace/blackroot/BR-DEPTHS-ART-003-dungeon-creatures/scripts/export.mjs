import fs from 'node:fs';import path from 'node:path';import {execFileSync as exec} from 'node:child_process';import {fileURLToPath} from 'node:url';import {createHash} from 'node:crypto';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),at=f=>path.join(root,f);
const sh=(...a)=>exec('magick',a,{maxBuffer:90e6});
const size=p=>sh('identify','-format','%w %h\n',p).toString().trim().split('\n')[0].split(' ').map(Number);
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const info=f=>({file:f,dimensions:size(at(f)),bytes:fs.statSync(at(f)).size,sha256:hash(at(f))});
const load=p=>{let [w,h]=size(p);return{w,h,b:sh(p,'-alpha','on','-depth','8','rgba:-')}};
function blank(w,h,c=[0,0,0,0]){const b=Buffer.alloc(w*h*4);for(let i=0;i<b.length;i+=4)for(let k=0;k<4;k++)b[i+k]=c[k];return {w,h,b}}
function copy(dst,s,x,y){for(let yy=0;yy<s.h;yy++)for(let xx=0;xx<s.w;xx++){let a=(yy*s.w+xx)*4,dx=x+xx,dy=y+yy;if(dx<0||dy<0||dx>=dst.w||dy>=dst.h||!s.b[a+3])continue;s.b.copy(dst.b,(dy*dst.w+dx)*4,a,a+4)}}
function crop(s,x,y,w,h){let o=blank(w,h);for(let j=0;j<h;j++)s.b.copy(o.b,j*w*4,((y+j)*s.w+x)*4,((y+j)*s.w+x+w)*4);return o}
function nearest(s,w,h){let o=blank(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let q=(Math.min(s.h-1,Math.floor((y+.5)*s.h/h))*s.w+Math.min(s.w-1,Math.floor((x+.5)*s.w/w)))*4;s.b.copy(o.b,(y*w+x)*4,q,q+4)}return o}
function save(im,f){fs.mkdirSync(path.dirname(at(f)),{recursive:true});exec('magick',['-size',im.w+'x'+im.h,'-depth','8','rgba:-','-strip','PNG32:'+at(f)],{input:im.b,maxBuffer:90e6});return info(f)}
for(let d of ['runtime','previews','design'])fs.mkdirSync(at(d),{recursive:true});
const roster=JSON.parse(fs.readFileSync(at('design/roster.json'),'utf8')),dirs=['south','west','east','north'],src=name=>'source-art/'+name+'.png',frames=new Map();
const M={packId:'BR-DEPTHS-ART-003',version:'1.0.0',game:'Blackroot',chapter:'Rootbound Warrens',status:'art_ready_for_engine_pilot',mainBaseline:'7cd81fecc799218c5e8d68c1d1541f6a2deda41c',directionOrder:dirs,sourceMasters:[],creatures:[],previews:[],design:[{file:'design/roster.json',bytes:fs.statSync(at('design/roster.json')).size,sha256:hash(at('design/roster.json'))}],notes:['All creatures and layer assignments are proposed; no gameplay IDs registered.','Four independently authored directional banks, no mirrored poses.','Native 18×4 compatibility atlas plus exact split action banks for Living Tribe.','Timing and contact offsets are visual hints; engine owns simulation.','Animation slots include intentional holds and reused authored frames.']};
const meta=new Map();
for(let f of fs.readdirSync(at('source-art')).sort()){let name=f.replace(/\.png$/,''),grid=name==='low-profile-defeat-polish'?[4,3]:name==='archer-cardinal-shot-polish'?[4,2]:[6,4],o={...info('source-art/'+f),grid,authoredPoseCells:grid[0]*grid[1]};M.sourceMasters.push(o);meta.set('source-art/'+f,o)}
function cuts(p,dim,n){let out=[0];for(let i=1;i<n;i++){let cen=Math.round(dim*i/n),r=Math.round(dim/n*.15),best=cen,cost=Infinity;for(let k=cen-r;k<=cen+r;k++){let v=(p[k-1]||0)+(p[k]||0)+(p[k+1]||0)+Math.abs(k-cen)*.12;if(v<cost){cost=v;best=k}}out.push(best)}out.push(dim);return out}
function grids(s,C,R){let py=Array(s.h).fill(0);for(let y=0;y<s.h;y++)for(let x=0;x<s.w;x++)if(s.b[(y*s.w+x)*4+3]>=140)py[y]++;
 let yc=cuts(py,s.h,R),out=[];
 for(let j=0;j<R;j++){let px=Array(s.w).fill(0);for(let y=yc[j];y<yc[j+1];y++)for(let x=0;x<s.w;x++)if(s.b[(y*s.w+x)*4+3]>=140)px[x]++;let xc=cuts(px,s.w,C);out.push(Array.from({length:C},(_,i)=>[xc[i],yc[j],xc[i+1]-xc[i],yc[j+1]-yc[j]]))}
 return out}
function isolate(s,g,file,row,col){
 let q=crop(s,...g),w=q.w,h=q.h,seen=new Uint8Array(w*h),parts=[],max=0;for(let i=3;i<q.b.length;i+=4)max=Math.max(max,q.b[i]);let t=Math.min(145,Math.max(40,Math.floor(max*.65)));
 for(let i=0;i<w*h;i++){if(q.b[i*4+3]<t)q.b.fill(0,i*4,i*4+4);else q.b[i*4+3]=255}
 for(let i=0;i<w*h;i++){if(seen[i]||!q.b[i*4+3])continue;seen[i]=1;let arr=[i];for(let k=0;k<arr.length;k++){let a=arr[k],x=a%w,y=Math.floor(a/w);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let nx=x+dx,ny=y+dy,j=ny*w+nx;if(nx<0||ny<0||nx>=w||ny>=h||seen[j]||!q.b[j*4+3])continue;seen[j]=1;arr.push(j)}}parts.push(arr)}
 let largest=Math.max(...parts.map(p=>p.length)),min=Math.max(6,Math.round(largest*.0007)),removed=0;for(let p of parts)if(p.length<min){removed+=p.length;for(let i of p)q.b.fill(0,i*4,i*4+4)}
 let l=w,r=-1,top=h,b=-1,solid=0,edges=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(q.b[(y*w+x)*4+3]){l=Math.min(l,x);r=Math.max(r,x);top=Math.min(top,y);b=Math.max(b,y);solid++;if(x===0||y===0||x===w-1||y===h-1)edges++}
 if(!solid)throw Error(file+' empty '+row+','+col);
 // Ground proxy from lower silhouette; combine centered extent and lower body x to prevent weapon/tail drift.
 let left=w,right=-1;for(let y=Math.floor(b-(b-top)*.35);y<=b;y++)for(let x=l;x<=r;x++)if(q.b[(y*w+x)*4+3]){left=Math.min(left,x);right=Math.max(right,x)}
 let ox=((l+r+1)*.65+(left+right+1)*.35)/2-l,oy=b+1-top;
 return {im:crop(q,l,top,r-l+1,b-top+1),origin:[ox,oy],source:file,sourceRect:[g[0]+l,g[1]+top,r-l+1,b-top+1],sourceGrid:g,sourceCell:[row,col],sourceCoreAtCut:edges,sourceAlphaThreshold:t,sourceNoisePixelsRemoved:removed};
}
function sourceBank(file,C,R){const im=load(at(file)),g=grids(im,C,R);return g.map((row,r)=>row.map((cell,c)=>isolate(im,cell,file,r,c)))}
const defeat=sourceBank(src('low-profile-defeat-polish'),4,3),archer=sourceBank(src('archer-cardinal-shot-polish'),4,2),deaths={'warren-weaver':0,'copper-shell-beetle':1,'floodscale-salamander':2};
const med=a=>{let s=a.slice().sort((a,b)=>a-b);return (s[Math.floor((s.length-1)/2)]+s[Math.ceil((s.length-1)/2)])/2};
const clipSpecs=[['idle',0,4,5,true],['walk',4,4,null,true],['attack',8,4,10,false],['hurt',12,2,10,false],['death',14,4,8,false]];
let selected=new Set();
for(let spec of roster.creatures){
 const id=spec.id,N=spec.cell,pivot=[N/2,N-4],l=sourceBank(src(id+'-locomotion'),6,4),c=sourceBank(src(id+'-combat'),6,4);
 let locScale=Math.min(spec.idleMaxWidth/Math.max(...l.map(row=>row[0].im.w)),spec.idleMaxHeight/Math.max(...l.map(row=>row[0].im.h)));
 // Calibrate combat source scale against the same creature's locomotion stance, globally across the four views.
 let combatRatio=med(l.map((row,i)=>Math.sqrt(row[0].im.w*row[0].im.h/(c[i][2].im.w*c[i][2].im.h))));
 combatRatio=Math.max(.80,Math.min(1.22,combatRatio));
 let dScale=deaths[id]!==undefined?med(l.map((row,i)=>row[0].im.w/defeat[deaths[id]][i].im.w))*.88:1;
 let aScale=id==='brokentooth-archer'?med([l[0][0].im.h/archer[0][0].im.h,l[3][0].im.h/archer[1][0].im.h]):1;
 const banks=[];for(let r=0;r<4;r++){
  const L=l[r].map((p,i)=>({p,k:1,meaning:['idle_neutral','idle_breath','stride_a','passing_a','stride_b','passing_b'][i]})),C=c[r].map((p,i)=>({p,k:combatRatio,meaning:['windup','contact','recovery','hurt_recoil','collapse','defeated'][i]}));
  let idle=[L[0],L[1],L[0],L[1]],walk=L.slice(2),attack=[C[0],{...C[0],meaning:'windup_hold'},C[1],C[2]],hurt=[C[3],L[0]],fallen=deaths[id]!==undefined?{p:defeat[deaths[id]][r],k:dScale,meaning:'defeated_polished'}:C[5];
  if(id==='brokentooth-archer'&&(r===0||r===3))attack=archer[r===0?0:1].map((p,i)=>({p,k:aScale,meaning:['raise_bow','draw_bow','release_arrow','recover_bow'][i]}));
  banks.push([...idle,...walk,...attack,...hurt,C[3],C[4],fallen,fallen]);
 }
 // Keep every pose within safe cell padding in all directions while retaining a single relative actor size.
 for(let b of banks)for(let {p,k} of b){let [ox,oy]=p.origin;for(let [d,max] of [[ox,pivot[0]-2],[p.im.w-ox,N-pivot[0]-2],[oy,pivot[1]-2],[p.im.h-oy,N-pivot[1]-2]])if(d>0)locScale=Math.min(locScale,max/(d*k))}
 const atlas=blank(18*N,4*N),records=[],rendered=[];
 for(let r=0;r<4;r++){let row=[];for(let i=0;i<18;i++){let {p,k,meaning}=banks[r][i],scale=locScale*k,w=Math.max(1,Math.round(p.im.w*scale)),h=Math.max(1,Math.round(p.im.h*scale)),x=Math.round(pivot[0]-p.origin[0]*scale),y=Math.round(pivot[1]-p.origin[1]*scale),im=blank(N,N);
 if(x<1||y<1||x+w>N-1||y+h>N-1)throw Error('cell fit '+id+' '+r+' '+i+' '+[x,y,w,h]);
 copy(im,nearest(p.im,w,h),x,y);copy(atlas,im,i*N,r*N);row.push(im);
 const key=p.source+':'+p.sourceCell.join(',');selected.add(key);
 records.push({index:r*18+i,direction:dirs[r],column:i,meaning,rect:[i*N,r*N,N,N],pivot,source:p.source,sourceCell:p.sourceCell,sourceRect:p.sourceRect,sourceGrid:p.sourceGrid,sourceCoreAtCut:p.sourceCoreAtCut,sourceAlphaThreshold:p.sourceAlphaThreshold,sourceNoisePixelsRemoved:p.sourceNoisePixelsRemoved,sourceScale:scale,visualExtent:[x,y,w,h],mirrored:false,reusedSourcePose:records.some(f=>f.source===p.source&&String(f.sourceCell)===String(p.sourceCell))});
 }rendered.push(row)}
 const combined={...save(atlas,'runtime/'+id+'/'+id+'-full.png'),grid:[18,4],cell:[N,N]};
 const clips=[];
 for(let [name,start,len,fps,loop] of clipSpecs){let split=blank(len*N,4*N);for(let r=0;r<4;r++)for(let i=0;i<len;i++)copy(split,rendered[r][start+i],i*N,r*N);let rec={...save(split,'runtime/'+id+'/'+name+'.png'),name,frameWidth:N,frameHeight:N,columns:len,rows:dirs,pivot,origin:[pivot[0]/N,pivot[1]/N],fps:fps??spec.walkFps,loop,fullAtlasOffset:start,sourceFrameIndices:dirs.map((d,r)=>Array.from({length:len},(_,i)=>r*18+start+i)),mirrored:[]};rec.rest=dirs.map(()=>name==='walk'?1:name==='attack'?3:name==='death'?3:name==='hurt'?1:0);rec.height=Math.max(...records.filter(f=>['west','east'].includes(f.direction)&&f.column>=start&&f.column<start+len).map(f=>f.visualExtent[3]));rec.durations=name==='attack'?[140,220,90,130]:name==='death'?[90,150,180,500]:Array(len).fill(Math.round(1000/rec.fps));if(name==='attack'){rec.contact=2;rec.visualContactColumnByDirection=Object.fromEntries(dirs.map(d=>[d,2]));rec.note='visual contact only, align to authoritative host event';}clips.push(rec)}
 M.creatures.push({...spec,artId:'br_depths_creature_'+id,entityRegistration:'proposed; not registered',fullAtlas:combined,clips,pivot,origin:[pivot[0]/N,pivot[1]/N],directionOrder:dirs,mirroredDirections:[],visualScale:1,standingHeights:dirs.map((d,r)=>records[r*18].visualExtent[3]),relativeSourceBankScales:{locomotion:locScale,combat:locScale*combatRatio,defeatPolish:deaths[id]!==undefined?locScale*dScale:null,archerPolish:id==='brokentooth-archer'?locScale*aScale:null},frames:records,collision:'engine-owned; do not infer from sprites',integration:'copy split clips or use combined offsets; new art mapping requires explicit size registration'});
 frames.set(id,rendered);
 // True-scale contact sheet. Enlarge small atlas 2× nearest neighbor; no embedded captions in runtime.
 const contact='previews/'+id+'-contact.webp';sh(at(combined.file),'-background','#302920','-alpha','remove','-alpha','off','-filter','point','-resize',N===32?'200%':'100%','-quality','94',at(contact));M.previews.push({...info(contact),kind:'state and direction contact sheet'});
 // Full direction motion preview: four views in one strip, all 18 slots.
 let tmp=[];for(let i=0;i<18;i++){let strip=blank(N*4,N,[48,41,32,255]);for(let r=0;r<4;r++)copy(strip,rendered[r][i],r*N,0);let f='previews/.temp-'+id+'-'+i+'.png';save(strip,f);tmp.push(f)}
 let durations=[20,20,20,20,11,11,11,11,14,22,12,14,14,16,12,16,20,55],gif='previews/'+id+'-motion.gif';sh('-loop','0',...tmp.flatMap((f,i)=>['-delay',String(durations[i]),at(f)]),'-filter','point','-resize',N===32?'300%':'200%',at(gif));for(let f of tmp)fs.rmSync(at(f));M.previews.push({...info(gif),kind:'four directions as simultaneous demo; timing illustrative only'});
 console.log(id,'standing heights',M.creatures.at(-1).standingHeights,'source scale',locScale.toFixed(3));
}
const envArg=process.argv.indexOf('--environment'),env=envArg>=0?path.resolve(process.argv[envArg+1]):path.join(root,'../BR-DEPTHS-ART-001-rootbound-warrens'),terrainFile=path.join(env,'runtime/terrain.png');
if(!fs.existsSync(terrainFile))throw Error('Provide first pack with --environment <path>');
const terrain=load(terrainFile),mats=['packed_earth','chipped_flagstone','cave_stone','moss_paving','charcoal_brick','excavation_rubble','damp_slate','shallow_water','sandy_gravel','bone_soil','root_mat','wall_masonry'];
let gallery=blank(1024,416,[28,23,20,255]);
for(let i=0;i<roster.creatures.length;i++){let a=roster.creatures[i],cell=blank(248,176,[26,21,18,255]),row=frames.get(a.id),mat=mats.indexOf(a.material);for(let y=0;y<5;y++)for(let x=0;x<8;x++)copy(cell,crop(terrain,((x*3+y*11+i)%4)*32,(y===0?11:mat)*32,32,32),x*32,y*32);let N=a.cell,p=N-4;
 for(let [d,o,x] of [[0,0,41],[1,7,121],[2,10,200]])copy(cell,row[d][o],x-N/2,132-p);
 copy(gallery,cell,(i%4)*256+4,Math.floor(i/4)*208+4)
}
save(gallery,'previews/.gallery.png');const labels=roster.creatures.flatMap((a,i)=>['-annotate','+'+((i%4)*256+9)+'+'+(Math.floor(i/4)*208+195),a.name]);sh(at('previews/.gallery.png'),'-font','DejaVu-Sans','-pointsize','14','-fill','#ead9bd',...labels,'-quality','92',at('previews/roster-in-warrens.webp'));fs.rmSync(at('previews/.gallery.png'));M.previews.push({...info('previews/roster-in-warrens.webp'),kind:'native sprite comparison on first-pack terrain, not screenshot'});
M.previewDependencies=[{pack:'BR-DEPTHS-ART-001',file:'runtime/terrain.png',sha256:hash(terrainFile)}];
M.validation={species:M.creatures.length,sourceMasters:M.sourceMasters.length,authoredSourcePoseCells:M.sourceMasters.reduce((n,a)=>n+a.authoredPoseCells,0),selectedSourcePoses:selected.size,combinedAtlasCells:M.creatures.length*18*4,combinedAtlases:M.creatures.length,splitActionAtlases:M.creatures.length*5,directionalClips:M.creatures.length*5*4,mirroredDirections:0,integrated:false};
fs.writeFileSync(at('manifest.json'),JSON.stringify(M,null,2)+'\n');console.log(M.validation);
