import {combatPassives,familySpecialty} from '../data-armory';
import {masteryMilestones,warGearById,weaponFamilies,type WeaponFamily,type WeaponStyle} from '../data-combat';
import {combatStatuses,playerEffects} from '../data-effects';
import {statRules,type StatId} from '../data-stats';
import {hasStatus,masteryBonus} from './CombatProgress';
import {broken} from './Durability';
import {affixOf,traitsOf} from './GearTraits';
import {gear,level,type Progression} from './Progression';

/** One reason a statistic is what it is. Everything Gruk fights with is a sum of these, so the sheet cannot disagree with the fight. */
export interface Contribution {stat:StatId;value:number;source:string}
const names=new Map<string,string>();
export function plainName(id:string){
 if(!names.size)for(const item of gear)names.set(item.id,item.name.replace(/ \[\w+\]$/,''));
 return names.get(id)??'Equipment';
}
/** Gains that last whatever Gruk is doing: equipment and the passives of his Combat skill. */
export function lastingContributions(progress:Progression):Contribution[]{
 const state=progress.combat,rank=level(progress.xp.Combat??0),list:Contribution[]=[];
 for(const {level:needed,name,stat,value} of combatPassives)if(rank>=needed)list.push({stat,value,source:`${name} (Combat ${needed})`});
 for(const id of new Set(Object.values(progress.equipped))){
  if(broken(state,id))continue;
  const source=plainName(id);
  for(const [stat,value] of Object.entries(warGearById.get(id)?.stats??{}))if(Object.hasOwn(statRules,stat)&&typeof value==='number')list.push({stat:stat as StatId,value,source});
  for(const trait of traitsOf(state,id)){const affix=affixOf(trait);list.push({stat:affix.stat,value:trait.value,source:`${source}, ${affix.name}`});}
 }
 return list;
}
/** Everything, including the weapon in hand and what is active now. */
export function contributions(progress:Progression,family:WeaponFamily,style:WeaponStyle,dedicated:boolean,now:number):Contribution[]{
 const state=progress.combat,list=lastingContributions(progress),steps=state?masteryBonus(state,family):0;
 for(const [stat,value] of Object.entries(style.innate??{}))list.push({stat:stat as StatId,value:value as number,source:'Weapon type'});
 if(dedicated&&weaponFamilies[family].critical)list.push({stat:'critical',value:weaponFamilies[family].critical,source:'Weapon type'});
 if(steps){
  const source=`${family[0].toUpperCase()+family.slice(1)} mastery ${masteryMilestones[steps-1]}`,special=familySpecialty[family];
  list.push({stat:'accuracy',value:steps*.8,source},{stat:'haste',value:steps*.012,source});
  // The specialty belongs to the weapon type, so the gathering axe does not borrow it.
  if(dedicated)list.push({stat:special.stat,value:steps*special.value,source});
 }
 if(state)for(const id of combatStatuses)if(hasStatus(state,id,now))
  for(const [stat,value] of Object.entries(playerEffects[id].stats??{}))list.push({stat:stat as StatId,value,source:playerEffects[id].name});
 return list;
}
export const totalOf=(list:readonly Contribution[],stat:StatId)=>Math.min(statRules[stat].cap,list.reduce((sum,row)=>row.stat===stat?sum+row.value:sum,0));
/** Health and stamina above the usual hundred. */
export function bodyBonus(progress:Progression){const list=lastingContributions(progress);return {health:totalOf(list,'maxHealth'),stamina:totalOf(list,'maxStamina')};}
