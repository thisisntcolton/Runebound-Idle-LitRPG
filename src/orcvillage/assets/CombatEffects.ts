import type Phaser from 'phaser';
import type {BossPattern} from '../data-combat-enemies';
import type {Projectile} from '../systems/Projectiles';
import type {Point} from '../systems/CombatResolver';
import {combatTuning} from '../data-combat';
import {reducedMotion,screenShake} from '../ui/CombatPreferences';
import {animatedActor} from './AnimatedActor';

/**
 * How a fight looks: numbers, guards, missiles and warnings. Everything here is drawn from simple shapes and
 * is a stand-in until the art in COMBAT_ASSET_REQUIREMENTS.md arrives. None of it feeds back into the rules.
 */
export type Missile='rock'|'axe'|'arrow'|'enemy-arrow';
const tones={plain:'#d8e1d0',damage:'#ffb18a',critical:'#ffe07b',good:'#a9e6ff',mend:'#8fe88f',bad:'#ff8b6b'} as const;

export class CombatEffects {
 private readonly guards=new Map<Phaser.GameObjects.Sprite,Phaser.GameObjects.Graphics>();
 private light?:Phaser.GameObjects.Ellipse;
 private aimed?:Phaser.GameObjects.Ellipse;
 private readonly missiles=new Map<Projectile<unknown>,{head:Phaser.GameObjects.Shape; trail?:Phaser.GameObjects.Rectangle}>();
 private readonly bursts=new Map<Phaser.GameObjects.Graphics,Phaser.Time.TimerEvent>();
 constructor(private readonly scene:Phaser.Scene){}

 text(x:number,y:number,text:string,tone:keyof typeof tones='plain',large=false){
  const label=this.scene.add.text(x,y-54,text,{fontSize:large?'14px':'11px',color:tones[tone],stroke:'#1a130c',strokeThickness:3}).setOrigin(.5).setDepth(850);
  if(reducedMotion())this.scene.time.delayedCall(600,()=>label.destroy());
  else this.scene.tweens.add({targets:label,y:label.y-18,alpha:0,duration:630,onComplete:()=>label.destroy()});
 }
 /** A few drawn frames held still. Only the picture waits; the fight's clock does not. */
 hitStop(ms:number,...sprites:(Phaser.GameObjects.Sprite|undefined)[]){
  if(reducedMotion())return;
  for(const sprite of sprites)if(sprite?.active)animatedActor(sprite)?.freeze(ms);
 }
 shake(strength:number,ms=90){if(screenShake())this.scene.cameras.main.shake(ms,strength);}
 ring(x:number,y:number,color:number,radius=20){
  const ring=this.scene.add.circle(x,y-14,radius).setStrokeStyle(3,color,.95).setDepth(849);
  if(reducedMotion())this.scene.time.delayedCall(180,()=>ring.destroy());
  else this.scene.tweens.add({targets:ring,scale:1.7,alpha:0,duration:260,onComplete:()=>ring.destroy()});
 }

 /** Short-lived release and contact marks, bounded even in crowded fights. */
 private burst(depth:number,ms:number){
  if(this.bursts.size>=24){
   const oldest=this.bursts.keys().next().value;
   if(oldest)this.removeBurst(oldest);
  }
  const mark=this.scene.add.graphics().setDepth(depth);
  this.bursts.set(mark,this.scene.time.delayedCall(ms,()=>this.removeBurst(mark)));
  if(!reducedMotion())this.scene.tweens.add({targets:mark,alpha:0,duration:ms});
  return mark;
 }
 private removeBurst(mark:Phaser.GameObjects.Graphics){
  this.bursts.get(mark)?.remove();
  this.bursts.delete(mark);
  this.scene.tweens.killTweensOf(mark);
  mark.destroy();
 }

 swing(at:Point,facing:Point,style:'arc'|'thrust'|'blunt',reach:number){
  if(reducedMotion())return;
  const angle=Math.atan2(facing.y,facing.x),y=at.y-14,radius=Math.min(36,reach);
  const mark=this.burst(at.y+(facing.y<-.2?-1:1),150);
  if(style==='thrust'){
   mark.lineStyle(2,0xffecc5,.9).lineBetween(at.x+facing.x*12,y+facing.y*12,at.x+facing.x*radius,y+facing.y*radius);
   return;
  }
  const half=style==='blunt'?.64:1.03,color=style==='blunt'?0xffbe82:0xffeed6;
  mark.lineStyle(style==='blunt'?4:2,color,.85).beginPath().arc(at.x,y,radius,angle-half,angle+half).strokePath();
  mark.lineStyle(1,color,.4).beginPath().arc(at.x,y,radius-4,angle-half*.8,angle+half*.8).strokePath();
 }

 contact(at:Point,kind:'hit'|'heavy'|'critical'|'block'|'perfect'|'broken'){
  const guarded=kind==='block'||kind==='perfect',critical=kind==='critical';
  const color=guarded?0xaedfef:critical?0xffe07b:kind==='broken'?0xff7854:0xffbb87;
  const y=at.y-18,radius=kind==='hit'?8:kind==='block'?10:15;
  const mark=this.burst(at.y+2,reducedMotion()?130:210).lineStyle(kind==='hit'?1:2,color,.9);
  if(guarded){
   mark.strokeCircle(at.x,y,radius);
   if(kind==='perfect')mark.strokeCircle(at.x,y,radius-5);
   return;
  }
  if(kind==='heavy'&&!reducedMotion()){
   mark.lineStyle(1,0xd5a47d,.65).strokeEllipse(at.x,at.y,24,9);
   for(let i=-2;i<=2;i++)mark.fillStyle(0xe8bb8f,.8).fillRect(at.x+i*5,at.y-3-Math.abs(i)*2,2,2);
   mark.lineStyle(2,color,.9);
  }
  const count=critical?8:4;
  for(let i=0;i<count;i++){
   const angle=i*Math.PI*2/count+Math.PI/4,x=Math.cos(angle),dy=Math.sin(angle);
   mark.lineBetween(at.x+x*4,y+dy*4,at.x+x*radius,y+dy*radius);
  }
 }
 /** A visual receipt only: the rewards were already deposited in the save. */
 reward(at:Point,rarity:string){
  const color=rarity==='Mythical'?0xff9ecd:rarity==='Legendary'?0xffc763:rarity==='Epic'?0xd6a1ff:rarity==='Rare'?0x91caff:0xe6d3a0;
  const mark=this.burst(at.y+.2,440).lineStyle(1.5,color,.9);
  mark.strokeEllipse(at.x,at.y,22,9);
  mark.strokePoints([{x:at.x-4,y:at.y-14},{x:at.x,y:at.y-20},{x:at.x+4,y:at.y-14},{x:at.x,y:at.y-8}],true);
 }

 /** The ground a wide technique covers, for a moment. */
 sweep(at:Point,facing:Point,shape:'circle'|'line',range:number,width=30,color=0xffd9a0){
  const mark=this.scene.add.graphics().setDepth(at.y-1).fillStyle(color,.26).lineStyle(2,color,.85);
  if(shape==='circle')mark.fillCircle(at.x,at.y,range).strokeCircle(at.x,at.y,range);
  else{
   const x=facing.x,y=facing.y,half=width/2,corner=(along:number,side:number)=>({x:at.x+x*along-y*side,y:at.y+y*along+x*side});
   const points=[corner(8,-half*.5),corner(range,-half),corner(range,half),corner(8,half*.5)];
   mark.fillPoints(points,true).strokePoints(points,true);
  }
  if(reducedMotion())this.scene.time.delayedCall(180,()=>mark.destroy());
  else this.scene.tweens.add({targets:mark,alpha:0,duration:320,onComplete:()=>mark.destroy()});
 }

 /** A bright arc on the side that is protected. */
 guard(actor:Phaser.GameObjects.Sprite,facing:Point|undefined,color=0xcfe3ee,arc:number=combatTuning.guard.arc){
  let mark=this.guards.get(actor);
  if(!facing||!actor.active){mark?.destroy();this.guards.delete(actor);return;}
  if(!mark){mark=this.scene.add.graphics();this.guards.set(actor,mark);}
  const middle=Math.atan2(facing.y,facing.x),half=arc*Math.PI/360;
  mark.clear().setDepth(actor.y+(facing.y<-.2?-1:1)).lineStyle(4,color,.85).beginPath().arc(actor.x,actor.y-13,19,middle-half,middle+half).strokePath()
   .lineStyle(1,0x3b2c1a,.8).beginPath().arc(actor.x,actor.y-13,22,middle-half,middle+half).strokePath();
 }

 /** Keeps one shape for each missile in the air and removes those that landed. */
 sync(shots:readonly Projectile<unknown>[],kind:(shot:Projectile<unknown>)=>Missile){
  const {missiles,scene}=this;
  for(const [shot,visual] of missiles)if(!shots.includes(shot)){visual.head.destroy();visual.trail?.destroy();missiles.delete(shot);}
  for(const shot of shots){
   let visual=missiles.get(shot);
   if(!visual){
    const art=kind(shot);
    const head=art==='rock'?scene.add.ellipse(0,0,8,7,0x9a9a8e).setStrokeStyle(1.5,0x4c4a42):
     art==='axe'?scene.add.star(0,0,2,2.5,8,0xb9b4a4).setStrokeStyle(1.5,0x5b3a1e):
     scene.add.rectangle(0,0,13,2.5,art==='arrow'?0xf4d598:0xf0a36c).setStrokeStyle(.5,0x43301d);
    const trail=reducedMotion()?undefined:scene.add.rectangle(0,0,14,1.5,art==='enemy-arrow'?0xf0a36c:0xffe7b3,.52).setDepth(853);
    visual={head,trail};missiles.set(shot,visual);
   }
   const {head,trail}=visual,angle=Math.atan2(shot.dy,shot.dx),length=Math.max(.1,Math.min(shot.travelled,14));
   head.setPosition(shot.x,shot.y-15).setDepth(854).setRotation(head.type!=='Rectangle'?shot.travelled/12:angle);
   trail?.setVisible(length>2&&!reducedMotion()).setDisplaySize(length,1.5).setPosition(shot.x-Math.cos(angle)*(length/2+4),shot.y-15-Math.sin(angle)*(length/2+4)).setRotation(angle);
  }
 }

 /** Warned ground: the full shape at once, filling up as the blow approaches. */
 telegraph(mark:Phaser.GameObjects.Graphics,pattern:BossPattern,point:Point,facing:Point,progress:number){
  const heavy=pattern.power>=1.2,line=heavy?0xff6a4a:0xf7a75f,fill=heavy?0xd83a22:0xdf5c38;
  const draw=(radius:number,alpha:number,edge:boolean)=>{
   mark.fillStyle(fill,alpha);
   if(pattern.shape==='circle')mark.fillCircle(point.x,point.y,radius);
   else if(pattern.shape==='line'){
    // The path an arrow is about to take.
    const length=Math.hypot(facing.x,facing.y)||1,x=facing.x/length,y=facing.y/length;
    mark.lineStyle(edge?1.5:4,line,edge?.55:.5).lineBetween(point.x+x*12,point.y+y*12-10,point.x+x*radius,point.y+y*radius-10);
    if(edge)mark.fillStyle(line,.9).fillCircle(point.x+x*14,point.y+y*14-10,2.5);
   }
   else{
    const angle=Math.atan2(facing.y,facing.x),arc=pattern.angle*Math.PI/360;
    mark.beginPath().moveTo(point.x,point.y).arc(point.x,point.y,radius,angle-arc,angle+arc).closePath().fillPath();
    if(edge)mark.strokePath();
   }
   if(edge&&pattern.shape==='circle')mark.strokeCircle(point.x,point.y,radius);
  };
  mark.clear().lineStyle(heavy?3:2,line,.92);
  draw(pattern.range,.16,true);
  draw(pattern.range*Math.min(1,Math.max(0,progress)),.26,false);
 }
 /** A supporter's chant: a ring that fills. Green mends, amber rallies. Hit the chanter to stop it. */
 chant(mark:Phaser.GameObjects.Graphics,point:Point,kind:'mend'|'rally',progress:number){
  const color=kind==='mend'?0x86e08a:0xffc65c,from=-Math.PI/2;
  mark.clear().lineStyle(1.5,color,.5).strokeCircle(point.x,point.y-2,19).fillStyle(color,.13).fillCircle(point.x,point.y-2,19)
   .lineStyle(3.5,color,.95).beginPath().arc(point.x,point.y-2,19,from,from+Math.PI*2*Math.min(1,Math.max(.02,progress))).strokePath();
 }
 /** Light at Gruk's feet. */
 footing(point:Point|undefined){
  if(!point){this.light?.setVisible(false);return;}
  this.light??=this.scene.add.ellipse(0,0,30,13,0xbfe8a0,.30).setStrokeStyle(1.5,0xe4ffd0,.85);
  this.light.setVisible(true).setPosition(point.x,point.y).setDepth(point.y-.6);
 }
 /** Ring under the enemy Gruk is aiming at: solid for one the player picked. */
 aim(point:Point|undefined,picked=false){
  if(!point){this.aimed?.setVisible(false);return;}
  this.aimed??=this.scene.add.ellipse(0,0,30,13);
  this.aimed.setVisible(true).setPosition(point.x,point.y).setDepth(point.y-.6).setStrokeStyle(picked?2.5:1.5,0xffe08a,picked?1:.6);
 }
 clear(){
  this.light?.destroy();this.aimed?.destroy();this.light=this.aimed=undefined;
  for(const mark of this.guards.values())mark.destroy();
  for(const {head,trail} of this.missiles.values()){head.destroy();trail?.destroy();}
  for(const mark of this.bursts.keys())this.removeBurst(mark);
  this.guards.clear();this.missiles.clear();
 }
}
