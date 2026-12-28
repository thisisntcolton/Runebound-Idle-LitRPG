import {ability,damageShare,shieldStyle,warGearById,type AbilityId,type GearRarity} from '../data-combat';
import {relicRecipes,uniqueEffects} from '../data-armory';
import {frontierGear,frontierItem} from '../data-frontier';
import {statIds,statRules,statText,type StatId} from '../data-stats';
import {weaponIssue} from './CombatDirector';
import {abilityUse,type CombatKit} from './CombatLoadout';
import {combatBalance,criticalChance,criticalMultiplier,hitChance} from './CombatResolver';
import {plainName} from './CombatStats';
import {condition,maxDurability} from './Durability';
import {affixOf,baseRarity,gearRarity,traitsOf} from './GearTraits';
import {usableShield} from './Guard';
import {equip,gear,twoHanded,type Progression} from './Progression';

/** Numbers behind an item card or the character sheet. Everything is read from the same kit that fights. */
export const lightTime=(progress:Progression,kit:CombatKit)=>{const {timing}=abilityUse(progress,kit,'basic');return timing.windup+timing.active+timing.recovery;};
/** Average damage of one use against an unarmored equal, critical hits and misses included. */
export function averageDamage(kit:CombatKit,id:AbilityId){
 const {stats}=kit,entry=ability(id),strikes=entry.timing.strikes??1,power=(stats.power??0)+(kit.style.ranged?stats.ranged??0:0);
 if(entry.projectile)return (entry.projectile.damage+Math.floor((stats.level??1)/entry.projectile.growth))*(1+Math.min(1,(stats.power??0)+(stats.ranged??0)));
 return kit.damage*damageShare(entry)*strikes*(1+Math.min(1,power))*hitChance(stats,{level:stats.level})*(1+criticalChance(stats)*(criticalMultiplier(stats)-1));
}
export interface SheetLine {label:string;value:number;text:string;
 /** Lower numbers are better. */
 low?:boolean}
export function sheetLines(progress:Progression,kit:CombatKit):SheetLine[]{
 const time=lightTime(progress,kit)/1000,one=(value:number)=>String(Math.round(value*10)/10),shield=usableShield(progress),guard=shield?shieldStyle:kit.style;
 return [
  {label:'Damage per second',value:averageDamage(kit,'basic')/time,text:one(averageDamage(kit,'basic')/time)},
  {label:'Heavy Attack',value:averageDamage(kit,'heavy'),text:one(averageDamage(kit,'heavy'))},
  {label:'Light attack time',value:time,text:time.toFixed(2)+' s',low:true},
  {label:'Reach',value:kit.range,text:String(kit.range)},
  {label:'Light attack stamina',value:abilityUse(progress,kit,'basic').stamina,text:one(abilityUse(progress,kit,'basic').stamina),low:true},
  {label:'Guard stops',value:guard.guard,text:Math.round(guard.guard*100)+'%'},
  ...statIds.map((id):SheetLine=>{const value=(kit.stats[id]??0)+(id==='critical'?combatBalance.crit:0);return {label:statRules[id].name,value,text:statText(id,value,false),low:statRules[id].bad};}),
 ];
}
export interface Change {label:string;before:string;after:string;better:boolean}
/** What would be different with this item on. It names gains and losses and leaves the verdict to the player. */
export function compareGear(progress:Progression,id:string,sheet:(progress:Progression)=>CombatKit):Change[]{
 const slot=gear.find(item=>item.id===id)?.slot;
 if(!slot||progress.equipped[slot]===id)return [];
 const next={...progress,equipped:{...progress.equipped}};
 equip(next,id);
 const before=sheetLines(progress,sheet(progress)),after=sheetLines(next,sheet(next));
 return before.flatMap((line,index)=>{const other=after[index];return line.text===other.text?[]:[{label:line.label,before:line.text,after:other.text,better:other.value>line.value!==!!line.low}];});
}

const familyNames:Readonly<Record<string,string>>={tool:'Gathering tool',unarmed:'Bare hands'};
const title=(name:string)=>familyNames[name]??name[0].toUpperCase()+name.slice(1);
export interface GearFacts {name:string;rarity:GearRarity;made:GearRarity;tags:string[];lines:string[];
 /** Innate statistics and worked-in modifiers. */
 modifiers:{text:string;worked:boolean}[];unique?:{name:string;text:string};condition:number;
 /** Equipped abilities this weapon cannot perform, and special ones it can. */
 clashes:string[];suits:string[]}
export function gearFacts(progress:Progression,id:string,sheet:(progress:Progression)=>CombatKit):GearFacts|undefined{
 const item=gear.find(entry=>entry.id===id);
 if(!item)return;
 const state=progress.combat,made=baseRarity(id),rarity=gearRarity(state,id),war=warGearById.get(id),frontier=frontierGear.find(entry=>frontierItem(entry.id)===id);
 const wear=condition(state,id),points=maxDurability(id,state),lines:string[]=[],tags:string[]=[],clashes:string[]=[],suits:string[]=[];
 if(item.slot==='weapon'){
  const alone={...progress,equipped:{...progress.equipped},combat:state&&{...state,wear:{}}};
  alone.equipped.weapon=id;if(twoHanded(id))delete alone.equipped.offhand;
  const kit=sheet(alone),{style}=kit;
  tags.push(title(kit.implement.styleId!),style.hands===2?'Two-handed':'One-handed');
  lines.push(style.identity,`Damage ${kit.damage} · every ${(lightTime(alone,kit)/1000).toFixed(2)} s · reach ${kit.range}`,`Guard stops ${Math.round(style.guard*100)}% · ${kit.stamina} stamina a swing`);
  for(const ready of state?.slots??[])if(weaponIssue(ready,kit))clashes.push(ability(ready).name);
  for(const learned of state?.learned??[])if(ability(learned).weapons&&!weaponIssue(learned,kit))suits.push(ability(learned).name);
 }else{
  tags.push(title(item.slot==='offhand'?'shield':item.slot));
  lines.push(`Armor ${item.armor}`);
  if(item.slot==='offhand')lines.push(`Guard stops ${Math.round(shieldStyle.guard*100)}% from the front`);
 }
 lines.push(`Durability ${Math.ceil(wear*points)}/${points}${wear<=0?' · broken':''}`);
 if(war){
  const relic=relicRecipes.find(row=>row.item===id);
  lines.push(relic?`Forged with Smithing ${relic.smithing}`:war.source==='craft'?`Made with ${war.skill} ${war.level}`:'Found, not made');
 }else if(frontier?.use)lines.push(frontier.use);
 const stats=war?.stats??{};
 const modifiers=[
  ...Object.entries(stats).filter(([stat,value])=>Object.hasOwn(statRules,stat)&&typeof value==='number').map(([stat,value])=>({text:`${statText(stat as StatId,value as number)} ${statRules[stat as StatId].name.toLowerCase()}`,worked:false})),
  ...Object.entries(stats.resistance??{}).map(([type,value])=>({text:`+${Math.round(value*100)}% ${type} resistance`,worked:false})),
  ...(stats.block?[{text:`Lighter to hold: ${Math.round(Math.min(.4,stats.block)*100)}% less guard stamina`,worked:false}]:[]),
  ...traitsOf(state,id).map(trait=>{const affix=affixOf(trait);return {text:`${affix.name}: ${statText(affix.stat,trait.value)} ${statRules[affix.stat].name.toLowerCase()}`,worked:true};}),
 ];
 return {name:plainName(id),rarity,made,tags,lines,modifiers,unique:uniqueEffects[id],condition:wear,clashes,suits};
}
/** The same facts in one sentence, for tooltips and lists. */
export const gearSummary=(facts:GearFacts)=>[...facts.tags,...facts.lines,...facts.modifiers.map(row=>row.text),facts.unique&&facts.unique.name+': '+facts.unique.text].filter(Boolean).join(' • ');
