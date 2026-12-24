import Phaser from 'phaser';import {empty} from '../systems/Economy';import {AnimatedActor,animate} from '../assets/AnimatedActor';import {grukMotion} from '../data-actor-motion';
export type PlayerTool='axe'|'pickaxe'|'gather'|'harvest'|'bucket'|'fish'|'club'|'attack';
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
 stance:'idle'|'work-fishing'='idle';
 private rest(){this.art.motion.locomote(this.stance);}
 swing(x:number,y:number,tool:PlayerTool='axe',duration?:number){
  const state=tool==='axe'?'chop':tool,length=duration??500;
  this.art.motion.face(x-this.x,y-this.y);
  this.art.motion.cancel();
  this.busyUntil=this.scene.time.now+length;
  this.art.motion.act(state,length);
 }
 /** Turns Gruk towards something he is watching, such as a bobber or a person. */
 look(x:number,y:number){if(!this.art.motion.acting)this.art.motion.face(x-this.x,y-this.y);}
 sit(){this.busyUntil=0;this.art.motion.cancel();this.art.motion.face(0,1);this.art.move(0);this.art.squash=.68;this.art.seated=true;}
 stand(){this.art.squash=1;this.art.seated=false;}
 impact(x:number,y:number,color:number,delay=180){this.scene.time.delayedCall(delay,()=>{if(!this.active)return;for(let i=0;i<5;i++){const p=this.scene.add.rectangle(x,y-12,3,3,color).setDepth(850);this.scene.tweens.add({targets:p,x:x+Phaser.Math.Between(-18,18),y:y-Phaser.Math.Between(15,35),alpha:0,duration:350,onComplete:()=>p.destroy()});}});}
 gatherSound(kind:string){try{const manager=this.scene.sound as Phaser.Sound.WebAudioSoundManager;const ctx=manager.context;if(document.hidden||!ctx||ctx.state!=="running"||manager.mute||manager.volume===0)return;const n=Math.floor(ctx.sampleRate*.09),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n)**2;const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=b;filter.type="bandpass";filter.frequency.value=kind==="wood"?450:kind==="iron"?2400:kind==="stone"?1300:650;gain.gain.value=.12*manager.volume;source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start();}catch(error){console.warn("Gather sound unavailable",error);}}
 // Normalize diagonals so all eight directions move at the same speed.
 move(direction:Phaser.Math.Vector2,delta:number,blocked:(x:number,y:number)=>boolean,bounds={left:16,right:344,top:100,bottom:492},speedFactor=1){// Recover saved positions or newly respawned obstacles before moving.
 if(direction.lengthSq()>0&&blocked(this.x,this.y)&&this.scene.time.now>=this.nextRecovery){this.nextRecovery=this.scene.time.now+500;
  let found=false;
  for(let r=2;r<=80&&!found;r+=8){for(let i=0;i<8;i++){const a=i*Math.PI/4;const nx=Phaser.Math.Clamp(this.x+Math.cos(a)*r,bounds.left+1,bounds.right-1),ny=Phaser.Math.Clamp(this.y+Math.sin(a)*r,bounds.top+1,bounds.bottom-1);if(!blocked(nx,ny)){this.setPosition(nx,ny);found=true;break;}}}
 }
 const v=direction.clone();if(v.length()>1)v.normalize();const step=Math.min(delta,50)/1000*this.speed*speedFactor;const x=Phaser.Math.Clamp(this.x+v.x*step,bounds.left,bounds.right),y=Phaser.Math.Clamp(this.y+v.y*step,bounds.top,bounds.bottom);if(!blocked(x,this.y))this.x=x;if(!blocked(this.x,y))this.y=y;this.setDepth(this.y);
  if(v.lengthSq()){
   this.lastStep=this.scene.time.now;
   // Walking cuts a finished-looking swing short instead of sliding Gruk along mid-stroke.
   this.art.motion.interrupt();
   if(!this.art.motion.acting)this.art.motion.face(v.x,v.y);
   this.art.move(this.speed*speedFactor*Math.min(1,v.length()));
  }else this.rest();
 }
}
