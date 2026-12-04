import {crops} from './systems/Farming';
import {fish} from './systems/Fish';

export const cookingCategories = ['Breakfasts','Soups','Stews','Grilled meats','Fish dishes','Vegetable dishes','Breads','Desserts','Beverages','Regional specialties','Tribal feasts','Legendary meals','Mythical meals'] as const;
export const cookingRarities = ['Common','Uncommon','Rare','Epic','Legendary','Mythical'] as const;
export type CookingCategory = typeof cookingCategories[number];
export type CookingRarity = typeof cookingRarities[number];
export type FoodEffect = 'staminaRegen'|'skillXp'|'gatherYield'|'damage'|'resistance'|'fishing'|'movement'|'maxHealth'|'maxStamina';
export type Ingredient = 'food'|'wood'|'water'|'herbs'|'berries'|'rabbit'|'boar'|`crop:${typeof crops[number]['id']}`|`fish:${number}`;
export type Discovery =
 | {kind:'level'|'experiment'}
 | {kind:'npc';npc:number;name:string}
 | {kind:'merchant';venue:'Bakery'|'Tavern'|'Fishmonger';gold:number}
 | {kind:'region';region:number}
 | {kind:'quest';step:number}
 | {kind:'loot';creature:string;name:string}
 | {kind:'fish'};
export interface Recipe {
 id:string; name:string; category:CookingCategory; rarity:CookingRarity; level:number;
 ingredients:readonly [Ingredient,number][]; discovery:Discovery;
 health:number; hunger:number; stamina:number; thirst:number; xp:number;
 effect?:{type:FoodEffect;power:number;duration:number};
 legacy?:'health'|'stamina';
}

type Variant = readonly [id:string,name:string,ingredient:Ingredient,amount?:number];
type Family = {
 category:CookingCategory; rarity:CookingRarity; level:number; discovery:Discovery;
 base:readonly [Ingredient,number][]; effect?:FoodEffect; variants:readonly Variant[];
};
const level:Discovery={kind:'level'}, experiment:Discovery={kind:'experiment'}, catchFish:Discovery={kind:'fish'};
const region=(region:number):Discovery=>({kind:'region',region});
const quest=(step:number):Discovery=>({kind:'quest',step});
const npc=(npc:number,name:string):Discovery=>({kind:'npc',npc,name});
const merchant=(venue:'Bakery'|'Tavern'|'Fishmonger',gold:number):Discovery=>({kind:'merchant',venue,gold});
const loot=(creature:string,name:string):Discovery=>({kind:'loot',creature,name});
const root = 'crop:potato', carrot = 'crop:carrot', turnip = 'crop:turnip', wheat = 'crop:wheat', cabbage = 'crop:cabbage', pumpkin = 'crop:pumpkin';
const families:Family[] = [
 {category:'Breakfasts',rarity:'Common',level:1,discovery:level,base:[['food',2]],variants:[
  ['emberside-bites','Emberside Bites','wood'],['berry-mash','Warm Berry Mash','berries'],['herb-hash','Skillet Herb Hash','herbs'],['ash-potato','Ash-Baked Potato',root],['trail-breakfast','Trail Breakfast','food',2]]},
 {category:'Breakfasts',rarity:'Common',level:4,discovery:experiment,base:[['food',2],['wood',1]],effect:'staminaRegen',variants:[
  ['berry-skillet','Berry Skillet','berries',2],['rabbit-breakfast','Hunter’s Breakfast','rabbit'],['carrot-hash','Carrot Hash',carrot],['minnow-breakfast','Dawn Minnows','fish:1'],['wheatcakes','Toasted Wheatcakes',wheat]]},
 {category:'Soups',rarity:'Common',level:4,discovery:level,base:[['food',1],['water',1]],variants:[
  ['green-broth','Green Broth','herbs'],['potato-broth','Potato Broth',root],['carrot-soup','Carrot Soup',carrot],['turnip-soup','Turnip Soup',turnip],['chub-broth','Creek Chub Broth','fish:2']]},
 {category:'Stews',rarity:'Common',level:8,discovery:quest(2),base:[['food',3],['wood',1]],effect:'maxHealth',variants:[
  ['root-stew','Root Cellar Stew',root],['rabbit-pot','Rabbit Camp Pot','rabbit'],['perch-stew','Yellow Perch Stew','fish:4'],['cabbage-pot','Cabbage Camp Pot',cabbage],['boar-stew','Ironwood Boar Stew','boar']]},
 {category:'Grilled meats',rarity:'Common',level:5,discovery:region(3),base:[['rabbit',1],['wood',1]],effect:'damage',variants:[
  ['smoke-rabbit','Smoked Rabbit Skewer','herbs'],['berry-rabbit','Berry-Glazed Rabbit','berries'],['rabbit-potato','Rabbit and Potato Skewers',root],['hearty-rabbit','Double Rabbit Skewer','rabbit'],['boar-rabbit','Woodland Mixed Grill','boar']]},
 {category:'Fish dishes',rarity:'Common',level:5,discovery:catchFish,base:[['wood',1],['food',1]],effect:'fishing',variants:[
  ['minnow-crisp','Crisped River Minnows','fish:1'],['bluegill-grill','Grilled Bluegill','fish:3'],['carp-ash','Ash-Roasted Carp','fish:7'],['bass-herb','Ember Rock Bass','fish:8'],['loach-grill','Stone Loach Grill','fish:17']]},
 {category:'Vegetable dishes',rarity:'Common',level:7,discovery:experiment,base:[['herbs',1],['wood',1]],effect:'gatherYield',variants:[
  ['herbed-potatoes','Herbed Potatoes',root],['carrot-coals','Coal-Roasted Carrots',carrot],['turnip-coals','Pepperless Turnip Wedges',turnip],['cabbage-wrap','Warm Cabbage Wrap',cabbage],['pumpkin-sears','Pumpkin Slices',pumpkin]]},
 {category:'Breads',rarity:'Common',level:9,discovery:npc(1,'Barnaby Crumbs'),base:[[wheat,1],['wood',1]],effect:'maxStamina',variants:[
  ['camp-flatbread','Camp Flatbread','food'],['berry-loaf','Berry Crumb Loaf','berries'],['green-loaf','Green Herb Loaf','herbs'],['potato-roll','Potato Roll',root],['carrot-roll','Carrot Knot',carrot]]},
 {category:'Desserts',rarity:'Common',level:10,discovery:level,base:[['berries',1],['food',1]],variants:[
  ['berry-cup','Warm Berry Cup','berries'],['berry-crumble','Berry Crumble',wheat],['carrot-sweet','Sweet Carrot Mash',carrot],['pumpkin-parcel','Pumpkin Parcel',pumpkin],['berry-leaf','Berry and Herb Fool','herbs']]},
 {category:'Beverages',rarity:'Common',level:7,discovery:region(5),base:[['water',1],['wood',1]],effect:'movement',variants:[
  ['camp-tea','Camp Herb Tea','herbs'],['berry-infusion','Berry Infusion','berries'],['root-water','Root Water',root],['toasted-wheat-tea','Toasted Wheat Tea',wheat],['carrot-tonic','Carrot Tonic',carrot]]},
 {category:'Regional specialties',rarity:'Common',level:10,discovery:region(9),base:[['food',2],['herbs',1]],effect:'skillXp',variants:[
  ['riverhaven-toast','Riverhaven Market Toast',wheat],['beck-side-carp','Riverhaven Carp Parcel','fish:7'],['market-carrots','Market Carrots',carrot],['dockside-dace','Dockside Dace','fish:9'],['ferry-turnip','Ferryman’s Turnips',turnip]]},
 {category:'Grilled meats',rarity:'Common',level:12,discovery:loot('wilds.creature.wild-boar','Wild Boar'),base:[['boar',1],['wood',1]],effect:'resistance',variants:[
  ['boar-coals','Boar over Coals','herbs'],['boar-berries','Tart Berry Boar','berries'],['boar-turnip','Boar and Turnip Brochette',turnip],['boar-cabbage','Cabbage-Wrapped Boar',cabbage],['boar-bread','Boar on Griddle Bread',wheat]]},
 {category:'Soups',rarity:'Common',level:11,discovery:merchant('Tavern',12),base:[['water',1],['food',2]],effect:'staminaRegen',variants:[
  ['wayside-broth','Wayside Herb Broth','herbs'],['wayside-roach','Wayside Roach Soup','fish:12'],['wayside-bleak','Bleak and Greens Soup','fish:13'],['wayside-rudd','Rudd and Provision Soup','fish:11'],['wayside-gudgeon','Gudgeon Chowder','fish:10']]},
 {category:'Breakfasts',rarity:'Common',level:14,discovery:quest(3),base:[['food',3],['herbs',1]],effect:'maxStamina',variants:[
  ['builder-griddle','Builder’s Griddle',wheat],['builder-bowl','Builder’s Root Bowl',root],['builder-rabbit','Builder’s Rabbit Plate','rabbit'],['builder-perch','Builder’s Perch Plate','fish:4'],['builder-pumpkin','Builder’s Pumpkin Plate',pumpkin]]},

 {category:'Breakfasts',rarity:'Uncommon',level:20,discovery:level,base:[['food',3],[wheat,1]],effect:'skillXp',variants:[
  ['orchard-griddle','Wild Berry Griddle Cakes','berries',3],['root-fritters','Golden Root Fritters',root,2],['boar-bannock','Boar Breakfast Bannock','boar'],['rabbit-bannock','Rabbit Breakfast Bannock','rabbit',2],['trout-breakfast','Trout Breakfast Parcel','fish:21']]},
 {category:'Soups',rarity:'Uncommon',level:20,discovery:experiment,base:[['water',2],['herbs',2]],effect:'resistance',variants:[
  ['green-potage','Forager’s Potage',cabbage,2],['gold-potage','Golden Carrot Potage',carrot,2],['turnip-potage','Creamless Turnip Potage',turnip,2],['grayling-potage','Grayling Potage','fish:29'],['charr-potage','Charr Potage','fish:34']]},
 {category:'Stews',rarity:'Uncommon',level:22,discovery:region(1),base:[['food',3],['wood',2]],effect:'maxHealth',variants:[
  ['ironwood-pot','Ironwood Game Pot','rabbit',3],['ironwood-boar-pot','Ironwood Boar Pot','boar',2],['ironwood-pike','Ironwood Pike Stew','fish:28'],['ironwood-cabbage','Ironwood Cabbage Stew',cabbage,2],['ironwood-turnip','Ironwood Turnip Stew',turnip,3]]},
 {category:'Grilled meats',rarity:'Uncommon',level:24,discovery:loot('wilds.creature.wild-boar','Wild Boar'),base:[['boar',1],['herbs',2]],effect:'damage',variants:[
  ['pit-boar','Pit-Grilled Boar','wood',3],['double-boar','Double-Cut Boar','boar',2],['hunter-mixed-grill','Hunter’s Split Grill','rabbit',2],['carrot-boar','Carrot-Glazed Boar',carrot,2],['pumpkin-boar','Pumpkin and Boar Skewers',pumpkin]]},
 {category:'Fish dishes',rarity:'Uncommon',level:25,discovery:catchFish,base:[['herbs',1],['wood',2]],effect:'fishing',variants:[
  ['rainbow-parcel','Rainbow Trout Parcel','fish:21'],['trout-ember','Brown Trout over Embers','fish:22'],['pan-walleye','Pan-Seared Walleye','fish:26'],['pike-leaf','Pike in Herb Leaves','fish:28'],['zander-roast','Zander Roast','fish:33']]},
 {category:'Vegetable dishes',rarity:'Uncommon',level:27,discovery:quest(4),base:[['herbs',2],['wood',2]],effect:'gatherYield',variants:[
  ['potato-tower','Layered Potatoes',root,3],['cabbage-rosettes','Cabbage Rosettes',cabbage,3],['turnip-pasties','Turnip Pasties',turnip,2],['carrot-braid','Carrot Braids',carrot,3],['stuffed-pumpkin','Herb-Stuffed Pumpkin',pumpkin,2]]},
 {category:'Breads',rarity:'Uncommon',level:28,discovery:merchant('Bakery',28),base:[[wheat,2],['wood',2]],effect:'maxStamina',variants:[
  ['barnaby-hearth','Barnaby’s Hearth Loaf','food',3],['barnaby-berry','Barnaby’s Berry Twist','berries',3],['green-braid','Riverhaven Green Braid','herbs',3],['potato-hearth','Potato Hearth Loaf',root,2],['pumpkin-bread','Pumpkin Hearth Bread',pumpkin]]},
 {category:'Desserts',rarity:'Uncommon',level:30,discovery:merchant('Bakery',35),base:[['berries',2],[wheat,1]],effect:'staminaRegen',variants:[
  ['baked-berry-tart','Baked Berry Tart','wood',2],['double-berry-cobbler','Double-Berry Cobbler','berries',3],['carrot-pudding','Carrot Pudding',carrot,2],['pumpkin-tart','Pumpkin Jam Tart',pumpkin],['sweet-potato-pie','Sweetened Potato Pie',root,2]]},
 {category:'Beverages',rarity:'Uncommon',level:32,discovery:npc(18,'Agatha Salt-Pinch'),base:[['water',2],['wood',1]],effect:'movement',variants:[
  ['tavern-malt','Tavern Toasted Malt',wheat,2],['agatha-herbal','Agatha’s Herbal Draft','herbs',3],['riverhouse-punch','Riverhouse Berry Punch','berries',3],['poured-pumpkin','Poured Pumpkin Cup',pumpkin],['carrot-cordial','Carrot Cordial',carrot,2]]},
 {category:'Regional specialties',rarity:'Uncommon',level:34,discovery:region(2),base:[['food',4],['wood',2]],effect:'resistance',variants:[
  ['scout-pot','Scout’s Night Pot','rabbit',2],['forge-roast','Forge-Roasted Boar','boar',2],['stone-root','Stone-Crock Roots',turnip,2],['watch-carp','Watchman’s Carp','fish:7',2],['watch-cabbage','Watchman’s Cabbage',cabbage,2]]},

 {category:'Soups',rarity:'Rare',level:40,discovery:level,base:[['water',3],['herbs',2]],effect:'staminaRegen',variants:[
  ['salmon-soup','Atlantic Salmon Soup','fish:46'],['steelhead-soup','Steelhead and Herb Soup','fish:48'],['gar-broth','Gar Broth','fish:51'],['eel-bisque','River Eel Bisque','fish:60'],['sturgeon-bisque','Sturgeon Bisque','fish:58']]},
 {category:'Stews',rarity:'Rare',level:40,discovery:quest(6),base:[['food',4],[pumpkin,1]],effect:'maxHealth',variants:[
  ['woodland-harvest-pot','Woodland Harvest Pot','boar',2],['warden-larder','Warden’s Larder Stew','rabbit',3],['muskellunge-crock','Muskellunge Crock','fish:49'],['tiger-trout-crock','Tiger Trout Crock','fish:53'],['harvest-pot','Harvest Crown Stew',cabbage,4]]},
 {category:'Grilled meats',rarity:'Rare',level:42,discovery:loot('wilds.creature.black-bear','Black Bear'),base:[['boar',2],['wood',3]],effect:'damage',variants:[
  ['bear-trail-grill','Bear-Trail Mixed Grill','rabbit',3],['blackened-boar','Blackened Boar','herbs',4],['fire-glazed-boar','Fire-Glazed Berry Boar','berries',4],['boar-pumpkin-coals','Boar and Pumpkin over Coals',pumpkin,2],['boar-harvest-trencher','Boar Roast Trencher',wheat,3]]},
 {category:'Fish dishes',rarity:'Rare',level:44,discovery:catchFish,base:[['wood',3],['herbs',2]],effect:'fishing',variants:[
  ['golden-trout-plate','Golden Trout Grill','fish:54'],['chinook-plate','Chinook on Coals','fish:47'],['peacock-bass-plate','Peacock Bass Parcel','fish:62'],['mahseer-plate','Mahseer Grill','fish:65'],['longnose-plate','Longnose Gar Roast','fish:59']]},
 {category:'Vegetable dishes',rarity:'Rare',level:46,discovery:experiment,base:[[wheat,2],['herbs',3]],effect:'gatherYield',variants:[
  ['cabbage-layer','Layered Cabbage Bake',cabbage,4],['carrot-kiln','Kiln-Baked Carrot Terrine',carrot,4],['potato-kiln','Kiln-Baked Potato Pie',root,4],['turnip-crust','Turnip Under Crust',turnip,4],['pumpkin-crust','Pumpkin Under Crust',pumpkin,3]]},
 {category:'Breads',rarity:'Rare',level:48,discovery:merchant('Bakery',80),base:[[wheat,3],['wood',3]],effect:'skillXp',variants:[
  ['journey-bannock','Journeyman Bannock','herbs',4],['journey-berry-bread','Journeyman Berry Bread','berries',4],['journey-turnip-roll','Journeyman Turnip Roll',turnip,3],['journey-pumpkin-loaf','Journeyman Pumpkin Loaf',pumpkin,2],['journey-carrot-loaf','Journeyman Carrot Loaf',carrot,3]]},
 {category:'Beverages',rarity:'Rare',level:50,discovery:region(10),base:[['water',3],['herbs',3]],effect:'movement',variants:[
  ['bog-berry-cup','Whispering Bog Berry Cup','berries',4],['bog-grain-tea','Bog Toasted Grain Tea',wheat,3],['bog-root-cordial','Bog Root Cordial',turnip,3],['bog-canopy-tea','Bog Canopy Herb Tea','herbs',4],['bog-pumpkin-draft','Bog Pumpkin Draft',pumpkin,3]]},
 {category:'Tribal feasts',rarity:'Rare',level:54,discovery:quest(8),base:[['food',6],['wood',4]],effect:'maxStamina',variants:[
  ['gathering-table','Table of Gatherers',pumpkin,3],['table-hunters','Table of Hunters','rabbit',4],['table-bowyers','Table of Bowyers','boar',3],['table-watch','Table of the Watch','fish:52'],['table-river','Table of the River','fish:50']]},

 {category:'Regional specialties',rarity:'Epic',level:60,discovery:region(10),base:[['herbs',4],['wood',3]],effect:'resistance',variants:[
  ['mire-eel','Mire-Glazed Whispering Eel','fish:75'],['mire-bullhead','Mirejaw Skillet','fish:86'],['silt-rice','Siltdrake Grain Bowl','fish:82'],['bog-grill','Bog-Lantern Grill','fish:85'],['brimstone-bog-pot','Brimstone Bog Pot','fish:78']]},
 {category:'Fish dishes',rarity:'Epic',level:61,discovery:catchFish,base:[['wood',4],[cabbage,2]],effect:'fishing',variants:[
  ['glimmerfin-cabbage','Glimmerfin Leaf Parcel','fish:71'],['cinderbelly-roast','Cinderbelly Hearth Roast','fish:72'],['stormchaser-grill','Stormchaser Grill','fish:76'],['frostgill-plate','Frostgill Crisp','fish:79'],['duskweaver-plate','Duskweaver Pan Roast','fish:81']]},
 {category:'Desserts',rarity:'Epic',level:64,discovery:merchant('Bakery',180),base:[[wheat,5],['berries',5]],effect:'skillXp',variants:[
  ['grand-berry-torte','Grand Berry Torte','berries',4],['great-hall-pumpkin-sweet','Great Hall Pumpkin Torte',pumpkin,4],['great-hall-carrot-sweet','Great Hall Carrot Gateau',carrot,5],['herb-crown-tart','Herb Crown Tart','herbs',5],['high-hearth-cobbler','High Hearth Cobbler','wood',6]]},
 {category:'Tribal feasts',rarity:'Epic',level:68,discovery:quest(9),base:[['food',8],['wood',5]],effect:'damage',variants:[
  ['war-table-boar','War Table Boar','boar',4],['war-table-game','War Table Game','rabbit',6],['war-table-gar','War Table Ironscale','fish:73'],['war-table-bloodfin','War Table Bloodfin','fish:90'],['war-table-thornback','War Table Thornback','fish:84']]},
 {category:'Vegetable dishes',rarity:'Epic',level:71,discovery:experiment,base:[[pumpkin,3],['herbs',4]],effect:'gatherYield',variants:[
  ['crown-of-roots','Crown of Roots',root,5],['cabbage-crown','Crown of Cabbages',cabbage,5],['carrot-crown','Crown of Carrots',carrot,5],['turnip-crown','Crown of Turnips',turnip,5],['wheat-crown','Crown of Grain',wheat,5]]},

 {category:'Legendary meals',rarity:'Legendary',level:80,discovery:catchFish,base:[[wheat,4],['wood',6]],effect:'maxHealth',variants:[
  ['aetherfin-banquet','Aetherfin Banquet','fish:91'],['gorgon-banquet','Gorgon Eel Banquet','fish:92'],['chrono-banquet','Chrono Carp Banquet','fish:93'],['starlight-banquet','Starlight Banquet','fish:94'],['jade-banquet','Jade Mahseer Banquet','fish:96']]},
 {category:'Legendary meals',rarity:'Legendary',level:86,discovery:merchant('Tavern',420),base:[[pumpkin,4],['wood',6]],effect:'maxStamina',variants:[
  ['thunderdrum-table','Thunderdrum Table','fish:97'],['spirit-fin-table','Spirit-Fin Table','fish:98'],['ogre-tooth-table','Ogre-Tooth Table','fish:95'],['aetherfin-table','Aetherfin High Table','fish:91'],['starlight-table','Starlight High Table','fish:94']]},
 {category:'Mythical meals',rarity:'Mythical',level:99,discovery:catchFish,base:[[pumpkin,4],[wheat,4],['wood',8]],effect:'resistance',variants:[
  ['meal-beneath-river','The Feast Beneath the River','fish:99'],['old-man-supper','The Old Man’s Supper','fish:100'],['abyssal-fireside','Abyssal Fireside','fish:99',2],['river-remembers','The River Remembers','fish:100',2],['spirit-of-blackroot','Spirit of Blackroot','fish:98',2]]},
];

const effectPower:Record<FoodEffect,number> = {staminaRegen:.35,skillXp:.05,gatherYield:.05,damage:.045,resistance:.045,fishing:.045,movement:.02,maxHealth:3,maxStamina:3};
export const cookingRecipes:readonly Recipe[] = families.flatMap(family=>{
 const tier=cookingRarities.indexOf(family.rarity);
 return family.variants.map(([id,name,ingredient,amount=1],index)=>{
  const ingredients=new Map<Ingredient,number>(family.base);
  ingredients.set(ingredient,(ingredients.get(ingredient)??0)+amount);
  const power=family.effect?effectPower[family.effect]*(1+tier*.18+index*.035):0;
  const legacy=tier===5?(index%2===0?'health':'stamina'):undefined;
  return {
   id,name,category:family.category,rarity:family.rarity,level:Math.min(99,family.level+index),
   ingredients:[...ingredients],discovery:family.discovery,
   health:(family.category==='Beverages'?0:5)+tier*4+index,
   hunger:(family.category==='Beverages'?5:25)+tier*5+index,
   stamina:7+tier*4+index,thirst:family.category==='Beverages'?20+tier*4:0,
   xp:[100,925,4400,13000,44000,70000][tier]+(family.level+index)*[9,55,120,210,320,0][tier],
   effect:family.effect?{type:family.effect,power:Number(power.toFixed(3)),duration:(180+tier*90+index*20)*1000}:undefined,
   legacy,
  };
 });
});

const fishByNumber = new Map(fish.map(entry=>[Number(entry.id.split('-')[0]),entry]));
export const cookingFish = (key:Ingredient) => key.startsWith('fish:')?fishByNumber.get(Number(key.slice(5))):undefined;
export function ingredientName(key:Ingredient){
 const names:Partial<Record<Ingredient,string>>={food:'Carried provisions',wood:'Stored firewood',water:'Carried water',herbs:'Wild herbs',berries:'Woodland berries',rabbit:'Rabbit meat',boar:'Boar meat'};
 return names[key]??cookingFish(key)?.name??crops.find(c=>key===`crop:${c.id}`)?.name??key;
}
