import type {Resource} from './Economy';

export const skills=['Woodcutting','Mining','Hunting','Combat','Leatherworking','Smithing','Construction','Cooking','Fishing','Farming','Foraging','Stewardship'] as const;
export type Skill=typeof skills[number];
export const milestoneLevels=[5,10,20,30,40,50,60,75,90,99] as const;
export type MilestoneLevel=typeof milestoneLevels[number];
export const skillId=(skill:Skill)=>skill.toLowerCase();

export type Activity='harvest'|'catch'|'hunt'|'defeat'|'craft'|'build'|'cook'|'forage'|'manage';
export const skillActivities:Record<Skill,Activity>={
 Woodcutting:'harvest',Mining:'harvest',Fishing:'catch',Farming:'harvest',Hunting:'hunt',Combat:'defeat',
 Leatherworking:'craft',Smithing:'craft',Construction:'build',Cooking:'cook',Foraging:'forage',Stewardship:'manage',
};
export type SkillEffect='speed'|'yield'|'discovery'|'craft'|'xp'|'recruit-cost';
export interface Milestone {skill:Skill;level:MilestoneLevel;label:string;effect?:SkillEffect;amount?:number}
export const milestones:readonly Milestone[]=[
 {skill:'Woodcutting',level:5,label:'Hold the action button to keep chopping.'},
 {skill:'Woodcutting',level:20,label:'Timber technique: 5% faster chopping.',effect:'speed',amount:.05},
 {skill:'Mining',level:5,label:'Hold the action button to keep mining.'},
 {skill:'Mining',level:20,label:'Efficient extraction: 3 percentage points of additional resource chance.',effect:'yield',amount:.03},
 {skill:'Fishing',level:5,label:'Hold the action button for continuous fishing.'},
 {skill:'Fishing',level:10,label:'Craft a fishing net at the river.'},
 {skill:'Farming',level:5,label:'Plant carrots.'},{skill:'Farming',level:10,label:'Plant turnips.'},{skill:'Farming',level:20,label:'Plant cabbage.'},
 {skill:'Hunting',level:20,label:'Tracking practice: 5% extra Hunting XP.',effect:'xp',amount:.05},
 {skill:'Combat',level:20,label:'Veteran drills: 5% extra Combat XP.',effect:'xp',amount:.05},
 {skill:'Leatherworking',level:10,label:'Larger waterskin recipe.'},
 {skill:'Leatherworking',level:30,label:'Careful cutting: 4 percentage points of additional material saving chance.',effect:'craft',amount:.04},
 {skill:'Smithing',level:30,label:'Metal reclaiming: 3 percentage points of additional material saving chance.',effect:'craft',amount:.03},
 {skill:'Construction',level:20,label:'Planning experience: 8% extra Construction XP.',effect:'xp',amount:.08},
 {skill:'Cooking',level:20,label:'Prepare extra servings of common meals.'},
 {skill:'Cooking',level:40,label:'Save firewood on eligible recipes.'},
 {skill:'Cooking',level:60,label:'Save provisions on eligible recipes.'},
 {skill:'Cooking',level:99,label:'Qualify for level-99 mythical recipes; their other requirements still apply.'},
 {skill:'Foraging',level:10,label:'Field awareness: 20% relative bonus to eligible rare discovery odds.',effect:'discovery',amount:.20},
 {skill:'Foraging',level:30,label:'Field practice: 10% extra Foraging XP.',effect:'xp',amount:.10},
 {skill:'Stewardship',level:20,label:'Tribal administration: 10% extra Stewardship XP.',effect:'xp',amount:.10},
 {skill:'Stewardship',level:30,label:'Organized hiring: regular workers cost 45 food.',effect:'recruit-cost',amount:.10},
];

export interface FieldTechnique {
 skill:Skill; level:MilestoneLevel; source:string; minimum:number; bonusXP:number; label:string;
}
export const fieldTechniques:readonly FieldTechnique[]=[
 {skill:'Woodcutting',level:30,source:'timber',minimum:11,bonusXP:35,label:'Seasoned timber: gain 35 extra XP with an axe level 11 or higher.'},
 {skill:'Woodcutting',level:60,source:'timber',minimum:31,bonusXP:130,label:'Expert timber: gain 130 extra XP with an axe level 31 or higher.'},
 {skill:'Woodcutting',level:90,source:'timber',minimum:51,bonusXP:370,label:'Master timber: gain 370 extra XP with an axe level 51 or higher.'},
 {skill:'Mining',level:30,source:'iron',minimum:11,bonusXP:45,label:'Iron veins: gain 45 extra XP from successful iron extraction.'},
 {skill:'Mining',level:60,source:'iron',minimum:31,bonusXP:175,label:'Precision extraction: gain 175 extra XP from iron with a level-31 pickaxe.'},
 {skill:'Mining',level:90,source:'iron',minimum:51,bonusXP:400,label:'Master extraction: gain 400 extra XP from iron with a level-51 pickaxe.'},
 {skill:'Hunting',level:40,source:'wilderness',minimum:2,bonusXP:80,label:'Advanced tracking: gain 80 extra XP on tier-2 or higher wilderness defeats.'},
 {skill:'Hunting',level:75,source:'wilderness',minimum:3,bonusXP:420,label:'Great hunts: gain 420 extra XP on tier-3 wilderness defeats.'},
 {skill:'Combat',level:40,source:'wilderness',minimum:2,bonusXP:110,label:'Advanced combat: gain 110 extra XP on tier-2 or higher wilderness defeats.'},
 {skill:'Combat',level:75,source:'wilderness',minimum:3,bonusXP:510,label:'Elite combat: gain 510 extra XP on tier-3 wilderness defeats.'},
 {skill:'Farming',level:40,source:'plot',minimum:20,bonusXP:210,label:'Advanced cultivation: gain 210 extra XP harvesting cabbage or pumpkins.'},
 {skill:'Farming',level:75,source:'plot',minimum:35,bonusXP:1020,label:'Master cultivation: gain 1,020 extra XP harvesting pumpkins.'},
 {skill:'Foraging',level:40,source:'frontier',minimum:1,bonusXP:70,label:'Field botany: gain 70 extra XP harvesting frontier plants.'},
 {skill:'Foraging',level:75,source:'frontier',minimum:2,bonusXP:300,label:'Master foraging: gain 300 extra XP harvesting level-2 frontier plants.'},
];
export const skillMilestones:readonly Milestone[]=[...milestones,...fieldTechniques.map(({skill,level,label})=>({skill,level,label}))];

export interface Discovery {
 id:string;name:string;skill:Skill;level:number;activity:Activity;source?:string;
 regions?:readonly number[];toolLevel?:number;rarity:'Rare'|'Legendary';chance:number;
 itemId:string;quantity:number;chronicle?:boolean;feedback?:string;
}
export const rareDiscoveries:readonly Discovery[]=[
 {id:'heartwood-find',name:'Heartwood Cache',skill:'Woodcutting',level:5,activity:'harvest',source:'wood',toolLevel:1,rarity:'Rare',chance:.015,itemId:'wilds.item.resin',quantity:2},
 {id:'flint-find',name:'Flint Seam',skill:'Mining',level:5,activity:'harvest',source:'stone',toolLevel:1,rarity:'Rare',chance:.02,itemId:'wilds.item.flint',quantity:2},
 {id:'river-find',name:'River Weave',skill:'Fishing',level:5,activity:'catch',regions:[5],rarity:'Rare',chance:.02,itemId:'wilds.item.reeds',quantity:2},
 {id:'seed-find',name:'Harvest Fibres',skill:'Farming',level:5,activity:'harvest',rarity:'Rare',chance:.02,itemId:'wilds.item.fiber',quantity:2},
 {id:'trophy-find',name:'Hunter’s Wax Cache',skill:'Hunting',level:10,activity:'hunt',rarity:'Rare',chance:.015,itemId:'wilds.item.beeswax',quantity:2},
 {id:'elder-heartwood-find',name:'Living Heartwood',skill:'Woodcutting',level:75,activity:'harvest',source:'wood',regions:[7],toolLevel:21,rarity:'Legendary',chance:.004,itemId:'wilds.item.living-heartwood',quantity:1},
 {id:'forager-find',name:'Hidden Herb Patch',skill:'Foraging',level:5,activity:'forage',rarity:'Rare',chance:.02,itemId:'wilds.item.wildflower',quantity:2},
];

export type Criterion=
 | {kind:'level';value:number;skill?:Skill}
 | {kind:'actions';value:number;skill?:Skill}
 | {kind:'activity';id:string;value:number}
 | {kind:'resource';resource:Resource;value:number}
 | {kind:'regions';value:number}
 | {kind:'discovery';id:string};
export type Reward={kind:'title';title:string}|{kind:'gear';itemId:string}|{kind:'material';itemId:string;quantity:number};
export interface Challenge {id:string;skill:Skill;tier:'Apprentice'|'Expert'|'Master';objectives:readonly Criterion[];reward:Reward}
export interface Grandmaster {id:string;skill:Skill;title:string}
const titles=['Keeper of the Heartwood','Voice of the Deep Vein','Warden of the Wilds','Blade of Blackroot','Keeper of the Hide','Hand of the Forge','Maker of Strongholds','Keeper of the Hearth','Voice of the River','Tender of the Fields','Walker of Hidden Paths','Steward of the Tribe'];
export const grandmasters:readonly Grandmaster[]=skills.map((skill,index)=>({id:skillId(skill)+'-grandmaster',skill,title:titles[index]}));
const expertEvidence:Partial<Record<Skill,Criterion>>={
 Woodcutting:{kind:'resource',resource:'wood',value:200},Mining:{kind:'resource',resource:'stone',value:150},
 Foraging:{kind:'activity',id:'foraging.forage',value:125},Stewardship:{kind:'activity',id:'stewardship.manage',value:110},
};
const specialistItems:Partial<Record<Skill,string>>={Woodcutting:'mastery.forester-wrap',Foraging:'mastery.forager-satchel'};
export const challenges:readonly Challenge[]=skills.flatMap(skill=>[
 {id:skillId(skill)+'-apprentice',skill,tier:'Apprentice',objectives:[{kind:'level',value:5},{kind:'actions',value:12}],
   reward:specialistItems[skill]?{kind:'gear',itemId:specialistItems[skill]!}:{kind:'title',title:'Apprentice '+skill}},
 {id:skillId(skill)+'-expert',skill,tier:'Expert',objectives:[{kind:'level',value:30},{kind:'actions',value:90},expertEvidence[skill]??{kind:'regions',value:2}],reward:{kind:'title',title:'Expert '+skill}},
 {id:skillId(skill)+'-master',skill,tier:'Master',objectives:[{kind:'level',value:75},{kind:'actions',value:300},{kind:'regions',value:4}],reward:{kind:'title',title:'Master '+skill}},
]);
export interface Achievement {id:string;skill:Skill;label:string;objectives:readonly Criterion[]}
export const achievements:readonly Achievement[]=skills.flatMap(skill=>milestoneLevels.map(value=>({
 id:skillId(skill)+'-level-'+value,skill,label:skill+' level '+value,objectives:[{kind:'level',value}],
})));
export interface SpecialistGear {
 id:string;name:string;slot:'hands'|'waist';skill:Skill;level:number;armor:number;
 modifiers:Partial<Record<SkillEffect,number>>;
}
export const specialistGear:readonly SpecialistGear[]=[
 {id:'mastery.forester-wrap',name:'Forester’s Wrap',slot:'hands',skill:'Woodcutting',level:5,armor:0,modifiers:{speed:.06}},
 {id:'mastery.forager-satchel',name:'Forager’s Satchel',slot:'waist',skill:'Foraging',level:5,armor:0,modifiers:{discovery:.25}},
];
export interface WorkOrder {skill:Skill;label:string;cost:Partial<Record<Resource,number>>;xp:number;facility?:'smith';level?:number}
export const workOrders:readonly WorkOrder[]=[
 {skill:'Leatherworking',label:'Maintain tanning racks',cost:{food:3,wood:8},xp:110},
 {skill:'Smithing',label:'Forge practice fittings',cost:{iron:4,wood:4},xp:150,facility:'smith'},
 {skill:'Construction',label:'Train the building crew',cost:{wood:12,stone:4},xp:135},
 {skill:'Stewardship',label:'Provision the village',cost:{wood:5,food:8},xp:120},
 {skill:'Leatherworking',label:'Outfit the tanning crew',cost:{food:10,wood:24},xp:1600,level:30},
 {skill:'Smithing',label:'Cast village fittings',cost:{iron:15,wood:12},xp:2200,facility:'smith',level:30},
 {skill:'Construction',label:'Train village engineers',cost:{wood:35,stone:16},xp:1900,level:30},
 {skill:'Stewardship',label:'Coordinate a supply expedition',cost:{wood:20,food:26},xp:2000,level:30},
 {skill:'Leatherworking',label:'Organize a tannery workshop',cost:{food:32,wood:60},xp:10500,level:75},
 {skill:'Smithing',label:'Lead a master forge workshop',cost:{iron:40,wood:40},xp:14400,facility:'smith',level:75},
 {skill:'Construction',label:'Run fortress engineering drills',cost:{wood:80,stone:46},xp:12800,level:75},
 {skill:'Stewardship',label:'Marshal a tribal supply corps',cost:{wood:55,food:70},xp:13200,level:75},
];
