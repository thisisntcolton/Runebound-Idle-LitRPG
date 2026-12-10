import type { Resource } from './systems/Economy';
import type { Skill } from './systems/Progression';

export type FrontierRegion = 3 | 5 | 6 | 7;
type Point = readonly [number, number];
export type Footprint = readonly [number, number, number, number];
export const frontierNames = {3:'Sun-Dappled Meadows',5:'Copper Creek',6:'Forgotten Ruins',7:'Briarwood Forest'} as const;
export const frontierRegion = (id:number):id is FrontierRegion => Object.hasOwn(frontierNames,id);

export const frontierTerrain:Record<FrontierRegion,{paths:readonly Point[][];walls:readonly Footprint[];water:readonly Footprint[];bridges:readonly Footprint[]}> = {
 3:{paths:[[[0,260],[105,260],[180,242],[260,260],[360,260]],[[180,65],[180,242],[180,510]],[[180,325],[98,355],[63,419]]],
    walls:[[51,142,40,19]],water:[[205,326,75,62]],bridges:[]},
 5:{paths:[[[0,260],[360,260]],[[180,65],[139,121],[137,260],[139,464],[180,510]],[[219,127],[219,424],[320,420]]],
    walls:[[260,129,62,22],[61,380,38,19]],water:[[155,122,50,342]],bridges:[[145,246,70,28],[145,373,70,24]]},
 6:{paths:[[[180,65],[180,510]],[[0,260],[360,260]],[[180,345],[254,345],[283,401]]],
    walls:[[227,291,95,14],[227,305,14,86],[308,305,14,104],[227,407,35,13],[286,407,36,13],[55,182,65,14],[55,196,14,29],[106,196,14,29]],
    water:[],bridges:[]},
 7:{paths:[[[180,65],[180,212],[163,332],[180,510]],[[0,260],[77,260],[180,212],[264,260],[360,260]],[[163,332],[89,365],[65,431]]],
    walls:[[46,337,47,22],[257,151,60,20],[226,357,53,15]],water:[],bridges:[]},
};
const inside=(x:number,y:number,[left,top,w,h]:Footprint)=>x>=left&&x<=left+w&&y>=top&&y<=top+h;
export function frontierBlocked(region:number,x:number,y:number) {
 if(!frontierRegion(region))return false;
 const map=frontierTerrain[region];
 return map.walls.some(box=>inside(x,y,box)) || (map.water.some(box=>inside(x,y,box))&&!map.bridges.some(box=>inside(x,y,box)));
}
export function frontierLineClear(region:number,x:number,y:number,tx:number,ty:number) {
 if(!frontierRegion(region))return true;
 const steps=Math.ceil(Math.hypot(tx-x,ty-y)/5);
 for(let i=1;i<steps;i++)if(frontierBlocked(region,x+(tx-x)*i/steps,y+(ty-y)*i/steps))return false;
 return true;
}

export type FrontierNode={region:FrontierRegion;id:string;name:string;x:number;y:number;kind:Resource;texture:string;tint:number;level:number;respawn:number;ingredient?:'herbs'|'berries';rare?:string};
type NodeRow = readonly [id:string,name:string,x:number,y:number];
const nodesFor=(region:FrontierRegion,kind:Resource,texture:string,tint:number,level:number,respawn:number,rows:readonly NodeRow[],ingredient?:FrontierNode['ingredient']):FrontierNode[]=>
 rows.map(([id,name,x,y])=>({region,id,name,x,y,kind,texture,tint,level,respawn,ingredient}));
export const frontierNodes:readonly FrontierNode[]=[
 ...nodesFor(3,'wood','tree',0xe4dca0,1,255000,[['oak-log','Oak Log',257,152]]),
 ...nodesFor(3,'wood','tree2',0xfff3ca,1,210000,[['birch-log','Birch Log',295,294]]),
 ...nodesFor(3,'food','food',0xb29fdf,1,155000,[['blackberry','Blackberry',96,205],['blueberry','Blueberry',239,222],['raspberry','Raspberry',92,298],['elderberry','Elderberry',290,433]],'berries'),
 ...nodesFor(3,'food','food',0xbcd381,1,150000,[['wild-mint','Wild Mint',53,224],['wildflower','Wildflower',260,113],['yarrow','Yarrow',99,424],['fiber','Plant Fiber',205,403]],'herbs'),
 ...nodesFor(3,'food','barrel',0xe2b866,2,290000,[['honey','Wild Honey',292,207],['beeswax','Beeswax',127,321]],'herbs'),
 ...nodesFor(5,'wood','tree2',0xaae1ac,1,230000,[['willow-log','Willow Log',102,150]]),
 ...nodesFor(5,'stone','stone',0xd3a27c,1,340000,[['copper-ore','Copper Ore',264,181],['clay','Clay',92,315],['flint','Flint',61,204],['quartz','Quartz',286,336]]),
 ...nodesFor(5,'stone','stone',0xa0c0ca,4,440000,[['tin-ore','Tin Ore',287,146],['coal','Coal',267,456]]),
 ...nodesFor(5,'food','food',0x98d2a6,1,145000,[['rivercress','Rivercress',116,287],['reeds','Reeds',218,335]],'herbs'),
 ...nodesFor(7,'wood','tree',0x86b2a2,2,250000,[['pine-log','Pine Log',61,143],['cedar-log','Cedar Log',274,209],['resin','Pine Resin',128,282],['heartwood','Heartwood',249,433]]),
 ...nodesFor(7,'wood','tree2',0xc6c498,1,210000,[['birch-log','Birch Log',217,172],['oak-log','Oak Log',92,405]]),
 ...nodesFor(7,'food','food',0xe7b984,1,165000,[['chanterelle','Chanterelle',100,182],['morel','Morel',231,285],['button-mushroom','Button Mushroom',57,302],['glowcap','Glowcap',266,391]],'herbs'),
 ...nodesFor(7,'food','food',0x9ac37e,1,150000,[['sage','Sage',99,320],['thyme','Thyme',296,309],['nettle','Nettle',204,418],['wild-garlic','Wild Garlic',75,456]],'herbs'),
 ...nodesFor(6,'stone','stone',0xb6aa97,2,370000,[['fossil','Fern Fossil',74,154],['old-copper-coin','Old Copper Coin',92,298],['ancient-orc-tablet','Ancient Orc Tablet',272,315]]),
 ...nodesFor(6,'stone','stone',0xc6a269,5,510000,[['garnet','Garnet',69,386],['amber','Amber',277,383]]),
 ...nodesFor(6,'food','food',0x8aab77,1,190000,[['stone-moss','Stone Moss',113,376],['ghost-fern','Ghost Fern',296,196]],'herbs'),
].map(node=>({...node,rare:node.id==='resin'?'amber':node.id==='copper-ore'?'garnet':undefined}));

type FindRow = readonly [name:string,x:number,y:number,description:string,reward?:string];
const findsFor=(region:FrontierRegion,rows:readonly FindRow[])=>rows.map(([name,x,y,description,reward])=>({region,name,x,y,description,reward}));
export const frontierFinds=[
 ...findsFor(3,[
  ['The Quiet Camp',72,168,'Two bedrolls face the road. The smaller one has been used recently.','fiber'],
  ['Three Sisters Cairn',127,126,'Three smooth river stones mark the sisters who led the first spring drive.'],
  ['The Honey Run',309,225,'The hornets circle the lower hive. Someone left a smoked reed bundle beneath it.','honey'],
  ['Stillwater Bank',192,344,'Minnows gather where the shade reaches the pond first. A rod works from the western bank.'],
  ['The Hidden Brambles',304,417,'A gap in the thorns leads to an untouched patch of berries.','blackberry'],
  ['A Feather on the Fence',235,270,'A red feather is tied to the old trail marker so returning hunters can find the road.','feather'],
 ]),
 ...findsFor(5,[
  ['Two Waters Crossing',140,260,'Creek keepers fitted these planks above the spring flood line.'],
  ['The Copper Seam',244,161,'Green streaks in the cliff are a warning of copper farther inside.','copper-ore'],
  ['The Reed Blind',222,355,'Woven reeds hide a quiet place to cast downstream.','reeds'],
  ['Fossil Wash',73,400,'A shell outline suggests the creek was once deeper and much wider.','fossil'],
  ['Lower Sluice',213,383,'The lower crossing was built for carts. Its wood is almost worn through.'],
  ['A Miner’s Last Tally',291,122,'The tally marks stop midway through the last bundle. One line reads “leave the guardian alone.”'],
 ]),
 ...findsFor(7,[
  ['The Snarekeeper’s Cabin',72,371,'The rack holds a leather loop and an unused snare. Whoever left expected to come back.','sinew'],
  ['The Rootbound Shrine',278,180,'A pitch cup at the shrine explains how the wardens kept the lamps burning.','resin'],
  ['The Listening Log',239,345,'A hollow fallen cedar carries the sounds of the forest farther than it should.'],
  ['Blue Light Under Bark',284,380,'This patch of glowcaps marks the start of a narrow return trail.','glowcap'],
  ['A Trail of Boar Sign',113,254,'Fresh grooves show a large boar circling downslope. The smaller tracks point away.'],
  ['The Herbkeeper’s Braid',74,474,'Dried sage hangs beside a sturdy braid. It was tied by a practiced hand.','sage'],
 ]),
 ...findsFor(6,[
  ['The Broken Procession',85,173,'The inscription lists kitchen workers before generals. Both names have weathered alike.'],
  ['Coins Under Flagstone',152,220,'A loose stone covers a coin wrapped in what remains of a cloth purse.','old-copper-coin'],
  ['The Watch Court',275,398,'The narrow entrance allowed the watch to see both approaches. One guard is still keeping watch.'],
  ['A Door Without a House',195,316,'A small keyhole survives on the gatepost. The lock and door are long gone.'],
  ['The Bell Ledger',295,238,'The scratched notes show a bell rung at noon for travellers caught beyond the wall.'],
  ['The Cistern Mark',104,429,'A shallow cut in the wall points toward the last usable well.','stone-moss'],
  ['The Refuge Alcove',241,453,'The empty water bottle is new. Someone sheltered here very recently.'],
 ]),
];
export const frontierClues:Readonly<Record<string,{requires:string;hint:string}>>={
 'The Hidden Brambles':{requires:'A Feather on the Fence',hint:'A row of bent stakes leads back to a trail marker. Look for a feather on the fence.'},
 'Blue Light Under Bark':{requires:'The Listening Log',hint:'The glimmer vanishes between the roots. Follow the hollow log to find the gap.'},
 'The Refuge Alcove':{requires:'The Bell Ledger',hint:'Three carved bells mark the stones. Find the ledger to learn which bell marked the sheltered door.'},
};

export const frontierSurvivors = [
 {id:12001,region:3,x:50,y:181,name:'Talla Reedhand',job:'food',trait:'Forager',request:'wildflower',need:2,
  intro:'Talla kept seeds dry by wrapping them inside an old boot. She asks for wildflowers to mark the route to the camp.'},
 {id:12002,region:7,x:50,y:373,name:'Vasha Pitchbinder',job:'wood',trait:'Resin worker',request:'resin',need:2,
  intro:'Vasha is nursing a damaged ankle beside the cabin. Resin will seal the splint bindings for the walk to Blackroot.'},
 {id:12003,region:5,x:272,y:117,name:'Brok Flintthumb',job:'stone',trait:'Creek mason',request:'flint',need:2,
  intro:'Brok wants flint to finish the creek marker before he leaves the crossing.'},
 {id:12004,region:6,x:243,y:449,name:'Morga Bellkeeper',job:'iron',trait:'Salvager',request:'old-copper-coin',need:1,
  intro:'Morga kept the refuge open while the watch failed. She asks you to recover a toll coin as evidence of who used it.'},
 {id:12005,region:3,x:300,y:360,name:'Brena Waxhand',job:'food',trait:'Beekeeper',request:'beeswax',need:2,
  intro:'Brena keeps one hand in her sleeve where the hornets stung her. Salvaged wax will let her seal the travel hive.'},
 {id:12006,region:3,x:147,y:411,name:'Rusk Thornbinder',job:'wood',trait:'Hedge layer',request:'fiber',need:3,
  intro:'Rusk has been weaving a fence a little at a time. A fresh length of fiber will free the last gate from the thorns.'},
 {id:12007,region:5,x:118,y:436,name:'Drega Reedcutter',job:'food',trait:'Creek tender',request:'reeds',need:3,
  intro:'Drega is sheltering on the west bank. She needs dry reeds to recover the seed basket she dropped in the shallows.'},
 {id:12008,region:7,x:164,y:429,name:'Korr Mosswise',job:'food',trait:'Mushroom keeper',request:'chanterelle',need:2,
  intro:'Korr can identify a mushroom by its stem alone, though he insists on checking twice. Bring a pair for his traveling culture.'},
 {id:12009,region:7,x:310,y:327,name:'Nara Splitbark',job:'wood',trait:'Cabin carpenter',request:'cedar-log',need:2,
  intro:'Nara is dismantling a dry door one peg at a time. Cedar will protect the tools inside her travel chest.'},
 {id:12010,region:6,x:144,y:385,name:'Thorn Stonewake',job:'stone',trait:'Ruin surveyor',request:'stone-moss',need:2,
  intro:'Thorn is making a charcoal rubbing before the rain hits. Stone moss will pad the fragments and keep their edges from chipping.'},
] as const;

export type FrontierGear = {id:string;name:string;slot:string;armor:number;skill:Skill;rarity:string;use:string;weapon?:{damage:number;interval:number;stamina:number};perk?:readonly [Skill,number];recipe?:readonly (readonly [string,number])[];level?:number};
export const frontierGear:readonly FrontierGear[]=[
 {id:'stone-handaxe',name:'Flint Hand Axe',slot:'weapon',armor:0,skill:'Smithing',rarity:'Common',use:'A deliberate, low-stamina weapon.',weapon:{damage:7,interval:1120,stamina:2},recipe:[['flint',3],['oak-log',2],['fiber',2]],level:2},
 {id:'copper-sword',name:'Copper Sword',slot:'weapon',armor:0,skill:'Smithing',rarity:'Uncommon',use:'Quick recovery after each swing.',weapon:{damage:8,interval:850,stamina:3},recipe:[['copper-ore',5],['coal',2],['birch-log',1]],level:6},
 {id:'bronze-sword',name:'Bronze Cutlass',slot:'weapon',armor:0,skill:'Smithing',rarity:'Rare',use:'Heavier bronze edge for harder targets.',weapon:{damage:11,interval:940,stamina:4},recipe:[['copper-ore',7],['tin-ore',4],['coal',4]],level:11},
 {id:'bone-spear',name:'Bone Hunting Spear',slot:'weapon',armor:0,skill:'Hunting',rarity:'Uncommon',use:'Conserves stamina during long fights.',weapon:{damage:7,interval:1000,stamina:1.5},recipe:[['bone',3],['sinew',2],['cedar-log',2]],level:4},
 {id:'flint-knife',name:'Flint Skinning Knife',slot:'weapon',armor:0,skill:'Hunting',rarity:'Common',use:'Fast, light strikes and stronger hunting yields.',weapon:{damage:5,interval:710,stamina:1.4},perk:['Hunting',.08],recipe:[['flint',2],['sinew',2],['birch-log',1]],level:2},
 {id:'resin-shield',name:'Resinbound Shield',slot:'offhand',armor:2,skill:'Construction',rarity:'Uncommon',use:'A light shield with the existing offhand block chance.',recipe:[['resin',3],['oak-log',4],['fiber',2]],level:4},
 {id:'fur-mantle',name:'Foxfur Mantle',slot:'chest',armor:3,skill:'Leatherworking',rarity:'Uncommon',use:'Light insulation and improved hunting yields.',perk:['Hunting',.08],recipe:[['fur',3],['hide',3],['sinew',2]],level:4},
 {id:'cedar-gloves',name:'Pitchbound Work Gloves',slot:'hands',armor:1,skill:'Leatherworking',rarity:'Uncommon',use:'A small bonus to woodcutting yields.',perk:['Woodcutting',.08],recipe:[['hide',2],['resin',3],['cedar-log',1]],level:3},
 {id:'reed-gaiters',name:'Reed-Woven Gaiters',slot:'feet',armor:1,skill:'Leatherworking',rarity:'Common',use:'Helps keep tools steady for a small mining yield bonus.',perk:['Mining',.08],recipe:[['reeds',4],['beeswax',2],['hide',2]],level:3},
 {id:'creek-tackle',name:'Willow Tackle Belt',slot:'waist',armor:0,skill:'Fishing',rarity:'Uncommon',use:'Improves the chance of better catches.',perk:['Fishing',.10],recipe:[['willow-log',2],['reeds',3],['feather',2]],level:3},
 {id:'amber-belt',name:'Amber Wayfinder',slot:'waist',armor:1,skill:'Construction',rarity:'Rare',use:'Keeps rock tools within reach for a small mining yield bonus.',perk:['Mining',.12],recipe:[['amber',2],['garnet',1],['clay',2]],level:5},
 {id:'brood-weave',name:'Broodmother’s Weave',slot:'hands',armor:2,skill:'Leatherworking',rarity:'Rare',use:'Exceptional grip when gathering wood.',perk:['Woodcutting',.14]},
 {id:'bristleback-guard',name:'Bristleback Guard',slot:'chest',armor:5,skill:'Leatherworking',rarity:'Rare',use:'Protective hide with a hunting yield bonus.',perk:['Hunting',.12]},
 {id:'copperback-helm',name:'Copperback Helm',slot:'head',armor:3,skill:'Smithing',rarity:'Rare',use:'A heavy mining helm with a yield bonus.',perk:['Mining',.14]},
 {id:'sentinel-blade',name:'Sentinel’s Edge',slot:'weapon',armor:0,skill:'Smithing',rarity:'Epic',use:'Powerful but slower and tiring to swing.',weapon:{damage:15,interval:1150,stamina:5}},
];
export const frontierItem = (id:string)=>'wilds.item.'+id;
export const frontierItemName = (id:string)=>frontierNodes.find(node=>frontierItem(node.id)===id)?.name??id.replace(/^wilds\.item\./,'').replaceAll('-',' ').replace(/\b\w/g,c=>c.toUpperCase());
export const frontierPerk = (equipped:Record<string,string>,skill:Skill)=>Math.max(0,...frontierGear.filter(item=>item.perk?.[0]===skill&&equipped[item.slot]===frontierItem(item.id)).map(item=>item.perk![1]));
export const frontierForage = {
 berries:['blackberry','blueberry','raspberry','elderberry'],
 herbs:['wild-mint','yarrow','rivercress','sage','thyme','nettle','wild-garlic','chanterelle','morel','button-mushroom','glowcap'],
} as const;

export const frontierContracts = [
 {id:'frontier.meadow',name:'A Basket for the Road',event:'frontier.blueberry',target:2,reward:'honey',text:'Gather two handfuls of blueberries from the meadow.'},
 {id:'frontier.loom',name:'Threads for the Loom',event:'frontier.fiber',target:3,reward:'beeswax',text:'Gather three bundles of plant fiber for the loom.'},
 {id:'frontier.stone',name:'Sparks for the Hearth',event:'frontier.flint',target:3,reward:'reeds',text:'Mine three pieces of flint along Copper Creek.'},
 {id:'frontier.forge',name:'The First Alloy',event:'frontier.tin-ore',target:2,reward:'copper-ore',text:'Mine two chunks of tin while scouting the creek deposits.'},
 {id:'frontier.forest',name:'Pitch Before the Rain',event:'frontier.resin',target:3,reward:'fiber',text:'Gather three portions of resin for the cabin repairs.'},
 {id:'frontier.gloam',name:'Lanternless Gathering',event:'frontier.glowcap',target:2,reward:'wild-mint',text:'Gather two glowcaps below the fallen cedar.'},
 {id:'frontier.fossil',name:'A Stone That Was Alive',event:'frontier.fossil',target:2,reward:'clay',text:'Excavate two fern fossils for the Chronicle archive.'},
 {id:'frontier.watch',name:'A Turn of the Watch',event:'frontier.defeat.forgotten-sentinel',target:1,reward:'old-copper-coin',text:'Defeat the Forgotten Sentinel in the ruin’s watch court.'},
] as const;
