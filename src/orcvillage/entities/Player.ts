import Phaser from 'phaser';import {empty} from '../systems/Economy';
import {actorDepth,movementFacing,movementIntent,standardMovementBounds,walkPosition,type Facing} from '../systems/AdventureMovement';
export class Player extends Phaser.GameObjects.Sprite {
 health=100; inventory=empty(); axeLevel=1; pickaxeLevel=0; private nextRecovery=0; private facing:Facing=0;
 private swinging=false; private swingUntil=0; private walkAge=0; private hitUntil=0;
 private readonly shadow:Phaser.GameObjects.Ellipse;
 get gatheringBusy(){return this.swinging&&this.scene.time.now<this.swingUntil;}
 constructor(scene:Phaser.Scene,x:number,y:number){
  super(scene,x,y,'gruk',4);
  this.shadow=scene.add.ellipse(x,y+1,18,6,0x181c13,.32);
  scene.add.existing(this);this.setOrigin(.5,52/56);this.setScale(.85);
  this.once(Phaser.GameObjects.Events.DESTROY,()=>this.shadow.destroy());
  this.on(Phaser.Animations.Events.ANIMATION_COMPLETE,()=>{this.swinging=false;this.setTexture('gruk',this.facing*8+4);});
 }
 syncShadow(){
  this.shadow.setPosition(this.x,this.y+1).setVisible(this.visible);
  const depth=this.depth-(this.depth>2000?.00025:.25);
  if(this.shadow.depth!==depth)this.shadow.setDepth(depth);
  if(this.hitUntil&&this.scene.time.now>=this.hitUntil){this.hitUntil=0;this.clearTint();}
 }
 flinch(){
  this.hitUntil=this.scene.time.now+140;
  this.setTint(0xffbd9f);
 }
 faceToward(x:number,y:number){
  if(this.gatheringBusy)return;
  this.facing=movementFacing(movementIntent(x-this.x,y-this.y),this.facing);
  this.stop().setTexture('gruk',this.facing*8+4);
 }
 cancelSwing(){
  this.swinging=false;
  this.stop().setTexture('gruk',this.facing*8+4);
 }
 swing(x:number,y:number,tool:"axe"|"pickaxe"|"gather"|"harvest"|"bucket"|"fish"|"club"="axe",duration?:number){
  this.facing=movementFacing(movementIntent(x-this.x,y-this.y),this.facing);
  const action=tool==='axe'?(duration?'chop':'swing'):tool;
  let key=`gruk-${action}-${this.facing}`;
  if(!this.scene.anims.exists(key))key=`gruk-swing-${this.facing}`;
  if(!this.scene.anims.exists(key)){this.swinging=false;return;}
  this.swinging=true;
  this.swingUntil=this.scene.time.now+(duration??1000)+150;
  try{this.play({key,...(duration?{duration}:{})});}
  catch(error){this.swinging=false;console.warn('Gather animation failed',error);}
 }
 sit(){this.swinging=false;this.stop();this.setTexture('gruk',4);this.setScale(.85,.58);}
 stand(){this.setScale(.85);this.setTexture('gruk',this.facing*8+4);}
 impact(x:number,y:number,color:number,delay=180){this.scene.time.delayedCall(delay,()=>{if(!this.active)return;for(let i=0;i<5;i++){const p=this.scene.add.rectangle(x,y-12,3,3,color).setDepth(850);this.scene.tweens.add({targets:p,x:x+Phaser.Math.Between(-18,18),y:y-Phaser.Math.Between(15,35),alpha:0,duration:350,onComplete:()=>p.destroy()});}});}
 gatherSound(kind:string){try{const manager=this.scene.sound as Phaser.Sound.WebAudioSoundManager;const ctx=manager.context;if(document.hidden||!ctx||ctx.state!=="running"||manager.mute||manager.volume===0)return;const n=Math.floor(ctx.sampleRate*.09),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n)**2;const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();source.buffer=b;filter.type="bandpass";filter.frequency.value=kind==="wood"?450:kind==="iron"?2400:kind==="stone"?1300:650;gain.gain.value=.12*manager.volume;source.connect(filter);filter.connect(gain);gain.connect(ctx.destination);source.start();}catch(error){console.warn("Gather sound unavailable",error);}}
 move(direction:Phaser.Math.Vector2,delta:number,blocked:(x:number,y:number)=>boolean,bounds=standardMovementBounds,speedFactor=1,interior=false){
 if(direction.lengthSq()>0&&blocked(this.x,this.y)&&this.scene.time.now>=this.nextRecovery){this.nextRecovery=this.scene.time.now+500;
  let found=false;
  for(let r=2;r<=80&&!found;r+=8){for(let i=0;i<8;i++){const a=i*Math.PI/4;const nx=Phaser.Math.Clamp(this.x+Math.cos(a)*r,bounds.left+1,bounds.right-1),ny=Phaser.Math.Clamp(this.y+Math.sin(a)*r,bounds.top+1,bounds.bottom-1);if(!blocked(nx,ny)){this.setPosition(nx,ny);found=true;break;}}}
 }
 if(this.swinging&&!this.gatheringBusy){this.swinging=false;this.stop();this.setTexture("gruk",this.facing*8+4);}
 const intent=movementIntent(direction.x,direction.y);
 const moving=!!(intent.x||intent.y);
 this.walkAge=moving?Math.min(this.walkAge+delta,28):0;
 const next=walkPosition(this,intent,delta,bounds,blocked,speedFactor*(.75+.25*this.walkAge/28));
 const moved=Math.hypot(next.x-this.x,next.y-this.y)>.03;
 this.setPosition(next.x,next.y);
 const depth=actorDepth(this.y,interior);
 if(this.depth!==depth)this.setDepth(depth);
 if(this.swinging)return;
 if(moving)this.facing=movementFacing(intent,this.facing);
 if(moved)this.play(`gruk-walk-${this.facing}`,true);
 else if(this.anims.isPlaying||this.texture.key!=='gruk'||String(this.frame.name)!==String(this.facing*8+4)){
  this.stop();this.setTexture('gruk',this.facing*8+4);
 }
 }
}
