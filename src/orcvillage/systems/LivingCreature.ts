import type Phaser from 'phaser';
import {creatureMotion} from '../data-actor-motion';
import {animate,animatedActor,motionReady,type AnimatedActor} from '../assets/AnimatedActor';
import {CreatureAnimation} from './CreatureAnimation';

type Point={x:number;y:number};
/** How long a drawn body lies before it fades. */
const restTime=1500,fadeTime=450;
/** What encounters tell an actor. Combat timing and positions stay with the scene. */
export type CreaturePose=Pick<CreatureAnimation,'move'|'idle'|'relocate'|'attack'|'contact'|'cancelAttack'|'hit'|'die'|'tick'>&{
 /** Turns towards something while standing. */
 watch?(point:Point):void;
};

/** Adds a creature drawn with its own movement sheet, or returns undefined if that art did not load. */
export function addLivingCreature(scene:Phaser.Scene,id:string,x:number,y:number){
 const motion=creatureMotion(id);
 if(!motion||!motionReady(scene,motion))return;
 const clip=motion.clips.walk[0];
 const sprite=scene.add.sprite(x,y,clip.texture,0).setDepth(y).setScale(clip.scale);
 animate(sprite,motion);
 return sprite;
}

export function creaturePose(actor:Phaser.GameObjects.Sprite,id:string):CreaturePose{
 const body=animatedActor(actor);
 return body?new LivingCreature(actor,body):new CreatureAnimation(actor,id);
}

/**
 * Encounter animation for creatures with authored movement. States without a sheet use the shared
 * stand-in poses, timed by the same windup and contact calls as drawn frames would be.
 */
export class LivingCreature implements CreaturePose {
 private readonly tint:number[];
 private aim:Point={x:-1,y:0};
 private travel:Point={x:0,y:0};
 private lastMove=-Infinity;
 private flashUntil=0;
 private nextFlash=0;
 private nextGlance:number;
 private striking=false;
 private dying=false;

 constructor(private readonly actor:Phaser.GameObjects.Sprite,private readonly body:AnimatedActor){
  // The scene may have applied a variant's size and tint after creating the sprite.
  const clip=body.definition.clips.walk[0];
  body.size=actor.scaleX/clip.scale;
  this.tint=[actor.tintTopLeft,actor.tintTopRight,actor.tintBottomLeft,actor.tintBottomRight];
  this.nextGlance=this.now+2500+Math.random()*3000;
  body.draw();
 }
 private get now(){return this.actor.scene.time.now;}

 move(point:Point,delta:number,pose:'walk'|'run'|'flee'){
  const actor=this.actor,x=point.x-actor.x,y=point.y-actor.y,travel=this.travel;
  if(x*travel.x<0)travel.x=0;
  if(y*travel.y<0)travel.y=0;
  travel.x+=x;travel.y+=y;
  // Turn after a few pixels of steady travel so path corrections do not flick the sprite.
  // A blow or flinch keeps its direction, then gives way to the walk instead of sliding along.
  this.body.motion.interrupt();
  if(!this.striking&&!this.body.motion.acting&&Math.hypot(travel.x,travel.y)>=3){this.body.motion.face(travel.x,travel.y);travel.x=0;travel.y=0;}
  actor.setPosition(point.x,point.y).setDepth(point.y);
  this.lastMove=this.now;
  this.body.move(Math.hypot(x,y)*1000/Math.max(1,Math.min(delta,50)),pose);
 }
 idle(){
  if(this.now-this.lastMove<100)return;
  this.travel={x:0,y:0};
  this.body.move(0);
 }
 watch(point:Point){
  if(this.striking||this.dying||this.now-this.lastMove<100)return;
  this.body.motion.face(point.x-this.actor.x,point.y-this.actor.y);this.nextGlance=this.now+1500;
 }
 relocate(){this.cancelAttack();this.lastMove=-Infinity;this.idle();}

 attack(target:Point,windup:number,_special=false){
  this.aim={x:target.x-this.actor.x,y:target.y-this.actor.y};
  this.body.motion.face(this.aim.x,this.aim.y);
  this.body.move(0);
  this.striking=true;this.nextGlance=this.now+6000;
  if(!this.body.motion.act('attack',windup>0?windup:undefined))this.body.react('windup',this.aim.x,this.aim.y,windup,true);
 }
 contact(){
  if(!this.striking)return;
  this.striking=false;
  if(!this.body.motion.act('contact'))this.body.motion.step();
  // Art with its own windup carries the lunge as well.
  if(!this.drawn('attack'))this.body.react('lunge',this.aim.x,this.aim.y);
 }
 cancelAttack(){this.striking=false;this.body.release('windup');this.body.motion.cancel('attack');}

 hit(){
  if(this.dying)return;
  const now=this.now;
  if(now>=this.nextFlash){
   this.actor.setTint(0xf4b8a7);this.flashUntil=now+80;this.nextFlash=now+180;
   if(!this.striking){
    if(!this.drawn('hurt'))this.body.react('recoil',this.body.motion.side==='west'?-1:1,0);
    if(this.body.motion.acting!=='hurt')this.body.motion.act('hurt');
   }
  }
 }
 die(){
  if(this.dying)return;
  this.dying=true;this.striking=false;
  this.clearFlash();
  this.actor.disableInteractive();
  const fall=this.body.motion.clips.get('death');
  if(fall?.hold&&this.body.motion.act('death')){
   // The body stays down for a moment. It is already out of the encounter and leaves with the region.
   this.actor.scene.time.delayedCall(fall.columns*1000/fall.fps+restTime,()=>{if(this.actor.active)this.actor.scene.tweens.add({
    targets:this.actor,alpha:0,duration:fadeTime,onComplete:()=>this.actor.destroy()});});
  }else if(this.body.motion.act('death',620))this.body.onFinish=state=>{if(state==='death')this.actor.destroy();};
  else{
   this.body.move(0);
   this.body.react('collapse',this.body.motion.side==='west'?-1:1,0,undefined,true);
   this.actor.scene.time.delayedCall(430,()=>{if(this.actor.active)this.actor.destroy();});
  }
 }
 /** True when a state has a full sequence of its own and needs no stand-in body movement. */
 private drawn(state:string){return (this.body.motion.clips.get(state)?.columns??0)>1;}
 private clearFlash(){
  if(!this.flashUntil)return;
  this.actor.setTint(...this.tint);this.flashUntil=0;
 }

 /** Runs while the encounter is alive. Frame timing itself belongs to the AnimatedActor. */
 tick(){
  const now=this.now;
  if(this.flashUntil&&now>=this.flashUntil)this.clearFlash();
  if(this.striking)return;
  if(this.body.motion.moving){this.idle();this.nextGlance=now+2500+Math.random()*3000;return;}
  if(now>=this.nextGlance){
   // An undisturbed animal looks around instead of staring one way.
   this.body.motion.face(this.body.motion.side==='west'?1:-1,0);
   this.nextGlance=now+2800+Math.random()*4200;
  }
 }
}
