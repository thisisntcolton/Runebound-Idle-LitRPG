import Phaser from 'phaser';
import type {Building} from '../systems/Economy';
import {roomFixtures,roomStations,type RoomFurniture} from '../systems/HutInterior';
import {villagePackKey} from './VillagePackArt';
import {actorDepth} from '../systems/AdventureMovement';

const furnishings: Partial<Record<RoomFurniture,string>> = {
 bed:'bed', dresser:'bookcase', table:'table', banners:'banner', barrels:'barrel-pair',
};

export function drawHutInterior(scene:Phaser.Scene,building?:Building) {
 const room=scene.add.container(0,0).setDepth(2000);
 const background=scene.add.graphics();
 room.add(background);
 const stone=building==='smith'||building==='quarry'||building==='fortress'||building==='tower';
 background.fillStyle(0x171912).fillRect(-1000,-1000,2720,2720);
 background.fillStyle(0x32271e).fillRect(55,138,250,310);
 background.fillStyle(stone?0x62594b:0x705033).fillRect(67,159,226,276);
 const floor=villagePackKey(stone?'floor-stone':'floor-wood');
 if(scene.textures.exists(floor))room.add(scene.add.tileSprite(67,159,226,276,floor).setOrigin(0,0).setTint(0xdfd3bf));
 else for(let y=169;y<433;y+=9)for(let x=70-(Math.floor(y/9)%2?0:9);x<289;x+=stone?15:32){
  const start=Math.max(68,x),end=Math.min(292,x+(stone?14:31));
  background.fillStyle((stone?[0x756b58,0x82745f,0x6a6254]:[0x83603d,0x775335,0x946b43])[(x+y)%3]).fillRect(start,y,end-start,8);
  background.fillStyle(0x47362a,.46).fillRect(start+4,y+4,Math.max(0,end-start-9),1);
 }
 const rug=villagePackKey('rug'), hasRug=scene.textures.exists(rug);
 if(hasRug&&(building==='hall'||building==='fortress'||!building))room.add(scene.add.image(179,220,rug).setScale(.77));
 const trim=scene.add.graphics();room.add(trim);
 const furniture:Phaser.GameObjects.Container[]=[];
 trim.fillStyle(0x3d3026).fillRect(58,138,244,24).fillRect(58,150,10,290).fillRect(292,150,10,290);
 trim.fillStyle(0x846745).fillRect(60,144,240,4).fillRect(61,147,3,286).fillRect(296,147,3,286);
 for(const x of [94,180,266]){
  trim.fillStyle(0xeeb564,.105).fillCircle(x,163,29).fillCircle(x,163,19);
  trim.fillStyle(0x473122).fillRect(x-3,151,6,15).fillStyle(0xffbf67).fillRect(x-2,150,4,7);
 }
 if(!hasRug&&(building==='hall'||building==='fortress'||!building)){
  trim.fillStyle(0x58382f).fillRect(155,186,48,68);
  trim.lineStyle(1,0xb08a53).strokeRect(158,189,42,62);
  for(let y=195;y<250;y+=12)trim.fillStyle(0x9b6544).fillTriangle(170,y,180,y+7,190,y);
 }
 for(const s of roomStations(building))trim.lineStyle(1,0xb9955f,.4).strokeRect(s.x+2,s.y+2,s.width-4,s.height-4);
 for(const item of roomFixtures(building)){
  const {x,y,width:w,height:h,kind}=item;
  const layer=scene.add.container(0,0).setDepth(actorDepth(y+h,true));
  const g=scene.add.graphics();
  layer.add(g);furniture.push(layer);
  g.fillStyle(0x262118,.65).fillRect(x+2,y+3,w-1,h-1);
  const prop=furnishings[kind];
  if(prop){
   const key=villagePackKey(prop);
   if(scene.textures.exists(key)){
    const {width,height}=scene.textures.getFrame(key);
    const scale=Math.min(1,(w-4)/width,(h-5)/height);
    layer.add(scene.add.image(x+w/2,y+h-3,key).setOrigin(.5,1).setScale(scale));
    continue;
   }
  }
  if(kind==='bed'){
   g.fillStyle(0x523521).fillRect(x+1,y,w-3,h-2);
   g.fillStyle(0xc3a884).fillRect(x+6,y+5,w-13,h-10);
   g.fillStyle(0xdfcba8).fillRect(x+10,y+7,w-23,12);
   g.fillStyle(building?0x626348:0x813e31).fillRect(x+6,y+23,w-13,h-28);
   for(let a=0;a<w-15;a+=6)g.fillStyle(0xd19b61,.7).fillRect(x+8+a,y+h-12,3,4);
  }else if(kind==='forge'||kind==='stove'){
   g.fillStyle(0x45413a).fillRect(x+2,y,w-4,h-3);
   for(let row=0;row<h-8;row+=7)for(let col=4;col<w-8;col+=9)g.fillStyle(0x777263,.65).fillRect(x+col+(row%2),y+row+2,6,5);
   const cx=x+w/2,cy=y+h*.58;
   g.fillStyle(0x271d17).fillEllipse(cx,cy,w*.64,h*.37);
   g.fillStyle(0xc45d2b).fillEllipse(cx,cy+4,w*.53,h*.2);
   for(let i=0;i<5;i++)g.fillStyle(i%2?0xf8a744:0xffd681).fillTriangle(cx-17+i*7,cy+7,cx-13+i*7,cy-8+i%3*4,cx-9+i*7,cy+7);
   if(kind==='stove')g.fillStyle(0x242721).fillEllipse(cx,y+14,22,13).fillStyle(0xb29569).fillEllipse(cx,y+11,21,6);
  }else if(kind==='timber'||kind==='barrels'){
   for(let i=0;i<4;i++){
    const px=x+3+(i%2)*(w/2),py=y+3+Math.floor(i/2)*(h/2);
    g.fillStyle(0x65452b).fillRoundedRect(px,py,w/2-6,h/2-5,3);
    g.fillStyle(0xa47946).fillEllipse(px+(w/2-6)/2,py+4,w/2-8,7);
    g.lineStyle(2,0x443a2e).lineBetween(px,py+8,px+w/2-6,py+8);
   }
  }else if(kind==='stone'||kind==='sacks'||kind==='planters'){
   for(let i=0;i<6;i++){
    const px=x+w*(.2+(i%3)*.28),py=y+h*(.26+Math.floor(i/3)*.44);
    g.fillStyle(kind==='stone'?0x777668:kind==='sacks'?0xac8e58:0x6e7c43).fillEllipse(px,py,w*.27,h*.34);
    g.fillStyle(kind==='stone'?0x98978a:kind==='sacks'?0xcfaa6c:0x98a95e).fillEllipse(px-1,py-3,w*.15,h*.16);
   }
  }else{
   g.fillStyle(0x483324).fillRect(x+1,y+2,w-3,h-4);
   g.fillStyle(0x8f673e).fillRect(x+3,y+3,w-7,h-10);
   for(let i=8;i<h-8;i+=8)g.fillStyle(0x6a482d,.75).fillRect(x+4,y+i,w-9,1);
   if(kind==='map'){
    const key=villagePackKey('map');
    if(scene.textures.exists(key))layer.add(scene.add.image(x+w/2,y+h*.43,key).setScale(.86));
    else g.fillStyle(0xbda176).fillRect(x+8,y+10,w-17,h-26).lineStyle(1,0x7a623e).lineBetween(x+13,y+18,x+w-14,y+h-22);
   }
   if(kind==='saw'||kind==='anvil'||kind==='rack'||kind==='workbench')for(let i=1;i<=3;i++)g.fillStyle(0x898b81).fillRect(x+7+i*7,y+9+i*3,4,h*.39);
   if(kind==='crates')g.lineStyle(3,0x513824).lineBetween(x+4,y+4,x+w-5,y+h-6).lineBetween(x+w-5,y+4,x+4,y+h-6);
   if(kind==='banners')g.fillStyle(0x8d4639).fillRect(x+8,y+5,w-15,h-12).fillStyle(0xd0a45b).fillRect(x+13,y+11,w-25,5);
  }
 }
 trim.fillStyle(0x34291f).fillRect(151,430,58,12).fillStyle(0xb59463).fillRect(158,430,44,4);
 trim.fillStyle(0x71583e).fillRect(163,422,34,5);
 return {destroy(){for(const prop of furniture)prop.destroy();room.destroy();}};
}
