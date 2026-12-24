/**
 * Visual animation state, free of Phaser and of gameplay.
 *
 * Callers report what an actor is doing (moving, idling, starting an action) and render the returned
 * view. Nothing here moves an actor, resolves a hit or awards anything: frame events are cues for
 * presentation only.
 */
export type Facing='south'|'west'|'east'|'north';
export type Side='west'|'east';

export interface MotionClip {
 texture:string;
 frameWidth:number;frameHeight:number;
 /** Frames played per direction. */
 columns:number;
 /** One sheet row per authored direction. */
 rows:readonly Facing[];
 /** Ground contact point in cell pixels. */
 pivot:readonly [number,number];
 fps:number;loop:boolean;scale:number;
 /** Columns in the sheet and the first one used, when a row holds more than this clip. */
 stride?:number;first?:number;
 /** Atlas frame name, for single-image actors. */
 frameName?:string;
 /** Standing column for each row. */
 rest?:readonly number[];
 /** Share of the clip given to each frame; shares add up to 1. */
 weights?:readonly number[];
 /** Presentation cue fired when a frame is entered. */
 events?:Readonly<Record<number,string>>;
 /** Higher priorities replace lower ones. */
 priority?:number;
 /** Progress after which movement may cut the action short. 1 plays it out. */
 interruptAt?:number;
}

export interface Gait {
 /** Ground covered by one cycle, as a multiple of the drawn cell width. Keeps feet from sliding. */
 stride:number;
 /** 'rest' stands on one pose; 'loop' keeps the movement cycle running slowly. */
 idle:'rest'|'loop';
 idleRate?:number;
 breathe:number;
 /** Constant and oscillating height above the ground, in world pixels. */
 hover?:readonly [number,number];
}

export interface ActorMotion {
 id:string;
 /** Candidates in preference order: the first whose texture loaded is used. */
 clips:Readonly<Record<string,readonly MotionClip[]>>;
 gait:Gait;
 /** Visible height above the pivot in cell pixels of the primary clip. */
 height:number;
 tint?:number;
}

/** Used when a state has no art of its own. Every chain ends at the standing pose of the walk. */
const fallbacks:Readonly<Record<string,readonly string[]>>={
 idle:['walk'],run:['walk'],flee:['walk'],walk:['idle'],
};
export interface ResolvedClip {clip:MotionClip;state:string;standing:boolean}

export class ActorClips {
 private readonly clips:Record<string,MotionClip>={};
 constructor(readonly motion:ActorMotion,hasTexture:(key:string)=>boolean=()=>true){
  for(const [state,options] of Object.entries(motion.clips)){
   const clip=options.find(option=>hasTexture(option.texture));
   if(clip)this.clips[state]=clip;
  }
 }
 get usable(){return Object.keys(this.clips).length>0;}
 has(state:string){return !!this.clips[state];}
 get(state:string){return this.clips[state];}
 /** `standing` marks a movement clip that must hold its rest pose rather than walk on the spot. */
 resolve(state:string):ResolvedClip|undefined{
  const own=this.clips[state];
  if(own)return {clip:own,state,standing:false};
  for(const next of fallbacks[state]??['idle','walk']){
   const clip=this.clips[next];
   if(clip)return {clip,state:next,standing:next==='walk'&&state!=='run'&&state!=='flee'};
  }
 }
}

export function facingOf(x:number,y:number):Facing{
 return Math.abs(x)>Math.abs(y)?(x<0?'west':'east'):(y<0?'north':'south');
}
/** Side-only art keeps the last horizontal facing while an actor travels up or down the map. */
export function rowFor(clip:MotionClip,facing:Facing,side:Side){
 const row=(wanted:Facing)=>clip.rows.indexOf(wanted);
 if(row(facing)>=0)return {row:row(facing),flip:false};
 if(row(side)>=0)return {row:row(side),flip:false};
 const other=row(side==='west'?'east':'west');
 return other>=0?{row:other,flip:true}:{row:0,flip:false};
}
export const restColumn=(clip:MotionClip,facing:Facing,side:Side)=>clip.rest?.[rowFor(clip,facing,side).row]??0;
export function sheetFrame(clip:MotionClip,row:number,column:number){
 return row*(clip.stride??clip.columns)+(clip.first??0)+column;
}
/** Column shown at `progress` (0..1) of an action, honouring per-frame weights. */
export function actionColumn(clip:MotionClip,progress:number){
 const weights=clip.weights;
 if(!weights)return Math.min(clip.columns-1,Math.max(0,Math.floor(progress*clip.columns)));
 let edge=0;
 for(let column=0;column<clip.columns;column++){
  edge+=weights[column]??0;
  if(progress<edge)return column;
 }
 return clip.columns-1;
}
/** Column shown by a loop whose phase runs from 0 to its column count. */
const loopColumn=(clip:MotionClip,phase:number)=>
 clip.weights?actionColumn(clip,phase/clip.columns):Math.floor(phase)%clip.columns;
/** Animation rate that matches the drawn stride to real ground speed. */
export function strideRate(clip:MotionClip,gait:Gait,speed:number){
 const perSecond=speed/(gait.stride*clip.frameWidth*clip.scale)*clip.columns;
 return Math.min(2.1,Math.max(.5,perSecond/clip.fps));
}

type Action={state:string;clip:MotionClip;elapsed:number;duration:number;priority:number;column:number};
export interface MotionView {clip:MotionClip;state:string;column:number;row:number;flip:boolean;frame:number|string}

/** Longest time an actor may spend bringing its feet together after it stops. */
const settleLimit=170;

export class MotionState {
 facing:Facing='south';
 side:Side='west';
 private locomotion='idle';
 private rate=1;
 private phase=0;
 private column=-1;
 private settling=0;
 private action?:Action;
 private cues:string[]=[];

 constructor(readonly clips:ActorClips){}

 get acting(){return this.action?.state;}
 get actionProgress(){return this.action?Math.min(1,this.action.elapsed/this.action.duration):0;}
 get moving(){return this.locomotion!=='idle'&&!this.locomotion.startsWith('work');}

 face(x:number,y:number){
  if(Math.abs(x)+Math.abs(y)<.001)return;
  this.facing=facingOf(x,y);
  // A mostly vertical path should not flick side-only art back and forth.
  if(Math.abs(x)>Math.abs(y)*.35)this.side=x<0?'west':'east';
 }

 locomote(state:string,rate=1){
  this.rate=rate;
  if(this.locomotion===state)return;
  const wasMoving=this.moving;
  this.locomotion=state;
  if(this.moving){
   if(!this.settling&&!wasMoving){
    // Leave the standing pose on the first frame so a step starts at once.
    const clip=this.clips.resolve(state)?.clip;
    this.phase=clip?(restColumn(clip,this.facing,this.side)+1)%clip.columns:0;
   }
   this.settling=0;
  }else if(wasMoving&&!this.action)this.settling=settleLimit;
  else if(!wasMoving)this.phase=0;
 }

 /** Takes one quick stride on the spot, which gives a lunge some footwork until attacks are drawn. */
 step(){
  const clip=this.clips.resolve('walk')?.clip;
  if(!clip||this.action||this.moving)return;
  this.phase=(restColumn(clip,this.facing,this.side)+1)%clip.columns;
  this.settling=320;
 }

 /** Starts a one-shot. Returns false when no art exists or a more important action is playing. */
 act(state:string,duration?:number){
  const clip=this.clips.get(state);
  if(!clip)return false;
  const priority=clip.priority??50;
  if(this.action&&this.action.priority>priority)return false;
  this.settling=0;
  this.action={state,clip,elapsed:0,duration:Math.max(1,duration??clip.columns*1000/clip.fps),priority,column:-1};
  this.enterActionFrame();
  return true;
 }
 /** Ends an action early. Without a state, any action that is not terminal ends. */
 cancel(state?:string){
  if(this.action&&(state===undefined||this.action.state===state)){this.action=undefined;this.phase=0;}
 }
 /** Movement wins once an action has reached its interruption point. */
 interrupt(){
  if(this.action&&this.actionProgress>=(this.action.clip.interruptAt??1))this.cancel();
 }

 private enterActionFrame(){
  const action=this.action!,column=actionColumn(action.clip,this.actionProgress);
  for(let next=action.column+1;next<=column;next++)this.cue(action.clip,next);
  action.column=column;
 }
 private cue(clip:MotionClip,column:number){
  const name=clip.events?.[column];
  if(name)this.cues.push(name);
 }

 /** Advances time and returns cues reached plus any action that just finished. */
 update(delta:number){
  let finished:string|undefined;
  if(this.action){
   this.action.elapsed+=delta;
   this.enterActionFrame();
   if(this.action.elapsed>=this.action.duration){finished=this.action.state;this.action=undefined;this.phase=0;}
  }else this.advanceLoop(delta);
  const cues=this.cues;
  if(cues.length)this.cues=[];
  return {cues,finished};
 }

 private advanceLoop(delta:number){
  if(this.settling){
   const walk=this.clips.resolve('walk')?.clip,before=Math.floor(this.phase);
   this.settling=Math.max(0,this.settling-delta);
   if(walk){
    const rest=restColumn(walk,this.facing,this.side);
    this.phase=(this.phase+delta/1000*walk.fps*Math.max(1.4,this.rate))%walk.columns;
    if(before===rest||Math.floor(this.phase)===rest)this.settling=0;
   }
   if(!this.settling)this.phase=0;
   return;
  }
  const resolved=this.clips.resolve(this.locomotion);
  if(!resolved)return;
  const {clip,standing}=resolved,gait=this.clips.motion.gait;
  if(standing&&gait.idle==='rest'){this.column=-1;return;}
  this.phase=(this.phase+delta/1000*clip.fps*(standing?gait.idleRate??.5:this.rate))%clip.columns;
  const column=loopColumn(clip,this.phase);
  if(column!==this.column){this.column=column;this.cue(clip,column);}
 }

 view():MotionView|undefined{
  const action=this.action;
  const resolved=action?{clip:action.clip,state:action.state,standing:false}:
   this.clips.resolve(this.settling?'walk':this.locomotion);
  if(!resolved)return;
  const {clip,standing}=resolved,{row,flip}=rowFor(clip,this.facing,this.side);
  const column=action?action.column:standing&&this.clips.motion.gait.idle==='rest'?clip.rest?.[row]??0:
   loopColumn(clip,this.phase);
  return {clip,state:action?action.state:this.settling?'walk':this.locomotion,column,row,flip,
   frame:clip.frameName??sheetFrame(clip,row,column)};
 }
}

/**
 * Body motion for states that have no drawn frames yet. These are stand-ins: they shift, lean and
 * squash the existing art, and give way as soon as a sheet for the state is registered.
 */
export interface BodyPose {forward:number;scaleX:number;scaleY:number;alpha:number}
export type Reaction='windup'|'lunge'|'recoil'|'collapse';
export const reactionTime:Readonly<Record<Reaction,number>>={windup:300,lunge:230,recoil:150,collapse:430};
export function bodyPose(reaction:Reaction|undefined,progress:number):BodyPose{
 const t=Math.min(1,Math.max(0,progress)),arc=Math.sin(Math.PI*t);
 if(reaction==='windup'){
  const ease=1-(1-t)**2;
  return {forward:-3.5*ease,scaleX:1+.05*ease,scaleY:1-.08*ease,alpha:1};
 }
 if(reaction==='lunge'){
  const from=-3.5*Math.max(0,1-t*4);
  return {forward:from+8*arc,scaleX:1+.07*arc,scaleY:1-.03*arc,alpha:1};
 }
 if(reaction==='recoil')return {forward:-3*arc,scaleX:1-.04*arc,scaleY:1+.03*arc,alpha:1};
 if(reaction==='collapse')return {forward:-2*t,scaleX:1+.22*t,scaleY:1-.72*t*t,alpha:t<.55?1:1-(t-.55)/.45};
 return {forward:0,scaleX:1,scaleY:1,alpha:1};
}
