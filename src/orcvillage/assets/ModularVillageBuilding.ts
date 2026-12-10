import Phaser from 'phaser';
import type {Building} from '../systems/Economy';
import {buildingFootprints, type PlacedBuilding} from '../systems/VillageBuildings';
import {reviewedExteriors,villagePackKey} from './VillagePackArt';

const masonry = new Set<Building>(['smith','quarry','tower','fortress']);
const civic = new Set<Building>(['hall','fortress','barracks']);
const profiles:Partial<Record<Building,readonly [number,number,number]>>={
 hut:[0x523b2c,0x84633c,0xc29b53], hall:[0x462e29,0x795041,0xa47149], smith:[0x303534,0x555750,0x858378],
 yard:[0x4c3427,0x785337,0xb48551], mill:[0x4c3427,0x785337,0xb48551], farm:[0x564231,0x8d6741,0xc49a61],
 tower:[0x48312c,0x714536,0xa26d4e], fortress:[0x362b27,0x694438,0xa47552],
};

export interface VillageRoof {image:Phaser.GameObjects.Image; building:PlacedBuilding}

export function encampmentShelter(scene:Phaser.Scene){
 const key='village-encampment-shelter';
 if(!scene.textures.exists(key)){
  const g=scene.make.graphics({x:0,y:0});
  g.fillStyle(0x3c2e24).fillEllipse(24,31,47,9);
  g.fillStyle(0x4b3729).fillRect(5,14,3,19).fillRect(40,13,3,20);
  g.fillStyle(0x766341).fillTriangle(1,24,24,1,48,24);
  g.fillStyle(0xa68b56).fillTriangle(2,22,24,2,25,22);
  g.fillStyle(0x87754e).fillTriangle(26,22,24,3,46,22);
  g.fillStyle(0x3e3328).fillTriangle(15,28,24,12,32,28);
  g.lineStyle(1,0xc2a86f).lineBetween(2,23,24,2).lineBetween(24,2,46,23);
  g.generateTexture(key,49,36);g.destroy();
 }
 return key;
}

export function modularVillageBuilding(scene:Phaser.Scene,sprite:Phaser.GameObjects.Sprite,kind:Building,level=1):VillageRoof{
 const f=buildingFootprints[kind],w=f.halfWidth*2,h=f.back+f.front,roofHeight=kind==='tower'?37:civic.has(kind)?30:23;
 const building={kind,x:sprite.x,y:sprite.y};
 const reviewed=reviewedExteriors[kind];
 if(reviewed){
  const wall=villagePackKey(reviewed.id+'-wall'),roof=villagePackKey(reviewed.id+'-roof');
  if(scene.textures.exists(wall)&&scene.textures.exists(roof)){
   const {doorX,scale}=reviewed,{width,height}=scene.textures.getFrame(wall);
   const baseY=height*scale-f.front;
   sprite.setTexture(wall).setOrigin(doorX/width,baseY/(height*scale)).setScale(scale);
   const image=scene.add.image(sprite.x,sprite.y-baseY,roof).setOrigin(doorX/width,1).setScale(scale).setDepth(sprite.y+.2);
   return {image,building};
  }
 }
 const wallKey=`village-wall-v2-${kind}-${level}`,roofKey=`village-roof-v2-${kind}-${level}`;
 if(!scene.textures.exists(wallKey)){
  const g=scene.make.graphics({x:0,y:0});
  const stone=masonry.has(kind),[shadow,mid,lit]=profiles[kind]??[0x443529,0x745438,0xad8151];
  const center=w/2;
  g.fillStyle(0x33281e).fillRect(0,0,w,h);
  g.fillStyle(stone?0x706b59:mid).fillRect(2,2,w-4,h-4);
  g.fillStyle(0x3a3026).fillRect(0,h-4,w,4);
  if(stone){
   for(let y=3;y<h-4;y+=5)for(let x=2+(y%2)*3;x<w-6;x+=9){
    g.fillStyle([0x827964,0x9a8b71,0x635f51][(x+y)%3]).fillRect(x,y,7,3);
   }
  }else{
   for(let x=3;x<w-3;x+=4){g.fillStyle(x%3?lit:shadow,.7).fillRect(x,2,2,h-6);}
  }
  for(const x of [1,w-4])g.fillStyle(0x403125).fillRect(x,1,3,h-1).fillStyle(0xaf8752).fillRect(x,1,1,h-2);
  const hinge=f.doorHalfWidth;
  g.fillStyle(0x48372a).fillRect(center-hinge-2,h-16,hinge*2+4,15);
  g.fillStyle(0x191a17).fillRect(center-hinge,h-13,hinge*2,12);
  g.fillStyle(0xb58d54).fillRect(center-hinge-1,h-14,hinge*2+2,2);
  g.fillStyle(0x786142).fillRect(center-hinge+1,h-3,hinge*2-2,2);
  for(const x of [7,w-14]){
   g.fillStyle(0x30251b).fillRect(x,h-14,7,7);
   g.fillStyle(0xf1b86b,level>1||civic.has(kind)?1:.68).fillRect(x+1,h-13,5,5);
   g.lineStyle(1,0x684a30).lineBetween(x+3,h-13,x+3,h-8);
  }
  if(civic.has(kind)){
   for(const x of [5,w-10]){
    g.fillStyle(0x822f28).fillRect(x,2,5,9);
    g.fillStyle(0xc69555).fillRect(x+2,3,1,6);
   }
  }
  g.generateTexture(wallKey,w,h);
  g.clear();

  const rw=w+12,ridge=Math.round(rw*.55),eave=roofHeight-4;
  g.fillStyle(shadow).fillTriangle(0,eave,ridge,0,rw,eave).fillRect(0,eave,rw,3);
  g.fillStyle(mid).fillTriangle(2,eave-1,ridge,1,rw-2,eave-1);
  g.fillStyle(shadow,.55).fillTriangle(ridge,1,ridge+3,eave-1,rw-3,eave-1);
  for(let y=5;y<eave;y+=4){
   const left=Math.ceil(ridge*(1-y/eave)),right=Math.floor(rw-(rw-ridge)*(1-y/eave));
   for(let x=left+1;x<right-2;x+=4){
    g.fillStyle(lit,(x+y)%5===0?.86:.48).fillRect(x,y,3,1);
    g.fillStyle(shadow,.75).fillRect(x+1,y+1,1,2);
   }
  }
  g.lineStyle(1,lit).lineBetween(1,eave-1,ridge,1).lineBetween(ridge,1,rw-2,eave-1);
  g.fillStyle(0x392c23).fillRect(1,eave+1,rw-2,2);
  g.fillStyle(lit).fillRect(2,eave,rw-4,1);
  if(kind==='smith'||kind==='hut'||kind==='hall'){
   g.fillStyle(0x4b4336).fillRect(rw-16,5,7,10);
   g.fillStyle(0x8c7c62).fillRect(rw-17,4,9,2);
  }
  g.generateTexture(roofKey,rw,roofHeight);
  g.destroy();
  scene.textures.get(wallKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
  scene.textures.get(roofKey).setFilter(Phaser.Textures.FilterMode.NEAREST);
 }
 sprite.setTexture(wallKey).setOrigin(.5,f.back/h);
 const image=scene.add.image(sprite.x,sprite.y-f.back+5,roofKey).setOrigin(.5,1).setDepth(sprite.y+.2);
 return {image,building};
}
