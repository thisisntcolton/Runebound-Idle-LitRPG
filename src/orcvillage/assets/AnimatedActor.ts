import Phaser from 'phaser';
import {livingSheets} from '../data-living-motion';
import {livingTexture} from '../data-actor-motion';
import {ActorClips,bodyPose,MotionState,reactionTime,sheetColumn,strideRate,type ActorMotion,type Reaction} from '../systems/Motion';

const base=import.meta.env.BASE_URL+'assets/blackroot/living/';
const sheets=()=>Object.entries(livingSheets).flatMap(([actor,states])=>
 Object.entries(states).map(([state,sheet])=>({key:livingTexture(actor,state),sheet})));

export function preloadLivingMotion(scene:Phaser.Scene){
 for(const {key,sheet} of sheets())scene.load.spritesheet(key,base+sheet.file,{frameWidth:sheet.frameWidth,frameHeight:sheet.frameHeight});
}
export function filterLivingMotion(scene:Phaser.Scene){
 for(const {key} of sheets())if(scene.textures.exists(key))scene.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
}
/** True when every texture the actor moves with is loaded. */
export function motionReady(scene:Phaser.Scene,motion:ActorMotion){
 return motion.clips.walk.some(clip=>scene.textures.exists(clip.texture));
}

/** Furthest a tool action may lean the drawing towards its target, in world pixels. */
const leanLimit=8;
const live=new Set<AnimatedActor>();

/** Draws a MotionState on a sprite: texture, frame, pivot, scale and body pose, once per frame. */
const equipmentDepth={
 chest:.01,legs:.02,feet:.03,waist:.04,hands:.05,cosmetic:.06,helmet:.07,tool:.08,weapon:.09,shield:.10,
} as const;
export type EquipmentLayer=keyof typeof equipmentDepth;
type LayerSide='behind'|'front';
export type EquipmentBody=(texture:string,frame:string)=>{texture:string;pivot:readonly [number,number]}|undefined;
export interface EquipmentOverlay {
 /** Only explicitly matched, body-only sheets can receive equipment. */
 clips:Readonly<Record<string,{texture:string; side:LayerSide; frameSides?:Readonly<Record<string,LayerSide>>}>>;
 visible?:()=>boolean;
}

export class AnimatedActor {
 readonly motion:MotionState;
 /** Multiplier over the clip scale, such as a variant's size. */
 size=1;
 /** Extra vertical squash, used for sitting. */
 squash=1;
 seated=false;
 onCue?:(cue:string)=>void;
 onFinish?:(state:string)=>void;
 /** Runs after each frame is placed, for effects attached to the equipment. */
 onDraw?:()=>void;
 private reaction?:{kind:Reaction;elapsed:number;duration:number;hold:boolean;x:number;y:number};
 private lean={x:0,y:0,towardsX:0,towardsY:0};
 private copy?:{canvas:HTMLCanvasElement;shown:string};
 private age:number;
 private equipmentBody?:EquipmentBody;
 private readonly equipment=new Map<EquipmentLayer,{art:EquipmentOverlay; sprite?:Phaser.GameObjects.Image}>();
 private readonly shadow:Phaser.GameObjects.Ellipse;

 constructor(readonly sprite:Phaser.GameObjects.Sprite,readonly definition:ActorMotion){
  this.motion=new MotionState(new ActorClips(definition,key=>sprite.scene.textures.exists(key)));
  // Neighbours should not breathe in unison.
  this.age=(Math.abs(Math.round(sprite.x*7+sprite.y*13))%29)*110;
  if(definition.tint!==undefined)sprite.setTint(definition.tint);
  const primary=this.primary,width=Math.min(34,primary.frameWidth*primary.scale*.58);
  this.shadow=sprite.scene.add.ellipse(sprite.x,sprite.y,width,width*.3,0x171810,.25);
  const events=sprite.scene.events,tick=(_time:number,delta:number)=>this.tick(delta);
  events.on(Phaser.Scenes.Events.POST_UPDATE,tick);
  live.add(this);
  sprite.once(Phaser.GameObjects.Events.DESTROY,()=>{events.off(Phaser.Scenes.Events.POST_UPDATE,tick);live.delete(this);this.shadow.destroy();for(const layer of this.equipment.values())layer.sprite?.destroy();});
  this.draw();
 }

 /** Equip an approved frame-for-frame layer; missing assets leave the original body unchanged. */
 setEquipmentLayer(slot:EquipmentLayer,art?:EquipmentOverlay){
  const old=this.equipment.get(slot);
  if(old?.art===art)return;
  old?.sprite?.destroy();
  if(art)this.equipment.set(slot,{art});else this.equipment.delete(slot);
  this.draw();
 }

 /** The selector is presentation only. A missing or mismatched frame leaves the original clip intact. */
 setEquipmentBody(select:EquipmentBody){
  this.equipmentBody=select;
  this.draw();
 }

 /** Read-only presentation diagnostics for the rendered-motion test inspector. */
 equipmentFrames(){
  return [...this.equipment].flatMap(([slot,{sprite}])=>sprite?.visible
   ?[{slot,frame:sprite.frame.name,texture:sprite.texture.key,depth:sprite.depth,x:sprite.x,y:sprite.y}]
   :[]);
 }

 private drawEquipment(visible:boolean){
  const body=this.sprite;
  for(const [slot,layer] of this.equipment){
   const clip=layer.art.clips[body.texture.key],frame=body.frame;
   const texture=clip&&body.scene.textures.exists(clip.texture)?body.scene.textures.get(clip.texture):undefined;
   const overlay=texture?.has(frame.name)?texture.get(frame.name):undefined;
   if(!visible||layer.art.visible?.()===false||!clip||!overlay||overlay.realWidth!==frame.realWidth||overlay.realHeight!==frame.realHeight){
    layer.sprite?.setVisible(false);continue;
   }
   const image=layer.sprite??=body.scene.add.image(body.x,body.y,clip.texture,frame.name);
   if(image.texture.key!==clip.texture||image.frame.name!==frame.name)image.setTexture(clip.texture,frame.name);
   const order=equipmentDepth[slot],side=clip.frameSides?.[frame.name]??clip.side;
   image.setVisible(true).setPosition(body.x,body.y).setDepth(body.depth+(side==='behind'?-order:order))
    .setOrigin(body.originX,body.originY).setScale(body.scaleX,body.scaleY).setFlip(body.flipX,body.flipY)
    .setAlpha(body.alpha);
  }
 }

 /** Reports ground speed in world pixels per second; zero or less stands still. */
 move(speed:number,state='walk'){
  if(speed<=0){this.motion.locomote('idle');return;}
  const clip=this.motion.clips.resolve(state)?.clip;
  this.motion.locomote(state,clip?strideRate(clip,this.definition.gait,speed):1);
 }
 private frozen=0;
 /** Holds the current picture for a moment, for the weight of a blow. */
 freeze(ms:number){this.frozen=Math.max(this.frozen,ms);}
 /** Closes the last few pixels between a tool and its target. The drawing leans; the actor stays put. */
 leanTo(x:number,y:number){
  const reach=this.motion.view()?.clip.reach,distance=Math.hypot(x,y);
  const gap=reach===undefined||distance<1?0:Math.min(leanLimit,Math.max(0,distance-reach));
  this.lean.towardsX=gap?x/distance*gap:0;this.lean.towardsY=gap?y/distance*gap:0;
 }
 /** World position of the point marked on the equipment in the current frame. */
 anchor(){
  const view=this.motion.view(),point=view&&view.clip.anchors?.[view.row]?.[sheetColumn(view.clip,view.column)];
  if(!view||!point)return;
  const scale=view.clip.scale*this.size,{pivot}=view.clip;
  return {x:this.sprite.x+this.lean.x+(point[0]-pivot[0])*scale*(view.flip?-1:1),y:this.sprite.y+this.lean.y+(point[1]-pivot[1])*scale};
 }
 /** Repeats every drawn frame on a page canvas, for screens that cover the world. */
 copyTo(canvas?:HTMLCanvasElement){this.copy=canvas&&{canvas,shown:''};this.drawCopy();}
 private drawCopy(){
  const copy=this.copy,{frame,texture}=this.sprite,shown=texture.key+frame.name;
  if(!copy||copy.shown===shown)return;
  copy.shown=shown;
  const {canvas}=copy,context=canvas.getContext('2d')!;
  canvas.width=frame.cutWidth;canvas.height=frame.cutHeight;
  context.drawImage(frame.source.image as CanvasImageSource,frame.cutX,frame.cutY,frame.cutWidth,frame.cutHeight,0,0,canvas.width,canvas.height);
 }
 /** Plays a stand-in body movement towards a direction. `hold` keeps the final pose until replaced. */
 react(kind:Reaction,x:number,y:number,duration=reactionTime[kind],hold=false){
  const length=Math.hypot(x,y)||1;
  this.reaction={kind,elapsed:0,duration:Math.max(1,duration),hold,x:x/length,y:y/length};
 }
 /** The stand-in body movement now playing, if any. */
 get pose(){return this.reaction?.kind;}
 release(kind?:Reaction){if(!kind||this.reaction?.kind===kind)this.reaction=undefined;}

 private tick(delta:number){
  if(this.shadow.visible!==this.sprite.visible)this.shadow.setVisible(this.sprite.visible);
  if(!this.sprite.visible){this.drawEquipment(false);return;}
  if(this.frozen>0){this.frozen-=delta;this.draw();return;}
  const step=Math.min(delta,100);
  this.age+=step;
  const {cues,finished}=this.motion.update(step);
  const {lean}=this,settle=1-Math.exp(-step/55);
  if(!this.motion.acting||this.motion.moving)lean.towardsX=lean.towardsY=0;
  lean.x+=(lean.towardsX-lean.x)*settle;lean.y+=(lean.towardsY-lean.y)*settle;
  if(Math.abs(lean.x)+Math.abs(lean.y)<.05&&!lean.towardsX&&!lean.towardsY)lean.x=lean.y=0;
  const reaction=this.reaction;
  if(reaction){
   reaction.elapsed+=step;
   if(reaction.elapsed>=reaction.duration&&!reaction.hold)this.reaction=undefined;
  }
  this.draw();
  this.onDraw?.();
  for(const cue of cues)this.onCue?.(cue);
  if(finished)this.onFinish?.(finished);
 }

 draw(){
  const view=this.motion.view(),sprite=this.sprite;
  if(!view||!sprite.active)return;
  const {clip}=view,{gait}=this.definition;
  const replacement=this.equipmentBody?.(clip.texture,String(view.frame));
  const texture=replacement&&sprite.scene.textures.exists(replacement.texture)?sprite.scene.textures.get(replacement.texture):undefined;
  const frame=texture?.has(String(view.frame))?texture.get(view.frame):undefined;
  const drawn=frame&&replacement?replacement.texture:clip.texture;
  const pivot=frame&&replacement?replacement.pivot:clip.pivot;
  if(sprite.texture.key!==drawn||String(sprite.frame.name)!==String(view.frame))sprite.setTexture(drawn,view.frame);
  if(sprite.flipX!==view.flip)sprite.setFlipX(view.flip);
  const reaction=this.reaction,pose=bodyPose(reaction?.kind,reaction?reaction.elapsed/reaction.duration:0);
  const resting=!this.motion.moving&&!this.motion.acting&&!reaction;
  const breath=resting?1+gait.breathe*Math.sin(this.age/(this.seated?620:430)):1;
  const scale=clip.scale*this.size,scaleX=scale*pose.scaleX,scaleY=scale*pose.scaleY*breath*this.squash;
  const lift=gait.hover?gait.hover[0]+gait.hover[1]*Math.sin(this.age/230):0;
  // Offsets go through the origin so position, depth and collision stay with the simulation.
  const shiftX=this.lean.x+(reaction?pose.forward*reaction.x:0),shiftY=this.lean.y+(reaction?pose.forward*reaction.y*.55:0)-lift;
  sprite.setScale(scaleX,scaleY).setOrigin(
   (pivot[0]-shiftX/scaleX)/(frame?.realWidth??clip.frameWidth),(pivot[1]-shiftY/scaleY)/(frame?.realHeight??clip.frameHeight));
  if(reaction?.kind==='collapse')sprite.setAlpha(pose.alpha);
  this.drawCopy();
  this.drawEquipment(sprite.visible);
  this.shadow.setPosition(sprite.x+this.lean.x,sprite.y+this.lean.y).setDepth(sprite.depth-.25).setAlpha(sprite.alpha);
 }
 private get primary(){return this.definition.clips.walk?.[0]??this.definition.clips.idle[0];}
 /** Steady height above the feet, for bars and markers that must not follow every frame. */
 get headroom(){
  return this.definition.height*this.primary.scale*this.size+(this.definition.gait.hover?.[0]??0);
 }
}

const actors=new WeakMap<Phaser.GameObjects.Sprite,AnimatedActor>();
/** The one animation controller for a sprite, created on first use. */
export function animate(sprite:Phaser.GameObjects.Sprite,definition:ActorMotion){
 let actor=actors.get(sprite);
 if(!actor){actor=new AnimatedActor(sprite,definition);actors.set(sprite,actor);}
 return actor;
}
export const animatedActor=(sprite:Phaser.GameObjects.Sprite)=>actors.get(sprite);

/** Read-only view for rendered tests, opened with ?orc-motion. It exposes no way to change the game. */
export function installMotionInspector(scene:Phaser.Scene){
 if(!new URLSearchParams(location.search).has('orc-motion'))return;
 Object.defineProperty(window,'orcMotion',{configurable:true,value:()=>{const {worldView,zoom}=scene.cameras.main;return {now:scene.time.now,fps:scene.game.loop.actualFps,view:{x:worldView.x,y:worldView.y,zoom},actors:[...live].filter(actor=>actor.sprite.active).map(actor=>{
  const {sprite,motion}=actor,view=motion.view();
  return {id:actor.definition.id,x:sprite.x,y:sprite.y,depth:sprite.depth,visible:sprite.visible,state:view?.state,pose:actor.pose,holding:motion.holding,
   texture:sprite.texture.key,frame:sprite.frame.name,equipment:actor.equipmentFrames(),facing:motion.facing,side:motion.side,flip:sprite.flipX,
   scaleX:sprite.scaleX,scaleY:sprite.scaleY,feet:sprite.y+(1-sprite.originY)*sprite.displayHeight,cell:[sprite.frame.realWidth,sprite.frame.realHeight]};
 })};}});
}
