import {enemyProfile} from '../data-combat-enemies';
import type {Variant} from './CombatProgress';

/** How hard an enemy is to shake, and how it defends itself. */
export interface Temper {
 /** Share of stagger it shrugs off. */
 poise:number;
 /** Chance to raise a guard when Gruk winds up in front of it. */
 guard:number;
 /** Bosses finish what they start: stagger only lengthens their recovery. */
 immovable:boolean;
}
export const enemyRules={
 /** Stagger left after poise that breaks off a windup. */
 interrupt:180,
 guardTime:900,guardTaken:.35,guardOpened:700,
 /** Extra damage from a guard-breaking blow while an enemy recovers. */
 openVulnerability:.25,shortestOpening:450,
} as const;

const poiseOf:Readonly<Record<string,number>>={flee:0,passive:0,ambush:.05,ranged:.1,aggressive:.15,melee:.2,defensive:.25,territorial:.4,armored:.45,boss:.85};
export function enemyTemper(id:string,variant:Variant='normal',boss=false):Temper{
 if(boss)return {poise:poiseOf.boss,guard:0,immovable:true};
 const behavior=enemyProfile(id).behavior,small=/rat|snake|hornet/.test(id);
 const bearing=variant==='normal'?0:variant==='large'?.1:.15;
 return {poise:Math.min(.8,(small?0:poiseOf[behavior]??.2)+bearing),
  guard:behavior==='defensive'?.35:/bandit|skeleton/.test(id)?.2:0,immovable:false};
}
/** Milliseconds an enemy loses to a blow, and whether it also loses the attack it was winding up. */
export function staggerEnemy(temper:Temper,power:number){
 const time=Math.round(Math.max(0,power)*(1-temper.poise));
 return {time,interrupts:!temper.immovable&&time>=enemyRules.interrupt};
}
/** A blow against a raised guard. Anything that breaks guards lands in full and opens it. */
export function strikeEnemyGuard(breaks:boolean){
 return breaks?{taken:1,stagger:enemyRules.guardOpened}:{taken:enemyRules.guardTaken,stagger:0};
}
