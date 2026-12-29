import type {AbilityTiming} from '../data-combat';

/**
 * What a combatant is doing, in milliseconds of simulated time. It knows nothing about Phaser, input or damage:
 * callers advance it and act on the events it returns. A long frame yields the same events as many short ones.
 */
export type FighterPhase='idle'|'windup'|'active'|'recovery'|'blocking'|'guardBroken'|'staggered'|'dead';
export interface FighterEvent {type:'strike'|'finish'|'recover';action?:string}
export interface GuardRules {perfectWindow:number;perfectRearm:number;breakTime:number;lockout:number}

export class Fighter {
 private current:FighterPhase='idle';
 private left=0;
 private total=0;
 private timing?:AbilityTiming;
 private running?:string;
 private time=0;
 private raisedAt=-Infinity;
 private loweredAt=-Infinity;
 private canPerfect=false;
 private window=0;
 /** Blows of the current action still to come after the one under way. */
 private more=0;
 private guardReadyAt=0;
 private firmUntil=0;

 constructor(private readonly rules:GuardRules,private readonly staggerGrace:number){}

 get phase(){return this.current;}
 get action(){return this.running;}
 get clock(){return this.time;}
 get blocking(){return this.current==='blocking';}
 get idle(){return this.current==='idle';}
 /** Time until another action may begin, and the length it counts down from. */
 get remaining(){
  const {timing}=this;
  if(!timing)return this.left;
  return this.left+(this.current==='windup'?timing.active+timing.recovery:this.current==='active'?this.more*this.beat+timing.recovery:0);
 }
 get length(){return this.total;}
 private get beat(){const {timing}=this;return timing?timing.active/Math.max(1,timing.strikes??1):0;}

 begin(action:string,timing:AbilityTiming){
  if(this.current!=='idle')return false;
  this.running=action;this.timing=timing;this.total=timing.windup+timing.active+timing.recovery;
  this.enter('windup',timing.windup);
  return true;
 }
 private enter(phase:FighterPhase,left:number){this.current=phase;this.left=left;}
 private rest(){this.running=undefined;this.timing=undefined;this.total=0;this.enter('idle',0);}

 advance(ms:number):FighterEvent[]{
  const events:FighterEvent[]=[];
  let budget=Number.isFinite(ms)?Math.max(0,ms):0;
  while(!['idle','blocking','dead'].includes(this.current)&&this.left<=budget){
   budget-=this.left;this.time+=this.left;
   const {timing,running}=this;
   if(this.current==='windup'){this.more=Math.max(1,timing!.strikes??1)-1;this.enter('active',this.beat);events.push({type:'strike',action:running});}
   else if(this.current==='active'&&this.more){this.more--;this.enter('active',this.beat);events.push({type:'strike',action:running});}
   else if(this.current==='active')this.enter('recovery',timing!.recovery);
   else{
    events.push({type:this.current==='recovery'?'finish':'recover',action:running});
    this.rest();
   }
  }
  if(this.left)this.left-=budget;
  this.time+=budget;
  return events;
 }

 /** Time before a broken guard can be raised again. */
 get guardDelay(){return Math.max(0,this.guardReadyAt-this.time);}
 get guardReady(){return this.current==='idle'&&this.time>=this.guardReadyAt;}
 /** Some guards are easier to time than others, and some cannot be timed at all. */
 raise(window:number=this.rules.perfectWindow){
  if(!this.guardReady)return false;
  this.canPerfect=this.time-this.loweredAt>=this.rules.perfectRearm;
  this.raisedAt=this.time;this.window=window;
  this.enter('blocking',0);
  return true;
 }
 lower(){if(this.current==='blocking'){this.loweredAt=this.time;this.rest();}}
 /** True for a guard raised just now, unless it was only just dropped: tapping quickly is not timing. */
 get perfect(){return this.current==='blocking'&&this.canPerfect&&this.time-this.raisedAt<=this.window&&this.window>0;}
 breakGuard(){
  if(this.current==='dead')return;
  this.rest();this.loweredAt=this.time;
  this.enter('guardBroken',this.rules.breakTime);this.total=this.rules.breakTime;
  this.guardReadyAt=this.time+this.rules.breakTime+this.rules.lockout;
 }
 /** Interrupts anything in progress. Another stagger cannot follow at once, so two enemies cannot hold Gruk still. */
 stagger(ms:number){
  if(!(ms>0)||this.current==='dead'||this.current==='guardBroken'||this.time<this.firmUntil)return false;
  if(this.current==='blocking')this.loweredAt=this.time;
  this.rest();
  this.enter('staggered',ms);this.total=ms;
  this.firmUntil=this.time+ms+this.staggerGrace;
  return true;
 }
 /** Drops an action or guard without a penalty, for menus, travel and lost focus. */
 interrupt(){
  if(this.current==='blocking')this.lower();
  else if(this.timing)this.rest();
 }
 die(){this.rest();this.enter('dead',0);}
 revive(){this.rest();this.guardReadyAt=this.firmUntil=this.time;}
}
