import type {Building,Resource,Stock} from './Economy';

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
export type SkillEffect='speed'|'yield'|'discovery'|'craft'|'xp'|'recruit-cost'|'combat-stamina'|'build'|'catch';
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
 // Content 001: only vacant pre-cap XP milestones.
 {skill:"Woodcutting",level:10,label:"Woodcutting practice: +5% skill XP before modifier caps.",effect:"xp",amount:0.05},
 {skill:"Woodcutting",level:40,label:"Woodcutting practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Woodcutting",level:50,label:"Woodcutting practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Woodcutting",level:75,label:"Woodcutting practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Mining",level:10,label:"Mining practice: +2% skill XP before modifier caps.",effect:"xp",amount:0.02},
 {skill:"Mining",level:40,label:"Mining practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Mining",level:50,label:"Mining practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Mining",level:75,label:"Mining practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Hunting",level:5,label:"Hunting practice: +2% skill XP before modifier caps.",effect:"xp",amount:0.02},
 {skill:"Hunting",level:10,label:"Hunting practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Hunting",level:30,label:"Hunting practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Hunting",level:50,label:"Hunting practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Hunting",level:60,label:"Hunting practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Hunting",level:90,label:"Hunting practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Combat",level:5,label:"Combat practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Combat",level:10,label:"Combat practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Combat",level:30,label:"Combat practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Combat",level:50,label:"Combat practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Combat",level:60,label:"Combat practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Combat",level:90,label:"Combat practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Leatherworking",level:5,label:"Leatherworking practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Leatherworking",level:20,label:"Leatherworking practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Leatherworking",level:40,label:"Leatherworking practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Leatherworking",level:50,label:"Leatherworking practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Leatherworking",level:60,label:"Leatherworking practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Leatherworking",level:75,label:"Leatherworking practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Leatherworking",level:90,label:"Leatherworking practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Smithing",level:5,label:"Smithing practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Smithing",level:10,label:"Smithing practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Smithing",level:20,label:"Smithing practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Smithing",level:40,label:"Smithing practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Smithing",level:50,label:"Smithing practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Smithing",level:60,label:"Smithing practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Smithing",level:75,label:"Smithing practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Smithing",level:90,label:"Smithing practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Construction",level:5,label:"Construction practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Construction",level:10,label:"Construction practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Construction",level:30,label:"Construction practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Construction",level:40,label:"Construction practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Construction",level:50,label:"Construction practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Construction",level:60,label:"Construction practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Construction",level:75,label:"Construction practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Construction",level:90,label:"Construction practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Cooking",level:5,label:"Cooking practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Cooking",level:10,label:"Cooking practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Cooking",level:30,label:"Cooking practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Cooking",level:50,label:"Cooking practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Cooking",level:75,label:"Cooking practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Cooking",level:90,label:"Cooking practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Fishing",level:20,label:"Fishing practice: +2% skill XP before modifier caps.",effect:"xp",amount:0.02},
 {skill:"Fishing",level:30,label:"Fishing practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Fishing",level:40,label:"Fishing practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Fishing",level:50,label:"Fishing practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Fishing",level:60,label:"Fishing practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Fishing",level:75,label:"Fishing practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Fishing",level:90,label:"Fishing practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Farming",level:30,label:"Farming practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Farming",level:50,label:"Farming practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Farming",level:60,label:"Farming practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Farming",level:90,label:"Farming practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Foraging",level:5,label:"Foraging practice: +2.5% skill XP before modifier caps.",effect:"xp",amount:0.025},
 {skill:"Foraging",level:20,label:"Foraging practice: +2% skill XP before modifier caps.",effect:"xp",amount:0.02},
 {skill:"Foraging",level:50,label:"Foraging practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Foraging",level:60,label:"Foraging practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Foraging",level:90,label:"Foraging practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Stewardship",level:5,label:"Stewardship practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Stewardship",level:10,label:"Stewardship practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Stewardship",level:40,label:"Stewardship practice: +1% skill XP before modifier caps.",effect:"xp",amount:0.01},
 {skill:"Stewardship",level:50,label:"Stewardship practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Stewardship",level:60,label:"Stewardship practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Stewardship",level:75,label:"Stewardship practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
 {skill:"Stewardship",level:90,label:"Stewardship practice: +1.5% skill XP before modifier caps.",effect:"xp",amount:0.015},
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
const grandmasterMilestones:readonly Milestone[]=[
 {skill:'Woodcutting',level:99,label:'8 percentage points of extra timber yield chance.',effect:'yield',amount:.08},
 {skill:'Mining',level:99,label:'8 percentage points of extra mining yield chance.',effect:'yield',amount:.08},
 {skill:'Hunting',level:99,label:'12% chance of one extra food from frontier prey that already yields food.',effect:'yield',amount:.12},
 {skill:'Combat',level:99,label:'Basic Combat attacks cost 6% less base stamina; Hunting attacks are unchanged.',effect:'combat-stamina',amount:.06},
 {skill:'Leatherworking',level:99,label:'8 percentage points of extra material saving chance on hide processing and legacy recipes.',effect:'craft',amount:.08},
 {skill:'Smithing',level:99,label:'8 percentage points of extra legacy material saving chance; Smithing work orders save 8% of their iron cost (whole units).',effect:'craft',amount:.08},
 {skill:'Construction',level:99,label:'8 percentage points of extra wood refund chance on eligible buildings; Construction work orders save 8% of their wood cost (whole units).',effect:'build',amount:.08},
 {skill:'Fishing',level:99,label:'8% chance to keep one extra copy of a successful rod catch.',effect:'catch',amount:.08},
 {skill:'Farming',level:99,label:'8 percentage points of extra food yield chance in planted plots.',effect:'yield',amount:.08},
 {skill:'Foraging',level:99,label:'12% chance to gather one extra food from wild plants.',effect:'yield',amount:.12},
 {skill:'Stewardship',level:99,label:'Reduce the base food cost of regular hires by two more food.',effect:'recruit-cost',amount:.04},
];
export const skillMilestones:readonly Milestone[]=[...milestones,...fieldTechniques.map(({skill,level,label})=>({skill,level,label})),...grandmasterMilestones];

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
 // Content 001: preserve existing find precedence and stable receipts.
 {id:"tribe-find.amber-knot",name:"Amber Knot",skill:"Woodcutting",level:20,activity:"harvest",source:"wood",toolLevel:1,rarity:"Rare",chance:0.012,itemId:"wilds.item.amber",quantity:1,feedback:"Gruk records a new find: Amber Knot.",regions:[7]},
 {id:"tribe-find.old-growth-heart",name:"Old Growth Heart",skill:"Woodcutting",level:50,activity:"harvest",source:"wood",toolLevel:1,rarity:"Legendary",chance:0.004,itemId:"wilds.item.heartwood",quantity:1,feedback:"Gruk records a new find: Old Growth Heart.",regions:[7]},
 {id:"tribe-find.cedar-fragrant-core",name:"Cedar Fragrant Core",skill:"Woodcutting",level:30,activity:"harvest",source:"wood",toolLevel:1,rarity:"Rare",chance:0.015,itemId:"wilds.item.cedar-log",quantity:1,feedback:"Gruk records a new find: Cedar Fragrant Core.",regions:[7]},
 {id:"tribe-find.buried-growth-ring",name:"Buried Growth Ring",skill:"Woodcutting",level:10,activity:"harvest",source:"wood",toolLevel:1,rarity:"Rare",chance:0.018,itemId:"wilds.item.oak-log",quantity:1,feedback:"Gruk records a new find: Buried Growth Ring.",regions:[7]},
 {id:"tribe-find.pale-birch-grain",name:"Pale Birch Grain",skill:"Woodcutting",level:15,activity:"harvest",source:"wood",toolLevel:1,rarity:"Rare",chance:0.015,itemId:"wilds.item.birch-log",quantity:1,feedback:"Gruk records a new find: Pale Birch Grain.",regions:[3,7]},
 {id:"tribe-find.honeyed-bark",name:"Honeyed Bark",skill:"Woodcutting",level:25,activity:"harvest",source:"wood",toolLevel:1,rarity:"Rare",chance:0.012,itemId:"wilds.item.honey",quantity:1,feedback:"Gruk records a new find: Honeyed Bark.",regions:[3]},
 {id:"tribe-find.waxen-hollow",name:"Waxen Hollow",skill:"Woodcutting",level:40,activity:"harvest",source:"wood",toolLevel:1,rarity:"Rare",chance:0.01,itemId:"wilds.item.beeswax",quantity:1,feedback:"Gruk records a new find: Waxen Hollow.",regions:[3]},
 {id:"tribe-find.quartz-vein",name:"Quartz Vein",skill:"Mining",level:5,activity:"harvest",source:"stone",toolLevel:1,rarity:"Rare",chance:0.018,itemId:"wilds.item.quartz",quantity:1,feedback:"Gruk records a new find: Quartz Vein.",regions:[5,6]},
 {id:"tribe-find.ancient-shell-impression",name:"Ancient Shell Impression",skill:"Mining",level:15,activity:"harvest",source:"stone",toolLevel:1,rarity:"Rare",chance:0.012,itemId:"wilds.item.fossil",quantity:1,feedback:"Gruk records a new find: Ancient Shell Impression.",regions:[6]},
 {id:"tribe-find.red-crystal-pocket",name:"Red Crystal Pocket",skill:"Mining",level:30,activity:"harvest",source:"stone",toolLevel:1,rarity:"Rare",chance:0.008,itemId:"wilds.item.garnet",quantity:1,feedback:"Gruk records a new find: Red Crystal Pocket.",regions:[5,6]},
 {id:"tribe-find.buried-copper-token",name:"Buried Copper Token",skill:"Mining",level:20,activity:"harvest",source:"stone",toolLevel:1,rarity:"Rare",chance:0.012,itemId:"wilds.item.old-copper-coin",quantity:1,feedback:"Gruk records a new find: Buried Copper Token.",regions:[6]},
 {id:"tribe-find.carved-stone-fragment",name:"Carved Stone Fragment",skill:"Mining",level:60,activity:"harvest",source:"stone",toolLevel:1,rarity:"Legendary",chance:0.003,itemId:"wilds.item.ancient-orc-tablet",quantity:1,feedback:"Gruk records a new find: Carved Stone Fragment.",regions:[6]},
 {id:"tribe-find.copper-trace",name:"Copper Trace",skill:"Mining",level:15,activity:"harvest",source:"iron",toolLevel:11,rarity:"Rare",chance:0.018,itemId:"wilds.item.copper-ore",quantity:1,feedback:"Gruk records a new find: Copper Trace."},
 {id:"tribe-find.tin-inclusion",name:"Tin Inclusion",skill:"Mining",level:25,activity:"harvest",source:"iron",toolLevel:11,rarity:"Rare",chance:0.015,itemId:"wilds.item.tin-ore",quantity:1,feedback:"Gruk records a new find: Tin Inclusion."},
 {id:"tribe-find.black-fuel-seam",name:"Black Fuel Seam",skill:"Mining",level:35,activity:"harvest",source:"iron",toolLevel:11,rarity:"Rare",chance:0.012,itemId:"wilds.item.coal",quantity:1,feedback:"Gruk records a new find: Black Fuel Seam."},
 {id:"tribe-find.deep-garnet",name:"Deep Garnet",skill:"Mining",level:65,activity:"harvest",source:"iron",toolLevel:11,rarity:"Legendary",chance:0.004,itemId:"wilds.item.garnet",quantity:1,feedback:"Gruk records a new find: Deep Garnet."},
 {id:"tribe-find.minnow-shoal-relic",name:"Minnow Shoal Relic",skill:"Fishing",level:1,activity:"catch",source:"001-river-minnow",rarity:"Rare",chance:0.015,itemId:"wilds.item.old-copper-coin",quantity:1,feedback:"Gruk records a new find: Minnow Shoal Relic."},
 {id:"tribe-find.bluegill-river-quartz",name:"Bluegill River Quartz",skill:"Fishing",level:1,activity:"catch",source:"003-bluegill",rarity:"Rare",chance:0.015,itemId:"wilds.item.quartz",quantity:1,feedback:"Gruk records a new find: Bluegill River Quartz."},
 {id:"tribe-find.perchbed-amber",name:"Perchbed Amber",skill:"Fishing",level:1,activity:"catch",source:"004-yellow-perch",rarity:"Rare",chance:0.015,itemId:"wilds.item.amber",quantity:1,feedback:"Gruk records a new find: Perchbed Amber."},
 {id:"tribe-find.carpbed-clay",name:"Carpbed Clay",skill:"Fishing",level:1,activity:"catch",source:"007-common-carp",rarity:"Rare",chance:0.015,itemId:"wilds.item.clay",quantity:1,feedback:"Gruk records a new find: Carpbed Clay."},
 {id:"tribe-find.troutwater-fossil",name:"Troutwater Fossil",skill:"Fishing",level:1,activity:"catch",source:"021-rainbow-trout",rarity:"Rare",chance:0.015,itemId:"wilds.item.fossil",quantity:1,feedback:"Gruk records a new find: Troutwater Fossil."},
 {id:"tribe-find.salmon-run-token",name:"Salmon Run Token",skill:"Fishing",level:1,activity:"catch",source:"046-atlantic-salmon",rarity:"Rare",chance:0.015,itemId:"wilds.item.old-copper-coin",quantity:1,feedback:"Gruk records a new find: Salmon Run Token."},
 {id:"tribe-find.golden-waters-relic",name:"Golden Waters Relic",skill:"Fishing",level:1,activity:"catch",source:"054-golden-trout",rarity:"Legendary",chance:0.15,itemId:"wilds.item.ancient-orc-tablet",quantity:1,feedback:"Gruk records a new find: Golden Waters Relic."},
 {id:"tribe-find.ancient-river-stone",name:"Ancient River Stone",skill:"Fishing",level:1,activity:"catch",source:"100-old-man-of-the-river",rarity:"Legendary",chance:1,itemId:"wilds.item.garnet",quantity:1,feedback:"Gruk records a new find: Ancient River Stone."},
 {id:"tribe-find.potato-bed-flint",name:"Potato Bed Flint",skill:"Farming",level:1,activity:"harvest",source:"potato",rarity:"Rare",chance:0.015,itemId:"wilds.item.flint",quantity:1,feedback:"Gruk records a new find: Potato Bed Flint."},
 {id:"tribe-find.carrot-bed-quartz",name:"Carrot Bed Quartz",skill:"Farming",level:1,activity:"harvest",source:"carrot",rarity:"Rare",chance:0.015,itemId:"wilds.item.quartz",quantity:1,feedback:"Gruk records a new find: Carrot Bed Quartz."},
 {id:"tribe-find.turnip-patch-clay",name:"Turnip Patch Clay",skill:"Farming",level:1,activity:"harvest",source:"turnip",rarity:"Rare",chance:0.015,itemId:"wilds.item.clay",quantity:1,feedback:"Gruk records a new find: Turnip Patch Clay."},
 {id:"tribe-find.wheatfield-wax",name:"Wheatfield Wax",skill:"Farming",level:1,activity:"harvest",source:"wheat",rarity:"Rare",chance:0.015,itemId:"wilds.item.beeswax",quantity:1,feedback:"Gruk records a new find: Wheatfield Wax."},
 {id:"tribe-find.cabbage-patch-amber",name:"Cabbage Patch Amber",skill:"Farming",level:1,activity:"harvest",source:"cabbage",rarity:"Rare",chance:0.015,itemId:"wilds.item.amber",quantity:1,feedback:"Gruk records a new find: Cabbage Patch Amber."},
 {id:"tribe-find.pumpkin-bed-relic",name:"Pumpkin Bed Relic",skill:"Farming",level:1,activity:"harvest",source:"pumpkin",rarity:"Rare",chance:0.015,itemId:"wilds.item.old-copper-coin",quantity:1,feedback:"Gruk records a new find: Pumpkin Bed Relic."},
 {id:"tribe-find.old-field-token",name:"Old Field Token",skill:"Farming",level:20,activity:"harvest",source:"potato",rarity:"Rare",chance:0.015,itemId:"wilds.item.old-copper-coin",quantity:1,feedback:"Gruk records a new find: Old Field Token."},
 {id:"tribe-find.harvest-honey",name:"Harvest Honey",skill:"Farming",level:30,activity:"harvest",source:"wheat",rarity:"Rare",chance:0.015,itemId:"wilds.item.honey",quantity:1,feedback:"Gruk records a new find: Harvest Honey."},
 {id:"tribe-find.ancient-field-tablet",name:"Ancient Field Tablet",skill:"Farming",level:35,activity:"harvest",source:"pumpkin",rarity:"Legendary",chance:0.004,itemId:"wilds.item.ancient-orc-tablet",quantity:1,feedback:"Gruk records a new find: Ancient Field Tablet."},
 {id:"tribe-find.prized-boar-tusk",name:"Prized Boar Tusk",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.wild-boar",rarity:"Rare",chance:0.018,itemId:"wilds.item.boar-tusk",quantity:1,feedback:"Gruk records a new find: Prized Boar Tusk."},
 {id:"tribe-find.winter-wolf-pelt",name:"Winter Wolf Pelt",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.forest-wolf",rarity:"Rare",chance:0.018,itemId:"wilds.item.wolf-pelt",quantity:1,feedback:"Gruk records a new find: Winter Wolf Pelt."},
 {id:"tribe-find.fine-meadow-antler",name:"Fine Meadow Antler",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.meadow-deer",rarity:"Rare",chance:0.018,itemId:"wilds.item.antler",quantity:1,feedback:"Gruk records a new find: Fine Meadow Antler."},
 {id:"tribe-find.thick-bearhide",name:"Thick Bearhide",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.black-bear",rarity:"Rare",chance:0.018,itemId:"wilds.item.bearhide",quantity:1,feedback:"Gruk records a new find: Thick Bearhide."},
 {id:"tribe-find.dire-fang-trophy",name:"Dire Fang Trophy",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.dire-wolf",rarity:"Rare",chance:0.018,itemId:"wilds.item.direwolf-fang",quantity:1,feedback:"Gruk records a new find: Dire Fang Trophy."},
 {id:"tribe-find.fine-forest-silk",name:"Fine Forest Silk",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.giant-forest-spider",rarity:"Rare",chance:0.018,itemId:"wilds.item.spider-silk",quantity:1,feedback:"Gruk records a new find: Fine Forest Silk."},
 {id:"tribe-find.intact-venom-sac",name:"Intact Venom Sac",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.venomfang-snake",rarity:"Rare",chance:0.018,itemId:"wilds.item.venom-sac",quantity:1,feedback:"Gruk records a new find: Intact Venom Sac."},
 {id:"tribe-find.bristleback-trophy",name:"Bristleback Trophy",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.bristleback",rarity:"Legendary",chance:0.1,itemId:"wilds.item.bristleback-tusk",quantity:1,feedback:"Gruk records a new find: Bristleback Trophy."},
 {id:"tribe-find.broodmother-thread",name:"Broodmother Thread",skill:"Hunting",level:1,activity:"hunt",source:"wilds.creature.broodmother",rarity:"Legendary",chance:0.1,itemId:"wilds.item.broodmother-silk",quantity:1,feedback:"Gruk records a new find: Broodmother Thread."},
 {id:"tribe-find.fragrant-mint-cluster",name:"Fragrant Mint Cluster",skill:"Foraging",level:1,activity:"forage",source:"wild-mint",rarity:"Rare",chance:0.015,itemId:"wilds.item.wild-mint",quantity:1,feedback:"Gruk records a new find: Fragrant Mint Cluster."},
 {id:"tribe-find.sealed-honeycomb",name:"Sealed Honeycomb",skill:"Foraging",level:1,activity:"forage",source:"honey",rarity:"Rare",chance:0.015,itemId:"wilds.item.beeswax",quantity:1,feedback:"Gruk records a new find: Sealed Honeycomb."},
 {id:"tribe-find.morel-colony",name:"Morel Colony",skill:"Foraging",level:1,activity:"forage",source:"morel",rarity:"Rare",chance:0.015,itemId:"wilds.item.morel",quantity:1,feedback:"Gruk records a new find: Morel Colony."},
 {id:"tribe-find.luminous-cluster",name:"Luminous Cluster",skill:"Foraging",level:1,activity:"forage",source:"glowcap",rarity:"Rare",chance:0.015,itemId:"wilds.item.glowcap",quantity:1,feedback:"Gruk records a new find: Luminous Cluster."},
 {id:"tribe-find.ghost-fern-crown",name:"Ghost Fern Crown",skill:"Foraging",level:1,activity:"forage",source:"ghost-fern",rarity:"Rare",chance:0.015,itemId:"wilds.item.ghost-fern",quantity:1,feedback:"Gruk records a new find: Ghost Fern Crown."},
 {id:"tribe-find.stone-moss-crystal",name:"Stone Moss Crystal",skill:"Foraging",level:1,activity:"forage",source:"stone-moss",rarity:"Rare",chance:0.015,itemId:"wilds.item.quartz",quantity:1,feedback:"Gruk records a new find: Stone Moss Crystal."},
 {id:"tribe-find.hidden-wildflower-honey",name:"Hidden Wildflower Honey",skill:"Foraging",level:1,activity:"forage",source:"wildflower",rarity:"Rare",chance:0.015,itemId:"wilds.item.honey",quantity:1,feedback:"Gruk records a new find: Hidden Wildflower Honey."},
 {id:"tribe-find.pine-grain-pattern",name:"Pine Grain Pattern",activity:"harvest",source:"wood",regions:[7],toolLevel:21,itemId:"wilds.item.pine-log",chance:0.035,skill:"Woodcutting",level:60,rarity:"Rare",quantity:1},
 {id:"tribe-find.tin-veined-slate",name:"Tin-veined Slate",activity:"harvest",source:"stone",regions:[6],toolLevel:11,itemId:"wilds.item.tin-ore",chance:0.035,skill:"Mining",level:60,rarity:"Rare",quantity:1},
 {id:"tribe-find.pumpkinseed-fossil",name:"Pumpkinseed Fossil",activity:"catch",source:"005-pumpkinseed",itemId:"wilds.item.fossil",chance:0.12,skill:"Fishing",level:60,rarity:"Rare",quantity:1},
 {id:"tribe-find.cabbage-bed-mint",name:"Cabbage-bed Mint",activity:"harvest",source:"cabbage",regions:[4],itemId:"wilds.item.wild-mint",chance:0.06,skill:"Farming",level:60,rarity:"Rare",quantity:1},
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
export type SpecialistAcquisition=
 | {kind:'recipe';facility:Building;craftSkill:Skill;craftLevel:number;stock:Partial<Stock>;material:string;quantity:number}
 | {kind:'accomplishment';crossSkill:Skill;crossLevel:number;regions:number}
 | {kind:'discovery';discoveryId:string};
export interface SpecialistGear {
 id:string;name:string;slot:'hands'|'waist';skill:Skill;level:number;armor:number;
 modifiers:Partial<Record<SkillEffect,number>>;
 acquisition?:SpecialistAcquisition;
}
export const specialistGear:readonly SpecialistGear[]=[
 {id:'mastery.forester-wrap',name:'Forester’s Wrap',slot:'hands',skill:'Woodcutting',level:5,armor:0,modifiers:{speed:.06}},
 {id:'mastery.forager-satchel',name:'Forager’s Satchel',slot:'waist',skill:'Foraging',level:5,armor:0,modifiers:{discovery:.25}},
 {id:"mastery.tribe-forester-cord",name:"Forester Cord",slot:"waist",skill:"Woodcutting",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Smithing",crossLevel:15,regions:2}},
 {id:"mastery.tribe-forester-bracers",name:"Forester Bracers",slot:"hands",skill:"Woodcutting",level:60,armor:0,modifiers:{speed:0.07},acquisition:{kind:"discovery",discoveryId:"tribe-find.pine-grain-pattern"}},
 {id:"mastery.tribe-forester-sash",name:"Forester Sash",slot:"waist",skill:"Woodcutting",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Smithing",crossLevel:50,regions:4}},
 {id:"mastery.tribe-stonebreaker-grips",name:"Stonebreaker Grips",slot:"hands",skill:"Mining",level:10,armor:0,modifiers:{yield:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Woodcutting",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.birch-log",quantity:2}},
 {id:"mastery.tribe-stonebreaker-cord",name:"Stonebreaker Cord",slot:"waist",skill:"Mining",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Woodcutting",crossLevel:15,regions:2}},
 {id:"mastery.tribe-stonebreaker-bracers",name:"Stonebreaker Bracers",slot:"hands",skill:"Mining",level:60,armor:0,modifiers:{yield:0.07},acquisition:{kind:"discovery",discoveryId:"tribe-find.tin-veined-slate"}},
 {id:"mastery.tribe-stonebreaker-sash",name:"Stonebreaker Sash",slot:"waist",skill:"Mining",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Woodcutting",crossLevel:50,regions:4}},
 {id:"mastery.tribe-tracker-grips",name:"Tracker Grips",slot:"hands",skill:"Hunting",level:10,armor:0,modifiers:{discovery:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Cooking",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.wild-mint",quantity:2}},
 {id:"mastery.tribe-tracker-cord",name:"Tracker Cord",slot:"waist",skill:"Hunting",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Cooking",crossLevel:15,regions:2}},
 {id:"mastery.tribe-tracker-bracers",name:"Tracker Bracers",slot:"hands",skill:"Hunting",level:60,armor:0,modifiers:{discovery:0.07},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Cooking",craftLevel:30,stock:{wood:60,iron:15},material:"wilds.item.wild-mint",quantity:6}},
 {id:"mastery.tribe-tracker-sash",name:"Tracker Sash",slot:"waist",skill:"Hunting",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Cooking",crossLevel:50,regions:4}},
 {id:"mastery.tribe-warrior-grips",name:"Warrior Grips",slot:"hands",skill:"Combat",level:10,armor:0,modifiers:{xp:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Smithing",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.copper-ore",quantity:2}},
 {id:"mastery.tribe-warrior-cord",name:"Warrior Cord",slot:"waist",skill:"Combat",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Smithing",crossLevel:15,regions:2}},
 {id:"mastery.tribe-warrior-bracers",name:"Warrior Bracers",slot:"hands",skill:"Combat",level:60,armor:0,modifiers:{xp:0.07},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Smithing",craftLevel:30,stock:{wood:60,iron:15},material:"wilds.item.copper-ore",quantity:6}},
 {id:"mastery.tribe-warrior-sash",name:"Warrior Sash",slot:"waist",skill:"Combat",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Smithing",crossLevel:50,regions:4}},
 {id:"mastery.tribe-tanner-grips",name:"Tanner Grips",slot:"hands",skill:"Leatherworking",level:10,armor:0,modifiers:{craft:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Hunting",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.wolf-pelt",quantity:2}},
 {id:"mastery.tribe-tanner-cord",name:"Tanner Cord",slot:"waist",skill:"Leatherworking",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Hunting",crossLevel:15,regions:2}},
 {id:"mastery.tribe-tanner-bracers",name:"Tanner Bracers",slot:"hands",skill:"Leatherworking",level:60,armor:0,modifiers:{craft:0.07},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Hunting",craftLevel:30,stock:{wood:60,iron:15},material:"wilds.item.wolf-pelt",quantity:6}},
 {id:"mastery.tribe-tanner-sash",name:"Tanner Sash",slot:"waist",skill:"Leatherworking",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Hunting",crossLevel:50,regions:4}},
 {id:"mastery.tribe-forgekeeper-grips",name:"Forgekeeper Grips",slot:"hands",skill:"Smithing",level:10,armor:0,modifiers:{craft:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Mining",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.copper-ore",quantity:2}},
 {id:"mastery.tribe-forgekeeper-cord",name:"Forgekeeper Cord",slot:"waist",skill:"Smithing",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Mining",crossLevel:15,regions:2}},
 {id:"mastery.tribe-forgekeeper-bracers",name:"Forgekeeper Bracers",slot:"hands",skill:"Smithing",level:60,armor:0,modifiers:{craft:0.07},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Mining",craftLevel:30,stock:{wood:60,iron:15},material:"wilds.item.copper-ore",quantity:6}},
 {id:"mastery.tribe-forgekeeper-sash",name:"Forgekeeper Sash",slot:"waist",skill:"Smithing",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Mining",crossLevel:50,regions:4}},
 {id:"mastery.tribe-builder-grips",name:"Builder Grips",slot:"hands",skill:"Construction",level:10,armor:0,modifiers:{xp:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Woodcutting",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.oak-log",quantity:2}},
 {id:"mastery.tribe-builder-cord",name:"Builder Cord",slot:"waist",skill:"Construction",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Woodcutting",crossLevel:15,regions:2}},
 {id:"mastery.tribe-builder-bracers",name:"Builder Bracers",slot:"hands",skill:"Construction",level:60,armor:0,modifiers:{xp:0.07},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Woodcutting",craftLevel:30,stock:{wood:60,iron:15},material:"wilds.item.oak-log",quantity:6}},
 {id:"mastery.tribe-builder-sash",name:"Builder Sash",slot:"waist",skill:"Construction",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Woodcutting",crossLevel:50,regions:4}},
 {id:"mastery.tribe-hearthcook-grips",name:"Hearthcook Grips",slot:"hands",skill:"Cooking",level:10,armor:0,modifiers:{xp:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Foraging",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.wild-mint",quantity:2}},
 {id:"mastery.tribe-hearthcook-cord",name:"Hearthcook Cord",slot:"waist",skill:"Cooking",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Foraging",crossLevel:15,regions:2}},
 {id:"mastery.tribe-hearthcook-bracers",name:"Hearthcook Bracers",slot:"hands",skill:"Cooking",level:60,armor:0,modifiers:{xp:0.07},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Foraging",craftLevel:30,stock:{wood:60,iron:15},material:"wilds.item.wild-mint",quantity:6}},
 {id:"mastery.tribe-hearthcook-sash",name:"Hearthcook Sash",slot:"waist",skill:"Cooking",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Foraging",crossLevel:50,regions:4}},
 {id:"mastery.tribe-riverkeeper-grips",name:"Riverkeeper Grips",slot:"hands",skill:"Fishing",level:10,armor:0,modifiers:{discovery:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Leatherworking",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.fiber",quantity:2}},
 {id:"mastery.tribe-riverkeeper-cord",name:"Riverkeeper Cord",slot:"waist",skill:"Fishing",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Leatherworking",crossLevel:15,regions:2}},
 {id:"mastery.tribe-riverkeeper-bracers",name:"Riverkeeper Bracers",slot:"hands",skill:"Fishing",level:60,armor:0,modifiers:{discovery:0.07},acquisition:{kind:"discovery",discoveryId:"tribe-find.pumpkinseed-fossil"}},
 {id:"mastery.tribe-riverkeeper-sash",name:"Riverkeeper Sash",slot:"waist",skill:"Fishing",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Leatherworking",crossLevel:50,regions:4}},
 {id:"mastery.tribe-grower-grips",name:"Grower Grips",slot:"hands",skill:"Farming",level:10,armor:0,modifiers:{discovery:0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Foraging",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.wildflower",quantity:2}},
 {id:"mastery.tribe-grower-cord",name:"Grower Cord",slot:"waist",skill:"Farming",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Foraging",crossLevel:15,regions:2}},
 {id:"mastery.tribe-grower-bracers",name:"Grower Bracers",slot:"hands",skill:"Farming",level:60,armor:0,modifiers:{discovery:0.07},acquisition:{kind:"discovery",discoveryId:"tribe-find.cabbage-bed-mint"}},
 {id:"mastery.tribe-grower-sash",name:"Grower Sash",slot:"waist",skill:"Farming",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Foraging",crossLevel:50,regions:4}},
 {id:"mastery.tribe-herbalist-cord",name:"Herbalist Cord",slot:"waist",skill:"Foraging",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Farming",crossLevel:15,regions:2}},
 {id:"mastery.tribe-herbalist-bracers",name:"Herbalist Bracers",slot:"hands",skill:"Foraging",level:60,armor:0,modifiers:{discovery:0.07},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Farming",craftLevel:30,stock:{wood:60,iron:15},material:"wilds.item.fiber",quantity:6}},
 {id:"mastery.tribe-herbalist-sash",name:"Herbalist Sash",slot:"waist",skill:"Foraging",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Farming",crossLevel:50,regions:4}},
 {id:"mastery.tribe-steward-grips",name:"Steward Grips",slot:"hands",skill:"Stewardship",level:10,armor:0,modifiers:{"recruit-cost":0.03},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Construction",craftLevel:5,stock:{wood:18,iron:3},material:"wilds.item.birch-log",quantity:2}},
 {id:"mastery.tribe-steward-cord",name:"Steward Cord",slot:"waist",skill:"Stewardship",level:30,armor:0,modifiers:{xp:0.05},acquisition:{kind:"accomplishment",crossSkill:"Construction",crossLevel:15,regions:2}},
 {id:"mastery.tribe-steward-bracers",name:"Steward Bracers",slot:"hands",skill:"Stewardship",level:60,armor:0,modifiers:{"recruit-cost":0.07},acquisition:{kind:"recipe",facility:"smith",craftSkill:"Construction",craftLevel:30,stock:{wood:60,iron:15},material:"wilds.item.birch-log",quantity:6}},
 {id:"mastery.tribe-steward-sash",name:"Steward Sash",slot:"waist",skill:"Stewardship",level:90,armor:0,modifiers:{xp:0.09},acquisition:{kind:"accomplishment",crossSkill:"Construction",crossLevel:50,regions:4}},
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
