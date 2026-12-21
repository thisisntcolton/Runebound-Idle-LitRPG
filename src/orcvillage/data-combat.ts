import type { CombatStats, DamageType } from './systems/CombatResolver';
import {commissionGear} from './systems/FactionContent';

export const gatheringAxeCombat={damage:4,interval:1450,stamina:2,maxDamage:6,levelsPerDamage:12} as const;
export const crudeClubCombat={damage:5,interval:1150,stamina:2} as const;
export const earlyLegacyCombat={
 rabbit:{health:16,armor:0,damage:0,attackMs:0},
 goblin:{health:65,armor:7,damage:6,attackMs:1900},
 bandit:{health:76,armor:6,damage:6,attackMs:1950},
} as const;

export const weaponFamilies = {
 dagger:{range:58,arc:68,stamina:2,critical:.10,mastery:'hamstring'},
 sword:{range:70,arc:100,stamina:3,critical:.02,mastery:'heavy'},
 axe:{range:70,arc:105,stamina:3,critical:.04,mastery:'cleave'},
 warhammer:{range:66,arc:86,stamina:5,critical:0,mastery:'heavy'},
 spear:{range:91,arc:56,stamina:3,critical:.03,mastery:'hamstring'},
 greatsword:{range:78,arc:122,stamina:5,critical:.04,mastery:'execute'},
 bow:{range:125,arc:42,stamina:3,critical:.05,mastery:'hamstring'},
} as const;
export type WeaponFamily=keyof typeof weaponFamilies;
export const masteryMilestones=[10,20,30,50,75,99] as const;

export type AbilityDefinition={name:string; level:number; stamina:number; cooldown:number; coefficient:number;
 duration?:number; stagger?:number; targets?:number; shield?:boolean};
export const combatAbilities = {
 basic:{name:'Basic Attack',level:1,stamina:0,cooldown:0,coefficient:1},
 heavy:{name:'Heavy Strike',level:3,stamina:9,cooldown:4200,coefficient:1.75,stagger:320},
 dodge:{name:'Dodge Roll',level:5,stamina:8,cooldown:4200,coefficient:0,duration:310},
 stance:{name:'Defensive Stance',level:8,stamina:5,cooldown:9000,coefficient:0,duration:4000},
 bash:{name:'Shield Bash',level:12,stamina:9,cooldown:6500,coefficient:.65,stagger:480,shield:true},
 cleave:{name:'Cleave',level:15,stamina:11,cooldown:5500,coefficient:1.15,targets:3},
 cry:{name:'Orcish Battle Cry',level:20,stamina:7,cooldown:26000,coefficient:0,duration:15000},
 hamstring:{name:'Hamstring',level:25,stamina:7,cooldown:7400,coefficient:.85,duration:4500},
 execute:{name:'Execute',level:30,stamina:10,cooldown:8400,coefficient:1.85},
 rage:{name:'Berserker Rage',level:40,stamina:11,cooldown:26000,coefficient:0,duration:9500},
 wind:{name:'Second Wind',level:50,stamina:0,cooldown:35000,coefficient:0},
 fury:{name:"Warlord’s Fury",level:75,stamina:18,cooldown:21000,coefficient:2.15,stagger:400,targets:3},
} as const satisfies Record<string,AbilityDefinition>;
export type AbilityId=keyof typeof combatAbilities;
export const ability=(id:AbilityId):AbilityDefinition=>combatAbilities[id];

export type GearRarity='Common'|'Uncommon'|'Rare'|'Epic'|'Legendary'|'Mythical';
export type GearSource='craft'|'wild'|'rare'|'bristleback'|'broodmother'|'copperback'|'forgotten-sentinel'|'rabbit-king'|'faction';
type GearSlot='weapon'|'head'|'chest'|'legs'|'feet'|'hands'|'offhand'|'waist'|'ring'|'necklace'|'trinket';
export interface WarGear {
 id:string;name:string;slot:GearSlot;rarity:GearRarity;level:number;source:GearSource;
 skill:'Smithing'|'Leatherworking';leather:number;wood:number;iron:number;armor:number;
 dropOnly:true;use:string;art:string; stats?:CombatStats;family?:WeaponFamily;twoHanded?:boolean;
 weapon?:{damage:number;interval:number;stamina:number};element?:DamageType;
}

const rarities=['Common','Uncommon','Rare','Epic','Legendary','Mythical'] as const;
const weaponRows:readonly [string,string,WeaponFamily,number,number,number,number,GearSource,CombatStats?][]=[
 ['flint-dirk','Flint Dirk','dagger',7,680,2,0,'craft',{accuracy:2}],
 ['iron-stiletto','Iron Stiletto','dagger',11,610,12,1,'craft',{penetration:4}],
 ['venomfang-dagger','Venomfang Dagger','dagger',17,580,27,3,'broodmother',{critical:.05}],
 ['settlers-sabre','Settler’s Sabre','sword',10,850,5,0,'craft',{accuracy:3}],
 ['blackroot-falchion','Blackroot Falchion','sword',17,820,17,2,'craft',{penetration:3}],
 ['hollow-oath','Hollow Oath','sword',24,800,34,4,'rare',{lifeSteal:.06}],
 ['ridge-axe','Ridge Axe','axe',11,940,5,0,'craft',{power:.03}],
 ['pitchbound-cleaver','Pitchbound Cleaver','axe',19,1030,20,2,'craft',{penetration:5}],
 ['ironhide-smiter','Ironhide Smiter','axe',28,1110,35,4,'bristleback',{critical:.07}],
 ['quarry-maul','Quarry Maul','warhammer',14,1220,7,0,'craft',{penetration:5}],
 ['basalt-sledge','Basalt Sledge','warhammer',24,1390,21,2,'craft',{penetration:9}],
 ['copperheart-warhammer','Copperheart Warhammer','warhammer',34,1440,38,4,'copperback',{penetration:13}],
 ['reed-pike','Reed Pike','spear',9,900,4,0,'craft',{accuracy:3}],
 ['iron-glaive','Iron Glaive','spear',17,960,18,2,'craft',{penetration:4}],
 ['antler-lance','Antler Lance','spear',24,900,28,3,'rare',{critical:.06,accuracy:5}],
 ['forge-greatsword','Forge Greatsword','greatsword',17,1300,9,1,'craft',{penetration:4}],
 ['ashguard-blade','Ashguard Blade','greatsword',26,1480,23,2,'craft',{power:.05}],
 ['sentinels-greatblade','Sentinel’s Greatblade','greatsword',40,1580,45,5,'forgotten-sentinel',{penetration:13,tenacity:.12}],
 ['willow-shortbow','Willow Shortbow','bow',8,960,5,0,'craft',{accuracy:2}],
 ['briarwood-longbow','Briarwood Longbow','bow',15,1070,17,2,'craft',{accuracy:5}],
 ['moonbranch-bow','Moonbranch Bow','bow',24,1080,33,4,'rare',{critical:.07,accuracy:8}],
];
const armorRows:readonly [string,string,GearSlot,string,number,number,number,GearSource,CombatStats?][]=[
 ['traveler-hood','Traveler’s Hood','head','cloth-hood',2,2,0,'craft',{evasion:1}],
 ['copper-casque','Copper Casque','head','iron-helm',4,11,1,'craft'],
 ['thornward-cowl','Thornward Cowl','head','leather-cap',6,21,2,'wild',{resistance:{venom:.12}}],
 ['sentinel-crown','Sentinel Crown','head','steel-helm',10,38,4,'forgotten-sentinel',{tenacity:.15}],
 ['waxed-jerkin','Waxed Jerkin','chest','tunic',4,3,0,'craft'],
 ['river-mail','River Mail','chest','chainmail',8,15,1,'craft'],
 ['boarhide-coat','Boarhide Coat','chest','fur-cloak',10,23,2,'wild',{tenacity:.08}],
 ['copperback-plate','Copperback Plate','chest','plate-armor',17,38,4,'copperback',{resistance:{fire:.15}}],
 ['trail-wraps','Trail Wraps','legs','wraps',2,2,0,'craft'],
 ['forge-greaves','Forge Greaves','legs','greaves',5,13,1,'craft'],
 ['bramble-kilt','Bramble Kilt','legs','kilt',7,20,2,'wild',{evasion:3}],
 ['bristleplate-greaves','Bristleplate Greaves','legs','greaves',12,34,4,'bristleback',{tenacity:.12}],
 ['pathfinder-boots','Pathfinder Boots','feet','travel-boots',2,2,0,'craft',{evasion:1}],
 ['iron-tread-boots','Iron Tread Boots','feet','boots',4,13,1,'craft'],
 ['webwalker-boots','Webwalker Boots','feet','travel-boots',6,23,2,'broodmother',{resistance:{venom:.12}}],
 ['hollow-striders','Hollow Striders','feet','boots',9,35,4,'rare',{evasion:6}],
 ['cord-grips','Cord Grips','hands','gloves',1,2,0,'craft'],
 ['riveted-bracers','Riveted Bracers','hands','bracers',3,12,1,'craft'],
 ['spinners-mitts','Spinner’s Mitts','hands','gloves',5,22,2,'wild',{accuracy:3}],
 ['widow-grips','Widow Grips','hands','bracers',8,34,4,'broodmother',{haste:.06}],
 ['wicker-buckler','Wicker Buckler','offhand','',2,4,0,'craft',{block:.16}],
 ['copper-roundguard','Copper Roundguard','offhand','',5,12,1,'craft',{block:.22}],
 ['bramble-shield','Bramble Shield','offhand','',7,20,2,'wild',{block:.25}],
 ['ironhide-tower','Ironhide Tower Shield','offhand','',11,28,3,'bristleback',{block:.30}],
 ['guardians-bulwark','Guardian’s Bulwark','offhand','',15,39,4,'copperback',{block:.36,blockStrength:.58}],
 ['reed-band','Reed Band','ring','band-ring',0,4,0,'craft',{accuracy:1}],
 ['smokeglass-ring','Smokeglass Ring','ring','ring',0,14,1,'wild',{critical:.03}],
 ['garnet-signet','Garnet Signet','ring','signet-ring',0,22,2,'craft',{power:.05}],
 ['emerald-coil','Emerald Coil','ring','ring',0,28,3,'rare',{resistance:{venom:.16}}],
 ['sentinel-sealring','Sentinel Sealring','ring','signet-ring',2,36,4,'forgotten-sentinel',{penetration:6}],
 ['sinew-collar','Sinew Collar','necklace','necklace',0,5,0,'craft',{tenacity:.04}],
 ['wolf-fang-necklace','Braided Wolf Fang Necklace','necklace','necklace',0,13,1,'wild',{critical:.04}],
 ['creekglass-pendant','Creekglass Pendant','necklace','pendant',1,21,2,'craft',{resistance:{fire:.10}}],
 ['widows-thread','Widow’s Thread','necklace','amulet',1,29,3,'broodmother',{resistance:{venom:.18}}],
 ['antler-diadem','Antler Diadem','necklace','necklace',2,38,4,'rare',{accuracy:6,evasion:4}],
 ['cairn-token','Cairn Token','trinket','totem',0,5,0,'craft',{armor:1}],
 ['trail-compass','Trail Compass','trinket','compass',0,14,1,'wild',{accuracy:3}],
 ['forgekeepers-charm','Forgekeeper’s Charm','trinket','warding-charm',1,22,2,'craft',{tenacity:.11}],
 ['lucky-foot-of-doom','Kingslayer’s Lucky Foot','trinket','charm',0,30,4,'rabbit-king',{critical:.10}],
 ['heart-of-the-watch','Heart of the Watch','trinket','runestone',3,45,5,'forgotten-sentinel',{lifeSteal:.07}],
 ['clearing-ward','Clearing Ward','trinket','totem',0,14,1,'faction',{armor:2}],
 ['river-watch-ring','River Watch Ring','ring','ring',0,12,1,'faction',{accuracy:2,tenacity:.04}],
 ['red-knot-charm','Red Knot Charm','trinket','charm',0,14,1,'faction',{evasion:3}],
 ['ironfang-pavise','Ironfang Pavise','offhand','',3,18,1,'faction',{block:.05}],
 ['high-cairn-pendant','High Cairn Pendant','necklace','necklace',0,21,1,'faction',{resistance:{physical:.035}}],
];

const weaponArt:Record<WeaponFamily,string>={dagger:'dagger',sword:'long-sword',axe:'battle-axe',warhammer:'warhammer',spear:'spear',greatsword:'greatsword',bow:'bow'};
export const warGear:readonly WarGear[]=[
 ...commissionGear,
 ...weaponRows.map(([slug,name,family,damage,interval,level,r,source,stats]):WarGear=>({
  id:'war.'+slug,name,slot:'weapon',rarity:rarities[r],level,source,skill:'Smithing',leather:r*2+2,
  wood:15+level*3,iron:level*2,armor:0,dropOnly:true,use:`${family[0].toUpperCase()+family.slice(1)} · mastery signature ${ability(weaponFamilies[family].mastery).name}`,
  art:'weapons-tools/'+weaponArt[family],stats,family,twoHanded:family==='bow'||family==='greatsword'||family==='warhammer',
  weapon:{damage,interval,stamina:weaponFamilies[family].stamina},element:slug==='venomfang-dagger'?'venom':undefined,
 })),
 ...armorRows.map(([slug,name,slot,art,armor,level,r,source,stats]):WarGear=>({
  id:'war.'+slug,name,slot,rarity:rarities[r],level,source,
  skill:['offhand','ring','necklace','trinket'].includes(slot)?'Smithing':'Leatherworking',
  leather:3+level,wood:10+level,iron:slot==='offhand'||slot==='ring'?level*2:Math.max(0,r*4-4),armor,
  dropOnly:true,use:slot==='offhand'?'Shield · can block and interrupt hostile attacks':`${name} · ${slot}`,
  art:art?`${['ring','necklace','trinket'].includes(slot)?'accessories':'armor'}/${art}`:'',stats,
 })),
];

export const warGearById=new Map(warGear.map(item=>[item.id,item]));
export const legacyFamilies:Record<string,WeaponFamily>={
 sword:'sword',club:'warhammer',battleaxe:'axe','wilds.item.ironwood-sword':'sword','wilds.item.ancient-sword':'sword',
 'wilds.item.stone-handaxe':'axe','wilds.item.copper-sword':'sword','wilds.item.bronze-sword':'sword',
 'wilds.item.bone-spear':'spear','wilds.item.flint-knife':'dagger','wilds.item.sentinel-blade':'greatsword',
};
