import {ability,combatTuning,damageShare,type AbilityId,type StyleId} from '../data-combat';
import {abilityUse,weaponAbilityRecovery,type CombatKit} from './CombatLoadout';
import {abilityIssue,countFeat,freshCombat,hasStatus,setCombatStatus,type CombatProgress} from './CombatProgress';
import {resolveStrike,type CombatStats,type DamageType,type Point,type StrikeResult} from './CombatResolver';
import {wearItem} from './Durability';
import {Fighter} from './Fighter';
import {guardingImplement,resolveGuard,shieldEase,usableShield} from './Guard';
import type {Progression} from './Progression';
import {enemiesHit} from './HitShapes';
import {fly,launch,type Projectile} from './Projectiles';
import {chooseTarget,inFront,turnTowards} from './Targeting';
import {secondaryShare,swingWeight,uniqueRules} from './StrikeRules';

/** One resolved swing, stone or arrow on its way to an enemy. */
export interface Blow {id:AbilityId;kit:CombatKit;coefficient:number;stagger:number;breaksGuard:boolean;source:'melee'|'arrow'|'rock'|'axe'|'returned';
 /** Damage a missile keeps for each further enemy it passes through. */
 pierceShare?:number;
 /** Bursts on whatever it meets. */
 blast?:{radius:number;share:number}}
export interface IncomingBlow {damage:number;attacker:CombatStats;type?:DamageType;stagger?:number;
 /** Where it came from. Without a place, as with poison, it cannot be blocked. */
 from?:Point;
 /** Heavy attacks cost a guard more stamina. */
 heavy?:boolean;
 /** Something in flight, which Deflection can send back. */
 missile?:boolean}
export type IncomingOutcome='hit'|'miss'|'dodge'|'block'|'perfect'|'broken';
export type CombatCue=
 |{type:'start';id:AbilityId;facing:Point;windup:number;total:number}
 |{type:'release';id:AbilityId;source:Blow['source'];landed:number}
 |{type:'issue';id:AbilityId;text:string}
 |{type:'guard';raised:boolean}|{type:'guarded';outcome:'block'|'perfect'|'broken'}
 |{type:'staggered'}|{type:'cancel'}
 |{type:'blast';x:number;y:number;radius:number}|{type:'returned'}
 |{type:'wear';item:string;state:'worn'|'broken'};
export interface SlotView {slot:number;id:AbilityId;name:string;description:string;icon:string;guard:boolean;
 stamina:number;issue?:string;remaining:number;duration:number;pressed:boolean}

/** Everything combat needs from the world. The scene answers; tests can answer instead. */
export interface CombatHost<T extends Point> {
 progress():Progression;kit():CombatKit;
 /** Wall clock, which saved cooldowns use. */
 now():number;
 player():Point;
 stamina():number;setStamina(value:number):void;maxStamina():number;
 /** Multiplier on an ability's stamina cost from skills and buffs. */
 effort(id:AbilityId):number;
 /** Lasting part of stamina spent, which also makes Gruk hungry and thirsty. */
 tire(amount:number):void;
 stones():number;takeStone():void;
 /** Carried wood, for throwing axes. */
 wood?():number;takeWood?():void;
 targets():readonly T[];preferred():T|undefined;
 /** Where the mouse points in the world, when it is being used to aim. */
 pointer():Point|undefined;
 /** The player has asked for no help choosing a target. */
 freeAim?():boolean;
 reachable(target:T,ranged:boolean):boolean;
 /** False for someone who is not fighting. They are aimed at only when nobody else is near, and never caught by accident. */
 hostile?(target:T):boolean;
 blocked(x:number,y:number):boolean;
 /** Further conditions of the world, such as Execute needing a wounded target. */
 objection(id:AbilityId,target:T|undefined):string|undefined;
 strike(target:T,blow:Blow):void;
 perform(id:AbilityId):void;
 cue(cue:CombatCue):void;
}

const styleNames:Record<StyleId,string>={dagger:'dagger',sword:'sword',axe:'axe',mace:'mace',spear:'spear',greatsword:'greatsword',warhammer:'warhammer',bow:'bow',crossbow:'crossbow',tool:'gathering axe',unarmed:'bare hands'};
export const weaponsText=(id:AbilityId)=>{
 const names=(ability(id).weapons??[]).map(style=>styleNames[style]);
 return names.length<2?names.join():names.slice(0,-1).join(', ')+' or '+names.at(-1);
};
/** Why the weapon in hand does not suit an ability, if it does not. */
export const weaponIssue=(id:AbilityId,kit:Pick<CombatKit,'implement'>)=>{
 const {weapons}=ability(id);
 return !weapons||weapons.includes(kit.implement.styleId!)?undefined:`Needs ${/^[aeiou]/.test(weaponsText(id))?'an':'a'} ${weaponsText(id)}.`;
};

const slice=8,assist=1.3;

/**
 * Runs Gruk's side of a fight: slots, input, stamina, attacks, projectiles and guarding. Keyboard and touch
 * call the same press and release. Nothing here draws, saves or knows which screen is open.
 */
export class CombatDirector<T extends Point> {
 readonly fighter=new Fighter(combatTuning.guard,combatTuning.staggerGrace);
 readonly shots:Projectile<Blow>[]=[];
 facing:Point={x:0,y:1};
 private readonly held=new Set<number>();
 private buffered?:{id:AbilityId;until:number};
 private spentAt=-Infinity;
 private strideKit?:CombatKit;
 /** Whoever Gruk last aimed at. He stays on them until they fall, leave his reach or he turns away. */
 focus?:T;
 /** The guard being held, which decides how it behaves. */
 private guarding:AbilityId='block';
 /** When a guard last stopped a blow, for Retaliation, and when Bloodroot last gave stamina back. */
 private stoppedAt=-Infinity;
 private fedAt=-Infinity;

 constructor(private readonly host:CombatHost<T>){}
 private get state():CombatProgress{return this.host.progress().combat??=freshCombat();}

 press(slot:number){
  const id=this.state.slots[slot];
  if(!id||this.held.has(slot))return;
  this.held.add(slot);
  if(ability(id).kind==='guard')this.raise(id);else this.use(id);
 }
 release(slot:number){
  if(!this.held.delete(slot))return;
  if(ability(this.state.slots[slot]).kind==='guard')this.lower();
 }
 /** Lets go of every control and abandons what has not landed: menus, travel, defeat and lost focus. */
 reset(){
  this.held.clear();this.buffered=undefined;
  if(this.fighter.blocking)this.lower();
  else if(this.fighter.action){this.fighter.interrupt();this.host.cue({type:'cancel'});}
 }
 /** Also forgets anything in the air. */
 clear(){this.reset();this.shots.length=0;this.focus=undefined;}
 fall(){this.clear();this.fighter.die();}
 rise(){this.fighter.revive();}

 private raise(id:AbilityId,quiet=false){
  const issue=this.issue(id);
  if(issue){if(!quiet)this.host.cue({type:'issue',id,text:issue});return;}
  if(!this.fighter.raise(ability(id).guard?.perfectWindow))return;
  this.guarding=id;
  const target=this.aim(combatTuning.guard.arc);
  if(target)this.faceTo(target);
  this.host.cue({type:'guard',raised:true});
 }
 private lower(){if(this.fighter.blocking){this.fighter.lower();this.host.cue({type:'guard',raised:false});}}
 private get wantsGuard(){return [...this.held].find(slot=>ability(this.state.slots[slot]).kind==='guard');}

 /** Starts an ability, or remembers the press if the current action is nearly over. */
 use(id:AbilityId){
  const entry=ability(id),{fighter}=this;
  if(fighter.phase==='dead')return false;
  // A roll may leave a guard or the end of a swing, but never a blow under way.
  if(entry.kind==='self'&&(fighter.blocking||fighter.phase==='recovery'))fighter.interrupt();
  if(!fighter.idle){
   if(fighter.remaining<=combatTuning.buffer||fighter.blocking)this.buffered={id,until:fighter.clock+combatTuning.buffer};
   return false;
  }
  const issue=this.issue(id);
  if(issue){this.host.cue({type:'issue',id,text:issue});return false;}
  const kit=this.host.kit(),{timing,stamina}=abilityUse(this.host.progress(),kit,id);
  this.spend(stamina*this.host.effort(id));
  if(entry.cooldown)this.state.cooldowns[id]=this.host.now()+weaponAbilityRecovery(this.host.progress(),kit.family,id);
  if(entry.answers)this.stoppedAt=-Infinity;
  if(entry.kind==='self'){this.host.perform(id);return true;}
  const target=this.aim(this.reach(id,kit)*(entry.projectile?1:assist),!!entry.projectile||this.ranged(id,kit));
  const pointer=target?undefined:this.host.pointer();
  if(target)this.focus=target;
  if(target??pointer)this.faceTo((target??pointer)!);
  this.strideKit=kit;
  fighter.begin(id,timing);
  this.host.cue({type:'start',id,facing:this.facing,windup:timing.windup,total:timing.windup+timing.active+timing.recovery});
  return true;
 }
 /** How far a blow is felt, before any help with aiming. */
 private reach(id:AbilityId,kit:CombatKit){
  const entry=ability(id);
  return entry.projectile?.range??(this.ranged(id,kit)?kit.range:entry.hit?.range??(entry.shield?50:kit.range)+(entry.hit?.extra??0));
 }
 private aim(range:number,ranged=false){
  if(this.host.freeAim?.())return;
  const from=this.host.player(),point=this.host.pointer();
  const towards=point&&Math.hypot(point.x-from.x,point.y-from.y)>8?{x:point.x-from.x,y:point.y-from.y}:this.facing;
  const all=this.host.targets(),{focus}=this,preferred=this.host.preferred();
  const kept=focus&&all.includes(focus)&&inFront(from,towards,focus,combatTuning.focusArc)?focus:undefined;
  if(preferred&&all.includes(preferred))return chooseTarget(from,towards,all,range,preferred);
  const clear=(targets:readonly T[])=>ranged?targets.filter(target=>this.host.reachable(target,true)):targets;
  const foes=all.filter(target=>this.host.hostile?.(target)??true),usable=clear(foes);
  // Nothing in the open: aim at whoever is there, and the shot shows what is in the way.
  return chooseTarget(from,towards,usable.length?usable:foes,range,usable.includes(kept!)?kept:undefined)??chooseTarget(from,towards,all,range,kept);
 }
 private faceTo(point:Point){
  const from=this.host.player(),x=point.x-from.x,y=point.y-from.y,length=Math.hypot(x,y);
  if(length>1)this.facing={x:x/length,y:y/length};
 }
 /** Walking turns Gruk, except while he is committed to a direction. */
 face(direction:Point){
  const length=Math.hypot(direction.x,direction.y);
  if(length&&(this.fighter.idle||this.fighter.phase==='recovery'))this.facing={x:direction.x/length,y:direction.y/length};
 }
 /** Share of walking speed left by what he is doing. */
 get pace(){
  const {phase,action}=this.fighter;
  if(phase==='blocking')return ability(this.guarding).movement;
  if(phase==='guardBroken')return .4;
  if(phase==='staggered')return .15;
  if(phase==='dead')return 0;
  return action?ability(action as AbilityId).movement:1;
 }

 private ranged(id:AbilityId,kit:CombatKit){return !!kit.style.ranged&&ability(id).kind==='strike'&&!ability(id).shield;}
 private ammoIssue(id:AbilityId,kit:CombatKit){
  const {projectile,arrow}=ability(id);
  if(projectile?.ammo==='stone'&&this.host.stones()<1)return 'No carried stone to throw.';
  if(projectile?.ammo==='wood'&&(this.host.wood?.()??0)<1)return 'No carried wood for an axe.';
  if(this.ranged(id,kit)&&this.state.arrows<(arrow?.arrows??1))return arrow?.arrows?`Needs ${arrow.arrows} arrows or bolts.`:'No arrows. Fletch some in the combat loadout.';
 }
 private cost(id:AbilityId,kit:CombatKit){return abilityUse(this.host.progress(),kit,id).stamina*this.host.effort(id);}
 /** Why an ability cannot start now, apart from Gruk being busy or it recovering. */
 private issue(id:AbilityId,recovering=true){
  const kit=this.host.kit(),shield=!!usableShield(this.host.progress());
  const entry=ability(id);
  const cost=entry.kind==='guard'?combatTuning.guard.baseStamina:this.cost(id,kit);
  const reason=abilityIssue(this.state,id,kit.stats.level??1,shield,recovering?this.host.now():Infinity,this.host.stamina(),cost);
  if(reason)return reason;
  const wrong=weaponIssue(id,kit);
  if(wrong)return wrong;
  if(entry.answers&&this.fighter.clock-this.stoppedAt>combatTuning.answerWindow)return 'Block a blow first.';
  return this.ammoIssue(id,kit)??this.host.objection(id,this.aim(this.reach(id,kit)*(entry.projectile?1:assist),this.ranged(id,kit)));
 }

 private spend(amount:number){
  if(!(amount>0))return;
  const lasting=amount*combatTuning.lastingEffort;
  this.host.setStamina(Math.max(0,this.host.stamina()-amount));
  this.state.breath+=amount-lasting;
  this.spentAt=this.fighter.clock;
  this.host.tire(lasting);
 }
 private recover(ms:number){
  const state=this.state;
  if(!state.breath||this.fighter.blocking||this.fighter.clock-this.spentAt<combatTuning.recoverDelay)return;
  const room=Math.max(0,this.host.maxStamina()-this.host.stamina());
  const back=Math.min(state.breath,ms/1000*combatTuning.recoverPerSecond*(1+(this.host.kit().stats.recovery??0)));
  state.breath=state.breath-back<.001?0:state.breath-back;
  this.host.setStamina(this.host.stamina()+Math.min(room,back));
 }

 /** Advances in short slices, so a slow frame plays out exactly like several quick ones. */
 tick(delta:number){
  for(let left=Math.min(250,Math.max(0,delta));left>0;left-=slice){
   const ms=Math.min(slice,left);
   for(const event of this.fighter.advance(ms))if(event.type==='strike')this.land(event.action as AbilityId);
   this.recover(ms);
   this.next(ms);
   this.advanceShots(ms);
  }
 }
 private next(ms:number){
  const {fighter}=this,slot=this.wantsGuard;
  if(fighter.blocking){
   const target=this.aim(combatTuning.guard.arc),from=this.host.player();
   if(target)this.facing=turnTowards(this.facing,{x:target.x-from.x,y:target.y-from.y},combatTuning.guard.turnPerSecond*ms/1000);
   return;
  }
  if(!fighter.idle)return;
  if(slot!==undefined){this.raise(this.state.slots[slot],true);if(fighter.blocking)return;}
  const wanted=this.buffered;
  this.buffered=undefined;
  if(wanted&&fighter.clock<=wanted.until){this.use(wanted.id);return;}
  for(const held of this.held){
   const id=this.state.slots[held];
   // A held button waits quietly for stamina instead of complaining every frame.
   if(ability(id).repeat&&!this.issue(id)){this.use(id);return;}
  }
 }

 private land(id:AbilityId){
  const entry=ability(id),kit=this.strideKit??this.host.kit(),from=this.host.player(),ranged=this.ranged(id,kit);
  const blow:Blow={id,kit,coefficient:damageShare(entry),stagger:(entry.stagger??0)*kit.style.stagger,breaksGuard:!!entry.breaksGuard,source:'melee'};
  // Ammunition leaves with the projectile: an interrupted throw keeps its stone, and none is ever paid for twice.
  if(entry.projectile||ranged){
   if(this.ammoIssue(id,kit))return;
   if(entry.projectile){
    const {speed,range,radius,pierce,damage,growth,ammo,pierceShare}=entry.projectile;
    if(ammo==='stone')this.host.takeStone();else this.host.takeWood?.();
    const rock={...kit,damage:damage+Math.floor((kit.stats.level??1)/growth),type:'physical' as const,stats:{...kit.stats,critical:0,lifeSteal:0,penetration:0}};
    this.shots.push(launch(from,this.facing,{speed,range,radius,pierce,payload:{...blow,kit:rock,stagger:entry.stagger??0,source:ammo==='stone'?'rock':'axe',pierceShare}}));
   }else{
    const {speed=400,pierceShare=.8,arrows=1,blast}=entry.arrow??{},pierce=(entry.arrow?.pierce??0)+(kit.uniques.includes('war.windpiercer')&&!blast?1:0);
    this.state.arrows-=arrows;this.wear(kit.implement.item,kit.style.swingWear);
    this.shots.push(launch(from,this.facing,{speed,range:kit.range+10,radius:13,pierce,payload:{...blow,source:'arrow',pierceShare,blast}}));
   }
   this.host.cue({type:'release',id,source:entry.projectile?entry.projectile.ammo==='stone'?'rock':'axe':'arrow',landed:0});
   return;
  }
  const count=entry.targets??(id==='basic'?kit.style.lightTargets:id==='heavy'?kit.style.heavyTargets:1);
  const reached=this.host.targets().filter(target=>this.host.reachable(target,false));
  const struck=enemiesHit(from,this.facing,reached.filter(target=>target===this.focus||(this.host.hostile?.(target)??true)),
   {shape:entry.hit?.shape??'cone',range:this.reach(id,kit),arc:Math.max(kit.arc,entry.arc??0),width:entry.hit?.width,targets:count},this.focus);
  this.host.cue({type:'release',id,source:'melee',landed:struck.length});
  if(struck.length)this.wear(entry.shield?usableShield(this.host.progress()):kit.implement.item,entry.shield?.3:kit.style.swingWear*swingWeight(id)/(entry.timing.strikes??1));
  if(struck.length&&entry.grants)setCombatStatus(this.state,entry.grants.id,this.host.now(),entry.grants.duration);
  const share=secondaryShare(id),glancing={...blow,coefficient:blow.coefficient*share,stagger:blow.stagger*share};
  struck.forEach((target,index)=>this.host.strike(target,index?glancing:blow));
 }
 private advanceShots(ms:number){
  for(let index=this.shots.length-1;index>=0;index--){
   const shot=this.shots[index],{hits,done}=fly(shot,ms,this.host.targets(),(x,y)=>this.host.blocked(x,y));
   if(done)this.shots.splice(index,1);
   const {payload}=shot,first=shot.struck.size-hits.length;
   hits.forEach((target,index)=>this.host.strike(target,first+index?{...payload,coefficient:payload.coefficient*(payload.pierceShare??1)**(first+index)}:payload));
   const {blast}=payload;
   if(!blast||!done)continue;
   // Once, where it ends: on an enemy, a wall or spent on the ground.
   this.host.cue({type:'blast',x:shot.x,y:shot.y,radius:blast.radius});
   const spread={...payload,coefficient:payload.coefficient*blast.share,stagger:payload.stagger*blast.share,blast:undefined};
   for(const target of [...this.host.targets()])if(!shot.struck.has(target)&&(this.host.hostile?.(target)??true)&&
    Math.hypot(target.x-shot.x,target.y-shot.y)<=blast.radius&&this.host.reachable(target,true))this.host.strike(target,spread);
  }
 }
 /** A wound on a bleeding enemy with Bloodroot in hand. Bounded by its cost and by time, so it can never pay for itself. */
 feedBloodroot(){
  if(this.fighter.clock-this.fedAt<uniqueRules.bloodrootRest)return false;
  this.fedAt=this.fighter.clock;
  this.host.setStamina(Math.min(this.host.maxStamina(),this.host.stamina()+uniqueRules.bloodrootStamina));
  return true;
 }
 private wear(item:string|undefined,points:number){
  const state=item&&wearItem(this.state,item,points*(1-(this.host.kit().stats.durability??0)));
  if(state)this.host.cue({type:'wear',item:item!,state});
 }

 /** Resolves an enemy's blow against dodge, guard and armor. The caller applies the damage. */
 incoming(blow:IncomingBlow,random:()=>number=Math.random):{outcome:IncomingOutcome;result:StrikeResult;counter:number}{
  const progress=this.host.progress(),{fighter}=this,rules=combatTuning.guard;
  const stats={...this.host.kit().stats};
  if(fighter.phase==='guardBroken')stats.vulnerability=Math.max(stats.vulnerability??0,rules.vulnerability);
  const result=resolveStrike(blow.attacker,stats,{damage:blow.damage,type:blow.type,stagger:blow.stagger,
   evading:hasStatus(this.state,'evade',this.host.now())},random);
  if(result.outcome==='miss'||result.outcome==='dodge')return {outcome:result.outcome,result,counter:0};
  if(blow.from&&fighter.blocking&&inFront(this.host.player(),this.facing,blow.from,rules.arc)){
   const guard=guardingImplement(progress),technique=ability(this.guarding).guard,firm=hasStatus(this.state,'unbreakable',this.host.now()),{perfect}=fighter,left=this.host.stamina();
   const ease=(guard.style.identity==='Shield'?shieldEase(progress):1)*(1-(stats.stability??0))*(technique?.stamina??1);
   // Unbreakable holds on whatever stamina is left.
   const held=resolveGuard(guard,result.damage,firm?Infinity:left,perfect,ease,blow.heavy?1.4:1,{strength:stats.guardStrength,technique:technique?.share});
   this.spend(Math.min(left,held.stamina));
   this.wear(guard.item,held.wear);
   const outcome=held.broken?'broken':held.perfect?'perfect':'block';
   if(!held.broken&&result.damage){
    this.stoppedAt=fighter.clock;countFeat(this.state,'blocks');
    if(held.perfect){
     countFeat(this.state,'perfectBlocks');
     if(this.host.kit().uniques.includes('war.ironwall-bulwark'))setCombatStatus(this.state,'bulwark',this.host.now(),uniqueRules.ironwallTime);
     if(technique?.returns){setCombatStatus(this.state,'focus',this.host.now(),4000);if(blow.missile)this.sendBack(blow,blow.from);}
    }
   }
   if(held.broken){this.held.clear();this.buffered=undefined;fighter.breakGuard();}
   this.host.cue({type:'guarded',outcome});
   return {outcome,result:{...result,outcome:held.broken?'hit':'block',damage:held.damage,resisted:result.damage-held.damage,stagger:0},counter:held.perfect?rules.perfectStagger:0};
  }
  if(result.stagger&&!hasStatus(this.state,'unbreakable',this.host.now())&&fighter.stagger(result.stagger)){this.buffered=undefined;this.host.cue({type:'staggered'});}
  return {outcome:'hit',result,counter:0};
 }

 private sendBack(blow:IncomingBlow,from:Point){
  const at=this.host.player(),kit=this.host.kit();
  this.shots.push(launch(at,{x:from.x-at.x,y:from.y-at.y},{speed:300,range:170,radius:14,pierce:0,payload:{id:'deflection',coefficient:1,stagger:200,breaksGuard:false,source:'returned',
   kit:{...kit,damage:blow.damage,type:'physical',uniques:[],stats:{level:kit.stats.level}}}}));
  this.host.cue({type:'returned'});
 }

 /** What an ability costs and why it cannot be used at this moment. */
 describe(id:AbilityId){
  const {fighter}=this,entry=ability(id),guard=entry.kind==='guard',cooling=Math.max(0,(this.state.cooldowns[id]??0)-this.host.now());
  const busy=guard?fighter.blocking?0:Math.max(fighter.remaining,fighter.guardDelay):fighter.remaining;
  return {id,name:entry.name,description:entry.description,icon:entry.icon,guard,stamina:guard?0:this.cost(id,this.host.kit()),issue:this.issue(id,false),
   remaining:Math.max(cooling,busy),duration:cooling>busy?entry.cooldown:Math.max(fighter.length,guard?combatTuning.guard.lockout:0)};
 }
 view():SlotView[]{
  return this.state.slots.map((id,slot)=>({slot,...this.describe(id),
   pressed:ability(id).kind==='guard'?this.fighter.blocking:this.held.has(slot)||this.fighter.action===id}));
 }
}
