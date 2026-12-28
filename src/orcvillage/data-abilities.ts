import type {WeaponFamily} from './data-combat';
import type {HitShape} from './systems/HitShapes';
import type {EffectId} from './data-effects';
import type {Skill} from './systems/SkillCatalog';
import type {Building} from './systems/Economy';
import type {CombatStats} from './systems/CombatResolver';

/** How a fighting implement handles, whatever its item statistics are. New weapon families only need a row here. */
export type StyleId=WeaponFamily|'tool'|'unarmed';
export interface WeaponStyle {
 identity:string; hands:0|1|2;
 /** Share of a frontal blow a raised guard takes away, and stamina paid per point it absorbs. */
 guard:number; guardStamina:number;
 /** Wear, in durability points, per landed swing and per ordinary blocked blow. */
 swingWear:number; guardWear:number;
 stagger:number; lightTargets:number; heavyTargets:number;
 ranged?:boolean;
 /** Statistics the weapon type itself lends, whatever the item. */
 innate?:CombatStats;
 /** Left behind by a Heavy Attack. */
 heavyEffect?:EffectId;
}
const style=(identity:string,hands:0|1|2,guard:number,guardStamina:number,swingWear:number,guardWear:number,stagger=1,lightTargets=1,heavyTargets=1,extra:Pick<WeaponStyle,'ranged'|'innate'|'heavyEffect'>={}):WeaponStyle=>
 ({identity,hands,guard,guardStamina,swingWear,guardWear,stagger,lightTargets,heavyTargets,...extra});
export const shieldStyle=style('Shield',1,.85,.55,0,.5);
export const weaponStyles:Record<StyleId,WeaponStyle>={
 unarmed:style('Emergency combat',0,.10,1.5,0,0,.5),
 tool:style('Inefficient emergency combat',1,.25,1.35,.12,4,.7),
 dagger:style('Speed and critical strikes',1,.40,1.2,.06,1.6,.6,1,1,{innate:{criticalDamage:.10}}),
 sword:style('Balanced damage and speed',1,.40,1,.08,1.4,1,1,1,{innate:{stability:.10}}),
 axe:style('Bleeding and armor damage',1,.40,1.1,.08,1.6,1.1,1,2,{innate:{bleeding:.15},heavyEffect:'bleed'}),
 mace:style('Steady stagger and armor penetration',1,.40,1.05,.08,1.4,1.3,1,1,{innate:{staggering:.10}}),
 spear:style('Extended melee reach',1,.40,1,.08,1.4,.9),
 greatsword:style('Sweeping attacks',2,.55,.95,.10,1.2,1.2,2,3),
 warhammer:style('High-impact heavy attacks',2,.55,.95,.10,1.2,1.5,1,2,{heavyEffect:'sunder'}),
 bow:style('Mobile ranged combat',2,.25,1.4,.05,3,.6,1,1,{ranged:true}),
 crossbow:style('High-impact ranged combat',2,.30,1.3,.05,2.5,1.2,1,1,{ranged:true}),
};
/** Items that handle differently from the family their mastery belongs to. */
export const styleOverrides:Readonly<Record<string,StyleId>>={};

/** Milliseconds on a weapon of ordinary weight. Weapon-paced actions scale with the weapon's own interval. */
export interface AbilityTiming {windup:number;active:number;recovery:number;
 /** Separate blows spread evenly over the active time. */
 strikes?:number}
/** "depths" stands for layers of a dungeon that does not exist yet, so nothing can meet it. */
export type AbilityUnlock={skill:Skill;level:number}|{mastery:WeaponFamily|readonly WeaponFamily[];level:number}|
 {taught:'trainer'|'boss'|'manual';id:string}|{building:Building}|{feat:FeatId;count:number}|
 {victories:string;count:number}|{family:WeaponFamily}|{depths:number};
/** Things done in a fight that are counted towards a technique. */
export type FeatId='blocks'|'perfectBlocks';
/** How an ability is grouped in the ability book. */
export type Tactic='light'|'heavy'|'ranged'|'defensive'|'battlecraft';
export type AbilityKind='strike'|'throw'|'guard'|'self';
export interface AbilityDefinition {
 name:string;description:string;icon:string;kind:AbilityKind;tactic:Tactic;
 /** Weapon types it can be performed with. Without a list any will do, bare hands included. */
 weapons?:readonly StyleId[];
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
 hit?:{shape:HitShape;range?:number;
  /** Added to the weapon's own reach. */
  extra?:number;width?:number;share?:number};
 /** The same blow with a bow or crossbow in hand. */
 arrow?:{speed?:number;pierce?:number;pierceShare?:number;arrows?:number;
  /** Bursts where it lands, reaching everyone within radius for share of the damage. */
  blast?:{radius:number;share:number}};
 /** Left on every enemy it wounds. */
 effects?:readonly {id:EffectId;stacks?:number;duration?:number}[];
 /** Armor ignored on top of the weapon's own penetration. */
 penetration?:number;
 /** Extra damage, as a share, against an enemy that is bleeding. */
 versusBleeding?:number;
 /** Given to Gruk by the first blow that lands. */
 grants?:{id:'frenzy';duration:number};
 /** Only shortly after a blocked blow. */
 answers?:boolean;
 /** How a held guard differs from Block. */
 guard?:{share?:number;stamina?:number;perfectWindow?:number;
  /** Sends a missile back when perfectly timed. */
  returns?:boolean};
 /** Goes through an enemy guard and opens it. */
 breaksGuard?:boolean;
 projectile?:{speed:number;range:number;radius:number;pierce:number;damage:number;ammo:'stone'|'wood';
  /** Combat levels for one more point of damage. */
  growth:number;
  /** Damage kept by each further target it passes through. */
  pierceShare?:number};
 animation:'attack'|'throw'|'guard'|'none';sound?:'sword-swing';
}
const swing=(windup:number,active:number,recovery:number):AbilityTiming=>({windup,active,recovery});
const instant=swing(0,0,0),icons={
 light:'weapons-tools/long-sword',heavy:'weapons-tools/battle-axe',rock:'resources/stone',shield:'shield',
};
const blades=['dagger','sword','axe','greatsword'] as const,sharp=['dagger','sword','axe','spear','greatsword'] as const;
/** Order is the order of the ability book. Add an ability here and, for a new kind of effect, handle it in StrikeRules or the director's host. */
export const combatAbilities = {
 basic:{name:'Light Attack',description:'A quick strike with whatever is in hand. Hold to keep swinging.',icon:icons.light,kind:'strike',tactic:'light',
  level:1,stamina:3,cooldown:0,coefficient:1,timing:swing(160,60,330),paced:true,movement:.8,repeat:true,stagger:60,animation:'attack',sound:'sword-swing'},
 doubleSlash:{name:'Double Slash',description:'Two quick cuts in one motion.',icon:'weapons-tools/short-sword',kind:'strike',tactic:'light',weapons:blades,
  level:5,stamina:6,cooldown:2600,coefficient:.7,timing:{windup:170,active:240,recovery:300,strikes:2},paced:true,movement:.7,stagger:50,animation:'attack',sound:'sword-swing'},
 rend:{name:'Rend',description:'A dragging cut that leaves two bleeding wounds.',icon:'loot/claw',kind:'strike',tactic:'light',weapons:sharp,
  level:10,unlock:[{taught:'trainer',id:'rend'}],stamina:7,cooldown:5200,coefficient:.7,timing:swing(200,60,360),paced:true,movement:.7,stagger:60,effects:[{id:'bleed',stacks:2}],animation:'attack',sound:'sword-swing'},
 pierce:{name:'Piercing Strike',description:'A straight thrust through two enemies in line that ignores much of their armor.',icon:'weapons-tools/spear',kind:'strike',tactic:'light',weapons:['dagger','sword','spear','bow','crossbow'],
  level:15,unlock:[{mastery:['spear','dagger','sword','bow','crossbow'],level:10}],stamina:7,cooldown:4400,coefficient:1.2,timing:swing(230,60,380),paced:true,movement:.6,stagger:80,targets:2,penetration:20,
  hit:{shape:'line',extra:18,width:22,share:.8},arrow:{pierce:1,pierceShare:.8},animation:'attack',sound:'sword-swing'},
 bloodCleave:{name:'Blood Cleave',description:'A wide cut through up to three enemies. Hits 40% harder on anyone already bleeding.',icon:'weapons-tools/battle-axe',kind:'strike',tactic:'light',weapons:['sword','axe','greatsword'],
  level:25,unlock:[{taught:'manual',id:'blood-cleave'}],stamina:10,cooldown:6500,coefficient:1.25,timing:swing(280,80,440),paced:true,movement:.55,targets:3,arc:115,hit:{shape:'sweep',share:1},stagger:90,versusBleeding:.4,animation:'attack',sound:'sword-swing'},
 frenzy:{name:'Frenzy',description:'Three wild blows. Landing them quickens Gruk for six seconds.',icon:'loot/vampire-fang',kind:'strike',tactic:'light',weapons:['dagger','sword','axe','unarmed'],
  level:35,unlock:[{mastery:['dagger','sword','axe'],level:20}],stamina:12,cooldown:11000,coefficient:.55,timing:{windup:160,active:420,recovery:340,strikes:3},paced:true,movement:.6,stagger:40,grants:{id:'frenzy',duration:6000},animation:'attack',sound:'sword-swing'},
 heavy:{name:'Heavy Attack',description:'A slow, committed blow. Staggers, breaks guards and hits hardest while an enemy recovers.',icon:icons.heavy,kind:'strike',tactic:'heavy',
  level:1,stamina:12,cooldown:0,coefficient:2.25,timing:swing(620,80,650),paced:true,movement:.35,stagger:420,breaksGuard:true,animation:'attack',sound:'sword-swing'},
 crushing:{name:'Crushing Blow',description:'Breaks armor: the target loses a fifth of it and takes 6% more damage for each blow, up to two.',icon:'weapons-tools/mace',kind:'strike',tactic:'heavy',weapons:['axe','mace','greatsword','warhammer'],
  level:15,unlock:[{taught:'trainer',id:'crushing'}],stamina:13,cooldown:7000,coefficient:1.9,timing:swing(480,80,560),paced:true,movement:.4,stagger:460,breaksGuard:true,effects:[{id:'sunder'}],animation:'attack',sound:'sword-swing'},
 slam:{name:'Ground Slam',description:'Strikes the earth and staggers everyone close around Gruk.',icon:'weapons-tools/hammer',kind:'strike',tactic:'heavy',weapons:['mace','warhammer'],
  level:20,unlock:[{mastery:['mace','warhammer'],level:10}],stamina:14,cooldown:9000,coefficient:1.35,timing:swing(520,80,600),paced:true,movement:.35,stagger:480,breaksGuard:true,targets:5,hit:{shape:'circle',range:60,share:1},animation:'attack',sound:'sword-swing'},
 execute:{name:'Execution',description:'Only against a target at or below 25% health.',icon:'weapons-tools/long-sword',kind:'strike',tactic:'heavy',
  level:30,stamina:10,cooldown:8400,coefficient:1.85,timing:swing(320,70,480),paced:true,movement:.5,stagger:120,animation:'attack',sound:'sword-swing'},
 whirlwind:{name:'Whirlwind',description:'Turns twice with the weapon out, striking everyone in reach on each turn.',icon:'weapons-tools/scythe',kind:'strike',tactic:'heavy',weapons:['sword','axe','greatsword'],
  level:40,unlock:[{mastery:['sword','axe','greatsword'],level:25}],stamina:18,cooldown:12000,coefficient:.85,timing:{windup:380,active:520,recovery:520,strikes:2},paced:true,movement:.6,targets:6,hit:{shape:'circle',share:1},stagger:110,animation:'attack',sound:'sword-swing'},
 earthshatter:{name:'Earthshatter',description:'Splits the ground ahead: a long line that slows and staggers up to four enemies.',icon:'weapons-tools/warhammer',kind:'strike',tactic:'heavy',weapons:['mace','greatsword','warhammer'],
  level:45,unlock:[{taught:'boss',id:'earthshatter'}],stamina:20,cooldown:15000,coefficient:2,timing:swing(640,90,700),paced:true,movement:.3,targets:4,hit:{shape:'line',range:120,width:38,share:.85},stagger:400,breaksGuard:true,effects:[{id:'slow',duration:3000}],animation:'attack',sound:'sword-swing'},
 throw:{name:'Throw Rock',description:'Throws one carried stone. Good for opening a fight or catching something that runs.',icon:icons.rock,kind:'throw',tactic:'ranged',
  level:1,stamina:4,cooldown:900,coefficient:1,timing:swing(200,50,330),movement:.7,stagger:90,
  projectile:{speed:270,range:150,radius:13,pierce:0,damage:3,growth:15,ammo:'stone'},animation:'throw',sound:'sword-swing'},
 throwingAxe:{name:'Throwing Axe',description:'Hurls a rough hatchet cut from one carried wood. It leaves a bleeding wound.',icon:'weapons-tools/hatchet',kind:'throw',tactic:'ranged',
  level:10,unlock:[{skill:'Smithing',level:10}],stamina:7,cooldown:4500,coefficient:1,timing:swing(280,50,360),movement:.6,stagger:160,effects:[{id:'bleed'}],
  projectile:{speed:250,range:135,radius:14,pierce:0,damage:8,growth:5,ammo:'wood'},animation:'throw',sound:'sword-swing'},
 shortbow:{name:'Shortbow Shot',description:'A snapped shot that barely slows Gruk down.',icon:'weapons-tools/bow',kind:'strike',tactic:'ranged',weapons:['bow'],
  level:5,unlock:[{building:'yard'}],stamina:5,cooldown:2400,coefficient:1.15,timing:swing(130,40,220),paced:true,movement:.95,stagger:70,arrow:{speed:430},animation:'attack',sound:'sword-swing'},
 crossbowShot:{name:'Crossbow Shot',description:'A braced shot with the full weight of the bow behind it. Staggers.',icon:'weapons-tools/crossbow',kind:'strike',tactic:'ranged',weapons:['crossbow'],
  level:10,unlock:[{family:'crossbow'}],stamina:9,cooldown:4000,coefficient:1.8,timing:swing(360,50,300),paced:true,movement:.4,stagger:340,breaksGuard:true,arrow:{speed:480},animation:'attack',sound:'sword-swing'},
 piercingBolt:{name:'Piercing Bolt',description:'Passes through up to three enemies in line and most of their armor.',icon:'resources/flint',kind:'strike',tactic:'ranged',weapons:['bow','crossbow'],
  level:30,unlock:[{mastery:['bow','crossbow'],level:15}],stamina:10,cooldown:7000,coefficient:1.5,timing:swing(320,50,340),paced:true,movement:.5,stagger:120,penetration:18,arrow:{speed:480,pierce:2,pierceShare:.8},animation:'attack',sound:'sword-swing'},
 explosiveBolt:{name:'Explosive Bolt',description:'Bursts where it lands and catches everyone nearby. Uses three bolts.',icon:'resources/saltpeter',kind:'strike',tactic:'ranged',weapons:['crossbow'],
  level:45,unlock:[{taught:'manual',id:'explosive-bolt'}],stamina:15,cooldown:14000,coefficient:1.9,timing:swing(420,60,420),paced:true,movement:.35,stagger:300,arrow:{speed:380,arrows:3,blast:{radius:46,share:.7}},animation:'attack',sound:'sword-swing'},
 block:{name:'Block',description:'Hold to guard the way Gruk faces. Raise it just before a blow lands for a perfect block.',icon:icons.shield,kind:'guard',tactic:'defensive',
  level:1,stamina:0,cooldown:0,coefficient:0,timing:instant,movement:.45,animation:'guard'},
 bash:{name:'Shield Bash',description:'A short shove that interrupts most enemies.',icon:icons.shield,kind:'strike',tactic:'defensive',
  level:12,stamina:9,cooldown:6500,coefficient:.65,timing:swing(180,60,360),movement:.6,stagger:480,shield:true,breaksGuard:true,animation:'attack'},
 ironGuard:{name:'Iron Guard',description:'Hold to stand rooted behind the guard. Stops more and costs a third less stamina, but Gruk barely moves and cannot time a perfect block.',icon:'armor/plate-armor',kind:'guard',tactic:'defensive',
  level:20,unlock:[{taught:'trainer',id:'iron-guard'}],stamina:0,cooldown:0,coefficient:0,timing:instant,movement:.12,guard:{share:.25,stamina:.67,perfectWindow:0},animation:'guard'},
 retaliation:{name:'Retaliation',description:'A hard answer, possible only within two and a half seconds of a blocked blow.',icon:'loot/boar-tusk',kind:'strike',tactic:'defensive',
  level:20,unlock:[{feat:'blocks',count:60}],stamina:8,cooldown:5000,coefficient:2,timing:swing(150,60,380),paced:true,movement:.6,stagger:320,breaksGuard:true,answers:true,animation:'attack',sound:'sword-swing'},
 deflection:{name:'Deflection',description:'Hold to guard. A perfect block is far easier, eases the next few seconds of effort and turns arrows back. Held longer it stops little.',icon:'armor/bracers',kind:'guard',tactic:'defensive',
  level:30,unlock:[{feat:'perfectBlocks',count:40}],stamina:0,cooldown:0,coefficient:0,timing:instant,movement:.6,guard:{share:-.4,stamina:1.2,perfectWindow:320,returns:true},animation:'guard'},
 unbreakable:{name:'Unbreakable',description:'For six seconds nothing staggers Gruk or breaks his guard, and he takes 20% less damage.',icon:'loot/boss-heart',kind:'self',tactic:'defensive',
  level:50,unlock:[{victories:'wilds.creature.forgotten-sentinel',count:3},{building:'hall'}],stamina:12,cooldown:40000,coefficient:0,timing:instant,movement:1,duration:6000,animation:'none'},
 dodge:{name:'Dodge Roll',description:'A short roll that avoids anything landing during it.',icon:'armor/travel-boots',kind:'self',tactic:'battlecraft',
  level:5,stamina:8,cooldown:4200,coefficient:0,timing:instant,movement:1,duration:310,animation:'none'},
 stance:{name:'Defensive Stance',description:'Takes 32% less damage for a while.',icon:icons.shield,kind:'self',tactic:'battlecraft',
  level:8,stamina:5,cooldown:9000,coefficient:0,timing:instant,movement:1,duration:4000,animation:'none'},
 cleave:{name:'Cleave',description:'A wide swing through up to three enemies.',icon:'weapons-tools/greatsword',kind:'strike',tactic:'battlecraft',
  level:15,stamina:11,cooldown:5500,coefficient:1.15,timing:swing(300,80,470),paced:true,movement:.5,targets:3,arc:108,hit:{shape:'sweep',share:1},stagger:120,animation:'attack',sound:'sword-swing'},
 cry:{name:'Orcish Battle Cry',description:'Raises attack power by 15%.',icon:'loot/boar-tusk',kind:'self',tactic:'battlecraft',
  level:20,stamina:7,cooldown:26000,coefficient:0,timing:instant,movement:1,duration:15000,animation:'none'},
 hamstring:{name:'Hamstring',description:'Slows the target.',icon:'weapons-tools/dagger',kind:'strike',tactic:'battlecraft',
  level:25,stamina:7,cooldown:7400,coefficient:.85,timing:swing(200,60,360),paced:true,movement:.7,effects:[{id:'slow',duration:4500}],stagger:60,animation:'attack',sound:'sword-swing'},
 rage:{name:'Berserker Rage',description:'30% faster, but takes 15% more damage.',icon:'loot/claw',kind:'self',tactic:'battlecraft',
  level:40,stamina:11,cooldown:26000,coefficient:0,timing:instant,movement:1,duration:9500,animation:'none'},
 wind:{name:'Second Wind',description:'Restores a quarter of maximum stamina.',icon:'resources/feather',kind:'self',tactic:'battlecraft',
  level:50,stamina:0,cooldown:35000,coefficient:0,timing:instant,movement:1,animation:'none'},
 fury:{name:"Warlord’s Fury",description:'A crushing sweep through up to three enemies.',icon:'weapons-tools/warhammer',kind:'strike',tactic:'battlecraft',
  level:75,stamina:18,cooldown:21000,coefficient:2.15,timing:swing(450,90,620),paced:true,movement:.4,stagger:400,targets:3,hit:{shape:'sweep',share:1},breaksGuard:true,animation:'attack',sound:'sword-swing'},
} as const satisfies Record<string,AbilityDefinition>;
export type AbilityId=keyof typeof combatAbilities;
export const ability=(id:AbilityId):AbilityDefinition=>combatAbilities[id];
/** Share of the weapon's listed damage one use deals. */
export const damageShare=(entry:AbilityDefinition):number=>entry.kind==='strike'&&!entry.cooldown?entry.coefficient*combatTuning.swingShare:entry.coefficient;
export const abilityIds=Object.keys(combatAbilities) as AbilityId[];
/** The 24 techniques of the Art of War. Battlecraft holds the older abilities, which stay as they were. */
export const catalogueIds=abilityIds.filter(id=>ability(id).tactic!=='battlecraft');
export const tacticNames:Record<Tactic,string>={light:'Light combat',heavy:'Heavy combat',ranged:'Ranged combat',defensive:'Defensive combat',battlecraft:'Battlecraft'};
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
 /** How long after a blocked blow Retaliation may follow. */
 answerWindow:2500,
} as const;
