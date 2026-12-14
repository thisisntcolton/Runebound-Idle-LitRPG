import type Phaser from 'phaser';
import {creatureGround} from '../assets/CreatureGround';

type Locomotion='idle'|'walk'|'run'|'flee';
type Action='attack'|'special'|'contact'|'hurt'|'death';
type Pose=Locomotion|Action;
type Point={x:number;y:number};
const wolfCombat='beyond-advanced-forest-wolf-combat';
const archer='beyond-advanced-goblin-archer';
const boar='beyond-advanced-wild-boar-walk';
const facingFor=(x:number,y:number)=>Math.abs(x)>Math.abs(y)?(x<0?1:2):(y<0?3:0);

export class CreatureAnimation {
 private readonly base:string;
 private readonly baseFrame:string|number;
 private readonly originY:number;
 private readonly scaleX:number;
 private readonly scaleY:number;
 private readonly shadow:Phaser.GameObjects.Ellipse;
 private locomotion:Locomotion='idle';
 private action?:Action;
 private windingUp=false;
 private direction=0;
 private facingLeft=false;
 private dx=0;
 private dy=0;
 private lastMove=-Infinity;
 private speed=0;
 private flashUntil=0;
 private nextFlash=0;
 private readonly tint:number[];

 constructor(private readonly actor:Phaser.GameObjects.Sprite,private readonly id:string){
  this.base=actor.texture.key;
  this.baseFrame=actor.frame.name;
  this.originY=actor.originY;
  this.scaleX=actor.scaleX;this.scaleY=actor.scaleY;
  this.tint=[actor.tintTopLeft,actor.tintTopRight,actor.tintBottomLeft,actor.tintBottomRight];
  const width=Math.min(31,actor.displayWidth*.48);
  this.shadow=actor.scene.add.ellipse(actor.x,actor.y,width,width*.30,0x171810,.25);
  actor.on('animationupdate',this.align,this);
  actor.once('destroy',()=>{
   actor.off('animationupdate',this.align,this);
   this.shadow.destroy();
  });
  this.syncGround();
  this.align();
  this.show('idle');
 }

 private syncGround(){
  this.shadow.setPosition(this.actor.x,this.actor.y).setDepth(this.actor.y-.25);
 }

 private align=()=>{
  const sprite=this.actor;
  const foot=creatureGround[sprite.texture.key]?.[Number(sprite.frame.name)];
  sprite.setOrigin(.5,foot===undefined?this.originY:foot/sprite.frame.realHeight);
 };

 private key(pose:Pose){
  const base=this.base;
  const move=pose==='walk'||pose==='run'||pose==='flee';
  if(this.id.endsWith('.forest-wolf')&&['contact','hurt','death'].includes(pose)){
   return wolfCombat+'-'+pose;
  }
  if(base.startsWith('wilds-')){
   const state=move?'walk':pose==='special'?'attack':pose;
   return base+'-'+state+'-'+this.direction;
  }
  // These Beyond sheets have translated copies of a single silhouette, not a gait.
  if(base.startsWith('beyond-creature-')){
   const exact=base+'-'+pose;
   if(this.actor.scene.anims.exists(exact))return exact;
   return move?base+'-walk':pose==='special'?base+'-attack':undefined;
  }
  if(base===boar)return move?base+'-walk':undefined;
  if(base===archer)return move?base+'-walk':pose==='attack'||pose==='special'?base+'-attack':undefined;
  if(base==='rabbit-anim'||base==='goblin-anim'||base==='bandit-anim'){
   const kind=base.slice(0,-5);
   return move?kind+'-walk':pose==='attack'||pose==='special'?kind+'-attack':undefined;
  }
  return undefined;
 }

 private show(pose:Pose,restart=false){
  const actor=this.actor, key=this.key(pose);
  const flip=!this.base.startsWith('wilds-')&&(this.base.startsWith('beyond-creature-')?!this.facingLeft:this.facingLeft);
  if(actor.flipX!==flip)actor.setFlipX(flip);
  const playing=key!==undefined&&actor.scene.anims.exists(key);
  if(playing&&(restart||actor.anims.currentAnim?.key!==key||!actor.anims.isPlaying)){
   actor.play(key);
   this.align();
  }else if(!playing&&(actor.anims.isPlaying||actor.texture.key!==this.base||actor.frame.name!==this.baseFrame)){
   actor.stop();
   actor.setTexture(this.base,this.baseFrame);
   this.align();
  }
  return playing;
 }

 private face(x:number,y:number){
  if(Math.abs(x)+Math.abs(y)<.001)return;
  if(Math.abs(x)>Math.abs(y)*.65)this.facingLeft=x<0;
  this.direction=facingFor(x,y);
 }

 move(point:Point,delta:number,pose:Exclude<Locomotion,'idle'>){
  const actor=this.actor,x=point.x-actor.x,y=point.y-actor.y;
  if(x&&this.dx&&Math.sign(x)!==Math.sign(this.dx))this.dx=0;
  if(y&&this.dy&&Math.sign(y)!==Math.sign(this.dy))this.dy=0;
  this.dx+=x;this.dy+=y;
  if(!this.action&&Math.hypot(this.dx,this.dy)>=3){
   this.face(this.dx,this.dy);
   this.dx=0;this.dy=0;
  }
  actor.setPosition(point.x,point.y).setDepth(point.y);
  this.syncGround();
  this.locomotion=pose;
  this.lastMove=actor.scene.time.now;
  this.speed=Math.hypot(x,y)*1000/Math.max(1,Math.min(delta,50));
  this.presentMovement();
 }

 idle(){
  if(this.actor.scene.time.now-this.lastMove<100)return;
  this.locomotion='idle';
  this.dx=0;this.dy=0;
  this.presentMovement();
 }

 relocate(){
  this.syncGround();
  this.cancelAttack();
  this.lastMove=-Infinity;
  this.idle();
 }

 attack(target:Point,windup:number,special=false){
  this.face(target.x-this.actor.x,target.y-this.actor.y);
  this.dx=0;this.dy=0;
  this.action=special?'special':'attack';
  this.windingUp=true;
  this.locomotion='idle';
  this.actor.anims.timeScale=1;
  if(this.show(this.action,true)&&windup>0){
   const clip=this.actor.anims.currentAnim!;
   if(clip.frames.length>2){
    const peak=(clip.frames.length-2)*1000/clip.frameRate;
    this.actor.anims.timeScale=Math.min(2,Math.max(.35,peak/windup));
   }
  }
 }

 contact(){
  this.windingUp=false;
  if((this.action==='attack'||this.action==='special')&&this.key('contact')){
   const key=this.key('contact')!;
   if(this.actor.scene.anims.exists(key)){
    this.actor.anims.timeScale=1;
    this.show('contact',true);
    this.action='contact';
   }
  }
 }

 cancelAttack(){
  this.windingUp=false;
  if(this.action==='attack'||this.action==='special'||this.action==='contact')this.action=undefined;
 }

 hit(){
  if(this.action==='death')return;
  const now=this.actor.scene.time.now;
  // Do not extend or stack a pulse on repeated strikes during the pulse.
  if(now>=this.nextFlash){this.actor.setTint(0xf4b8a7);this.flashUntil=now+80;this.nextFlash=now+180;}
  if(this.action||!this.key('hurt'))return;
  this.actor.anims.timeScale=1;
  if(this.show('hurt',true))this.action='hurt';
 }

 die(){
  this.clearHit();
  this.action='death';
  this.actor.disableInteractive();
  this.actor.anims.timeScale=1;
  if(this.show('death',true))this.actor.once('animationcomplete',()=>this.actor.destroy());
  else this.actor.destroy();
 }

 private clearHit(){
  if(!this.flashUntil)return;
  this.actor.setTint(...this.tint);
  this.flashUntil=0;
 }

 private presentMovement(){
  if(this.action)return;
  this.actor.anims.timeScale=this.locomotion==='idle'?1:Math.min(2.1,Math.max(.55,this.speed/(this.base==='rabbit-anim'?100:72)));
  this.show(this.locomotion);
 }

 tick(){
  if(this.base==='beyond-creature-forest-slime'){
   const moving=!this.action&&this.actor.scene.time.now-this.lastMove<100;
   const pulse=this.action?0:Math.sin(this.actor.scene.time.now*(moving?.019:.003))*(moving?.085:.018);
   this.actor.setScale(this.scaleX*(1-pulse*.55),this.scaleY*(1+pulse));
  }
  if(this.locomotion!=='idle'&&this.actor.scene.time.now-this.lastMove>=100)this.idle();
  if(this.flashUntil&&this.actor.scene.time.now>=this.flashUntil)this.clearHit();
  if(this.action&&this.action!=='death'&&!this.windingUp&&!this.actor.anims.isPlaying){
   this.action=undefined;
   this.presentMovement();
  }
 }
}
