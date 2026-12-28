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
export type Missile='rock'|'arrow'|'enemy-arrow';
const tones={plain:'#d8e1d0',damage:'#ffb18a',critical:'#ffe07b',good:'#a9e6ff',bad:'#ff8b6b'} as const;

export class CombatEffects {
 private readonly guards=new Map<Phaser.GameObjects.Sprite,Phaser.GameObjects.Graphics>();
 private readonly missiles=new Map<Projectile<unknown>,Phaser.GameObjects.Shape>();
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
  for(const [shot,shape] of missiles)if(!shots.includes(shot)){shape.destroy();missiles.delete(shot);}
  for(const shot of shots){
   let shape=missiles.get(shot);
   if(!shape){
    const art=kind(shot);
    shape=art==='rock'?scene.add.ellipse(0,0,8,7,0x9a9a8e).setStrokeStyle(1.5,0x4c4a42):
     scene.add.rectangle(0,0,13,2.5,art==='arrow'?0xf4d598:0xf0a36c).setStrokeStyle(.5,0x43301d);
    missiles.set(shot,shape);
   }
   shape.setPosition(shot.x,shot.y-15).setDepth(854).setRotation(shape.type==='Ellipse'?shot.travelled/12:Math.atan2(shot.dy,shot.dx));
  }
 }

 /** Warned ground: the full shape at once, filling up as the blow approaches. */
 telegraph(mark:Phaser.GameObjects.Graphics,pattern:BossPattern,point:Point,facing:Point,progress:number){
  const heavy=pattern.power>=1.2,line=heavy?0xff6a4a:0xf7a75f,fill=heavy?0xd83a22:0xdf5c38;
  const draw=(radius:number,alpha:number,edge:boolean)=>{
   mark.fillStyle(fill,alpha);
   if(pattern.shape==='circle')mark.fillCircle(point.x,point.y,radius);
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
 clear(){
  for(const mark of this.guards.values())mark.destroy();
  for(const shape of this.missiles.values())shape.destroy();
  this.guards.clear();this.missiles.clear();
 }
}
