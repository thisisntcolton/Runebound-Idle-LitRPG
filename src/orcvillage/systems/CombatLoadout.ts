import {ability,combatTuning,gatheringAxeCombat,warGear,warGearById,weaponFamilies,type AbilityId,type GearSource,type WeaponFamily} from '../data-combat';
import {armor,level,weapon,type Progression} from './Progression';
import {freshCombat,masteryBonus,type Variant} from './CombatProgress';
import {uniqueEffects} from '../data-armory';
import {statIds,statRules} from '../data-stats';
import {AXE,broken} from './Durability';
import {contributions,type Contribution} from './CombatStats';
import {strikingImplement} from './Guard';
import {equippedWeaponFamily} from './WeaponFamily';
import {bounded,combatBalance,swingInterval,type CombatStats,type DamageType} from './CombatResolver';

export {equippedWeaponFamily};

/** Fists have no item to read statistics from. */
export const unarmedCombat={damage:2,interval:900,stamina:2,range:48,arc:90} as const;

/** `damageBonus` may name its sources, such as a skill and a meal, for the character sheet. */
export function combatLoadout(progress:Progression,axeLevel:number,now:number,damageBonus:number|readonly Contribution[]=0,resistance=0){
 const implement=strikingImplement(progress),{styleId}=implement;
 // A broken weapon lends neither its damage nor its bonuses.
 const id=implement.item===AXE?undefined:implement.item;
 const item=id?warGearById.get(id):undefined;
 const family=equippedWeaponFamily(id);
 const definition=weaponFamilies[family];
 const axe=gatheringAxeCombat;
 const current=styleId==='unarmed'?unarmedCombat:id?weapon(progress):{...axe,damage:Math.min(axe.maxDamage,axe.damage+Math.floor((bounded(axeLevel,70,1,1)-1)/axe.levelsPerDamage))};
 const state=progress.combat;
 const sources:Contribution[]=[...(typeof damageBonus==='number'?damageBonus?[{stat:'power' as const,value:damageBonus,source:'Skill and food'}]:[]:damageBonus.filter(row=>row.value)),
  {stat:'armor',value:armor(progress),source:'Worn armor'},...contributions(progress,family,implement.style,!!id,now)];
 const stats:CombatStats={level:level(progress.xp.Combat??0),
  resistance:{physical:bounded(resistance,.65),fire:bounded(resistance,.65),venom:bounded(resistance,.65),arcane:bounded(resistance,.65)}};
 for(const stat of statIds){const {cap}=statRules[stat],sum=sources.reduce((total,row)=>row.stat===stat?total+row.value:total,0);stats[stat]=Math.min(cap,sum);}
 stats.criticalMultiplier=combatBalance.critMultiplier+stats.criticalDamage!;
 const worn=Object.values(progress.equipped).filter(equipped=>!broken(state,equipped));
 for(const equipped of worn){
  const extra=warGearById.get(equipped)?.stats?.resistance;
  for(const type of Object.keys(extra??{}) as DamageType[])stats.resistance![type]=(stats.resistance![type]??0)+(extra?.[type]??0);
 }
 const reach=styleId==='unarmed'?unarmedCombat:definition;
 return {family,style:implement.style,implement,stats,range:reach.range,arc:reach.arc,type:item?.element??'physical' as const,
  damage:current.damage,baseInterval:current.interval,interval:swingInterval(current.interval,stats.haste),stamina:current.stamina,
  /** Why each statistic is what it is, and which items change how abilities work. */
  sources,uniques:worn.filter(equipped=>Object.hasOwn(uniqueEffects,equipped))};
}
export type CombatKit=ReturnType<typeof combatLoadout>;

/** Timing and stamina of an ability with the weapon in hand. Light Attack on a weapon of ordinary weight takes 550 ms. */
export function abilityUse(progress:Progression,kit:CombatKit,id:AbilityId){
 const entry=ability(id),rules=combatTuning;
 const pace=entry.paced?bounded(kit.interval/rules.referenceInterval,rules.maximumPace,1,rules.minimumPace*.5):1;
 const practised=progress.combat&&weaponFamilies[kit.family].mastery===id?1-masteryBonus(progress.combat,kit.family)*.02:1;
 return {
  timing:{windup:Math.round(entry.timing.windup*pace),active:Math.round(entry.timing.active*pace),recovery:Math.round(entry.timing.recovery*pace*practised),...(entry.timing.strikes?{strikes:entry.timing.strikes}:{})},
  stamina:entry.stamina*(entry.paced?kit.stamina/rules.referenceStamina:1)*(1-(kit.stats.efficiency??0)-(entry.tactic==='heavy'?kit.stats.heavyEase??0:0)),
 };
}

export function combatProgress(progress:Progression){return progress.combat??=freshCombat();}

export function weaponAbilityRecovery(progress:Progression,family:WeaponFamily,id:AbilityId){
 const cooldown=ability(id).cooldown;
 if(weaponFamilies[family].mastery!==id||!progress.combat)return cooldown;
 return Math.round(cooldown*(1-masteryBonus(progress.combat,family)*.02));
}

export function rollWarGear(source:GearSource,tier:number,variant:Variant,random:()=>number=Math.random){
 const pools=warGear.filter(item=>item.source===source&&(source!=='wild'||item.level<=Math.max(14,tier*12)));
 const chance=source==='wild'?.055:source==='rare'?(variant==='legendary'?.74:variant==='named'?.32:.12):.29;
 if(!pools.length||random()>=chance)return undefined;
 return pools[Math.min(pools.length-1,Math.floor(bounded(random(),1)*pools.length))];
}
