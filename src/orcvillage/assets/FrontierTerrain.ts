import Phaser from 'phaser';
import {frontierTerrain, type FrontierNode, type FrontierRegion} from '../data-frontier';
import {environmentNodeArt,environmentOrigin,environmentTexture,frontierProps,playEnvironmentEffect} from './FrontierEnvironment';

const palettes:Record<FrontierRegion,readonly [string,string,string,string]> = {
 3:['#657945','#758745','#9a895d','#60573f'],
 5:['#74654b','#6b7b55','#a08759','#6f6450'],
 6:['#51594a','#626a58','#84806b','#6d6759'],
 7:['#384c35','#455e3c','#806747','#564737'],
};
const tileFamilies:Record<FrontierRegion,string>={3:'meadows',5:'copper-creek',6:'forgotten-ruins',7:'briarwood'};

function tileImage(scene:Phaser.Scene,name:string) {
 const key=environmentTexture(name);
 if(!scene.textures.exists(key))return;
 const source=scene.textures.get(key).getSourceImage();
 if(source instanceof HTMLImageElement)return source;
}

export function skinFrontierNode(scene:Phaser.Scene,sprite:Phaser.GameObjects.Sprite,node:FrontierNode) {
 const art=environmentNodeArt[node.id],key=art&&environmentTexture(art);
 if(!key||!scene.textures.exists(key))return;
 const scale=node.kind==='wood'?.72:node.kind==='stone'?.7:.65;
 sprite.setTexture(key).clearTint().setOrigin(...environmentOrigin(scene,art)).setScale(scale);
 return true;
}

export function paintFrontier(scene:Phaser.Scene,region:FrontierRegion):Phaser.GameObjects.GameObject[] {
 const map=frontierTerrain[region], key='blackroot-frontier-'+region;
 const [ground,detail,trail,wall]=palettes[region];
 if(!scene.textures.exists(key)){
  const texture=scene.textures.createCanvas(key,360,445)!;
  const ctx=texture.context, random=new Phaser.Math.RandomDataGenerator(['frontier',String(region)]);
  ctx.imageSmoothingEnabled=false;
  ctx.fillStyle=ground;ctx.fillRect(0,0,360,445);
  const tiles=[1,2,3,4].flatMap(index=>{
   const image=tileImage(scene,tileFamilies[region]+'-ground-'+index);
   return image?[image]:[];
  });
  for(let y=0;y<445&&tiles.length;y+=32)for(let x=0;x<360;x+=32)ctx.drawImage(random.pick(tiles),x,y);
  for(let i=0;i<260;i++){
   ctx.fillStyle=i%7===0&&region===3?'#d4bb75':detail;
   ctx.fillRect(random.between(0,359),random.between(0,444),random.between(1,4),i%11===0?3:1);
  }
  const pathImage=tileImage(scene,'path'),pathTexture=pathImage&&ctx.createPattern(pathImage,'repeat');
  ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();
  for(const path of map.paths){
   path.forEach(([x,y],i)=>i?ctx.lineTo(x,y-65):ctx.moveTo(x,y-65));
  }
  if(region===7){ctx.strokeStyle='#64543b';ctx.lineWidth=27;ctx.stroke();}
  ctx.strokeStyle=trail;ctx.lineWidth=24;ctx.stroke();
  ctx.strokeStyle=pathTexture??trail;ctx.lineWidth=20;ctx.stroke();
  for(const [x,y,w,h] of map.water){
   ctx.fillStyle=region===3?'#8c9570':'#706f56';ctx.fillRect(x-4,y-69,w+8,h+8);
   const waterImage=tileImage(scene,'water');
   ctx.fillStyle=(waterImage&&ctx.createPattern(waterImage,'repeat'))||'#477d80';
   ctx.fillRect(x,y-65,w,h);
  }
  texture.refresh();
  texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
 }
 const objects:Phaser.GameObjects.GameObject[]=[scene.add.image(0,65,key).setOrigin(0).setDepth(1)];
 for(const [left,top,width,height] of map.water){
  for(let y=0;y<height;y+=32)for(let x=0;x<width;x+=32){
   const tile=playEnvironmentEffect(scene,'water-flow',left+x,top+y);
   if(tile)objects.push(tile.setOrigin(0).setDepth(2).setCrop(0,0,Math.min(32,width-x),Math.min(32,height-y)));
  }
 }
 for(const [x,y,w,h] of map.bridges){
  const deck=scene.add.graphics().setDepth(3);
  deck.fillStyle(0x4e3c2d).fillRect(x,y,w,h);
  for(let a=x+1;a<x+w-1;a+=5)deck.fillStyle(0xa57b53).fillRect(a,y+2,Math.min(4,x+w-1-a),h-4);
  deck.fillStyle(0xd7aa73).fillRect(x,y+1,w,2).fillRect(x,y+h-3,w,2);
  objects.push(deck);
 }
 for(const [x,y,w,h] of map.walls) {
  const g=scene.add.graphics().setDepth(y+h);
  g.fillStyle(0x231f1b,.4).fillRect(x+3,y,w+1,h+4);
  const color=Phaser.Display.Color.HexStringToColor(wall).color;
  g.fillStyle(color).fillRect(x,y-9,w,h+9);
  for(let yy=y-7;yy<y+h;yy+=6)for(let xx=x+((yy-y+7)%12?4:1);xx<x+w-2;xx+=10){
   g.fillStyle(0xc0ad81,.3).fillRect(xx,yy,Math.min(8,x+w-xx),2);
  }
  objects.push(g);
 }
 for(const [x,y,art,scale] of frontierProps[region]){
  const key=environmentTexture(art),packed=scene.textures.exists(key);
  const fallback=art==='campfire'?'fire':art;
  if(!packed&&!scene.textures.exists(fallback))continue;
  const prop=scene.add.image(x,y,packed?key:fallback).setOrigin(...environmentOrigin(scene,art)).setScale(scale).setDepth(y);
  objects.push(prop);
  if(art==='campfire'||art==='rune-stone'||art==='lantern-post'){
   const rune=art==='rune-stone';
   const effect=playEnvironmentEffect(scene,rune?'rune-glow':'fire',x+(art==='lantern-post'?6:0),y-(rune?19:art==='lantern-post'?12:6));
   if(effect)objects.push(effect.setOrigin(.5,rune?.5:.9).setScale(rune?.3:art==='lantern-post'?.19:.49).setAlpha(rune?.66:.91).setDepth(y+.1));
  }
 }
 if(region===5){
  const ledge=scene.add.graphics().setDepth(4);
  ledge.fillStyle(0x534e43).fillRect(167,112,35,10).fillRect(171,122,24,3);
  ledge.fillStyle(0x7f7663).fillRect(169,111,31,3).fillRect(173,116,12,2).fillRect(190,118,8,2);
  objects.push(ledge);
  const falls=playEnvironmentEffect(scene,'waterfall',188,137);
  if(falls)objects.push(falls.setOrigin(.5,1).setScale(.77,.54).setTint(0xc9e3df).setDepth(137));
  else objects.push(scene.add.rectangle(188,126,16,17,0x9ac2ba,.85).setDepth(120));
 }
 return objects;
}
