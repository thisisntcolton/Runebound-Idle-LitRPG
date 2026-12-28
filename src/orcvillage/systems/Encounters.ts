import {difficulties,encounterById,encounterMembers,type DifficultyProfile,type EncounterDefinition,type EncounterMember} from '../data-encounters';
import type {Battlefield,Foe,FoeGroup} from './Battlefield';

/** What the save remembers: who has fallen since the encounter was last whole, and when it may be whole again. */
export interface EncounterRecord {down:string[];until:number}
export type EncounterRecords=Record<string,EncounterRecord>;
const never=Number.MAX_SAFE_INTEGER;

/** Drops anything unknown and never lets a saved wait exceed the encounter's own. */
export function restoreEncounters(raw:unknown,now=Date.now()):EncounterRecords{
 const records:EncounterRecords={};
 if(!raw||typeof raw!=='object')return records;
 for(const [id,value] of Object.entries(raw as Record<string,Partial<EncounterRecord>|undefined>)){
  const definition=encounterById(id);
  if(!definition||!Array.isArray(value?.down)||typeof value.until!=='number'||!Number.isFinite(value.until))continue;
  const slots=new Set(encounterMembers(definition).map(member=>member.slot)),down=[...new Set(value.down.filter(slot=>slots.has(slot)))];
  if(down.length)records[id]={down,until:definition.respawn.kind==='once'?never:Math.min(value.until,now+definition.respawn.ms)};
 }
 return records;
}
/** Members still standing. The whole group returns together once its wait is over. */
export function standing(definition:EncounterDefinition,records:EncounterRecords,now:number,members:readonly EncounterMember[]=definition.members){
 const record=records[definition.id];
 if(record&&now>=record.until){delete records[definition.id];return [...members];}
 return record?members.filter(member=>!record.down.includes(member.slot)):[...members];
}
/** Records a defeat. Returns false if this member already counts as fallen, in which case it is worth nothing. */
export function recordFall(definition:EncounterDefinition,records:EncounterRecords,slot:string,now:number){
 const record=records[definition.id]??={down:[],until:0};
 if(record.down.includes(slot))return false;
 record.down.push(slot);
 record.until=definition.respawn.kind==='once'?never:now+definition.respawn.ms;
 return true;
}

const byStanding:Readonly<Record<string,number>>={Neutral:0,Unfriendly:.6,Hostile:1,Hated:1.2};
/** Share of its detection distance at which a group turns on Gruk unprovoked. A faction at peace with him only watches. */
export const settlingHostility=(definition:EncounterDefinition,standing?:string)=>
 definition.mood==='passive'?0:definition.faction?byStanding[standing??'Neutral']??0:1;

export type EncounterPhase='dormant'|'active'|'complete';
export interface EncounterStatus {id:string;name:string;phase:EncounterPhase;required:number;defeated:number;alive:number;reinforcementsPending:boolean}
export type EncounterChange='activated'|'reinforced'|'reset'|'completed';
export interface EncounterHost<B> {
 now():number;
 /** Puts one member on the ground, or answers nothing if there is no room for it. */
 spawn(definition:EncounterDefinition,member:EncounterMember,group:FoeGroup,id:string):Foe<B>|undefined;
 changed(change:EncounterChange,definition:EncounterDefinition):void;
}
interface Run<B> {
 definition:EncounterDefinition;group:FoeGroup;foes:Map<string,Foe<B>>;phase:EncounterPhase;
 reserves:'waiting'|'coming'|'arrived'|'none';arriveAt:number;leg:number;legAt:number;
}

/** Starts, links, reinforces, resets and finishes groups on a battlefield. Dungeon rooms can use it as it is. */
export class Encounters<B> {
 private readonly runs=new Map<string,Run<B>>();
 private nextLook=0;
 constructor(private readonly field:Battlefield<B>,private readonly records:()=>EncounterRecords,private readonly host:EncounterHost<B>){}

 start(definition:EncounterDefinition,profile:DifficultyProfile=difficulties[definition.difficulty]){
  if(this.runs.has(definition.id))return this.status(definition.id);
  const members=standing(definition,this.records(),this.host.now()),group:FoeGroup={id:definition.id,profile};
  const run:Run<B>={definition,group,foes:new Map(),phase:'dormant',reserves:definition.reinforcements?'waiting':'none',arriveAt:0,leg:0,legAt:0};
  this.runs.set(definition.id,run);
  for(const member of members)this.place(run,member);
  if(!run.foes.size){
   // Reserves that never came belong to a group that is already beaten.
   run.phase='complete';run.reserves='none';
  }
  return this.status(definition.id);
 }
 private place(run:Run<B>,member:EncounterMember){
  const foe=this.host.spawn(run.definition,member,run.group,run.definition.id+'#'+member.slot);
  if(foe)run.foes.set(member.slot,foe);
  return foe;
 }
 forget(id:string){this.runs.delete(id);}
 /** Forgets every run. The battlefield is cleared separately. */
 clear(){this.runs.clear();this.nextLook=0;}
 of(foe:Foe<B>){return foe.group&&this.runs.get(foe.group.id)?.definition;}
 get engaged(){return [...this.runs.values()].some(run=>run.phase==='active');}
 all(){return [...this.runs.keys()].map(id=>this.status(id)!);}
 status(id:string):EncounterStatus|undefined{
  const run=this.runs.get(id);
  if(!run)return;
  const required=encounterMembers(run.definition).length,alive=run.foes.size;
  return {id,name:run.definition.name,phase:run.phase,required,alive,defeated:run.phase==='complete'?required:this.records()[id]?.down.length??0,reinforcementsPending:run.reserves==='waiting'||run.reserves==='coming'};
 }

 /** Call once for a member the battlefield reports as killed. False means it has been paid for already. */
 fallen(foe:Foe<B>){
  const run=foe.group&&this.runs.get(foe.group.id);
  if(!run)return false;
  const slot=[...run.foes].find(([,entry])=>entry===foe)?.[0];
  if(slot===undefined)return false;
  run.foes.delete(slot);
  this.alarm(run,foe);
  const counted=recordFall(run.definition,this.records(),slot,this.host.now());
  this.look();
  return counted;
 }
 /** Tells friends within earshot. Nobody further away hears of it, and nobody outside the group. */
 alert(foe:Foe<B>){const run=foe.group&&this.runs.get(foe.group.id);if(run)this.alarm(run,foe);}
 private alarm(run:Run<B>,from:Foe<B>){
  for(const friend of run.foes.values()){
   if(friend===from||friend.aware||friend.alertAt)continue;
   const distance=Math.hypot(friend.x-from.x,friend.y-from.y);
   if(distance<=run.definition.alarm){friend.alertAt=this.field.clock+120+distance*3;if(from.provoked)friend.provoked=true;}
  }
 }

 tick(){
  if(this.field.clock<this.nextLook)return;
  this.nextLook=this.field.clock+200;
  this.look();
 }
 private look(){
  const {clock}=this.field;
  for(const run of [...this.runs.values()]){
   const {definition,foes}=run,members=[...foes.values()];
   if(run.phase==='complete')continue;
   const roused=members.some(foe=>foe.aware);
   if(run.phase==='dormant'&&(roused||!members.length)){run.phase='active';this.host.changed('activated',definition);}
   if(run.phase==='active'){
    const {reinforcements}=definition;
    if(run.reserves==='waiting'&&reinforcements){
     const fallen=definition.members.length-definition.members.filter(member=>foes.has(member.slot)).length;
     if(reinforcements.when==='alarm'||fallen*2>=definition.members.length){run.reserves='coming';run.arriveAt=clock+reinforcements.delay;}
    }else if(run.reserves==='coming'&&reinforcements&&clock>=run.arriveAt){
     run.reserves='arrived';
     for(const member of standing(definition,this.records(),this.host.now(),reinforcements.members)){
      const foe=this.place(run,member);
      if(foe)foe.aware=true;
     }
     this.host.changed('reinforced',definition);
    }
    if(!foes.size&&(run.reserves==='none'||run.reserves==='arrived')){run.phase='complete';this.host.changed('completed',definition);continue;}
    if(members.length&&!roused&&members.every(foe=>!foe.alertAt&&foe.mood!=='returning'&&!foe.route.leaving))this.reset(run);
   }
   if(run.phase==='dormant'&&definition.patrol)this.march(run,members);
  }
 }
 /** Everyone is home and calm again: survivors recover, the fallen stay down, and nothing is paid out. */
 private reset(run:Run<B>){
  run.phase='dormant';
  if(run.reserves==='coming')run.reserves='waiting';
  for(const foe of run.foes.values()){
   foe.health=foe.maxHealth;foe.charges=foe.fullCharges;foe.provoked=foe.aware=false;foe.alertAt=0;foe.effects.clear();foe.ralliedUntil=0;foe.turn=0;foe.route.settle();
  }
  this.host.changed('reset',run.definition);
 }
 private march(run:Run<B>,members:readonly Foe<B>[]){
  const patrol=run.definition.patrol!,[x,y]=patrol[run.leg%patrol.length],[fromX,fromY]=patrol[0],{clock}=this.field;
  if(!run.legAt)run.legAt=clock+3000;
  if(clock<run.legAt)return;
  for(const foe of members){
   const spot={x:foe.route.home.x+x-fromX,y:foe.route.home.y+y-fromY};
   if(foe.mood==='unaware'||foe.mood==='watching')foe.destination=foe.route.open(spot)?spot:undefined;
  }
  run.leg++;run.legAt=clock+6500;
 }
}
