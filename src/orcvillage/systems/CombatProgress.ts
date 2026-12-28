import {ability,combatAbilities,masteryMilestones,startingAbilities,weaponFamilies,type AbilityId,type WeaponFamily} from '../data-combat';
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
 /** The four equipped abilities. Saves from before this field start with the four basic ones. */
 slots:AbilityId[];
 /** Share of each item's durability already used, by item id. Missing means undamaged. */
 wear:Record<string,number>;
 /** Stamina spent fighting that will come back by itself. */
 breath:number;
 mastery:Partial<Record<WeaponFamily,number>>;
 /** The three slots used before four-slot combat. Kept so that an older release still finds its own choices. */
 loadout:AbilityId[];
 cooldowns:Partial<Record<AbilityId,number>>;
 statuses:Partial<Record<CombatStatus,number>>;
 variants:Record<number,EncounterVariant>;
 bestiary:Record<string,HuntRecord>;
 arrows:number;
}
export const freshCombat=():CombatProgress=>({slots:[...startingAbilities],wear:{},breath:0,mastery:{},loadout:[...defaultLoadout],cooldowns:{},statuses:{},variants:{},bestiary:{},arrows:0});
const isAbility=(id:unknown):id is AbilityId=>typeof id==='string'&&Object.hasOwn(combatAbilities,id);
const reserved:readonly string[]=['basic','dodge','throw','block'];
const creatureId=(id:unknown):id is string=>typeof id==='string'&&/^wilds\.creature\.[a-z0-9-]{1,64}$/.test(id);
const itemId=(id:unknown):id is string=>typeof id==='string'&&/^(?:war\.|wilds\.item\.)[a-z0-9-]{1,64}$/.test(id);

export function restoreCombat(raw?:Partial<CombatProgress>,now=Date.now()):CombatProgress{
 const state=freshCombat();
 for(const family of Object.keys(weaponFamilies) as WeaponFamily[]){
  const xp=bounded(raw?.mastery?.[family],1_000_000);
  if(xp)state.mastery[family]=Math.floor(xp);
 }
 if(Array.isArray(raw?.slots)){
  // Four different known abilities, topping up with the starting ones when a save holds fewer.
  const known=raw.slots.filter(isAbility);
  state.slots=[...new Set([...known,...startingAbilities])].slice(0,startingAbilities.length);
 }
 for(const [id,used] of Object.entries(raw?.wear??{}).slice(0,200)){
  const share=bounded(used,1);
  if(share&&/^[a-z0-9.-]{1,80}$/.test(id))state.wear[id]=share;
 }
 state.breath=bounded(raw?.breath,100);
 if(Array.isArray(raw?.loadout)){
  const known:AbilityId[]=[...new Set(raw.loadout.filter(id=>isAbility(id)&&!reserved.includes(id)))];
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

export interface UnlockFacts {level:number;mastery?:CombatProgress['mastery'];taught?:readonly string[]}
/** The reason an ability cannot be equipped or used yet, if any. */
export function lockReason(id:AbilityId,facts:UnlockFacts){
 const entry=ability(id);
 if(facts.level<entry.level)return `Requires Combat ${entry.level}.`;
 for(const need of entry.unlock??[]){
  if('skill' in need?facts.level<need.level:'mastery' in need?masteryLevel(facts.mastery?.[need.mastery])<need.level:!facts.taught?.includes(need.id))
   return 'skill' in need?`Requires Combat ${need.level}.`:'mastery' in need?`Requires ${need.mastery} mastery ${need.level}.`:`Learned from a ${need.taught}.`;
 }
}
/** Puts an ability in a slot. One already equipped elsewhere trades places, so no slot is ever empty or doubled. */
export function equipAbility(state:CombatProgress,slot:number,id:AbilityId,facts:UnlockFacts){
 if(!(slot in state.slots)||lockReason(id,facts))return false;
 const other=state.slots.indexOf(id);
 if(other>=0)state.slots[other]=state.slots[slot];
 state.slots[slot]=id;
 return true;
}

export function abilityIssue(state:CombatProgress,id:AbilityId,level:number,shield:boolean,now:number,stamina:number,cost=ability(id).stamina){
 const entry=ability(id);
 const locked=lockReason(id,{level,mastery:state.mastery});
 if(locked)return locked;
 if(entry.shield&&!shield)return 'Equip a shield first.';
 if((state.cooldowns[id]??0)>now)return 'Ability is recovering.';
 if(stamina<cost)return 'Not enough stamina.';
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
