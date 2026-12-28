import {chooseBossPattern,creaturePattern,enemyProfile,type BossPattern} from '../data-combat-enemies';
import {difficulties,type DifficultyProfile} from '../data-encounters';
import {enemyRoles,type EnemyRole,type RoleId} from '../data-enemy-roles';
import type {WildCreature} from '../data-wilds';
import type {Variant} from './CombatProgress';
import {targetsInArc,type Point} from './CombatResolver';
import type {CreatureNavigation} from './CreatureNavigation';
import {enemyRules,enemyTemper,staggerEnemy,strikeEnemyGuard,type Temper} from './EnemyTactics';
import {EffectBoard} from './EffectBoard';
import {fly,launch,type Projectile} from './Projectiles';
import {inFront} from './Targeting';

/**
 * Every enemy Gruk can meet outside the village, from a lone rabbit to a warband. Each has its own record: nothing
 * about one enemy's health, timing or movement is stored anywhere else. This file knows no Phaser, saves or rewards.
 * Time is the battlefield's own and only passes while the world runs, so menus and hidden tabs hold every blow.
 */
export interface FoeSpec<B> {
 id:string; body:B; route:CreatureNavigation;
 creature:WildCreature; name?:string; variant?:Variant;
 x:number; y:number; health?:number; rank:number;
 /** How close it must be to start an attack, notice Gruk and how far from home it follows. */
 reach:number; detect:number; leash:number; attackMs:number; windup:number;
 boss?:boolean; elite?:boolean; flees?:boolean;
 /** Lets Gruk come much closer before it shows itself. */
 ambushes?:boolean;
 /** Space it keeps from other enemies. */
 size?:number;
 role?:RoleId; group?:FoeGroup;
 temper?:Temper;
 /** Attacks to use instead of the creature's or role's own. */
 patterns?:readonly BossPattern[];
}
/** What members of an encounter share. The coordinator owns it. */
export interface FoeGroup {id:string;profile:DifficultyProfile}
export interface Commitment {pattern:BossPattern;point:Point;facing:Point;startedAt:number;landsAt:number;
 /** End of the short window in which the blow can still connect, once it has landed. */
 until:number;struck:boolean}
export interface Chant {kind:'mend'|'rally';startedAt:number;endsAt:number;target?:string}
export type FoePhase='dead'|'staggered'|'guarding'|'winding up'|'striking'|'chanting'|'recovering'|'ready';
export type FoeMood='unaware'|'watching'|'engaged'|'returning';

const activeWindow=70,slice=32;
let serial=0;

export class Foe<B=unknown> {
 readonly serial=++serial;
 readonly id:string; readonly body:B; readonly route:CreatureNavigation; readonly creature:WildCreature;
 readonly name:string; readonly variant:Variant; readonly rank:number; readonly maxHealth:number;
 readonly role?:EnemyRole; readonly roleId?:RoleId; readonly group?:FoeGroup; readonly temper:Temper;
 readonly profile:ReturnType<typeof enemyProfile>;
 x:number; y:number; health:number;
 facing:Point={x:0,y:1};
 mood:FoeMood='unaware';
 /** Knows about Gruk. Members of a group learn it from each other. */
 aware=false; alertAt=0;
 /** Has been attacked since it last settled, which overrides peace with its faction. */
 provoked=false;
 strike?:Commitment; chant?:Chant;
 attackAt=0; openUntil=0; recoverUntil=0; staggeredUntil=0; ralliedUntil=0;
 /** Bleeding, broken armor and the like, on the battlefield's clock. */
 readonly effects=new EffectBoard();
 guardUntil=0; guardReady=0; guardFacing:Point={x:0,y:1};
 turn=0; charges:number; chantAt=0; repositionUntil=0; lastAttackAt=0;
 thinkAt=0; clear=false; destination?:Point; wantSince=0; wantSeen=-1;
 /** Set once, when it dies. Rewards hang on this moment and on nothing else. */
 alive=true;
 constructor(readonly spec:FoeSpec<B>){
  const role=spec.role&&enemyRoles[spec.role],{creature}=spec,variant=spec.variant??'normal';
  this.id=spec.id;this.body=spec.body;this.route=spec.route;this.creature=creature;this.name=spec.name??creature.name;this.variant=variant;
  this.rank=spec.rank;this.maxHealth=creature.hp;this.health=Math.min(creature.hp,spec.health??creature.hp);this.x=spec.x;this.y=spec.y;
  this.role=role;this.roleId=spec.role;this.group=spec.group;this.profile=enemyProfile(creature.id);
  this.temper=spec.temper??(role?{poise:Math.min(.8,role.poise+(spec.group?.profile.poise??0)+(spec.elite?.1:0)),guard:role.guard,immovable:false}:enemyTemper(creature.id,variant,!!spec.boss));
  this.charges=this.fullCharges;
 }
 get fullCharges(){const {role,group}=this;return role?.support?Math.max(1,Math.round(role.support.charges*(group?.profile.support??1))):0;}
 get boss(){return !!this.spec.boss;}
 get elite(){return !!this.spec.elite||['alpha','named','legendary'].includes(this.variant);}
 get size(){return this.spec.size??10;}
 get hurt(){return this.health<this.maxHealth;}
 /** Whether an enemy at rest is one that Gruk should not strike by accident. */
 get hostile(){return this.aware||this.provoked;}
}

export type FieldCue<B>=
 |{type:'windup';foe:Foe<B>;pattern:BossPattern;ms:number}
 |{type:'contact';foe:Foe<B>;pattern:BossPattern;landed:boolean}
 |{type:'miss';foe:Foe<B>}
 |{type:'cancel';foe:Foe<B>}
 |{type:'chant';foe:Foe<B>;kind:Chant['kind'];ms:number}
 |{type:'mended';foe:Foe<B>;target:Foe<B>;amount:number}
 |{type:'rallied';foe:Foe<B>;targets:Foe<B>[]}
 |{type:'staggered';foe:Foe<B>}|{type:'guard';foe:Foe<B>}
 |{type:'alert';foe:Foe<B>};
export interface FoeBlow {pattern:BossPattern;damage:number;heavy:boolean;from:Point;missile:boolean}
export type FoeShot<B>=Projectile<{foe:Foe<B>;pattern:BossPattern;damage:number;heavy:boolean}>;

export interface FieldHost<B> {
 player():Point;
 /** The way Gruk faces, which flankers try to get behind. */
 facing():Point;
 /** Nothing solid between the enemy and Gruk. Arrows need more room than a blade. */
 sight(from:Point,ranged:boolean):boolean;
 blocked(x:number,y:number):boolean;
 /** Gruk stands somewhere enemies do not follow. */
 safe?():boolean;
 /** Share of its detection distance at which this enemy turns on Gruk unprovoked. 0 means it keeps the peace. */
 hostility?(foe:Foe<B>):number;
 /** Multiplies damage, for the time of day and the like. */
 strength?(foe:Foe<B>):number;
 /** The enemy's blow reached Gruk. */
 hit(foe:Foe<B>,blow:FoeBlow):void;
 move(foe:Foe<B>,point:Point,ms:number,gait:'walk'|'run'|'flee'):void;
 /** Pushed aside by a neighbour, without taking a step of its own. */
 shift(foe:Foe<B>,point:Point):void;
 idle(foe:Foe<B>,watch?:Point):void;
 relocate(foe:Foe<B>,point:Point):void;
 cue(cue:FieldCue<B>):void;
 /** A lasting wound took this much. The host answers through hurt(), as for any other damage. */
 bleed?(foe:Foe<B>,damage:number):void;
 random?():number;
}

const unit=(x:number,y:number):Point=>{const length=Math.hypot(x,y);return length?{x:x/length,y:y/length}:{x:1,y:0};};
const apart=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const wrap=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
const degrees=Math.PI/180;
/** Route searches the whole field may start in one slice. The rest walk on and ask again. */
const plansPerSlice=2;

export class Battlefield<B=unknown> {
 foes:Foe<B>[]=[];
 readonly shots:FoeShot<B>[]=[];
 clock=0;
 private epoch=0;
 private lastCommit=-Infinity;
 private plans=0;
 /** Work done, for the performance report. */
 readonly work={slices:0,thoughts:0,searches:0,pairs:0};
 constructor(private readonly host:FieldHost<B>){}
 private roll(){return (this.host.random??Math.random)();}

 /** Hands out route searches. Give this to each enemy's navigation. */
 readonly mayPlan=()=>{if(this.plans<=0)return false;this.plans--;this.work.searches++;return true;};
 add(spec:FoeSpec<B>){
  const foe=new Foe<B>(spec);
  foe.guardFacing=foe.facing;foe.attackAt=this.clock;foe.thinkAt=this.clock+foe.serial%5*30;
  this.foes.push(foe);
  return foe;
 }
 /** Takes an enemy away without a victory. */
 remove(foe:Foe<B>){this.drop(foe);foe.alive=false;this.foes=this.foes.filter(entry=>entry!==foe);}
 clear(){for(const foe of this.foes){foe.strike=undefined;foe.chant=undefined;foe.alive=false;}this.foes=[];this.shots.length=0;this.epoch++;}
 get engaged(){return this.foes.filter(foe=>foe.mood==='engaged');}

 phase(foe:Foe<B>):FoePhase{
  const now=this.clock;
  return !foe.alive?'dead':now<foe.staggeredUntil?'staggered':foe.strike?foe.strike.until?'striking':'winding up':foe.chant?'chanting':now<foe.guardUntil?'guarding':now<foe.recoverUntil?'recovering':'ready';
 }
 held(foe:Foe<B>){return this.clock<Math.max(foe.staggeredUntil,foe.guardUntil);}
 open(foe:Foe<B>){return this.clock<foe.openUntil;}
 strikesIn(foe:Foe<B>){return foe.strike&&!foe.strike.until?foe.strike.landsAt-this.clock:0;}

 /** Advances in short slices, so timing is the same at any frame rate. */
 tick(ms:number){
  const {epoch}=this;
  for(let left=Math.min(250,Math.max(0,ms));left>0;left-=slice){
   const step=Math.min(slice,left);
   this.clock+=step;this.work.slices++;this.plans=plansPerSlice;
   for(const foe of [...this.foes]){
    const wound=foe.alive?foe.effects.due(this.clock):0;
    if(wound)this.host.bleed?.(foe,wound);
    if(foe.alive)this.advance(foe,step);
    // Gruk fell or left: everything here is gone.
    if(epoch!==this.epoch)return;
   }
   this.separate(step);
   this.flyShots(step);
   if(epoch!==this.epoch)return;
  }
 }

 private advance(foe:Foe<B>,ms:number){
  const now=this.clock,{host}=this,freed=foe.route.recover(foe);
  if(freed){this.drop(foe);foe.x=freed.x;foe.y=freed.y;host.relocate(foe,freed);return;}
  if(host.safe?.()&&(foe.strike||foe.chant)){this.drop(foe);host.idle(foe);return;}
  if(foe.strike){this.followThrough(foe,foe.strike);if(foe.strike||!foe.alive)return;}
  if(foe.chant){if(now>=foe.chant.endsAt)this.finishChant(foe,foe.chant);return;}
  if(this.held(foe)){host.idle(foe,foe.mood==='engaged'?host.player():undefined);return;}
  if(now>=foe.thinkAt)this.think(foe);
  if(foe.mood==='engaged'&&(this.beginChant(foe)||this.beginStrike(foe)))return;
  if(now<foe.recoverUntil){host.idle(foe);return;}
  this.walk(foe,ms);
 }

 /** Decides at intervals: whether to fight and where to stand. Neighbours do not all think in the same slice. */
 private think(foe:Foe<B>){
  const now=this.clock,{host}=this,{route,role,profile,spec}=foe,player=host.player(),distance=apart(foe,player),home=apart(foe,route.home);
  this.work.thoughts++;
  foe.thinkAt=now+(foe.mood==='engaged'?96:foe.group?224:64);
  const ranged=!!role?.ranged||profile.behavior==='ranged';
  foe.clear=distance<Math.max(spec.detect,220)&&host.sight(foe,ranged);
  const chasing=route.canPursue(foe,now)&&!host.safe?.();
  if(foe.group){
   const share=foe.provoked?1:host.hostility?.(foe)??1;
   if(foe.alertAt&&now>=foe.alertAt&&!foe.aware){foe.aware=true;foe.alertAt=0;}
   if(!foe.aware&&chasing&&share>0&&distance<spec.detect*share&&host.sight(foe,false)){foe.aware=true;host.cue({type:'alert',foe});}
   if(foe.aware&&(home>spec.leash||distance>spec.detect+spec.leash||!chasing)){route.giveUp();foe.aware=false;foe.provoked=false;foe.alertAt=0;foe.destination=undefined;}
   foe.mood=foe.aware?'engaged':route.leaving||home>16&&!foe.destination?'returning':share>0?'unaware':'watching';
  }else{
   const engaged=chasing&&distance<spec.detect&&(!spec.ambushes||distance<spec.detect*.66||foe.hurt)&&home<spec.leash;
   foe.aware=engaged&&(profile.behavior!=='passive'||foe.hurt);
   foe.mood=foe.aware?'engaged':!engaged&&home>4?'returning':'unaware';
  }
  if(foe.mood==='engaged')this.position(foe,player,distance);
 }

 /** Enemies fighting Gruk hand to hand, those that waited longest for a turn first. */
 private melee(){return this.foes.filter(foe=>foe.mood==='engaged'&&!foe.role?.ranged&&!foe.role?.support&&!foe.spec.flees);}
 private position(foe:Foe<B>,player:Point,distance:number){
  const {role,route,spec}=foe,engaged=this.engaged;
  foe.destination=undefined;
  if(spec.flees)return;
  if(role?.ranged||role?.support){
   if(distance>=role.near&&distance<=role.far&&foe.clear){
    // Standing well already. Shift aside only when a friend stands in the same place or blocks the line.
    const other=engaged.find(entry=>entry!==foe&&apart(entry,foe)<34);
    if(!other)return;
   }
   const bearing=this.spread(foe,player,engaged,70),want=(role.near+role.far)/2;
   for(const turn of [0,35,-35,70,-70,110,-110]){
    const angle=bearing+turn*degrees,spot={x:player.x+Math.cos(angle)*want,y:player.y+Math.sin(angle)*want};
    if(route.open(spot)){foe.destination=spot;return;}
   }
   foe.destination={...player};
   return;
  }
  const reach=spec.reach,melee=this.melee();
  if(melee.length<2&&!role){
   if(distance>reach*.8||!foe.clear)foe.destination={...player};
   return;
  }
  const profile=this.profileOf(foe),now=this.clock,commitments=profile.commitments;
  const queue=[...melee].sort((a,b)=>a.lastAttackAt-b.lastAttackAt||a.serial-b.serial),place=queue.indexOf(foe);
  const pressing=foe.boss||place<=commitments,backing=now<foe.repositionUntil;
  let bearing=this.spread(foe,player,melee,52);
  if(role?.flanks){
   const behind=this.host.facing(),rear=Math.atan2(-behind.y,-behind.x),turn=wrap(rear-bearing);
   bearing+=Math.max(-55,Math.min(55,turn/degrees))*degrees;
  }
  // Those without room to strike keep moving around the fight instead of queueing.
  if(!pressing||backing)bearing+=(foe.serial%2?26:-26)*degrees;
  // Bodies are taller than they are wide, so those above and below stand a little further off.
  const tall=1.15,ring=pressing&&!backing?reach*.74:reach+26+(foe.serial%3)*6;
  for(const turn of [0,30,-30,60,-60]){
   const angle=bearing+turn*degrees,spot={x:player.x+Math.cos(angle)*ring,y:player.y+Math.sin(angle)*ring*tall};
   if(route.open(spot)){foe.destination=spot;return;}
  }
  foe.destination=distance>reach*.8||!foe.clear?{...player}:undefined;
 }
 /** The enemy's own side of Gruk, pushed away from anyone closer than `gap` degrees. */
 private spread(foe:Foe<B>,player:Point,others:readonly Foe<B>[],gap:number){
  const own=Math.atan2(foe.y-player.y,foe.x-player.x);
  let push=0;
  for(const other of others){
   if(other===foe)continue;
   this.work.pairs++;
   const turn=wrap(own-Math.atan2(other.y-player.y,other.x-player.x))/degrees;
   if(Math.abs(turn)<gap)push+=(turn||(foe.serial<other.serial?-1:1))<0?-(gap-Math.abs(turn)):gap-Math.abs(turn);
  }
  return own+Math.max(-60,Math.min(60,push*.6))*degrees;
 }

 private walk(foe:Foe<B>,ms:number){
  const {host}=this,{route,spec,role}=foe,player=host.player(),now=this.clock,engaged=foe.mood==='engaged';
  const distance=apart(foe,player),speed=ms/1000*foe.creature.speed*(role?.speed??1)*(1-foe.effects.magnitude('slow',now));
  const go=(point:Point|undefined,gait:'walk'|'run'|'flee')=>{
   if(!point||point.x===foe.x&&point.y===foe.y){host.idle(foe,engaged?player:undefined);return;}
   foe.facing=unit(point.x-foe.x,point.y-foe.y);
   foe.x=point.x;foe.y=point.y;host.move(foe,point,ms,gait);
  };
  if(engaged){
   const kept=role?.ranged||role?.support?role.near*.8:foe.profile.behavior==='ranged'?spec.reach*.4:0;
   if(spec.flees||distance<kept){go(route.evade(foe,player,speed),spec.flees?'flee':'run');return;}
   const goal=foe.destination;
   if(!goal||apart(foe,goal)<5||(!role&&foe.clear&&distance<=spec.reach*.8)){host.idle(foe,player);return;}
   const near=apart(foe,goal)<30;
   go(route.move(foe,goal,speed*(near?.7:1),now),near?'walk':'run');
   return;
  }
  if(foe.mood==='returning'){go(route.move(foe,route.home,speed*(foe.group?.9:.55),now,true),'walk');return;}
  // An undisturbed patrol walks where its encounter leads it.
  if(foe.destination&&apart(foe,foe.destination)>4){go(route.move(foe,foe.destination,speed*.42,now),'walk');return;}
  host.idle(foe,foe.mood==='watching'&&distance<70?player:undefined);
 }

 /** Keeps bodies apart. Twenty enemies make 190 pairs, too few for a grid to pay for itself. */
 private separate(ms:number){
  const foes=this.foes,{host}=this,player=host.player();
  const limit=ms/1000*70;
  for(let i=0;i<foes.length;i++){
   const a=foes[i];
   for(let j=0;j<i;j++){
    const b=foes[j],room=a.size+b.size,x=a.x-b.x,y=a.y-b.y;
    this.work.pairs++;
    if(Math.abs(x)>=room||Math.abs(y)>=room)continue;
    const distance=Math.hypot(x,y);
    if(distance>=room)continue;
    const way=distance>.5?{x:x/distance,y:y/distance}:{x:Math.cos(a.serial*2.4),y:Math.sin(a.serial*2.4)};
    const aFixed=!!(a.strike||a.chant||a.boss),bFixed=!!(b.strike||b.chant||b.boss),push=Math.min(limit,room-distance);
    if(!aFixed)this.nudge(a,way,push*(bFixed?1:.5));
    if(!bFixed)this.nudge(b,{x:-way.x,y:-way.y},push*(aFixed?1:.5));
   }
   // Nobody stands inside Gruk, where neither could be told from the other.
   const gap=apart(a,player);
   if(gap<14&&!a.strike&&!a.boss&&a.mood==='engaged')this.nudge(a,gap>.5?unit(a.x-player.x,a.y-player.y):{x:1,y:0},Math.min(limit,14-gap));
  }
 }
 private nudge(foe:Foe<B>,way:Point,push:number){
  for(const turn of [0,60,-60]){
   const angle=Math.atan2(way.y,way.x)+turn*degrees,spot={x:foe.x+Math.cos(angle)*push,y:foe.y+Math.sin(angle)*push};
   if(!foe.route.clear(foe,spot))continue;
   foe.x=spot.x;foe.y=spot.y;this.host.shift(foe,spot);
   return;
  }
 }

 private profileOf(foe:Foe<B>):DifficultyProfile{return foe.group?.profile??this.foes.find(entry=>entry.group&&entry.mood==='engaged')?.group?.profile??difficulties.standard;}
 private nextPattern(foe:Foe<B>):BossPattern{
  const {creature,role,spec,profile}=foe;
  if(foe.boss){const special=chooseBossPattern(creature.id,foe.health,foe.maxHealth,foe.turn);if(special)return special;}
  if(spec.patterns)return spec.patterns[foe.turn%spec.patterns.length];
  if(role){
   if(foe.elite&&foe.turn%3===2){const slam=creaturePattern('wilds.creature.goblin-scout',2,true);if(slam)return slam;}
   return role.patterns[foe.turn%role.patterns.length];
  }
  return creaturePattern(creature.id,foe.turn,foe.elite)??
   {name:'Strike',shape:'arc',range:spec.reach+6,angle:100,windup:spec.windup,recovery:profile.recovery,power:1};
 }
 /**
  * Whether this enemy may start winding up now. Limits how many do so at once and keeps blows from landing
  * together, so that every one of them can be read and answered. Bosses never wait for their helpers.
  */
 private permitted(foe:Foe<B>,windup:number){
  if(foe.boss)return true;
  const now=this.clock,{commitments,gap,spacing}=this.profileOf(foe),committed=this.foes.filter(other=>other!==foe&&other.strike&&!other.strike.until);
  if(committed.length>=commitments)return false;
  if(this.lastCommit>-Infinity&&now-this.lastCommit<gap&&this.foes.some(other=>other!==foe&&other.lastAttackAt===this.lastCommit))return false;
  if(committed.some(other=>Math.abs(other.strike!.landsAt-now-windup)<spacing))return false;
  // Whoever has waited longest goes first.
  return !this.foes.some(other=>other!==foe&&other.wantSeen>=now-slice*2&&other.wantSince<foe.wantSince&&!other.strike);
 }
 private beginStrike(foe:Foe<B>){
  const {host,clock:now}=this,{role,spec,profile}=foe,player=host.player(),distance=apart(foe,player);
  if(spec.flees||now<Math.max(foe.attackAt,foe.recoverUntil,foe.repositionUntil)||distance>spec.reach||!foe.clear)return false;
  if(!role&&profile.behavior==='passive'&&!foe.hurt)return false;
  if(!host.sight(foe,!!role?.ranged||profile.behavior==='ranged')){foe.clear=false;return false;}
  const pattern=this.nextPattern(foe),{windup:slower,pace}=foe.group?.profile??{windup:1,pace:1},windup=Math.round(pattern.windup*slower);
  if(foe.wantSeen<now-slice*3)foe.wantSince=now;
  foe.wantSeen=now;
  if(!this.permitted(foe,windup))return false;
  const facing={x:player.x-foe.x,y:player.y-foe.y},landsAt=now+windup;
  foe.turn++;foe.facing=unit(facing.x,facing.y);foe.lastAttackAt=this.lastCommit=now;foe.wantSeen=-1;
  foe.strike={pattern:windup===pattern.windup?pattern:{...pattern,windup},point:pattern.shape==='circle'?{x:player.x,y:player.y}:{x:foe.x,y:foe.y},facing,startedAt:now,landsAt,until:0,struck:false};
  foe.attackAt=Math.max(now+(role?role.interval*pace*(.9+this.roll()*.2):spec.attackMs),landsAt+pattern.recovery,role||foe.boss?0:landsAt+profile.recovery);
  host.cue({type:'windup',foe,pattern:foe.strike.pattern,ms:windup});
  return true;
 }
 private followThrough(foe:Foe<B>,strike:Commitment){
  const now=this.clock,{pattern}=strike,{role}=foe;
  if(now<strike.landsAt)return;
  if(!strike.until){
   strike.until=now+activeWindow;
   // Slow to recover, it takes extra damage from a heavy blow for a while.
   foe.openUntil=Math.max(now+enemyRules.shortestOpening,Math.min(foe.attackAt,now+1100));
   foe.recoverUntil=now+pattern.recovery*(role?.rooted??0);
   if(role?.repositions)foe.repositionUntil=now+role.repositions;
   if(pattern.missile){
    this.shots.push(launch(foe,strike.facing,{speed:230,range:pattern.range+25,radius:10,pierce:0,payload:{foe,pattern,damage:this.damageOf(foe,pattern),heavy:this.heavy(foe,pattern)}}));
    foe.strike=undefined;this.host.cue({type:'contact',foe,pattern,landed:false});
    return;
   }
   const landed=this.connect(foe,strike);
   if(foe.alive)this.host.cue({type:'contact',foe,pattern,landed});
  }else if(!strike.struck)this.connect(foe,strike);
  if(!foe.alive||strike.struck||now>=strike.until){if(foe.strike===strike){foe.strike=undefined;if(foe.alive&&!strike.struck)this.host.cue({type:'miss',foe});}}
 }
 private connect(foe:Foe<B>,strike:Commitment){
  const {pattern,point,facing}=strike,player=this.host.player();
  if(!targetsInArc(point,facing,[player],pattern.range,pattern.angle,1).length||!this.host.sight(foe,foe.profile.behavior==='ranged'))return false;
  strike.struck=true;
  this.host.hit(foe,{pattern,damage:this.damageOf(foe,pattern),heavy:this.heavy(foe,pattern),from:foe,missile:false});
  return true;
 }
 private damageOf(foe:Foe<B>,pattern:BossPattern){
  return foe.creature.damage*pattern.power*(this.host.strength?.(foe)??1)*(this.clock<foe.ralliedUntil?1+enemyRoles.support.support!.rally.power:1);
 }
 private heavy(foe:Foe<B>,pattern:BossPattern){return pattern.power>=1.15||pattern.power>=1&&foe.temper.immovable;}
 private flyShots(ms:number){
  const {host,epoch}=this;
  for(let index=this.shots.length-1;index>=0;index--){
   const shot=this.shots[index],player=host.player(),{hits,done}=fly(shot,ms,[player],(x,y)=>host.blocked(x,y));
   if(done)this.shots.splice(index,1);
   if(!hits.length)continue;
   const {foe,pattern,damage,heavy}=shot.payload;
   host.hit(foe,{pattern,damage,heavy,from:{x:player.x-shot.dx*30,y:player.y-shot.dy*30},missile:true});
   if(epoch!==this.epoch)return;
  }
 }

 private beginChant(foe:Foe<B>){
  const rules=foe.role?.support,now=this.clock;
  if(!rules||!foe.charges||now<Math.max(foe.chantAt,foe.recoverUntil)||apart(foe,this.host.player())<34)return false;
  const friends=this.foes.filter(other=>other!==foe&&other.group===foe.group&&other.mood==='engaged'&&apart(other,foe)<=rules.range);
  const hurt=friends.filter(other=>other.health<=other.maxHealth*rules.mendBelow).sort((a,b)=>a.health/a.maxHealth-b.health/b.maxHealth)[0];
  if(!hurt&&(!friends.length||friends.every(other=>now<other.ralliedUntil)))return false;
  foe.charges--;foe.chantAt=now+rules.cooldown;
  foe.chant={kind:hurt?'mend':'rally',startedAt:now,endsAt:now+rules.windup,target:hurt?.id};
  this.host.cue({type:'chant',foe,kind:foe.chant.kind,ms:rules.windup});
  return true;
 }
 private finishChant(foe:Foe<B>,chant:Chant){
  const rules=foe.role!.support!,now=this.clock;
  foe.chant=undefined;foe.recoverUntil=now+400;
  const friends=this.foes.filter(other=>other!==foe&&other.group===foe.group&&apart(other,foe)<=rules.range+20);
  if(chant.kind==='mend'){
   const target=friends.find(other=>other.id===chant.target);
   if(target){
    const amount=Math.min(target.maxHealth-target.health,Math.round(target.maxHealth*rules.mend));
    target.health+=amount;this.host.cue({type:'mended',foe,target,amount});
    return;
   }
  }else if(friends.length){
   for(const friend of friends)friend.ralliedUntil=now+rules.rally.duration;
   this.host.cue({type:'rallied',foe,targets:friends});
   return;
  }
  this.host.cue({type:'cancel',foe});
 }

 /** Gives up an attack, chant or guard without a penalty. */
 private drop(foe:Foe<B>){
  if(foe.strike||foe.chant){foe.strike=undefined;foe.chant=undefined;this.host.cue({type:'cancel',foe});}
  foe.guardUntil=0;
 }
 /** Gruk winds up: whoever he faces within reach may cover up. */
 anticipate(facing:Point,range:number){
  const player=this.host.player(),now=this.clock;
  for(const foe of this.foes){
   if(foe.strike||foe.chant||!foe.aware&&foe.group||now<Math.max(foe.openUntil,foe.staggeredUntil,foe.guardReady,foe.recoverUntil))continue;
   if(apart(foe,player)>range||!inFront(player,facing,foe,120)||this.roll()>=foe.temper.guard)continue;
   foe.guardUntil=now+(foe.role?.guardTime??enemyRules.guardTime);foe.guardReady=now+(foe.role?.guardRest??4200);
   foe.guardFacing=foe.facing=unit(player.x-foe.x,player.y-foe.y);
   this.host.cue({type:'guard',foe});
  }
 }
 /** What a raised guard leaves of a blow. A lone creature covers all round; trained members only their front. */
 guardAgainst(foe:Foe<B>,breaks:boolean,from:Point){
  const now=this.clock;
  if(now>=foe.guardUntil||foe.role&&!inFront(foe,foe.guardFacing,from,150))return;
  const guard=strikeEnemyGuard(breaks);
  if(guard.stagger){
   foe.guardUntil=0;foe.staggeredUntil=foe.openUntil=now+guard.stagger;foe.attackAt=Math.max(foe.attackAt,now+guard.stagger);
  }
  return guard;
 }
 stagger(foe:Foe<B>,power:number){
  if(!foe.alive||!(power>0))return false;
  const now=this.clock,{time,interrupts}=staggerEnemy(foe.temper,power);
  if(!time)return false;
  if(interrupts&&(foe.strike&&!foe.strike.until||foe.chant))this.drop(foe);
  if(!foe.strike)foe.attackAt=Math.max(foe.attackAt,now+time);
  if(interrupts){
   foe.staggeredUntil=now+time;foe.openUntil=Math.max(foe.openUntil,now+time);foe.guardUntil=0;
   this.host.cue({type:'staggered',foe});
  }
  return interrupts;
 }
 /** Takes health. Returns true for the one blow that kills. */
 hurt(foe:Foe<B>,damage:number){
  if(!foe.alive||!(damage>0))return false;
  foe.health-=damage;
  if(foe.group&&!foe.provoked){
   foe.provoked=true;
   if(!foe.aware&&!foe.route.leaving){foe.aware=true;foe.thinkAt=this.clock;this.host.cue({type:'alert',foe});}
  }
  if(foe.health>0)return false;
  foe.health=0;
  this.remove(foe);
  return true;
 }
}
