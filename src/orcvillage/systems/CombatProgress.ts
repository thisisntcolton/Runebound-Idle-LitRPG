import {ability,combatAbilities,masteryMilestones,weaponFamilies,type AbilityId,type WeaponFamily} from '../data-combat';
import {bounded} from './CombatResolver';

export type Variant='normal'|'large'|'alpha'|'named'|'legendary';
export type CombatStatus='evade'|'guard'|'warCry'|'rage'|'slow'|'venom';
const variants:readonly Variant[]=['normal','large','alpha','named','legendary'];
const statuses:readonly CombatStatus[]=['evade','guard','warCry','rage','slow','venom'];
export const defaultLoadout:readonly AbilityId[]=['heavy','stance','wind'];
export const bestiaryMilestones=[1,10,50,100,200,500] as const;

export interface EncounterVariant {id:string;variant:Variant}
export interface HuntRecord {kills:number;bestVariant:Variant;loot:string[];won:number;claimed:number[]}
export interface CombatProgress {
 mastery:Partial<Record<WeaponFamily,number>>;
 loadout:AbilityId[];
 cooldowns:Partial<Record<AbilityId,number>>;
 statuses:Partial<Record<CombatStatus,number>>;
 variants:Record<number,EncounterVariant>;
 bestiary:Record<string,HuntRecord>;
 arrows:number;
}
export const freshCombat=():CombatProgress=>({mastery:{},loadout:[...defaultLoadout],cooldowns:{},statuses:{},variants:{},bestiary:{},arrows:0});
const isAbility=(id:unknown):id is AbilityId=>typeof id==='string'&&Object.hasOwn(combatAbilities,id);
const creatureId=(id:unknown):id is string=>typeof id==='string'&&/^wilds\.creature\.[a-z0-9-]{1,64}$/.test(id);
const itemId=(id:unknown):id is string=>typeof id==='string'&&/^(?:war\.|wilds\.item\.|faction\.trophy\.)[a-z0-9-]{1,64}$/.test(id);

export function restoreCombat(raw?:Partial<CombatProgress>,now=Date.now()):CombatProgress{
 const state=freshCombat();
 for(const family of Object.keys(weaponFamilies) as WeaponFamily[]){
  const xp=bounded(raw?.mastery?.[family],1_000_000);
  if(xp)state.mastery[family]=Math.floor(xp);
 }
 if(Array.isArray(raw?.loadout)){
  const known:AbilityId[]=[...new Set(raw.loadout.filter(id=>isAbility(id)&&id!=='basic'&&id!=='dodge'))];
  for(const id of defaultLoadout)if(!known.includes(id))known.push(id);
  state.loadout=known.slice(0,3);
 }
 for(const id of Object.keys(combatAbilities) as AbilityId[]){
  const until=bounded(raw?.cooldowns?.[id],now+ability(id).cooldown);
  if(until>now)state.cooldowns[id]=until;
 }
 for(const id of statuses){
  const until=bounded(raw?.statuses?.[id],now+15000);
  if(until>now)state.statuses[id]=until;
 }
 for(const [key,record] of Object.entries(raw?.variants??{})){
  const region=Number(key);
  if(Number.isInteger(region)&&region>=0&&region<=10&&creatureId(record?.id)&&variants.includes(record.variant))state.variants[region]=record;
 }
 for(const [id,entry] of Object.entries(raw?.bestiary??{}).slice(0,160)){
  if(!creatureId(id)||!entry)continue;
  state.bestiary[id]={kills:Math.floor(bounded(entry.kills,1_000_000)),bestVariant:variants.includes(entry.bestVariant)?entry.bestVariant:'normal',
   loot:Array.isArray(entry.loot)?[...new Set(entry.loot.filter(itemId))].slice(0,64):[],won:Math.floor(bounded(entry.won,1_000_000)),
   claimed:Array.isArray(entry.claimed)?[...new Set(entry.claimed.filter(n=>bestiaryMilestones.includes(n as typeof bestiaryMilestones[number])))]:[]};
 }
 state.arrows=Math.floor(bounded(raw?.arrows,9999));
 return state;
}

export function masteryLevel(xp:number|undefined){return Math.min(99,Math.floor(1+98*Math.sqrt(bounded(xp,1_000_000)/1_000_000)));}
export function masteryCredit(state:CombatProgress,family:WeaponFamily,player:number,enemy:number,participated:boolean){
 if(!participated||enemy<Math.max(1,player-30))return;
 const xp=32+enemy*8;
 state.mastery[family]=Math.min(1_000_000,(state.mastery[family]??0)+xp);
}
export function masteryBonus(state:CombatProgress,family:WeaponFamily){
 const level=masteryLevel(state.mastery[family]);
 return masteryMilestones.filter(milestone=>level>=milestone).length;
}
export function setCombatStatus(state:CombatProgress,status:CombatStatus,now:number,duration:number){
 state.statuses[status]=Math.max(state.statuses[status]??0,now+bounded(duration,15000));
}
export function hasStatus(state:CombatProgress,status:CombatStatus,now:number){return (state.statuses[status]??0)>now;}

export function abilityIssue(state:CombatProgress,id:AbilityId,level:number,shield:boolean,now:number,stamina:number){
 const entry=ability(id);
 if(level<entry.level)return `Requires Combat ${entry.level}.`;
 if(entry.shield&&!shield)return 'Equip a shield first.';
 if((state.cooldowns[id]??0)>now)return 'Ability is recovering.';
 if(stamina<entry.stamina)return 'Not enough stamina.';
 return undefined;
}

export function encounterRecord(state:CombatProgress,id:string,variant:Variant){
 const record=state.bestiary[id]??={kills:0,bestVariant:variant,loot:[],won:0,claimed:[]};
 if(variants.indexOf(variant)>variants.indexOf(record.bestVariant))record.bestVariant=variant;
 return record;
}

export function recordCombatKill(state:CombatProgress,id:string,variant:Variant,loot:readonly string[],boss=false){
 const record=encounterRecord(state,id,variant);
 record.kills=Math.min(1_000_000,record.kills+1);
 if(boss)record.won=Math.min(1_000_000,record.won+1);
 record.loot=[...new Set([...record.loot,...loot.filter(itemId)])].slice(0,64);
 return record;
}

export function claimHuntingMilestone(state:CombatProgress,id:string,kills:number){
 const record=state.bestiary[id];
 if(!record||record.kills<kills||record.claimed.includes(kills)||!bestiaryMilestones.some(n=>n===kills))return 0;
 record.claimed.push(kills);
 return Math.max(1,Math.floor(kills/4));
}
