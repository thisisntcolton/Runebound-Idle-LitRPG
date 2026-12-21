export const factions = {
 goblins:{name:'Goblin Tribes',standing:-35,color:0x9dad56,mark:'Split fang',species:'Goblins',interest:'Scrap iron and salvage',history:'The clans that share Goblin Territory agree on little. The Goblin King brought several under his banner.'},
 humans:{name:'Human Kingdom',standing:0,color:0x719dc3,mark:'River pennant',species:'Humans and Riverhaven allies',interest:'Timber, provisions and river commerce',history:'Riverhaven trades under the kingdom’s protection. Its merchants answer to contracts as often as to the crown.'},
 bandits:{name:'Bandit Clans',standing:-45,color:0xb65842,mark:'Red knot',species:'Human and mixed outlaw companies',interest:'Tolls, stolen supplies and coin',history:'Independent companies take what they can from passing caravans. The Red Knot keeps the eastern hideouts in loose agreement.'},
 ironfang:{name:'Ironfang Orcs',standing:0,color:0xb78b58,mark:'Forged tusk',species:'Orcs',interest:'Ore, tools and timber',history:'Ironfang smiths keep their forges apart from Blackroot. They judge neighboring settlements by what their leaders can deliver.'},
 ogres:{name:'Mountain Ogres',standing:-15,color:0x8b729d,mark:'Stacked cairn',species:'Ogres',interest:'Food, quarried stone and mountain passes',history:'The mountain households mark grazing and hunting ground with cairns. Visitors who honor the markers can petition their elders.'},
} as const;
export type FactionId=keyof typeof factions;
export const factionIds=Object.keys(factions) as FactionId[];
type Relation='rival'|'ally';
export const factionRelations:Readonly<Record<FactionId,Partial<Record<FactionId,Relation>>>>={
 goblins:{ironfang:'rival'},humans:{bandits:'rival',ironfang:'ally'},bandits:{humans:'rival'},
 ironfang:{humans:'ally',goblins:'rival',ogres:'rival'},ogres:{ironfang:'rival'},
};

export type SettlementType='Small camp'|'Hunting camp'|'Military outpost'|'Bandit hideout'|'Tribal village'|'Fortified stronghold'|'Regional headquarters';
export type CommanderStyle='duelist'|'archer'|'shield'|'crusher'|'king';
type Commander={name:string;title:string;style:CommanderStyle;personality:string;equipment:string;trophy:string};
type SiteRow={id:string;name:string;faction:FactionId;region:number;x:number;y:number;type:SettlementType;tier:number;guards:number;
 resource:'food'|'wood'|'iron'|'stone';cache:string;lore:string;peaceful?:boolean;commander?:Commander};
const officer=(name:string,title:string,style:CommanderStyle,personality:string,equipment:string,trophy:string):Commander=>
 ({name,title,style,personality,equipment,trophy});
export const factionSettlements:readonly SiteRow[]=[
 {id:'crown-clearing',name:'Goblin King’s Camp',faction:'goblins',region:2,x:180,y:300,type:'Regional headquarters',tier:3,guards:2,resource:'iron',cache:'Crown Seal',lore:'Orders stamped here sent scouts toward the burned village.',commander:officer('Goblin King','King of the Clearing','king','Guarded his authority as closely as his relic.','Royal blade','Clearing Crown Clasp')},
 {id:'thorn-watch',name:'Thorn Watch',faction:'goblins',region:7,x:90,y:335,type:'Military outpost',tier:1,guards:2,resource:'wood',cache:'Thorn Watch Tally',lore:'Birch slats record the changes of the watch.',commander:officer('Skiv','Thorn Watch Captain','archer','Keeps watch until every scout has returned.','Shortbow','Notched Thorn Quiver')},
 {id:'scrap-hollow',name:'Scrap Hollow',faction:'goblins',region:6,x:105,y:255,type:'Small camp',tier:1,guards:2,resource:'iron',cache:'Scrapwright Mark',lore:'The scrapwrights mark usable metal with three punches.'},
 {id:'reed-fang',name:'Reed Fang Camp',faction:'goblins',region:10,x:90,y:328,type:'Hunting camp',tier:2,guards:3,resource:'food',cache:'Reed Fang Snare',lore:'Reed ropes reveal a season of poor catches.',commander:officer('Nekk','Reed Fang Hunter','duelist','Trusts ambush and steel over numbers.','Paired knives','Reed Fang Knife Ring')},
 {id:'riverhaven',name:'Riverhaven',faction:'humans',region:9,x:123,y:288,type:'Regional headquarters',tier:1,guards:0,resource:'wood',cache:'Riverhaven Charter Copy',lore:'The charter guarantees passage to traders under a signed tally.',peaceful:true},
 {id:'alder-post',name:'Alder Post',faction:'humans',region:5,x:75,y:315,type:'Military outpost',tier:2,guards:2,resource:'wood',cache:'Alder Passage Token',lore:'The road patrol keeps a separate tally for refugees.',peaceful:true,commander:officer('Mara Vale','Alder Watch Lieutenant','shield','Keeps her line until civilians are safe.','Spear and shield','Alder Watch Brooch')},
 {id:'glade-patrol',name:'Glade Patrol',faction:'humans',region:3,x:108,y:345,type:'Hunting camp',tier:1,guards:1,resource:'food',cache:'Glade Supply Token',lore:'Spare rations go to scouts walking back toward Riverhaven.',peaceful:true,commander:officer('Marshal Garran Holt','Marshal of Greyshield','shield','Keeps the reserve out of sight until it is needed.','Steel fittings and a tower shield','Greyshield Crest')},
 {id:'red-knot',name:'Red Knot Hideout',faction:'bandits',region:8,x:118,y:345,type:'Bandit hideout',tier:2,guards:3,resource:'food',cache:'Red Knot Ledger',lore:'Red ink marks the wagons that paid twice.',commander:officer('Vessa Crow','Red Knot Captain','duelist','Pays her crew promptly and her debts slowly.','Cutlass','Red Knot Signet')},
 {id:'cinder-road',name:'Cinder Road Toll',faction:'bandits',region:0,x:105,y:305,type:'Small camp',tier:1,guards:2,resource:'stone',cache:'False Toll Stamp',lore:'The stamp resembles a kingdom issue until held beside the real thing.',commander:officer('Harl Flint','Toll Master','shield','Stands behind his buckler and calls it negotiation.','Mace and buckler','Flint Buckler Boss')},
 {id:'pinehide',name:'Pinehide Cache',faction:'bandits',region:1,x:289,y:355,type:'Bandit hideout',tier:2,guards:2,resource:'wood',cache:'Pinehide Route Map',lore:'Charcoal lines show the gaps between patrols.'},
 {id:'slag-hall',name:'Slag Hall',faction:'ironfang',region:6,x:250,y:365,type:'Fortified stronghold',tier:3,guards:3,resource:'iron',cache:'Slag Hall Maker’s Mark',lore:'Each forge stamps its own teeth into finished iron.',peaceful:true,commander:officer('Drog Emberhand','Forge Marshal','shield','Tests new steel personally before a gate guard wears it.','Pavise and hammer','Emberhand Forge Stamp')},
 {id:'oath-wood',name:'Oathwood Village',faction:'ironfang',region:7,x:260,y:215,type:'Tribal village',tier:2,guards:2,resource:'wood',cache:'Oathwood Kin Token',lore:'The carving names host households without recording their arguments.',peaceful:true,commander:officer('Korga Flintroot','Oathwood Warden','duelist','Remembers a slight but honors a fulfilled promise.','Long axe','Flintroot Oath Band')},
 {id:'iron-trail',name:'Iron Trail Station',faction:'ironfang',region:1,x:274,y:267,type:'Military outpost',tier:1,guards:2,resource:'stone',cache:'Iron Trail Waymark',lore:'The marks point travelers toward ore and away from sleeping huts.',peaceful:true},
 {id:'high-cairn',name:'High Cairn Hold',faction:'ogres',region:0,x:262,y:380,type:'Fortified stronghold',tier:3,guards:3,resource:'food',cache:'High Cairn Carving',lore:'The stacked names commemorate winters the hold survived.',commander:officer('Mog Boulderback','Keeper of the High Cairn','crusher','Defends the old cairns even when the pass lies empty.','Stone maul','Boulderback Maul Ring')},
 {id:'mud-cairn',name:'Mud Cairn Hunting Ground',faction:'ogres',region:10,x:272,y:335,type:'Hunting camp',tier:2,guards:2,resource:'food',cache:'Mud Cairn Bone Tally',lore:'Cuts in the bones count shares of the winter hunt.',peaceful:true,commander:officer('Ulda Longstep','Keeper of the Hunt','crusher','Shares meat with any household that meets its obligations.','Heavy club','Longstep Hunt Knot')},
];

export const factionRewardNames:Readonly<Record<string,string>>=Object.fromEntries(factionSettlements.flatMap(site=>[
 ['faction.cache.'+site.id,site.cache],...(site.commander?[['faction.trophy.'+site.id,site.commander.trophy]]:[]),
]));

export const settlementEquipment:Readonly<Record<string,string>>={
 'crown-clearing':'war.clearing-ward',riverhaven:'war.river-watch-ring','red-knot':'war.red-knot-charm',
 'slag-hall':'war.ironfang-pavise','high-cairn':'war.high-cairn-pendant',
};

export const settlementMaterials:Readonly<Record<string,string>>={
 'crown-clearing':'tin-ore','red-knot':'resin','slag-hall':'coal','high-cairn':'tin-ore','reed-fang':'fiber',
};
