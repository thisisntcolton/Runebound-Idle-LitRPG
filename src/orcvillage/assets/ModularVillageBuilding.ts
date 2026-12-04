import Phaser from 'phaser';
import type {Building} from '../systems/Economy';
import {buildingFootprints} from '../systems/VillageBuildings';
/** Replaceable wall and roof textures share the collision profile's dimensions. */
export function modularVillageBuilding(scene:Phaser.Scene,sprite:Phaser.GameObjects.Sprite,kind:Building,level=1){
 const f=buildingFootprints[kind],w=f.halfWidth*2,h=f.back+f.front;
 const wallKey=`village-wall-${kind}-${level}`,roofKey=`village-roof-${kind}-${level}`;
 if(!scene.textures.exists(wallKey)){
  const g=scene.make.graphics({x:0,y:0});
  const stone=['smith','quarry','tower','fortress'].includes(kind);
  g.fillStyle(stone?0x777361:0x88643e).fillRect(0,0,w,h);
  g.lineStyle(2,stone?0x4d4c41:0x4d3825).strokeRect(1,1,w-2,h-2);
  for(let x=7;x<w;x+=10)g.lineStyle(1,stone?0x989380:0xb28c58,.5).lineBetween(x,2,x,h-2);
  if(kind!=='stockpile'&&kind!=='chest'){g.fillStyle(0x29221b).fillRect(w/2-5,h-12,10,12);g.fillStyle(0xaa8857).fillRect(w/2+2,h-7,2,2);}
  g.generateTexture(wallKey,w,h);g.clear();
  g.fillStyle(kind==='hall'||kind==='fortress'?0x5a342c:0x514233).fillTriangle(0,19,(w+8)/2,0,w+8,19);
  g.lineStyle(2,0xa58a5b).lineBetween(0,19,(w+8)/2,0).lineBetween((w+8)/2,0,w+8,19);
  g.generateTexture(roofKey,w+8,21);g.destroy();
 }
 sprite.setTexture(wallKey).setOrigin(.5,1);
 return scene.add.image(sprite.x,sprite.y-h+1,roofKey).setOrigin(.5,1).setDepth(sprite.y+.1);
}
