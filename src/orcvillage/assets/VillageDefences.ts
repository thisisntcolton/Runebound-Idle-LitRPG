import Phaser from 'phaser';
import {palisade} from '../systems/VillageGeometry';
/** World-space barrier art matches the independent collision rectangles. */
export function villageDefences(scene:Phaser.Scene,fortified:boolean){
 const objects:Phaser.GameObjects.Graphics[]=[];
 if(!fortified)return objects;
 for(const r of palisade){const g=scene.add.graphics().setDepth(r.y+r.height);g.fillStyle(0x473425).fillRect(r.x,r.y-7,r.width,r.height+7);g.lineStyle(2,0xa68754);if(r.width>r.height){for(let x=r.x;x<r.x+r.width;x+=7)g.lineBetween(x,r.y-8,x,r.y+r.height);}else{for(let y=r.y;y<r.y+r.height;y+=7)g.lineBetween(r.x,y-7,r.x+r.width,y-7);}objects.push(g);}
 return objects;
}
