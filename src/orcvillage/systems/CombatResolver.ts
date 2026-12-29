export const combatBalance = {
 hit: .90, minHit: .20, maxHit: .98, crit: .05, maxCrit: .60, critMultiplier: 2,
 armorScale: 50, maxArmor: .75, maxResistance: .75, maxHaste: .80, minimumSwing: 280,
 variation: .10, maxLifeSteal: .20, maxTenacity: .70,
} as const;

export type DamageType = 'physical'|'fire'|'venom'|'arcane';
export interface CombatStats {
 level?:number; power?:number; accuracy?:number; evasion?:number; critical?:number;
 criticalMultiplier?:number; haste?:number; armor?:number; penetration?:number;
 resistance?:Partial<Record<DamageType,number>>; block?:number; blockStrength?:number;
 lifeSteal?:number; tenacity?:number; guard?:number; vulnerability?:number;
 /** Used by the director and the character's body, not by a single strike. See data-stats.ts for each one's meaning. */
 criticalDamage?:number; staggering?:number; bleeding?:number; ranged?:number; guardStrength?:number; stability?:number;
 maxHealth?:number; maxStamina?:number; recovery?:number; efficiency?:number; heavyEase?:number; durability?:number; movement?:number;
}

export interface Strike {
 damage:number; type?:DamageType; coefficient?:number; stagger?:number; evading?:boolean;
}

export interface StrikeResult {
 outcome:'hit'|'miss'|'dodge'|'block'; damage:number; critical:boolean; resisted:number; healing:number; stagger:number;
}

export const bounded=(value:number|undefined,max:number,fallback=0,min=0)=>
 typeof value==='number'&&Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback;

export function hitChance(attacker:CombatStats,defender:CombatStats){
 const skill=bounded(attacker.level,99,1,1)-bounded(defender.level,99,1,1);
 const contest=skill*.003+bounded(attacker.accuracy,40)/100-bounded(defender.evasion,40)/100;
 return bounded(combatBalance.hit+contest/(1+Math.abs(contest)),combatBalance.maxHit,combatBalance.hit,combatBalance.minHit);
}

export function criticalChance(stats:CombatStats){
 return bounded(combatBalance.crit+bounded(stats.critical,.55),combatBalance.maxCrit);
}

export function criticalMultiplier(stats:CombatStats){return bounded(stats.criticalMultiplier,3,combatBalance.critMultiplier,1);}

export function armorMitigation(armor:number|undefined,penetration=0){
 const effective=Math.max(0,bounded(armor,1000)-bounded(penetration,100));
 return Math.min(combatBalance.maxArmor,effective/(combatBalance.armorScale+effective));
}

export function swingInterval(interval:number,haste:number|undefined){
 return Math.max(combatBalance.minimumSwing,Math.round(bounded(interval,6000,1000,1)/(1+bounded(haste,combatBalance.maxHaste))));
}

export function averageStrike(attacker:CombatStats,defender:CombatStats,damage:number,type:DamageType='physical'){
 const onHit=(criticalRoll:number)=>{
  const rolls=[0,criticalRoll,.5];
  return resolveStrike(attacker,{...defender,block:0},{damage,type},()=>rolls.shift()??.5).damage;
 };
 const crit=criticalChance(attacker);
 const block=bounded(defender.block,.65)*bounded(defender.blockStrength,.80,.5);
 return hitChance(attacker,defender)*(onHit(1)*(1-crit)+onHit(0)*crit)*(1-block);
}

export function resolveStrike(attacker:CombatStats,defender:CombatStats,strike:Strike,random:()=>number=Math.random):StrikeResult{
 const roll=()=>bounded(random(),1,.5);
 const avoided=(outcome:'miss'|'dodge'):StrikeResult=>({outcome,damage:0,critical:false,resisted:0,healing:0,stagger:0});
 if(strike.evading)return avoided('dodge');
 if(roll()>=hitChance(attacker,defender))return avoided('miss');
 const critical=roll()<criticalChance(attacker);
 const type=strike.type??'physical';
 const raw=bounded(strike.damage,100000)*bounded(strike.coefficient,4,1)*(1+bounded(attacker.power,1))
  *(critical?criticalMultiplier(attacker):1)*(1+combatBalance.variation*(roll()*2-1));
 const mitigated=type==='physical'?armorMitigation(defender.armor,attacker.penetration):0;
 const resistance=bounded(defender.resistance?.[type],combatBalance.maxResistance);
 const protectedDamage=raw*(1-mitigated)*(1-resistance)*(1-bounded(defender.guard,.50))*(1+bounded(defender.vulnerability,.25));
 const block=bounded(defender.block,.65);
 const blocked=block>0&&roll()<block;
 const damage=raw===0?0:Math.max(1,Math.round(protectedDamage*(1-(blocked?bounded(defender.blockStrength,.80,.5):0))));
 return {outcome:blocked?'block':'hit',damage,critical,resisted:Math.max(0,Math.round(raw)-damage),
  healing:Math.floor(damage*bounded(attacker.lifeSteal,combatBalance.maxLifeSteal)),
  stagger:blocked?0:Math.round(bounded(strike.stagger,800)*(1-bounded(defender.tenacity,combatBalance.maxTenacity)))};
}

export interface Point {x:number;y:number}
export function targetsInArc<T extends Point>(origin:Point,facing:Point,targets:readonly T[],range:number,arc:number,limit:number):T[]{
 const length=Math.hypot(facing.x,facing.y);
 const threshold=Math.cos(bounded(arc,360,90)*Math.PI/360);
 return targets.map(target=>{
  const dx=target.x-origin.x,dy=target.y-origin.y;
  return {target,distance:Math.hypot(dx,dy),dot:dx*facing.x+dy*facing.y};
 }).filter(({distance,dot})=>distance<=bounded(range,200)&&(!distance||!length||dot>=threshold*length*distance))
  .sort((a,b)=>a.distance-b.distance).slice(0,Math.floor(bounded(limit,32))).map(({target})=>target);
}
