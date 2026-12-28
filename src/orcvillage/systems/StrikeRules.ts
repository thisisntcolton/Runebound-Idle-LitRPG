import {ability,combatTuning,type AbilityId} from '../data-combat';
import {enemyEffects} from '../data-effects';
import type {CombatKit} from './CombatLoadout';
import type {CombatStats,StrikeResult} from './CombatResolver';
import {immuneTo,type EffectBoard} from './EffectBoard';

/** The part of a blow that changes with who it lands on. Shared by the game, its tests and the balance simulations. */
export interface Victim {creature:string;stats:CombatStats;
 /** Health left as a share of the whole. */
 health:number;effects:EffectBoard;
 /** Time on the clock the effects run by. */
 now:number}
type Struck={id:AbilityId;kit:CombatKit;coefficient:number;stagger:number;source:'melee'|'arrow'|'rock'|'axe'|'returned'};
export const uniqueRules={bloodrootStamina:6,bloodrootRest:3000,ironwallTime:4000,stonebreakerArmor:6,stonebreakerStagger:.4,windpiercerPenetration:14,fangHealth:.5,fangDamage:.2} as const;

/** Statistics and strength of a blow against this enemy, before it is rolled. */
export function aimBlow(blow:Struck,victim:Victim):{attacker:CombatStats;defender:CombatStats;coefficient:number;stagger:number}{
 const entry=ability(blow.id),{kit}=blow,{effects,now}=victim,thrown=blow.source==='rock'||blow.source==='axe',missile=blow.source!=='melee';
 const attacker={...kit.stats},defender={...victim.stats},own=(id:string)=>!thrown&&kit.uniques.includes(id);
 let {coefficient}=blow,stagger=blow.stagger*(1+(attacker.staggering??0));
 if(missile)attacker.power=(attacker.power??0)+(attacker.ranged??0);
 attacker.penetration=(attacker.penetration??0)+(entry.penetration??0)+(missile&&own('war.windpiercer')?uniqueRules.windpiercerPenetration:0);
 if(entry.versusBleeding&&effects.active('bleed',now))coefficient*=1+entry.versusBleeding;
 if(own('war.hunters-fang')&&victim.health<uniqueRules.fangHealth)coefficient*=1+uniqueRules.fangDamage;
 if(entry.tactic==='heavy'&&own('war.stonebreaker')&&(victim.stats.armor??0)>=uniqueRules.stonebreakerArmor)stagger*=1+uniqueRules.stonebreakerStagger;
 defender.armor=(defender.armor??0)*(1-effects.magnitude('sunder',now));
 coefficient*=1+effects.exposed(now);
 return {attacker,defender,coefficient,stagger};
}
/** Leaves the blow's effects on an enemy it wounded. A missed or guarded blow leaves none. Returns the names of new ones. */
export function markWounds(blow:Struck,result:Pick<StrikeResult,'outcome'|'damage'>,victim:Victim):string[]{
 if(result.outcome!=='hit'||!(result.damage>0))return [];
 const entry=ability(blow.id),{kit}=blow,left:string[]=[];
 const list=[...(entry.effects??[]),...(blow.id==='heavy'&&blow.source==='melee'&&kit.style.heavyEffect?[{id:kit.style.heavyEffect}]:[])] as NonNullable<typeof entry.effects>;
 for(const {id,stacks,duration} of list){
  if(immuneTo(id,victim.creature))continue;
  if(!victim.effects.active(id,victim.now))left.push(enemyEffects[id].name);
  victim.effects.apply(id,victim.now,{stacks,duration,power:id==='bleed'?kit.damage*(1+Math.min(1,kit.stats.power??0))*(1+(kit.stats.bleeding??0)):1});
 }
 return left;
}
/** Whether this wound earns the stamina of Bloodroot. Ask before the blow leaves wounds of its own. */
export const feedsBloodroot=(blow:Struck,victim:Victim)=>ability(blow.id).tactic==='heavy'&&blow.source==='melee'&&blow.kit.uniques.includes('war.bloodroot-cleaver')&&victim.effects.active('bleed',victim.now);
export const swingWeight=(id:AbilityId)=>ability(id).tactic==='heavy'?2:1;
export const secondaryShare=(id:AbilityId)=>ability(id).hit?.share??combatTuning.secondaryShare;
