import {ability,gatheringAxeCombat,legacyFamilies,warGear,warGearById,weaponFamilies,type AbilityId,type GearSource,type WeaponFamily} from '../data-combat';
import {armor,level,weapon,type Progression} from './Progression';
import {freshCombat,hasStatus,masteryBonus,type Variant} from './CombatProgress';
import {bounded,swingInterval,type CombatStats,type DamageType} from './CombatResolver';

export function equippedWeaponFamily(id:string|undefined):WeaponFamily{
 return id?(warGearById.get(id)?.family??legacyFamilies[id]??'axe'):'axe';
}

export function combatLoadout(progress:Progression,axeLevel:number,now:number,damageBonus=0,resistance=0,blocking=false){
 const id=progress.equipped.weapon;
 const item=warGearById.get(id);
 const family=equippedWeaponFamily(id);
 const definition=weaponFamilies[family];
 const axe=gatheringAxeCombat;
 const current=id?weapon(progress):{...axe,damage:Math.min(axe.maxDamage,axe.damage+Math.floor((bounded(axeLevel,70,1,1)-1)/axe.levelsPerDamage))};
 const state=progress.combat;
 const bonus=state?masteryBonus(state,family):0;
 const active=(status:Parameters<typeof hasStatus>[1])=>!!state&&hasStatus(state,status,now);
 const stats:CombatStats={level:level(progress.xp.Combat??0),armor:armor(progress),power:bounded(damageBonus,1),
  critical:id?definition.critical:0,accuracy:bonus*.8,haste:bonus*.012,guard:active('guard')?.32:0,
  block:progress.equipped.offhand?.length ? .20 : 0,
  resistance:{physical:bounded(resistance,.65),fire:bounded(resistance,.65),venom:bounded(resistance,.65),arcane:bounded(resistance,.65)}};
 for(const equipped of Object.values(progress.equipped)){
  const modifier=warGearById.get(equipped)?.stats;
  if(!modifier)continue;
  for(const key of ['armor','power','accuracy','evasion','critical','haste','penetration','lifeSteal','tenacity'] as const){
   if(modifier[key]!==undefined)stats[key]=(stats[key]??0)+modifier[key]!;
  }
  if(modifier.block!==undefined)stats.block=modifier.block;
  if(modifier.blockStrength!==undefined)stats.blockStrength=modifier.blockStrength;
  for(const type of Object.keys(modifier.resistance??{}) as DamageType[]){
   stats.resistance![type]=(stats.resistance![type]??0)+(modifier.resistance?.[type]??0);
  }
 }
 if(blocking&&progress.equipped.offhand){stats.block=(stats.block??0)+.30;stats.guard=Math.max(stats.guard??0,.12);}
 if(active('warCry'))stats.power=(stats.power??0)+.15;
 if(active('rage')){stats.haste=(stats.haste??0)+.30;stats.vulnerability=.15;}
 return {family,stats,range:definition.range,arc:definition.arc,type:item?.element??'physical' as const,
  damage:current.damage,baseInterval:current.interval,interval:swingInterval(current.interval,stats.haste),stamina:current.stamina};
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
