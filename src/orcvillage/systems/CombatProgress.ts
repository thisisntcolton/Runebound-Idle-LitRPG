import {ability,combatAbilities,masteryMilestones,startingAbilities,weaponFamilies,type AbilityId,type AbilityUnlock,type FeatId,type WeaponFamily} from '../data-combat';
import {affixById,loadoutLevels,manuals,training} from '../data-armory';
import {combatStatuses,type CombatStatus} from '../data-effects';
import type {Building} from './Economy';
import type {Skill} from './SkillCatalog';
import {bounded} from './CombatResolver';

export type Variant='normal'|'large'|'alpha'|'named'|'legendary';
export type {CombatStatus};
const variants:readonly Variant[]=['normal','large','alpha','named','legendary'];
export const defaultLoadout:readonly AbilityId[]=['heavy','stance','wind'];
export const bestiaryMilestones=[1,10,50,100,200,500] as const;

export interface EncounterVariant {id:string;variant:Variant}
export interface HuntRecord {kills:number;bestVariant:Variant;loot:string[];won:number;claimed:number[]}
/** One modifier on an item, exactly as it was rolled. */
export interface Trait {id:string;value:number}
export interface CombatProgress {
 /** Set once a save has been through the Art of War, so its one-time changes are not repeated. */
 art:1;
 /** Techniques whose conditions were met. They stay known whatever happens to a building or an item later. */
 learned:AbilityId[];
 /** Lessons taken and manuals read. */
 taught:string[];
 feats:Partial<Record<FeatId,number>>;
 /** Fights since the last manual turned up, by manual. */
 searches:Record<string,number>;
 /** Saved loadouts. The one in use always matches `slots`. */
 sets:AbilityId[][];
 set:number;
 /** Modifiers worked into items, by item id. */
 traits:Record<string,Trait[]>;
 /** Broken metal worth forging again. */
 scrap:number;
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
export const freshCombat=():CombatProgress=>({art:1,learned:[],taught:[],feats:{},searches:{},sets:[[...startingAbilities]],set:0,traits:{},scrap:0,slots:[...startingAbilities],wear:{},breath:0,mastery:{},loadout:[...defaultLoadout],cooldowns:{},statuses:{},variants:{},bestiary:{},arrows:0});
const isAbility=(id:unknown):id is AbilityId=>typeof id==='string'&&Object.hasOwn(combatAbilities,id);
/** Four different known abilities, topping up with the starting ones when a save holds fewer. */
const fourSlots=(raw:unknown):AbilityId[]=>[...new Set([...(Array.isArray(raw)?raw.filter(isAbility):[]),...startingAbilities])].slice(0,startingAbilities.length);
const lessons=new Set([...training,...manuals].map(row=>row.id));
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
  state.slots=fourSlots(raw.slots);
 }
 // Clubs trained the warhammer before maces had a mastery of their own. That practice counts for both.
 if(raw&&raw.art!==1&&state.mastery.warhammer&&!state.mastery.mace)state.mastery.mace=state.mastery.warhammer;
 if(Array.isArray(raw?.sets))state.sets=raw.sets.slice(0,loadoutLevels.length).map(fourSlots);
 state.set=Math.min(state.sets.length-1,Math.floor(bounded(raw?.set,2)));
 state.sets[state.set]=[...state.slots];
 if(Array.isArray(raw?.learned))state.learned=[...new Set(raw.learned.filter(isAbility))];
 if(Array.isArray(raw?.taught))state.taught=[...new Set(raw.taught.filter(id=>lessons.has(id)))];
 for(const id of ['blocks','perfectBlocks'] as const){const done=Math.floor(bounded(raw?.feats?.[id],1_000_000));if(done)state.feats[id]=done;}
 for(const {id} of manuals){const tries=Math.floor(bounded(raw?.searches?.[id],1000));if(tries)state.searches[id]=tries;}
 state.scrap=Math.floor(bounded(raw?.scrap,99_999));
 for(const [id,list] of Object.entries(raw?.traits??{}).slice(0,200)){
  if(!/^[a-z0-9.-]{1,80}$/.test(id)||!Array.isArray(list))continue;
  const seen=new Set<string>(),kept=list.filter((trait):trait is Trait=>{
   const rule=affixById.get(trait?.id);
   return !!rule&&!seen.has(rule.id)&&Number.isFinite(trait.value)&&!!seen.add(rule.id);
  }).slice(0,3).map(({id,value})=>{const {min,max}=affixById.get(id)!;return {id,value:Math.min(max,Math.max(min,value))};});
  if(kept.length)state.traits[id]=kept;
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
 for(const id of combatStatuses){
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
 if(!participated)return;
 const beneath=enemy<Math.max(1,player-30);
 // Small game teaches a veteran nothing. A real opponent still teaches a new weapon, at a quarter of the pace.
 if(beneath&&enemy<9)return;
 const xp=Math.round((32+enemy*8)*(beneath?.25:1));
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

/** What the rest of the game knows that a technique may ask for. Anything left out counts as not done. */
export interface UnlockFacts {level:number;mastery?:CombatProgress['mastery'];taught?:readonly string[];learned?:readonly AbilityId[];
 feats?:CombatProgress['feats'];skill?(skill:Skill):number;built?(building:Building):boolean;victories?(creature:string):number;owns?(family:WeaponFamily):boolean}
export interface Requirement {text:string;met:boolean;done?:number;needed?:number}
const buildingNames:Partial<Record<Building,string>>={yard:'Lumber Yard',hall:'Great Hall',barracks:'Barracks',smith:'Smithy'};
const pretty=(id:string)=>id.split('.').pop()!.replaceAll('-',' ').replace(/\b\w/g,letter=>letter.toUpperCase());
const listed=(names:readonly string[])=>names.length<2?names.join():names.slice(0,-1).join(', ')+' or '+names.at(-1);
function requirement(need:AbilityUnlock,facts:UnlockFacts):Requirement{
 const counted=(text:string,done:number,needed:number):Requirement=>({text,met:done>=needed,done:Math.min(done,needed),needed});
 if('skill' in need)return counted(`Requires ${need.skill} ${need.level}.`,need.skill==='Combat'?facts.level:facts.skill?.(need.skill)??0,need.level);
 if('mastery' in need){
  const families:readonly WeaponFamily[]=typeof need.mastery==='string'?[need.mastery]:need.mastery;
  return counted(`Requires ${listed(families)} mastery ${need.level}.`,Math.max(...families.map(family=>masteryLevel(facts.mastery?.[family]))),need.level);
 }
 if('building' in need)return {text:`Requires a ${buildingNames[need.building]??need.building}.`,met:!!facts.built?.(need.building)};
 if('feat' in need)return counted(need.feat==='blocks'?`Block ${need.count} blows.`:`Perfectly block ${need.count} blows.`,facts.feats?.[need.feat]??0,need.count);
 if('victories' in need)return counted(`Defeat ${pretty(need.victories)} ${need.count} times.`,facts.victories?.(need.victories)??0,need.count);
 if('family' in need)return {text:`Own a ${need.family}.`,met:!!facts.owns?.(need.family)};
 if('depths' in need)return {text:`Waits in the Blackroot Depths, layer ${need.depths}. The way down is not open yet.`,met:false};
 const manual=manuals.find(row=>row.id===need.id);
 return {text:need.taught==='trainer'?'Learned from a trainer at the Barracks.':manual?`Learned from the ${manual.name}. ${manual.where}.`:`Learned from a ${need.taught}.`,met:!!facts.taught?.includes(need.id)};
}
/** Everything an ability asks for, met or not, for the ability book. */
export function requirements(id:AbilityId,facts:UnlockFacts):Requirement[]{
 const entry=ability(id),known=!!facts.learned?.includes(id);
 return [...(entry.level>1?[{skill:'Combat' as const,level:entry.level}]:[]),...(entry.unlock??[])].map(need=>{const row=requirement(need,facts);return known?{...row,met:true}:row;});
}
/** The reason an ability cannot be equipped or used yet, if any. */
export const lockReason=(id:AbilityId,facts:UnlockFacts)=>requirements(id,facts).find(row=>!row.met)?.text;
/** What a fight itself can check: the lasting record, without asking the village again. */
export const ownFacts=(state:CombatProgress,level:number):UnlockFacts=>({level,mastery:state.mastery,taught:state.taught,learned:state.learned,feats:state.feats});
/** Records techniques whose conditions are now met and returns the new ones. */
export function learnTechniques(state:CombatProgress,facts:Omit<UnlockFacts,'mastery'|'taught'|'learned'|'feats'>):AbilityId[]{
 const all={...facts,...ownFacts(state,facts.level)};
 const fresh=(Object.keys(combatAbilities) as AbilityId[]).filter(id=>ability(id).unlock&&!state.learned.includes(id)&&!lockReason(id,all));
 state.learned.push(...fresh);
 return fresh;
}
/** Puts an ability in a slot. One already equipped elsewhere trades places, so no slot is ever empty or doubled. */
export function equipAbility(state:CombatProgress,slot:number,id:AbilityId,facts:UnlockFacts){
 if(!(slot in state.slots)||lockReason(id,facts))return false;
 const other=state.slots.indexOf(id);
 if(other>=0)state.slots[other]=state.slots[slot];
 state.slots[slot]=id;
 state.sets[state.set]=[...state.slots];
 return true;
}
export const loadoutsOpen=(level:number)=>loadoutLevels.filter(needed=>level>=needed).length;
/** Changes only which abilities are in the slots: cooldowns, stamina and equipment stay exactly as they are. */
export function switchLoadout(state:CombatProgress,index:number,level:number){
 if(!Number.isInteger(index)||index<0||index>=loadoutsOpen(level)||index===state.set)return false;
 state.sets[state.set]=[...state.slots];
 while(state.sets.length<=index)state.sets.push([...startingAbilities]);
 state.set=index;state.slots=[...state.sets[index]];
 return true;
}
export function countFeat(state:CombatProgress,id:FeatId){state.feats[id]=Math.min(1_000_000,(state.feats[id]??0)+1);}
/** Looks for technique manuals on a fallen enemy. Each is found once, and never later than its certain try. */
export function searchManuals(state:CombatProgress,creature:string,random:()=>number=Math.random){
 return manuals.filter(({id,from,chance,certain})=>{
  if(state.taught.includes(id)||!from.test(creature))return false;
  const tries=(state.searches[id]??0)+1;
  if(tries<certain&&random()>=chance){state.searches[id]=tries;return false;}
  delete state.searches[id];state.taught.push(id);
  return true;
 });
}

export function abilityIssue(state:CombatProgress,id:AbilityId,level:number,shield:boolean,now:number,stamina:number,cost=ability(id).stamina){
 const entry=ability(id);
 const locked=lockReason(id,ownFacts(state,level));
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
