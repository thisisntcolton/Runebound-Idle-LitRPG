import fs from 'node:fs';
import {createRequire} from 'node:module';
import {root,at,entries,read,frame,saveGrid,grid,info,cell,pivot,heroClips,mapBase,median,transparent,png} from './export.mjs';
const sharp=createRequire(import.meta.url)('sharp');
// Per-frame reviewed visually against the normalized 128 px source frames.
// Head is hair centre, grip is visible near-hand centre. angle: grip to blade tip,
// clockwise in screen degrees with zero pointing right.
const aHead=[[75,28],[71,27],[69,25],[69,28],[73,31],[74,31],[74,29],[77,29],[77,31],[81,30],[79,31],[82,30],[77,30],[75,30],[75,29],[59,29],[46,29],[42,29],[76,38],[83,42],[83,43],[92,63],[92,65],[94,86],[96,101]];
const aGrip=[[51,73],[48,69],[49,66],[49,72],[50,75],[51,75],[54,64],[56,54],[95,54],[112,49],[107,49],[97,56],[64,62],[59,65],[51,70],[46,76],[50,73],[61,71],[72,76],[60,80],[53,81],[56,91],[63,108],[78,109],[75,111]];
const aTorso=[[62,57],[60,54],[59,51],[59,56],[61,59],[62,60],[61,58],[62,59],[59,57],[58,58],[56,61],[63,57],[65,54],[62,57],[62,56],[48,57],[48,56],[50,55],[64,61],[68,64],[63,67],[70,81],[67,88],[70,98],[65,106]];
const bTorso=[[62,53],[60,54],[61,54],[61,56],[63,54],[61,53],[61,54],[61,57],[62,55],[62,52],[61,58],[62,59],[63,60],[60,61],[60,60],[61,60],[61,57]];
const aAngle=[-30,-30,-30,-30,-30,-30,-94,-138,-95,-14,32,68,-75,-30,-30,-64,-84,-70,-20,-20,0,30,75,90,0];
const aShift=[0,0,0,0,0,0,0,-2,-3,5,4,2,1,0,-2,-3,-3,-2,0,0,1,1,1,0,0];
const bHead=[[75,27],[73,26],[71,26],[74,27],[68,22],[65,24],[64,24],[61,30],[64,26],[64,23],[72,29],[69,31],[71,30],[66,32],[65,31],[71,29],[70,27]];
const bGrip=[[69,51],[86,46],[84,47],[63,68],[49,75],[58,51],[48,35],[54,17],[46,27],[45,39],[57,71],[61,66],[73,61],[56,65],[55,67],[55,69],[53,73]];
const bAngle=[-70,-82,-82,-54,-48,-70,-85,-90,-90,-60,-45,-45,-45,0,0,-45,-45];
const near=(a,x,y,r)=>((x-a[0])**2+(y-a[1])**2)<=r*r;
function snap(data,p){
 let best=null,cost=Infinity;for(let y=Math.max(0,p[1]-6);y<Math.min(cell,p[1]+7);y++)for(let x=Math.max(0,p[0]-6);x<Math.min(cell,p[0]+7);x++){
 const i=(y*cell+x)*4,r=data[i],g=data[i+1],b=data[i+2],al=data[i+3];if(al<100||r<75||r-g<4||g-b<2)continue;
 const d=(x-p[0])**2+(y-p[1])**2;if(d<cost){cost=d;best=[x,y]}
 }return best||p;
}
function removeSpecks(mask,minCount){
 const seen=new Uint8Array(cell*cell);
 for(let p=0;p<seen.length;p++){if(seen[p]||!mask[p*4+3])continue;let q=[p];seen[p]=1;
 for(let k=0;k<q.length;k++){const i=q[k],x=i%cell,y=Math.floor(i/cell);for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){let xx=x+dx,yy=y+dy,j=yy*cell+xx;if(xx<0||xx>=cell||yy<0||yy>=cell||seen[j]||!mask[j*4+3])continue;seen[j]=1;q.push(j)}}
 if(q.length<minCount)for(const i of q)mask.fill(0,i*4,i*4+4);
 }
}
function split(f,head,grip,torso){
 const layers={body:transparent(),hair:transparent(),outfit:transparent(),'weapon-hand':transparent(),'skin-tint-mask':transparent(),'cloth-tint-mask':transparent()};
 for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
  let i=(y*cell+x)*4,r=f.data[i],g=f.data[i+1],b=f.data[i+2],a=f.data[i+3];if(!a)continue;
  // Deliberately use visible-pixel layers: they exactly reconstruct this art;
  // not a rig of hidden anatomy. Outfit contains all visible garments; only its cool blue cloth subset is recolourable.
  let headZone=((x-head[0])/12)**2+((y-head[1])/8)**2<=1.1;
  let isHair=headZone && (r<155 && r>=g-3 && g>=b-6 && r-b>5);
  let chestRegion=((x-torso[0])/25)**2+((y-torso[1])/(f.clip==='defeat'&&f.col>=5?14:23))**2<1.12;
  let isCloth=b>=r-9 && b>=g-7 && r<145 && r-g<=15 && !headZone && chestRegion;
  let isHand=near(grip,x,y,6) && !headZone;
  let isWarm=r>=86 && r-g>=7 && g-b>=3 && r-b>16 && b>25 && (y<87 || near(grip,x,y,12) || near(head,x,y,20));
  let faceZone=((x-(head[0]+5))/11)**2+((y-(head[1]+8))/13)**2<1.15;
  let layer=isHand?'weapon-hand':isHair?'hair':(faceZone||isWarm)&&!isCloth?'body':'outfit';
  f.data.copy(layers[layer],i,i,i+4);
  // Skin mask used only on warm exposed skin. Exclude dark belt/boots, and hair;
  // fine face shading remains under the preserved mask if not recoloured.
  let skin=(!isHair && !isCloth && r>=100 && r-g>=8 && g-b>=5 && r-b>20 && b>28 && (y < torso[1]+16 || near(grip,x,y,10) || near(head,x,y,20)));
  if(skin){layers['skin-tint-mask'].fill(255,i,i+3);layers['skin-tint-mask'][i+3]=a}
  if(isCloth){layers['cloth-tint-mask'].fill(255,i,i+3);layers['cloth-tint-mask'][i+3]=a}
 }
 removeSpecks(layers['skin-tint-mask'],12);removeSpecks(layers['cloth-tint-mask'],10);
 return layers;
}
const layerNames=['body','hair','outfit','weapon-hand','skin-tint-mask','cloth-tint-mask'];
async function hero(){
 const a=await read('hero-a',5,5),b=await read('hero-b',5,4);
 const scA=Math.min(96/median(a.cells.slice(0,6).map(x=>x.box[3])),122/Math.max(...a.cells.map(c=>c.box[2])),114/Math.max(...a.cells.map(c=>c.box[3])));
 const scB=96/median(b.cells.slice(0,4).map(c=>c.box[3]));
 const specs=[...mapBase.map(o=>({...o,s:a,sc:scA,dx:aShift[o.index],head:aHead[o.index],torso:aTorso[o.index],grip:aGrip[o.index],angle:aAngle[o.index]})),
 ...Object.entries(heroClips).filter(([,c])=>c.row>=4).flatMap(([clip,c])=>c.durations.map((_,col)=>{const index=[0,4,10][c.row-4]+col;return {clip,row:c.row,col,index,s:b,sc:scB,dx:0,head:bHead[index],torso:bTorso[index],grip:bGrip[index],angle:bAngle[index]}}))];
 let frames=[],L=Object.fromEntries(layerNames.map(n=>[n,[]]));
 for(const o of specs){
  const f=await frame(o.s,o.index,o.sc,{dx:o.dx});let grip=snap(f.data,o.grip);
  const h={...f,clip:o.clip,row:o.row,col:o.col,head:o.head,grip,angle:o.angle,showWeapon:['idle','attack','hurt','guard'].includes(o.clip)};
  const layers=split(h,o.head,grip,o.torso);
  // Require a one-to-one pixel partition for all nontransparent body pixels.
  for(let i=0;i<h.data.length;i+=4)if(h.data[i+3]){
   const occupied=layerNames.slice(0,4).filter(n=>layers[n][i+3]);if(occupied.length!==1||!h.data.subarray(i,i+4).equals(layers[occupied[0]].subarray(i,i+4)))throw Error('layer mismatch');
  }
  frames.push(h);for(const name of layerNames)L[name].push({...h,data:layers[name]});
 }
 const flat='runtime/battle/hero/default.png';await saveGrid(frames,7,8,flat);
 let layerInfo={};for(const n of layerNames){const p='runtime/battle/hero/'+n+'.png';await saveGrid(L[n],7,8,p);layerInfo[n]={sheet:'battle/hero/'+n+'.png',...await info(p)}}
 entries.hero={id:'default',sheet:'battle/hero/default.png',cell:[128,128],size:[1024,896],pivot,scale:1,faces:'right',clips:heroClips,reviewCompositeOnly:true,layerOrder:['body','outfit','hair','equipped-weapon','weapon-hand'],layers:layerInfo,...await info(flat),frames:frames.map(({data,...r})=>r),appearanceSupport:{pilot:'defaultLook shape/build; colour variants only via masks',unsupported:'other hair silhouettes, face shapes, body builds, facial hair, facial marks, hooded styles, unsupported gear and weapon families retain truthful heroBust fallback until mapped',defaultLook:{face:0,skin:1,hair:0,hairCol:0,eyes:0,eyeCol:0,brows:0,mouth:0,beard:0,mark:0,build:1,cloth:0},source:'src/data/appearance.js'}};
 return {frames,layers:L};
}
export {hero};
