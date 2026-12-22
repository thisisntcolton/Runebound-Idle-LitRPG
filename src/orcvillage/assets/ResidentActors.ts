import type Phaser from 'phaser';
import type {Recruit} from '../systems/Progression';
import type {ResidentSchedule} from '../systems/ResidentSchedule';
import {addSurvivorSprite,playSurvivorPose} from './SurvivorArt';

type Actor={sprite:Phaser.GameObjects.Sprite;authored:boolean;facing:number};

export class ResidentActors {
 private actors=new Map<number,Actor>();

 constructor(private scene:Phaser.Scene){}

 update(visible:boolean,residents:readonly Recruit[],schedule:ResidentSchedule){
  if(!visible){
   for(const {sprite} of this.actors.values())sprite.setVisible(false);
   return;
  }
  const present=new Set(residents.map(resident=>resident.id));
  for(const [id,{sprite}] of this.actors)if(!present.has(id)){
   sprite.destroy();this.actors.delete(id);
  }
  for(const resident of residents){
   const state=schedule.view(resident.id);
   if(!state)continue;
   const {x,y}=state.position;
   let actor=this.actors.get(resident.id);
   if(!actor){
    const authored=addSurvivorSprite(this.scene,resident.id,x,y);
    const sprite=authored??this.scene.add.sprite(x,y,'gruk',4).setOrigin(.5,52/56).setScale(.64)
     .setTint([0xcdbc89,0xc0b2a0,0xcc9275,0xb1bd79][Math.abs(resident.id)%4]);
    actor={sprite,authored:!!authored,facing:0};
    this.actors.set(resident.id,actor);
   }
   const {sprite}=actor,dx=x-sprite.x,dy=y-sprite.y;
   if(state.moving&&(dx||dy))actor.facing=Math.abs(dx)>Math.abs(dy)?(dx<0?1:2):(dy<0?3:0);
   sprite.setPosition(x,y).setDepth(y).setVisible(true);
   if(actor.authored){
    const suitableWork=state.activity==='Working'&&
     ((resident.id===12006&&resident.job==='wood')||(resident.id===12005&&resident.job==='food'));
    if(dx)sprite.setFlipX(dx<0);
    playSurvivorPose(sprite,resident.id,state.moving?'walk_proxy':suitableWork?'work_proxy':'idle');
   }else if(state.moving)sprite.play(`gruk-walk-${actor.facing}`,true);
   else if(state.activity==='Working'&&(resident.job==='wood'||resident.job==='food')){
    const action=resident.job==='wood'?'chop':'harvest';
    const key=`gruk-${action}-${actor.facing}`;
    if(this.scene.anims.exists(key))sprite.play(key,true);
   }else if(sprite.anims.isPlaying||sprite.texture.key!=='gruk'){
    sprite.stop();sprite.setTexture('gruk',actor.facing*8+4);
   }
  }
 }

 destroy(){
  for(const {sprite} of this.actors.values())sprite.destroy();
  this.actors.clear();
 }
}
