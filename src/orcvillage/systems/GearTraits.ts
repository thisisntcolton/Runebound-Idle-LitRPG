import {affixBands,affixById,affixes,rarityOrder,relicRecipes,temperCosts,type Affix,type GearKind,type RelicRecipe} from '../data-armory';
import {warGearById,type GearRarity} from '../data-combat';
import {frontierGear,frontierItem} from '../data-frontier';
import type {CombatProgress,Trait} from './CombatProgress';
import {affordable,spend,type Stock} from './Economy';
import {gear} from './Progression';
import {equippedWeaponFamily} from './WeaponFamily';

/** Older drops only carry their rarity in their name. */
const named:Readonly<Record<string,GearRarity>>={'wilds.item.ironwood-sword':'Rare','wilds.item.ironwood-helm':'Rare','wilds.item.ironwood-round-shield':'Uncommon','wilds.item.ancient-sword':'Epic'};
/** The rarity an item is made or found with. Material and rarity are separate: a smith can raise a crude club to Epic. */
export const baseRarity=(id:string):GearRarity=>warGearById.get(id)?.rarity??frontierGear.find(item=>frontierItem(item.id)===id)?.rarity as GearRarity|undefined??named[id]??'Common';
export const traitsOf=(state:CombatProgress|undefined,id:string):readonly Trait[]=>state?.traits[id]??[];
/** Every modifier worked in raises an item by one step. */
export const gearRarity=(state:CombatProgress|undefined,id:string):GearRarity=>
 rarityOrder[Math.min(rarityOrder.length-1,rarityOrder.indexOf(baseRarity(id))+traitsOf(state,id).length)];
export function gearKind(id:string):GearKind|undefined{
 const slot=gear.find(item=>item.id===id)?.slot;
 switch(slot){
  case 'weapon':return ['bow','crossbow'].includes(equippedWeaponFamily(id))?'ranged':'weapon';
  case 'offhand':return 'shield';case 'hands':case 'feet':return slot;
  case 'head':case 'chest':case 'legs':case 'waist':return 'armor';
  case 'ring':case 'necklace':case 'trinket':return 'jewel';
 }
}
/** Modifiers that could still be worked into an item at a rarity. */
export function possibleAffixes(state:CombatProgress,id:string,rarity:GearRarity,except=traitsOf(state,id)):Affix[]{
 const kind=gearKind(id),rank=rarityOrder.indexOf(rarity);
 return kind?affixes.filter(affix=>affix.kinds.includes(kind)&&rarityOrder.indexOf(affix.from)<=rank&&!except.some(trait=>trait.id===affix.id)):[];
}
function roll(state:CombatProgress,id:string,rarity:GearRarity,random:()=>number):Trait|undefined{
 const pool=possibleAffixes(state,id,rarity),band=affixBands[rarity],pick=()=>Math.min(.999999,Math.max(0,random()));
 if(!pool.length||!band)return;
 const {id:affix,min,max}=pool[Math.floor(pick()*pool.length)],value=min+(max-min)*(band[0]+(band[1]-band[0])*pick());
 // Whole points for flat values and tenths of a percent for shares, so what is shown is what counts.
 return {id:affix,value:max>1?Math.max(min,Math.round(value)):Math.round(value*1000)/1000};
}

export interface Purse {stock:Stock;gold:number}
export interface SmithOffer {rarity:GearRarity;smithing:number;scrap:number;gold:number;stock:Partial<Stock>;xp:number;issue?:string}
const lacking=(state:CombatProgress,purse:Purse,smithing:number,offer:Omit<SmithOffer,'issue'>)=>
 smithing<offer.smithing?`Requires Smithing ${offer.smithing}.`:state.scrap<offer.scrap||purse.gold<offer.gold||!affordable(purse.stock,offer.stock)?'Not enough materials.':undefined;
/** Raising an item by one step. Epic is as far as a smith can go, so finds above that keep what they were made with. */
export function temperOffer(state:CombatProgress,id:string,smithing:number,purse:Purse):SmithOffer|undefined{
 const rarity=rarityOrder[rarityOrder.indexOf(gearRarity(state,id))+1],cost=temperCosts[rarity];
 if(!cost||!possibleAffixes(state,id,rarity).length)return;
 return {rarity,...cost,issue:lacking(state,purse,smithing,{rarity,...cost})};
}
/** Replacing one modifier with a different one of the item's present rarity. */
export function reworkOffer(state:CombatProgress,id:string,smithing:number,purse:Purse):SmithOffer|undefined{
 const rarity=gearRarity(state,id),full=temperCosts[rarity];
 if(!full||!traitsOf(state,id).length||!possibleAffixes(state,id,rarity).length)return;
 const half=(value:number)=>Math.ceil(value/2),cost={rarity,smithing:full.smithing,scrap:half(full.scrap),gold:half(full.gold),stock:{iron:half(full.stock.iron??0)},xp:0};
 return {...cost,issue:lacking(state,purse,smithing,cost)};
}
const pay=(state:CombatProgress,purse:Purse,offer:SmithOffer)=>{
 if(!spend(purse.stock,offer.stock))return false;
 state.scrap-=offer.scrap;purse.gold-=offer.gold;
 return true;
};
/** Changes the state and purse it is given, or neither. The caller stages copies and keeps them once saved. */
export function temper(state:CombatProgress,id:string,smithing:number,purse:Purse,random:()=>number=Math.random){
 const offer=temperOffer(state,id,smithing,purse);
 if(!offer||offer.issue)return;
 const trait=roll(state,id,offer.rarity,random);
 if(!trait||!pay(state,purse,offer))return;
 state.traits[id]=[...traitsOf(state,id),trait];
 return {trait,offer};
}
export function rework(state:CombatProgress,id:string,index:number,smithing:number,purse:Purse,random:()=>number=Math.random){
 const offer=reworkOffer(state,id,smithing,purse),list=traitsOf(state,id);
 if(!offer||offer.issue||!list[index])return;
 // The old modifier is still on the item while the new one is drawn, so it cannot come straight back.
 const trait=roll(state,id,offer.rarity,random);
 if(!trait||!pay(state,purse,offer))return;
 state.traits[id]=list.map((old,at)=>at===index?trait:old);
 return {trait,offer};
}
export const affixOf=(trait:Trait)=>affixById.get(trait.id)!;

/** Scrap left by an enemy that wore or was made of metal, or was remarkable. */
export function rollScrap(creature:string,boss:boolean,variant:string,random:()=>number=Math.random){
 if(boss)return 3;
 const special=variant==='normal'?0:variant==='large'?1:2;
 return special+(/goblin|bandit|skeleton|golem/.test(creature)&&random()<.12?1:0);
}
/** A second copy of something already owned is worth its metal. */
export const duplicateScrap=(id:string)=>1+rarityOrder.indexOf(baseRarity(id));

export interface RelicState {recipe:RelicRecipe;owned:boolean;proof:{name:string;done:number;needed:number;wins:boolean}[];issue?:string}
export function relicState(recipe:RelicRecipe,state:CombatProgress,owned:readonly string[],smithing:number,purse:Purse):RelicState{
 const proof=recipe.proof.map(({creature,name,count,wins})=>{const record=state.bestiary[creature];return {name,wins:!!wins,needed:count,done:Math.min(count,(wins?record?.won:record?.kills)??0)};});
 const has=owned.includes(recipe.item);
 return {recipe,owned:has,proof,issue:has?'Owned.':proof.some(row=>row.done<row.needed)?'The smith wants proof first.':
  smithing<recipe.smithing?`Requires Smithing ${recipe.smithing}.`:state.scrap<recipe.scrap||purse.gold<recipe.gold||!affordable(purse.stock,recipe.stock)?'Not enough materials.':undefined};
}
/** Makes a relic from staged copies. Returns nothing, and takes nothing, when it cannot. */
export function forgeRelic(id:string,state:CombatProgress,owned:string[],smithing:number,purse:Purse){
 const recipe=relicRecipes.find(row=>row.item===id);
 if(!recipe||relicState(recipe,state,owned,smithing,purse).issue||!spend(purse.stock,recipe.stock))return false;
 state.scrap-=recipe.scrap;purse.gold-=recipe.gold;owned.push(id);
 return true;
}
