import Phaser from 'phaser';
import {palisade,gates,type GateId} from '../systems/VillageGeometry';
/** World-space barrier art matches the independent collision rectangles. */
export function villageDefences(scene:Phaser.Scene,fortified:boolean){
 const objects:Phaser.GameObjects.Graphics[]=[];
 if(!fortified)return objects;
 for(const r of palisade){const g=scene.add.graphics().setDepth(r.y+r.height);g.fillStyle(0x473425).fillRect(r.x,r.y-7,r.width,r.height+7);g.lineStyle(2,0xa68754);if(r.width>r.height){for(let x=r.x;x<r.x+r.width;x+=7)g.lineBetween(x,r.y-8,x,r.y+r.height);}else{for(let y=r.y;y<r.y+r.height;y+=7)g.lineBetween(r.x,y-7,r.x+r.width,y-7);}objects.push(g);}
 return objects;
}

export function drawGates(scene:Phaser.Scene,closed:Partial<Record<GateId,boolean>>){
 const art=scene.add.graphics().setDepth(945);
 for(const [id,r] of Object.entries(gates) as [GateId,typeof gates.north][]){
  const horizontal=r.width>r.height;
  const length=horizontal?r.width:r.height;
  const point=(along:number,across:number)=>horizontal?{x:r.x+along,y:r.y+across}:{x:r.x+across,y:r.y+along};
  const p=point(0,0);
  if(closed[id]){
   art.fillStyle(0x523926).fillRect(p.x,p.y-5,r.width,r.height+5);
   for(let offset=2;offset<length;offset+=5){
    const pos=point(offset,2);
    art.fillStyle(offset%3?0x9a7343:0xb18b55).fillRect(pos.x,pos.y-5,horizontal?3:8,horizontal?11:3);
   }
   const left=point(2,5),right=point(length-2,5);
   art.lineStyle(2,0x392d23).lineBetween(left.x,left.y,right.x,right.y);
  }else{
   for(const direction of [1,-1]){
    const start=point(direction>0?2:length-2,2);
    art.fillStyle(0x6d4d30).fillRect(start.x-3,start.y-8,horizontal?5:18,horizontal?20:5);
    art.lineStyle(1,0xb28b52).lineBetween(start.x-2,start.y-5,start.x+1,start.y+4);
   }
  }
  for(const offset of [0,length]){
   const post=point(offset,3);
   art.fillStyle(0x483323).fillRect(post.x-4,post.y-12,8,16);
   art.fillStyle(0x9d7847).fillTriangle(post.x-5,post.y-8,post.x,post.y-16,post.x+5,post.y-8);
   art.fillStyle(0xe7ae64).fillRect(post.x-1,post.y-6,2,3);
  }
 }
 return art;
}
