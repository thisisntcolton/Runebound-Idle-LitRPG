import Phaser from 'phaser';
import type {Building} from '../systems/Economy';
import {farmhouseBeds, settlementStage, villageRoads, villageThresholds} from '../systems/VillageDistricts';
import {VILLAGE, hutPlot, villageCommons, villageProductionPlots, homeResourcePosition} from '../systems/VillageLayout';
import {environmentTexture} from './FrontierEnvironment';

const {width,height,top}=VILLAGE;
const pigments = {
 road:['#524b35','#89744a','#b29a63'], stone:['#595141','#8e8264','#b9a57b'],
 gravel:['#5c513e','#81755b','#ae9c74'], farm:['#554931','#806b41','#a58c54'],
} as const;

const resourcePlots=[[45,125],[310,130],[55,225],[305,235],[45,335],[310,340],[100,420],[250,430],[70,270],[290,285],
 [35,180],[325,185],[70,390],[325,405],[35,465],[120,110],[235,110],[180,455]].map(([x,y])=>homeResourcePosition(x,y));
const reserved=[...Object.values(villageCommons),...Object.values(villageProductionPlots),
 ...Array.from({length:13},(_,index)=>hutPlot(index)),...resourcePlots,{x:410,y:666},{x:325,y:605},{x:395,y:605}];
function canPlant(x:number,y:number,padding:number){
 if(x<25||x>width-25||y<top+45||y>top+height-20||
   reserved.some(plot=>Math.abs(x-plot.x)<26+padding&&Math.abs(y-plot.y)<24+padding)||
   farmhouseBeds.some(plot=>x>plot.x-padding&&x<plot.x+plot.width+padding&&y>plot.y-padding&&y<plot.y+plot.height+padding))return false;
 return !villageRoads.some(road=>road.points.slice(1).some(([bx,by],index)=>{
  const [ax,ay]=road.points[index],dx=bx-ax,dy=by-ay;
  const t=Phaser.Math.Clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1);
  return Math.hypot(x-ax-t*dx,y-ay-t*dy)<road.width/2+padding+4;
 }));
}

function paintVillageFoliage(scene:Phaser.Scene,c:CanvasRenderingContext2D,rng:Phaser.Math.RandomDataGenerator){
 const art=['grass-tuft','grass-tuft','grass-tuft','yellow-flowers','purple-flowers','blue-flowers',
  'berry-bush','pale-mushrooms','orange-mushrooms','tree2','logs','vine','stone'];
 const centers=[[75,146],[248,160],[486,170],[650,207],[60,286],[240,300],[390,237],[640,351],[65,440],[167,489],[675,459],
  [81,550],[190,560],[282,573],[461,557],[669,557],[65,661],[183,683],[281,734],[667,685],[65,837],[194,872],[322,823],[372,922],[676,894]];
 c.imageSmoothingEnabled=false;
 for(const [cx,cy] of centers){
  for(let n=0;n<24;n++){
   const x=cx+rng.between(-35,35),y=cy+rng.between(-33,33),name=art[rng.between(0,art.length-1)];
   const size= name==='tree2'?18:name==='berry-bush'?13:rng.between(6,12);
   if(!canPlant(x,y,Math.ceil(size*.67)))continue;
   const texture=environmentTexture(name);
   if(scene.textures.exists(texture)){
    const source=scene.textures.get(texture).getSourceImage();
    if(source instanceof HTMLImageElement||source instanceof HTMLCanvasElement)
     c.drawImage(source,Math.round(x-size/2),y-size-top,size,size);
   }
   c.fillStyle=n%4===0?'#8b7750':'#526d3c';
   c.fillRect(x+4,y-top+2,2,1);c.fillRect(x+6,y-top+3,1,2);
  }
 }
}

/** Native-resolution ground. Paths and planted borders share the world layout. */
export function paintVillageTerrain(scene:Phaser.Scene) {
 const key='blackroot-village-native-ground';
 if(!scene.textures.exists(key)){
  const texture=scene.textures.createCanvas(key,width,height)!;
  const c=texture.context;
  const rng=new Phaser.Math.RandomDataGenerator(['blackroot-village-ground-v2']);
  const grass=['#405232','#485b36','#4c6039','#51643a','#53673e','#596a41'];
  for(let y=0;y<height;y+=4)for(let x=0;x<width;x+=4){
   const clearing=(Math.sin(x/78)+Math.cos(y/105)+Math.sin((x-y)/87))*1.25;
   c.fillStyle=grass[Math.max(0,Math.min(5,Math.floor(2.5+clearing+rng.realInRange(-1,1))))];
   c.fillRect(x,y,4,4);
  }
  const patches=[{x:330,y:371,rx:132,ry:92,col:'#70704b'},{x:563,y:358,rx:125,ry:113,col:'#625c43'},
   {x:165,y:507,rx:106,ry:221,col:'#52633a'},{x:537,y:775,rx:116,ry:143,col:'#626345'}];
  for(const patch of patches){
   c.fillStyle=patch.col;
   for(let y=-patch.ry;y<=patch.ry;y+=4){
    const span=Math.sqrt(Math.max(0,1-(y/patch.ry)**2))*patch.rx;
    c.fillRect(Math.round(patch.x-span)+rng.between(-4,4),patch.y+y-top,Math.round(span*2),4);
   }
  }
  for(let n=0;n<2600;n++){
   const x=rng.between(0,width-1),y=rng.between(0,height-2);
   c.fillStyle=n%7===0?'#9b9858':n%3===0?'#6f7c48':'#364832';
   c.fillRect(x,y,n%5===0?4:2,1);
   if(n%9===0)c.fillRect(x+1,y-2,1,2);
  }
  c.lineJoin='round';c.lineCap='round';
  for(const road of villageRoads){
   const [edge,bed,chip]=pigments[road.kind];
   c.beginPath();
   road.points.forEach(([x,y],i)=>i?c.lineTo(x,y-top):c.moveTo(x,y-top));
   c.strokeStyle=edge;c.lineWidth=road.width+6;c.stroke();
   c.strokeStyle=bed;c.lineWidth=road.width;c.stroke();
   for(let i=1;i<road.points.length;i++){
    const [ax,ay]=road.points[i-1],[bx,by]=road.points[i],length=Math.hypot(bx-ax,by-ay);
    for(let p=0;p<length*1.35;p++){
     const t=rng.frac(),offset=rng.realInRange(-road.width*.42,road.width*.42);
     const x=Math.round(ax+(bx-ax)*t+(by-ay)/length*offset);
     const y=Math.round(ay+(by-ay)*t-(bx-ax)/length*offset)-top;
     c.fillStyle=p%3===0?edge:chip;c.fillRect(x,y,p%4===0?4:2,p%6===0?2:1);
    }
   }
  }
  paintVillageFoliage(scene,c,rng);
  texture.refresh();
 }
 return scene.add.image(0,top,key).setOrigin(0).setDepth(0);
}

/** Progress adds surface wear, paving and work areas without shifting saved bounds or plots. */
export function villageGround(scene:Phaser.Scene,fire:boolean,huts:number,hall:number,fortress:boolean,built:Building[]=[]) {
 const g=scene.add.graphics().setDepth(2);
 const stage=settlementStage(fire,huts,hall,fortress);
 const rng=new Phaser.Math.RandomDataGenerator(['blackroot-village-district-details']);
 const chips=(x:number,y:number,w:number,h:number,color:number,amount:number)=>{
  g.fillStyle(color,.7);
  for(let i=0;i<amount;i++)g.fillRect(x+rng.between(0,w),y+rng.between(0,h),2+i%4,1+i%2);
 };
 const slabs=(x:number,y:number,rows:number,columns:number)=>{
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
   const px=x+i*13+(j%2)*6,py=y+j*7;
   g.fillStyle(0x514b39).fillRect(px,py,12,6);
   g.fillStyle([0xa38f6a,0x8a7c5e,0xb19b74][(i+j)%3]).fillRect(px+1,py,10,4);
   g.fillStyle(0x695d47).fillRect(px+2,py+4,9,1);
  }
 };
 for(const [x,y] of [[265,320],[406,270],[110,286],[190,286],[318,464],[431,357]]) {
  if(stage<3){
   g.fillStyle(0x3b382b,.73).fillEllipse(x,y,48,18);
   g.lineStyle(3,0x594c3c).lineBetween(x-17,y+3,x-13,y-7).lineBetween(x-13,y-7,x+7,y-7).lineBetween(x+14,y-7,x+19,y+3);
   chips(x-19,y-9,36,14,0x958269,17);
  }else slabs(x-14,y-3,2,2);
 }
 const {fire:hearth}=villageCommons;
 if(!fire){
  g.fillStyle(0x3d382d,.82).fillEllipse(hearth.x,hearth.y+2,65,34);
  chips(hearth.x-19,hearth.y-10,38,20,0x8c7560,26);
 }else{
  g.fillStyle(0x736146).fillEllipse(hearth.x,hearth.y+3,67,39);
  g.lineStyle(3,0x9a8258).strokeEllipse(hearth.x,hearth.y+3,64,35);
  for(const dx of [-37,28]){
   g.fillStyle(0x423122).fillRect(hearth.x+dx,hearth.y+7,13,9);
   g.fillStyle(0x9c7548).fillRect(hearth.x+dx,hearth.y+7,13,4);
  }
 }
 if(stage>=2){
  for(let i=0;i<Math.min(huts,13);i++){
   const p=hutPlot(i);
   g.fillStyle(0x6d5941).fillRect(p.x-22,p.y-9,44,23);
   slabs(p.x-10,p.y+8,2,2);
   if(i>0){
    g.fillStyle(0x514630).fillRect(p.x-32,p.y-1,10,18);
    for(let j=0;j<3;j++)g.fillStyle(j%2?0x93a25a:0x697b44).fillRect(p.x-30,p.y+2+j*5,5,3);
   }
  }
 }
 for(const kind of built){
  if(kind==='chest'||kind==='hut')continue;
  const plot=villageProductionPlots[kind];
  const industrial=plot.district==='industrial';
  g.fillStyle(industrial?0x736652:0x6e5c46).fillEllipse(plot.x,plot.y+6,60,28);
  slabs(plot.x-10,plot.y+9,2,2);
  if(industrial)chips(plot.x-29,plot.y-3,52,18,kind==='quarry'?0xb1a58c:0x9c825e,26);
 }
 if(built.includes('farm')){
  for(const plot of farmhouseBeds){
   g.fillStyle(0x534734,.65).fillRect(plot.x-3,plot.y-2,plot.width+6,plot.height+3);
   g.lineStyle(1,0x826744).strokeRect(plot.x-3,plot.y-2,plot.width+6,plot.height+3);
  }
 }
 if(hall){
  for(let i=0;i<7;i++)slabs(301+i*14,344,3,1);
  slabs(318,448,4,7);
  for(const point of villageThresholds.filter(p=>p.y>300&&p.y<500))chips(point.x-8,point.y,16,5,0xbdab82,9);
 }
 if(fortress){
  slabs(321,114,4,6);slabs(321,903,4,6);
  slabs(29,493,5,4);slabs(646,493,5,4);
 }
 return g;
}
