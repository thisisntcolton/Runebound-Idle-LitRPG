import Phaser from 'phaser';
import {frontierTerrain, type FrontierRegion} from '../data-frontier';

const palettes:Record<FrontierRegion,readonly [string,string,string,string]> = {
 3:['#657945','#758745','#9a895d','#60573f'],
 5:['#556f47','#607e4d','#a08759','#6f6450'],
 6:['#51594a','#626a58','#84806b','#6d6759'],
 7:['#384c35','#455e3c','#806747','#564737'],
};

export function paintFrontier(scene:Phaser.Scene,region:FrontierRegion):Phaser.GameObjects.GameObject[] {
 const map=frontierTerrain[region], key='blackroot-frontier-'+region;
 const [ground,detail,trail,wall]=palettes[region];
 if(!scene.textures.exists(key)){
  const texture=scene.textures.createCanvas(key,360,445)!;
  const ctx=texture.context, random=new Phaser.Math.RandomDataGenerator(['frontier',String(region)]);
  ctx.fillStyle=ground;ctx.fillRect(0,0,360,445);
  for(let i=0;i<1850;i++){
   ctx.fillStyle=i%7===0&&region===3?'#d4bb75':detail;
   ctx.fillRect(random.between(0,359),random.between(0,444),random.between(1,4),i%11===0?3:1);
  }
  ctx.strokeStyle=trail;ctx.lineWidth=20;ctx.lineJoin='round';ctx.lineCap='round';
  for(const path of map.paths){
   ctx.beginPath();path.forEach(([x,y],i)=>i?ctx.lineTo(x,y-65):ctx.moveTo(x,y-65));ctx.stroke();
  }
  for(const [x,y,w,h] of map.water){
   ctx.fillStyle='#819277';ctx.fillRect(x-4,y-69,w+8,h+8);
   ctx.fillStyle='#477d80';ctx.fillRect(x,y-65,w,h);
   for(let i=0;i<Math.floor(h/5);i++){
    ctx.fillStyle=i%3?'#629ca0':'#91b7ac';
    ctx.fillRect(x+random.between(2,w-17),y-63+i*5,random.between(5,15),1);
   }
  }
  for(const [x,y,w,h] of map.bridges){
   ctx.fillStyle='#4e3c2d';ctx.fillRect(x,y-65,w,h);
   for(let a=x+1;a<x+w-1;a+=5){ctx.fillStyle='#a57b53';ctx.fillRect(a,y-63,4,h-4);}
   ctx.fillStyle='#d7aa73';ctx.fillRect(x,y-64,w,2);ctx.fillRect(x,y+h-68,w,2);
  }
  texture.refresh();
 }
 const objects:Phaser.GameObjects.GameObject[]=[scene.add.image(0,65,key).setOrigin(0).setDepth(1)];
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
 const landmarks:Record<FrontierRegion,readonly [number,number,string,number][]> = {
  3:[[70,151,'hut',.37],[66,174,'fire',.28],[132,128,'stone',.45],[300,211,'barrel',.47]],
  5:[[290,133,'ruins',.48],[106,149,'tree2',.55],[87,387,'stone',.53]],
  6:[[273,295,'ruins',.64],[101,189,'ruins',.44],[248,440,'barrel',.47]],
  7:[[71,345,'hut2',.48],[284,156,'ruins',.37],[249,361,'stump',.65],[318,446,'tree2',.85],[38,434,'tree',.76]],
 };
 for(const [x,y,art,scale] of landmarks[region])objects.push(scene.add.image(x,y,art).setOrigin(.5,1).setScale(scale).setDepth(y));
 if(region===5)objects.push(scene.add.rectangle(191,126,16,17,0x9ac2ba,.85).setDepth(120));
 return objects;
}
