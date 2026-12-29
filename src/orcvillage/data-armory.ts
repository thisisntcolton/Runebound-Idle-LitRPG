import type {AbilityId} from './data-abilities';
import type {GearRarity,WeaponFamily} from './data-combat';
import type {StatId} from './data-stats';
import type {Stock} from './systems/Economy';

export const rarityOrder:readonly GearRarity[]=['Common','Uncommon','Rare','Epic','Legendary','Mythical'];

/** What each step of family mastery (levels 10, 20, 30, 50, 75 and 99) adds, besides a little accuracy and speed. */
export const familySpecialty:Record<WeaponFamily,{stat:StatId;value:number}>={
 dagger:{stat:'criticalDamage',value:.03},sword:{stat:'stability',value:.03},axe:{stat:'bleeding',value:.05},mace:{stat:'heavyEase',value:.02},
 warhammer:{stat:'staggering',value:.04},spear:{stat:'critical',value:.01},greatsword:{stat:'power',value:.01},bow:{stat:'ranged',value:.015},crossbow:{stat:'staggering',value:.03},
};
/** Passive gains of the Combat skill itself. */
export const combatPassives:readonly {level:number;name:string;stat:StatId;value:number}[]=[
 {level:10,name:'Weapon drill',stat:'durability',value:.05},
 {level:30,name:'Broad lungs',stat:'maxStamina',value:10},
 {level:60,name:'Steady breath',stat:'recovery',value:.15},
 {level:75,name:'Unmoved',stat:'tenacity',value:.10},
 {level:90,name:'Killing edge',stat:'criticalDamage',value:.10},
 {level:99,name:'Grandmaster of war',stat:'power',value:.05},
];
export const loadoutLevels=[1,20,45] as const;

/**
 * Modifiers a smith can work into an item. `min` to `max` is the full range; an Uncommon result falls in the lower part
 * and an Epic one in the upper part. An item never carries the same modifier twice, and equal modifiers on different
 * items add up to the limit in data-stats.ts.
 */
export type GearKind='weapon'|'ranged'|'shield'|'armor'|'hands'|'feet'|'jewel';
export interface Affix {id:string;name:string;stat:StatId;min:number;max:number;kinds:readonly GearKind[];from:GearRarity}
const affix=(id:string,name:string,stat:StatId,min:number,max:number,kinds:readonly GearKind[],from:GearRarity='Uncommon'):Affix=>({id,name,stat,min,max,kinds,from});
export const affixes:readonly Affix[]=[
 affix('keen','Keen','critical',.01,.04,['weapon','ranged','hands','jewel']),
 affix('brutal','Brutal','power',.02,.08,['weapon','ranged','jewel']),
 affix('ruthless','Ruthless','criticalDamage',.08,.25,['weapon','ranged','jewel'],'Rare'),
 affix('swift','Swift','haste',.02,.07,['weapon','hands'],'Rare'),
 affix('biting','Biting','penetration',2,7,['weapon','ranged']),
 affix('jarring','Jarring','staggering',.06,.20,['weapon']),
 affix('barbed','Barbed','bleeding',.10,.35,['weapon','hands']),
 affix('farflung','Far-flung','ranged',.03,.10,['ranged','hands']),
 affix('balanced','Balanced','heavyEase',.05,.14,['weapon'],'Rare'),
 affix('lasting','Lasting','durability',.08,.22,['weapon','ranged','shield','armor','hands','feet']),
 affix('warding','Warding','guardStrength',.05,.16,['shield']),
 affix('braced','Braced','stability',.05,.15,['shield','armor']),
 affix('hale','Hale','maxHealth',3,10,['armor','jewel']),
 affix('enduring','Enduring','maxStamina',3,8,['armor','feet','jewel']),
 affix('steadfast','Steadfast','tenacity',.03,.10,['armor','shield','feet']),
 affix('plated','Plated','armor',1,4,['armor','shield','hands','feet']),
 affix('easy-breathing','Easy-breathing','recovery',.06,.18,['armor','jewel'],'Rare'),
 affix('thrifty','Thrifty','efficiency',.02,.06,['hands','jewel'],'Rare'),
 affix('fleet','Fleet','movement',.01,.04,['feet']),
];
export const affixById=new Map(affixes.map(entry=>[entry.id,entry]));
/** Part of an affix's range that a result of each rarity can fall in. */
export const affixBands:Partial<Record<GearRarity,readonly [number,number]>>={Uncommon:[0,.5],Rare:[.25,.75],Epic:[.5,1]};
/** Cost of raising an item to a rarity at the smithy. Reworking one modifier costs half the scrap, iron and gold again. */
export const temperCosts:Partial<Record<GearRarity,{smithing:number;scrap:number;gold:number;stock:Partial<Stock>;xp:number}>>={
 Uncommon:{smithing:10,scrap:3,gold:5,stock:{wood:20,iron:15},xp:40},
 Rare:{smithing:25,scrap:8,gold:15,stock:{wood:60,iron:40},xp:120},
 Epic:{smithing:45,scrap:20,gold:40,stock:{wood:150,iron:100},xp:400},
};

/** Equipment that changes how abilities work. The rules are in StrikeRules and the director. */
export const uniqueEffects:Readonly<Record<string,{name:string;text:string}>>={
 'war.bloodroot-cleaver':{name:'Bloodroot',text:'Heavy techniques that wound a bleeding enemy give back 6 stamina, at most once every 3 seconds.'},
 'war.ironwall-bulwark':{name:'Ironwall',text:'A perfect block leaves Gruk taking 15% less damage for 4 seconds.'},
 'war.stonebreaker':{name:'Stonebreaker',text:'Heavy techniques stagger enemies with 6 or more armor 40% longer.'},
 'war.windpiercer':{name:'Windpiercer',text:'Its bolts ignore a further 14 armor and pass through one more enemy.'},
 'war.hunters-fang':{name:'Hunter’s Fang',text:'Deals 20% more damage to enemies below half health.'},
};
/** Proof a smith asks for before making one of them. Counts come from the Bestiary. */
export interface RelicRecipe {item:string;smithing:number;proof:readonly {creature:string;name:string;count:number;wins?:boolean}[];scrap:number;gold:number;stock:Partial<Stock>}
export const relicRecipes:readonly RelicRecipe[]=[
 {item:'war.hunters-fang',smithing:18,proof:[{creature:'wilds.creature.forest-wolf',name:'Forest Wolves',count:40}],scrap:8,gold:20,stock:{wood:60,iron:50}},
 {item:'war.stonebreaker',smithing:24,proof:[{creature:'wilds.creature.restless-skeleton',name:'Restless Skeletons',count:40},{creature:'wilds.creature.copperback',name:'Copperback Guardian',count:1,wins:true}],scrap:12,gold:30,stock:{wood:120,iron:140}},
 {item:'war.windpiercer',smithing:34,proof:[{creature:'wilds.creature.goblin-archer',name:'Goblin Archers',count:50}],scrap:20,gold:60,stock:{wood:300,iron:180}},
 {item:'war.ironwall-bulwark',smithing:36,proof:[{creature:'wilds.creature.copperback',name:'Copperback Guardian',count:5,wins:true}],scrap:24,gold:70,stock:{wood:220,iron:320}},
 {item:'war.bloodroot-cleaver',smithing:42,proof:[{creature:'wilds.creature.bristleback',name:'Bristleback',count:8,wins:true},{creature:'wilds.creature.young-treant',name:'Young Treants',count:40}],scrap:36,gold:120,stock:{wood:500,iron:400}},
];

/** Lessons at the Barracks. Each assigned guard who can spar takes a tenth off the gold, up to three. */
export const training:readonly {id:string;ability:AbilityId;level:number;gold:number;stock:Partial<Stock>}[]=[
 {id:'rend',ability:'rend',level:10,gold:15,stock:{wood:40,food:20}},
 {id:'crushing',ability:'crushing',level:15,gold:25,stock:{wood:60,food:30}},
 {id:'iron-guard',ability:'ironGuard',level:20,gold:40,stock:{wood:100,iron:30,food:40}},
];
/** Written techniques carried by certain enemies. The chance is per defeat, and the last one is certain. */
export const manuals:readonly {id:string;name:string;ability:AbilityId;taught:'manual'|'boss';from:RegExp;where:string;chance:number;certain:number}[]=[
 {id:'blood-cleave',name:'Red-Stained Drill Book',ability:'bloodCleave',taught:'manual',from:/bandit/,where:'Carried by bandits',chance:.02,certain:80},
 {id:'explosive-bolt',name:'Sapper’s Notes',ability:'explosiveBolt',taught:'manual',from:/goblin-(archer|scavenger|warrior)/,where:'Carried by goblin archers, scavengers and warriors',chance:.015,certain:100},
 {id:'earthshatter',name:'Rubbing of the Fault Line',ability:'earthshatter',taught:'boss',from:/copperback/,where:'Taken from the Copperback Guardian',chance:.34,certain:5},
];
