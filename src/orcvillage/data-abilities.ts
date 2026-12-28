import type {WeaponFamily} from './data-combat';
import type {HitShape} from './systems/HitShapes';

/** How a fighting implement handles, whatever its item statistics are. New weapon families only need a row here. */
export type StyleId=WeaponFamily|'mace'|'crossbow'|'tool'|'unarmed';
export interface WeaponStyle {
 identity:string; hands:0|1|2;
 /** Share of a frontal blow a raised guard takes away, and stamina paid per point it absorbs. */
 guard:number; guardStamina:number;
 /** Wear, in durability points, per landed swing and per ordinary blocked blow. */
 swingWear:number; guardWear:number;
 stagger:number; lightTargets:number; heavyTargets:number;
 ranged?:boolean;
}
const style=(identity:string,hands:0|1|2,guard:number,guardStamina:number,swingWear:number,guardWear:number,stagger=1,lightTargets=1,heavyTargets=1,ranged?:boolean):WeaponStyle=>
 ({identity,hands,guard,guardStamina,swingWear,guardWear,stagger,lightTargets,heavyTargets,ranged});
export const shieldStyle=style('Shield',1,.85,.55,0,.5);
export const weaponStyles:Record<StyleId,WeaponStyle>={
 unarmed:style('Emergency combat',0,.10,1.5,0,0,.5),
 tool:style('Inefficient emergency combat',1,.25,1.35,.12,4,.7),
 dagger:style('Speed and critical strikes',1,.40,1.2,.06,1.6,.6),
 sword:style('Balanced combat',1,.40,1,.08,1.4),
 axe:style('Cleaving and armor damage',1,.40,1.1,.08,1.6,1.1,1,2),
 mace:style('Stagger and armor penetration',1,.40,1.05,.08,1.4,1.3),
 spear:style('Extended melee reach',1,.40,1,.08,1.4,.9),
 greatsword:style('Sweeping attacks',2,.55,.95,.10,1.2,1.2,2,3),
 warhammer:style('High-impact heavy attacks',2,.55,.95,.10,1.2,1.5,1,2),
 bow:style('Mobile ranged combat',2,.25,1.4,.05,3,.6,1,1,true),
 // No crossbow exists yet. The row lets one be added as an item without touching the engine.
 crossbow:style('High-impact ranged combat',2,.30,1.3,.05,2.5,1.2,1,1,true),
};
/** Items that handle differently from the family their mastery belongs to. */
export const styleOverrides:Readonly<Record<string,StyleId>>={club:'mace'};

/** Milliseconds on a weapon of ordinary weight. Weapon-paced actions scale with the weapon's own interval. */
export interface AbilityTiming {windup:number;active:number;recovery:number}
export type AbilityUnlock={skill:'Combat';level:number}|{mastery:WeaponFamily;level:number}|
 {taught:'trainer'|'boss'|'manual';id:string};
export type AbilityKind='strike'|'throw'|'guard'|'self';
export interface AbilityDefinition {
 name:string;description:string;icon:string;kind:AbilityKind;
 /** Combat level required. `unlock` adds any further requirement. */
 level:number;unlock?:readonly AbilityUnlock[];
 stamina:number;cooldown:number;coefficient:number;timing:AbilityTiming;
 /** Weapon-paced actions take their speed and stamina cost from the weapon in hand. */
 paced?:boolean;
 /** Share of walking speed kept while the action runs. */
 movement:number;
 /** Repeats while its control is held. */
 repeat?:boolean;
 duration?:number;stagger?:number;targets?:number;arc?:number;shield?:boolean;
 /** Ground a melee blow covers. Without one it is a cone as long and wide as the weapon allows.
  * `share` is the part of the damage that reaches anyone but the enemy aimed at. */
 hit?:{shape:HitShape;range?:number;width?:number;share?:number};
 /** Goes through an enemy guard and opens it. */
 breaksGuard?:boolean;
 projectile?:{speed:number;range:number;radius:number;pierce:number;damage:number;ammo:'stone';
  /** Damage kept by each further target it passes through. */
  pierceShare?:number};
 animation:'attack'|'throw'|'guard'|'none';sound?:'sword-swing';
}
const swing=(windup:number,active:number,recovery:number):AbilityTiming=>({windup,active,recovery});
const instant=swing(0,0,0),icons={
 light:'weapons-tools/long-sword',heavy:'weapons-tools/battle-axe',rock:'resources/stone',shield:'shield',
};
/** Order matters only for lists. Add an ability here and, for a new kind of effect, handle it in the director's host. */
export const combatAbilities = {
 basic:{name:'Light Attack',description:'A quick strike with whatever is in hand. Hold to keep swinging.',icon:icons.light,kind:'strike',
  level:1,stamina:3,cooldown:0,coefficient:1,timing:swing(160,60,330),paced:true,movement:.8,repeat:true,stagger:60,animation:'attack',sound:'sword-swing'},
 heavy:{name:'Heavy Attack',description:'A slow, committed blow. Staggers, breaks guards and hits hardest while an enemy recovers.',icon:icons.heavy,kind:'strike',
  level:1,stamina:12,cooldown:0,coefficient:2.25,timing:swing(620,80,650),paced:true,movement:.35,stagger:420,breaksGuard:true,animation:'attack',sound:'sword-swing'},
 throw:{name:'Throw Rock',description:'Throws one carried stone. Good for opening a fight or catching something that runs.',icon:icons.rock,kind:'throw',
  level:1,stamina:4,cooldown:900,coefficient:1,timing:swing(200,50,330),movement:.7,stagger:90,
  projectile:{speed:270,range:150,radius:13,pierce:0,damage:3,ammo:'stone'},animation:'throw',sound:'sword-swing'},
 block:{name:'Block',description:'Hold to guard the way Gruk faces. Raise it just before a blow lands for a perfect block.',icon:icons.shield,kind:'guard',
  level:1,stamina:0,cooldown:0,coefficient:0,timing:instant,movement:.45,animation:'guard'},
 dodge:{name:'Dodge Roll',description:'A short roll that avoids anything landing during it.',icon:'armor/travel-boots',kind:'self',
  level:5,stamina:8,cooldown:4200,coefficient:0,timing:instant,movement:1,duration:310,animation:'none'},
 stance:{name:'Defensive Stance',description:'Takes 32% less damage for a while.',icon:icons.shield,kind:'self',
  level:8,stamina:5,cooldown:9000,coefficient:0,timing:instant,movement:1,duration:4000,animation:'none'},
 bash:{name:'Shield Bash',description:'A short shove that interrupts most enemies.',icon:icons.shield,kind:'strike',
  level:12,stamina:9,cooldown:6500,coefficient:.65,timing:swing(180,60,360),movement:.6,stagger:480,shield:true,breaksGuard:true,animation:'attack'},
 cleave:{name:'Cleave',description:'A wide swing through up to three enemies.',icon:'weapons-tools/greatsword',kind:'strike',
  level:15,stamina:11,cooldown:5500,coefficient:1.15,timing:swing(300,80,470),paced:true,movement:.5,targets:3,arc:108,hit:{shape:'sweep',share:1},stagger:120,animation:'attack',sound:'sword-swing'},
 cry:{name:'Orcish Battle Cry',description:'Raises attack power by 15%.',icon:'loot/boar-tusk',kind:'self',
  level:20,stamina:7,cooldown:26000,coefficient:0,timing:instant,movement:1,duration:15000,animation:'none'},
 hamstring:{name:'Hamstring',description:'Slows the target.',icon:'weapons-tools/dagger',kind:'strike',
  level:25,stamina:7,cooldown:7400,coefficient:.85,timing:swing(200,60,360),paced:true,movement:.7,duration:4500,stagger:60,animation:'attack',sound:'sword-swing'},
 execute:{name:'Execute',description:'Only against a target at or below 25% health.',icon:'weapons-tools/long-sword',kind:'strike',
  level:30,stamina:10,cooldown:8400,coefficient:1.85,timing:swing(320,70,480),paced:true,movement:.5,stagger:120,animation:'attack',sound:'sword-swing'},
 rage:{name:'Berserker Rage',description:'30% faster, but takes 15% more damage.',icon:'loot/claw',kind:'self',
  level:40,stamina:11,cooldown:26000,coefficient:0,timing:instant,movement:1,duration:9500,animation:'none'},
 wind:{name:'Second Wind',description:'Restores a quarter of maximum stamina.',icon:'resources/feather',kind:'self',
  level:50,stamina:0,cooldown:35000,coefficient:0,timing:instant,movement:1,animation:'none'},
 fury:{name:"Warlord’s Fury",description:'A crushing sweep through up to three enemies.',icon:'weapons-tools/warhammer',kind:'strike',
  level:75,stamina:18,cooldown:21000,coefficient:2.15,timing:swing(450,90,620),paced:true,movement:.4,stagger:400,targets:3,hit:{shape:'sweep',share:1},breaksGuard:true,animation:'attack',sound:'sword-swing'},
} as const satisfies Record<string,AbilityDefinition>;
export type AbilityId=keyof typeof combatAbilities;
export const ability=(id:AbilityId):AbilityDefinition=>combatAbilities[id];
/** Share of the weapon's listed damage one use deals. */
export const damageShare=(entry:AbilityDefinition):number=>entry.kind==='strike'&&!entry.cooldown?entry.coefficient*combatTuning.swingShare:entry.coefficient;
export const abilityIds=Object.keys(combatAbilities) as AbilityId[];
/** What every Gruk fights with, new or migrated. */
export const startingAbilities=['basic','heavy','throw','block'] as const satisfies readonly AbilityId[];

/** Player combat tuning. See docs/blackroot/COMBAT_BALANCE_REFERENCE.md before changing a value. */
export const combatTuning={
 /** An interval of this length swings at the listed ability timing. */
 referenceInterval:1000,minimumPace:.55,maximumPace:1.6,referenceStamina:3,
 /** Weapon damage was balanced for one swing per interval. Attacks without a cooldown now come almost twice as
  * often, so each carries this share of it. Light to heavy stays 1 : 2.25 and existing gear keeps its worth. */
 swingShare:.65,
 /** Part of an ordinary blow that carries through to a second or third enemy. */
 secondaryShare:.7,
 buffer:260,
 /** Gruk keeps his current target while it is within this arc ahead of him. */
 focusArc:140,
 /** Stamina spent fighting mostly comes back; the rest is the lasting effort that food and rest restore. */
 lastingEffort:.25,recoverDelay:700,recoverPerSecond:15,
 guard:{arc:150,perfectWindow:180,perfectRearm:450,perfectTaken:.3,perfectStamina:.35,perfectWear:.25,perfectStagger:650,
  baseStamina:2,maxStamina:45,brokenTaken:.6,breakTime:1200,lockout:900,turnPerSecond:220,vulnerability:.25},
 staggerGrace:600,
} as const;
