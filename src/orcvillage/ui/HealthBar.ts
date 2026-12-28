import Phaser from 'phaser';import {animatedActor} from '../assets/AnimatedActor';
/** A small bar over a body. It is only redrawn when it changes; otherwise it just moves. */
export class HealthBar {
 private readonly g:Phaser.GameObjects.Graphics;
 private drawn='';
 constructor(scene:Phaser.Scene){this.g=scene.add.graphics().setDepth(880).setVisible(false);}
 /** `trim` frames the bar, to mark an elite, a rallied or a staggered enemy. A crowd wears smaller bars. */
 update(sprite:Phaser.GameObjects.Sprite,hp:number,max:number,color:number,trim?:number,scale=1){
  const headroom=animatedActor(sprite)?.headroom,fill=Math.floor(34*Math.max(0,Math.min(1,hp/max))),state=fill+'/'+color+'/'+trim;
  if(this.drawn!==state){
   this.drawn=state;this.g.clear();
   if(trim!==undefined)this.g.fillStyle(trim).fillRect(-1,-1,38,8);
   this.g.fillStyle(0x20231a).fillRect(0,0,36,6).fillStyle(0x592d29).fillRect(1,1,34,4).fillStyle(color).fillRect(1,1,fill,4);
  }
  this.g.setVisible(true).setScale(scale).setPosition(Math.round(sprite.x-18*scale),Math.round((headroom===undefined?sprite.getTopCenter().y:sprite.y-headroom)-8));
 }
 hide(){this.g.setVisible(false);}
 destroy(){this.g.destroy();}
}
