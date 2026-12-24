import Phaser from 'phaser';
import {recruitFallback} from '../data-actor-motion';
import {AmbientRoutine,stayPut,type Point,type RoutineSpec} from '../systems/AmbientRoutine';
import type {ActorMotion} from '../systems/Motion';
import {AnimatedActor,animate,motionReady} from './AnimatedActor';

export type Clear=(from:Point,to:Point)=>boolean;
export interface AmbientMoment {
 anchor:Point;
 /** The anchor itself is travelling, so the actor walks with it. */
 travelling?:boolean;
 routine?:RoutineSpec;
 /** Looping state shown while standing. */
 state?:string;
 /** Where a standing actor looks, such as a workplace. */
 facing?:Point;
 /** Someone close by. The actor stops and turns to them. */
 visitor?:Point;
 /** Look up for a moment and carry on, instead of waiting for as long as the visitor stays. */
 brief?:boolean;
}
const greeting=36,glanceTime=3200,glanceRest=16000;

/** A person whose place in the world is decided elsewhere and whose small movements are decided here. */
export class AmbientActor {
 readonly sprite:Phaser.GameObjects.Sprite;
 readonly art:AnimatedActor;
 private readonly routine:AmbientRoutine;
 private nextGlance=0;
 private shown=false;
 private greeted=-Infinity;

 constructor(private readonly scene:Phaser.Scene,readonly definition:ActorMotion,readonly seed:number,at:Point){
  const motion=definition.clips.idle&&!definition.clips.walk||motionReady(scene,definition)?definition:recruitFallback(seed);
  const clip=motion.clips.walk?.[0]??motion.clips.idle[0];
  this.sprite=scene.add.sprite(at.x,at.y,clip.texture,clip.frameName??0).setDepth(at.y);
  this.art=animate(this.sprite,motion);
  this.routine=new AmbientRoutine(seed);
 }

 update(now:number,delta:number,moment:AmbientMoment,clear:Clear){
  const {anchor,visitor}=moment,sprite=this.sprite,motion=this.art.motion;
  // Nobody watched the routine while the actor was hidden, so start again from the anchor.
  if(!this.shown){this.shown=true;this.routine.reset();sprite.setPosition(anchor.x,anchor.y);}
  sprite.setVisible(true);
  let met=!moment.travelling&&!!visitor&&Math.hypot(visitor.x-sprite.x,visitor.y-sprite.y)<greeting;
  if(met&&moment.brief){
   if(now-this.greeted>glanceRest)this.greeted=now;
   met=now-this.greeted<glanceTime;
  }
  const offset=this.routine.update(now,delta,anchor,moment.travelling?stayPut:moment.routine??stayPut,met,clear);
  const x=anchor.x+offset.x,y=anchor.y+offset.y,dx=x-sprite.x,dy=y-sprite.y,distance=Math.hypot(dx,dy);
  sprite.setPosition(x,y).setDepth(y);
  if(distance>.05&&(moment.travelling||this.routine.moving)){
   motion.face(dx,dy);
   this.art.move(distance*1000/Math.max(1,Math.min(delta,100)));
   this.nextGlance=now+1500;
   return;
  }
  if(moment.state&&!met&&motion.clips.has(moment.state)){
   if(moment.facing)motion.face(moment.facing.x-x,moment.facing.y-y);
   motion.locomote(moment.state);
   return;
  }
  this.art.move(0);
  if(met)motion.face(visitor!.x-x,visitor!.y-y);
  else if(now>=this.nextGlance){
   const focus=moment.facing;
   if(focus&&Math.random()<.65)motion.face(focus.x-x,focus.y-y);
   else if(this.nextGlance){const side=motion.side==='west'?1:-1;motion.face(side,Math.random()<.3?1.5:0);}
   this.nextGlance=now+3500+Math.random()*6500;
  }
 }
 hide(){this.shown=false;this.sprite.setVisible(false);}
 destroy(){this.sprite.destroy();}
}

/** Unnamed or visiting people who belong to the current region and leave with it. */
export class AmbientGroup {
 private readonly members:{actor:AmbientActor;anchor:Point;routine?:RoutineSpec;state?:string}[]=[];
 constructor(private readonly scene:Phaser.Scene){}
 add(definition:ActorMotion,seed:number,anchor:Point,routine?:RoutineSpec,state?:string){
  const actor=new AmbientActor(this.scene,definition,seed,anchor);
  this.members.push({actor,anchor:{x:anchor.x,y:anchor.y},routine,state});
  actor.sprite.once(Phaser.GameObjects.Events.DESTROY,()=>{
   const index=this.members.findIndex(member=>member.actor===actor);
   if(index>=0)this.members.splice(index,1);
  });
  return actor.sprite;
 }
 update(now:number,delta:number,visitor:Point,clear:Clear){
  for(const {actor,...moment} of this.members)actor.update(now,delta,{...moment,visitor},clear);
 }
}
