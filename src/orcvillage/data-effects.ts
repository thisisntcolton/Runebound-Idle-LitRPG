/**
 * Every lasting effect a fight can leave, on Gruk or on an enemy. Durations are milliseconds. An effect never starts
 * another one and damage over time cannot be critical, steal life or trigger equipment, so nothing here can feed itself.
 */
export type EffectId='bleed'|'sunder'|'slow';
export interface EnemyEffect {
 name:string;text:string;duration:number;maxStacks:number;
 /** Strength of one stack: a share of weapon damage each second, of armor, or of speed. */
 magnitude:number;
 /** Extra damage taken for each stack, as a share. */
 exposes?:number;
 /** Time between wounds, for effects that hurt. */
 period?:number;
 /** Enemies it does nothing to. */
 immune?:RegExp;
}
/** A new application adds a stack up to the limit, keeps the stronger magnitude and starts the time again. */
export const enemyEffects:Record<EffectId,EnemyEffect>={
 bleed:{name:'Bleeding',text:'Loses health each second.',duration:6000,maxStacks:3,magnitude:.12,period:1000,immune:/skeleton|sentinel|copperback|golem|treant|slime|spirit/},
 sunder:{name:'Armor broken',text:'Loses a fifth of its armor and takes 6% more damage for each stack.',exposes:.06,duration:8000,maxStacks:2,magnitude:.20},
 slow:{name:'Slowed',text:'Moves 36% slower.',duration:4500,maxStacks:1,magnitude:.36},
};

/** On Gruk. One stack each; a second application only lengthens the time. Kept in the save by wall clock, for 15 seconds at most. */
export type CombatStatus='evade'|'guard'|'warCry'|'rage'|'slow'|'venom'|'frenzy'|'bulwark'|'focus'|'unbreakable';
export interface PlayerEffect {name:string;text:string;stats?:Readonly<Partial<Record<'guard'|'power'|'haste'|'vulnerability'|'efficiency',number>>>}
export const playerEffects:Record<CombatStatus,PlayerEffect>={
 guard:{name:'Stance',text:'Takes 32% less damage.',stats:{guard:.32}},
 rage:{name:'Rage',text:'30% faster, takes 15% more damage.',stats:{haste:.30,vulnerability:.15}},
 warCry:{name:'Battle Cry',text:'15% more damage.',stats:{power:.15}},
 frenzy:{name:'Frenzy',text:'15% faster.',stats:{haste:.15}},
 unbreakable:{name:'Unbreakable',text:'Cannot be staggered or have his guard broken. Takes 20% less damage.',stats:{guard:.20}},
 bulwark:{name:'Ironwall',text:'Takes 15% less damage.',stats:{guard:.15}},
 focus:{name:'Focused',text:'Abilities cost 20% less stamina.',stats:{efficiency:.20}},
 slow:{name:'Slowed',text:'Walks 42% slower.'},
 venom:{name:'Poisoned',text:'Loses health until it wears off.'},
 evade:{name:'Dodging',text:'Avoids anything that lands.'},
};
export const combatStatuses=Object.keys(playerEffects) as CombatStatus[];
