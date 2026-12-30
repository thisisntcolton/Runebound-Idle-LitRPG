import Phaser from 'phaser';import {empty} from '../systems/Economy';import {AnimatedActor,animate} from '../assets/AnimatedActor';import {grukMotion} from '../data-actor-motion';
export type PlayerTool='axe'|'pickaxe'|'gather'|'harvest'|'bucket'|'fish'|'reel';
/** How long an action is shown when the game's own busy time is too short to read. The busy time is unchanged. */
const shownFor:Partial<Record<PlayerTool,number>>={bucket:850};
export class Player extends Phaser.GameObjects.Sprite {
 health=100; inventory=empty(); axeLevel=1; pickaxeLevel=0; private speed=112; private nextRecovery=0; private busyUntil=0; private lastStep=-Infinity; readonly art:AnimatedActor;
 /** Set by the action's length, never by what the animation happens to be showing. */
 get gatheringBusy(){return this.scene.time.now<this.busyUntil;}
 constructor(scene:Phaser.Scene,x:number,y:number){
  super(scene,x,y,'gruk',4);scene.add.existing(this);
  this.art=animate(this,grukMotion);
  // Movement is only reported while the world accepts input, so a stopped report means standing still.
  const rest=()=>{if(this.scene.time.now-this.lastStep>100)this.rest();};
  scene.events.on(Phaser.Scenes.Events.UPDATE,rest);
  this.once(Phaser.GameObjects.Events.DESTROY,()=>scene.events.off(Phaser.Scenes.Events.UPDATE,rest));
 }
 /** What Gruk does while standing still. Casting holds the rod until the line comes in. */
 stance:'idle'|'work-fishing'|'work-hooked'='idle';
 /** Whether he has a load worth showing. He shoulders it when he walks and drops it to do anything else. */
 loaded=false;
 private bearing=false;
 private rest(){this.art.motion.locomote(this.stance==='idle'&&this.loaded&&this.bearing?'carry-rest':this.stance);}
 /** The rod reaches sideways, so he stands side-on to the water whenever it is not straight ahead. */
 private faceTarget(x:number,y:number,rod:boolean){
  const dx=x-this.x,dy=y-this.y;
  this.art.motion.face(dx,rod&&Math.abs(dx)>10?0:dy);
 }
 swing(x:number,y:number,tool:PlayerTool='axe',duration?:number){
  const state=tool==='axe'?'chop':tool,length=duration??500;
  this.bearing=false;
  this.faceTarget(x,y,tool==='fish'||tool==='reel');
  this.art.motion.cancel();
  this.busyUntil=this.scene.time.now+length;
  this.art.motion.act(state,Math.max(length,shownFor[tool]??0));
  this.art.leanTo(x-this.x,y-this.y);
 }
 private fighting?:{state?:string;weighty:boolean;facing:{x:number;y:number}};
 /** Shows an attack whose blow lands after `windup`. Throwing and shooting have no drawings yet, so the body leans instead. */
 strike(facing:{x:number;y:number},drawn:'attack'|'club'|undefined,windup:number,total:number,heavy:boolean){
  const {motion}=this.art,after=total-windup;
  this.bearing=false;this.busyUntil=this.scene.time.now+total;
  motion.face(facing.x,facing.y);motion.cancel();
  this.fighting={state:drawn,weighty:heavy||!drawn,facing};
  if(drawn)motion.act(drawn,total,[windup*.45,windup*.55,after*.45,after*.55].map(part=>part/total));
  if(!drawn||heavy)this.art.react('windup',facing.x,facing.y,windup,true);
 }
 /** The moment a blow or missile leaves. */
 releaseStrike(recoil=false){
  const {facing,weighty}=this.fighting??{};
  // A light blow is fully drawn and needs no help.
  if(facing&&weighty)this.art.react(recoil?'recoil':'lunge',facing.x,facing.y);
 }
 cancelStrike(){
  this.busyUntil=0;this.art.release();
  if(this.fighting?.state)this.art.motion.cancel(this.fighting.state);
  this.fighting=undefined;
 }
 /** Braces towards a direction. Blocking has no drawing yet. */
 brace(facing?:{x:number;y:number}){
  if(!facing){this.art.release('windup');return;}
  this.bearing=false;this.art.motion.cancel();this.art.motion.face(facing.x,facing.y);
  if(this.art.pose!=='windup')this.art.react('windup',facing.x,facing.y,110,true);
 }
 /** Shows work that a menu has already settled. It never makes him busy. */
 mime(x:number,y:number,tool:'harvest'|'bucket'){
  const {motion}=this.art;
  if(motion.acting&&motion.acting!==tool)return;
  this.bearing=false;motion.face(x-this.x,y-this.y);motion.cancel();
  if(motion.act(tool,900))this.art.leanTo(x-this.x,y-this.y);
 }
 /** Turns Gruk towards something he is watching, such as a bobber or a person. */
 look(x:number,y:number){if(!this.art.motion.acting)this.faceTarget(x,y,this.stance!=='idle');}
 /** Settles into a held pose. Without art for it, sitting falls back to the older squash. */
 private settle(pose:'rest'|'sleep',x:number,y:number){
  this.busyUntil=0;this.bearing=false;
  this.art.motion.cancel();this.art.motion.face(x,y);this.art.move(0);
  return this.art.motion.act(pose);
 }
 sit(towards?:{x:number;y:number}){
  const drawn=this.settle('rest',towards?towards.x-this.x:0,towards?towards.y-this.y:1);
  this.art.seated=true;if(!drawn)this.art.squash=.68;
 }
 stand(){this.art.squash=1;this.art.seated=false;this.art.motion.release('rest',360);}
 /** On his side, which reads as sleep; the front view looks seated. */
 sleep(){this.settle('sleep',-1,0);}
 wake(){this.art.motion.release('sleep',700);}
 /** Shows a hit. It never delays input, and a swing under way is finished first. */
 flinch(from?:{x:number;y:number}){
  const {motion}=this.art;
  if(motion.acting==='hurt'||!motion.act('hurt',340))return;
  this.bearing=false;
  if(from&&!motion.moving)motion.face(from.x-this.x,from.y-this.y);
 }
 /** Defeat holds its last pose until the respawn choice. */
 fall(){
  this.busyUntil=0;this.bearing=false;this.stand();
  this.art.motion.act('death',matchMedia('(prefers-reduced-motion: reduce)').matches?1:1150);
 }
 recover(){this.art.copyTo();this.art.motion.release('death',800);}
 impact(x:number,y:number,color:number,delay=180){this.scene.time.delayedCall(delay,()=>{if(!this.active)return;for(let i=0;i<5;i++){const p=this.scene.add.rectangle(x,y-12,3,3,color).setDepth(850);this.scene.tweens.add({targets:p,x:x+Phaser.Math.Between(-18,18),y:y-Phaser.Math.Between(15,35),alpha:0,duration:350,onComplete:()=>p.destroy()});}});}
 gatherSound(kind:string){try{const manager=this.scene.sound as Phaser.Sound.WebAudioSoundManager;const ctx=manager.context;if(document.hidden||!ctx||ctx.state!=="running"||manager.mute||manager.volume===0)return;const n=Math.floor(ctx.sampleRate*.09),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n)**2;const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=b;filter.type="bandpass";filter.frequency.value=kind==="wood"?450:kind==="iron"?2400:kind==="stone"?1300:650;gain.gain.value=.12*manager.volume;source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start();}catch(error){console.warn("Gather sound unavailable",error);}}
 // Normalize diagonals so all eight directions move at the same speed.
 move(direction:Phaser.Math.Vector2,delta:number,blocked:(x:number,y:number)=>boolean,bounds={left:16,right:344,top:100,bottom:492},speedFactor=1,strafe=false){// Recover saved positions or newly respawned obstacles before moving.
 if(direction.lengthSq()>0&&blocked(this.x,this.y)&&this.scene.time.now>=this.nextRecovery){this.nextRecovery=this.scene.time.now+500;
  let found=false;
  for(let r=2;r<=80&&!found;r+=8){for(let i=0;i<8;i++){const a=i*Math.PI/4;const nx=Phaser.Math.Clamp(this.x+Math.cos(a)*r,bounds.left+1,bounds.right-1),ny=Phaser.Math.Clamp(this.y+Math.sin(a)*r,bounds.top+1,bounds.bottom-1);if(!blocked(nx,ny)){this.setPosition(nx,ny);found=true;break;}}}
 }
 const startX=this.x,startY=this.y;
 const v=direction.clone();if(v.length()>1)v.normalize();const step=Math.min(delta,50)/1000*this.speed*speedFactor;const x=Phaser.Math.Clamp(this.x+v.x*step,bounds.left,bounds.right),y=Phaser.Math.Clamp(this.y+v.y*step,bounds.top,bounds.bottom);if(!blocked(x,this.y))this.x=x;if(!blocked(this.x,y))this.y=y;this.setDepth(this.y);
  if(v.lengthSq()){
   this.lastStep=this.scene.time.now;
   // Walking cuts a finished-looking swing short instead of sliding Gruk along mid-stroke.
   this.art.motion.interrupt();
   if(!this.art.motion.acting&&!strafe){
    const motion=this.art.motion,dx=this.x-startX,dy=this.y-startY;
    if(Math.hypot(dx,dy)>.01){
     // Age of Adventure's diagonal hysteresis, applied only to the drawn facing.
     const horizontal=dx<0?'west':'east',vertical=dy<0?'north':'south';
     const diagonal=dx&&dy&&Math.abs(Math.abs(dx)-Math.abs(dy))<Math.hypot(dx,dy)*.085;
     if(!diagonal||(motion.facing!==horizontal&&motion.facing!==vertical))motion.face(dx,dy);
    }
   }
   this.bearing=this.loaded;
   this.art.move(this.speed*speedFactor*Math.min(1,v.length()),this.loaded?'carry':'walk');
  }else this.rest();
 }
}
