import {packAbilities,packCommanders,packDialogue,packFactions,packItems,packLayouts,packLoot,packNarration,packPopulations,
 packRecipes,packRecovery,packRelationships,packRequests,packSites,packUnlocks,packVariants} from '../data-faction-pack';
import type {FactionId} from '../data-factions';
import type {WarGear,WeaponFamily} from '../data-combat';
import type {Resource} from './Economy';

export const packFactionIds:Record<FactionId,string>={goblins:'goblin-tribes',humans:'human-kingdom',bandits:'bandit-clans',ironfang:'ironfang-orcs',ogres:'mountain-ogres'};
export const packSiteIds:Readonly<Record<string,string>>={
 'thorn-watch':'briarhook-camp','scrap-hollow':'sootburrow','reed-fang':'muckwater-exchange','crown-clearing':'crown-of-splinters',
 'alder-post':'ashbridge-watch',riverhaven:'barleycross-market','glade-patrol':'greyshield-redoubt',
 'red-knot':'ragged-ford',pinehide:'crooked-lantern','cinder-road':'deadfall-roost',
 'iron-trail':'embermeet','oath-wood':'redtusk-proving-ground','slag-hall':'ironfang-hall',
 'mud-cairn':'honeycairn','high-cairn':'thunderstep-cairn',
};
export const factionCulture=(id:FactionId)=>packFactions.find(item=>item.id===packFactionIds[id])!;
export const authoredDiplomacy=(a:FactionId,b:FactionId)=>packRelationships.find(row=>
 (row.a===packFactionIds[a]&&row.b===packFactionIds[b])||(row.b===packFactionIds[a]&&row.a===packFactionIds[b]));
const variants=new Map<string,typeof packVariants[number]>(packVariants.map(row=>[row.id,row]));
const contentBySite=new Map(Object.entries(packSiteIds).map(([runtime,slug])=>{
 const id='settlement.'+slug,definition=packSites.find(row=>row.id===id)!,population=packPopulations.find(row=>row.settlementId===id)!;
 const commanderSlot=population.roles.find(row=>'commanderId' in row);
 const commander=commanderSlot&&packCommanders.find(row=>row.id===commanderSlot.commanderId);
 const slots=population.roles.flatMap(role=>'enemyVariantId' in role?Array<typeof packVariants[number]>(role.count).fill(variants.get(role.enemyVariantId as string)!):[]);
 const unique=[...new Set(slots)];
 return [runtime,{definition,population,commander,ability:commander&&packAbilities.find(row=>row.id===commander.abilityId),
  layout:packLayouts.find(row=>row.settlementId===id)!,recovery:packRecovery.find(row=>row.settlementId===id)!,
  loot:packLoot.find(row=>'settlementId' in row&&row.settlementId===id)!,
  trophy:commander&&packLoot.find(row=>'commanderId' in row&&row.commanderId===commander.id),
  guards:runtime==='riverhaven'?[]:[...unique,...slots.filter((item,index)=>slots.indexOf(item)!==index)].slice(0,6),
  civilians:population.roles.filter(role=>!role.combatant).reduce((total,role)=>total+role.count,0),
 }] as const;
}));
export const siteContent=(id:string)=>contentBySite.get(id)!;
export const authoredRequests=(id:FactionId)=>packRequests.filter(request=>request.factionId===packFactionIds[id]);
export const authoredUnlocks=(id:FactionId)=>packUnlocks.filter(unlock=>unlock.factionId===packFactionIds[id]);
export const advancedRequests=(id:FactionId)=>authoredUnlocks(id).find(unlock=>unlock.id.endsWith('.07'))!;
export const specialistTrade=(id:FactionId)=>authoredUnlocks(id).find(unlock=>unlock.id.endsWith('.08'))!;
export const specialistMaterial:Record<FactionId,string>={goblins:'fiber',humans:'oak-log',bandits:'resin',ironfang:'coal',ogres:'honey'};

export type PackMaterial=Resource|'leather'|'pelt'|'fiber';
const adaptMaterial=(name:string):PackMaterial=>name==='hide'?'pelt':name==='cloth'?'leather':name as PackMaterial;
const slots:Record<string,WarGear['slot']>={body:'chest',waist:'waist',weapon:'weapon',hands:'hands',head:'head',offhand:'offhand'};
const families:Record<FactionId,WeaponFamily>={goblins:'dagger',humans:'sword',bandits:'dagger',ironfang:'axe',ogres:'warhammer'};
const weaponIcons:Record<string,string>={dagger:'dagger',sword:'long-sword',axe:'battle-axe',warhammer:'warhammer'};
const slotIcons:Record<string,string>={hands:'armor/gloves',head:'armor/iron-helm',chest:'armor/leather-armor',waist:'armor/belt'};
export const factionCommissions=packRecipes.map(recipe=>{
 const item=packItems.find(entry=>entry.id===recipe.outputItemId)!;
 const faction=(Object.keys(packFactionIds) as FactionId[]).find(id=>packFactionIds[id]===recipe.factionId)!;
 const slot=slots[item.slotHint],family=slot==='weapon'?families[faction]:undefined;
 const leatherwork=recipe.stationHint!=='smithy';
 const gear:WarGear={id:'war.'+item.id.slice(5),name:item.name,slot,rarity:item.tier<=2?'Uncommon':'Rare',level:[0,8,16,26,36][item.tier],
  source:'faction',skill:leatherwork?'Leatherworking':'Smithing',leather:0,wood:0,iron:0,dropOnly:true,use:item.description,
  armor:family?0:slot==='chest'?5:slot==='hands'||slot==='waist'?1:2,
  art:family?'weapons-tools/'+weaponIcons[family]:slotIcons[slot]??'',family,twoHanded:family==='warhammer',
  stats:slot==='offhand'?{block:.21}:slot==='waist'?{tenacity:.04}:undefined,
  weapon:family?{damage:family==='dagger'?9:family==='warhammer'?14:12,interval:family==='dagger'?720:family==='warhammer'?1320:960,stamina:2.8}:undefined};
 const unlock=packUnlocks.find(row=>'recipeId' in row&&row.recipeId===recipe.id)!;
 const costs=recipe.inputs.map(input=>({key:adaptMaterial(input.resourceHint),quantity:input.quantityHint}));
 return {id:recipe.id,faction,gear,costs,minimum:Math.max(recipe.minimumReputation,unlock.minReputation),station:leatherwork?'hut':'smith'} as const;
});
export const commissionGear=factionCommissions.map(recipe=>recipe.gear);

export function authoredTrophy(site:string){
 const entry=siteContent(site).trophy?.guaranteed[0];
 if(!entry||!('itemId' in entry))return;
 const item=packItems.find(item=>item.id===entry.itemId);
 return item&&{contentId:item.id,name:item.name,runtimeId:site==='crown-clearing'?'Goblin King Trophy':'faction.trophy.'+site};
}

const narrativeRows:readonly {id:string;event:string;text:string;criteria:Readonly<Record<string,string|number>>}[]=packNarration;
export function factionNarrative(event:string,faction:FactionId,site?:string,extra:Record<string,string|number>={}){
 const content=site?siteContent(site):undefined;
 const facts:Record<string,string|number|undefined>={factionId:packFactionIds[faction],settlementId:content?.definition.id,
  commanderId:content?.commander?.id,...extra};
 return narrativeRows.filter(row=>row.event===event&&Object.entries(row.criteria).every(([key,value])=>facts[key]===value)).map(row=>({id:row.id,
  text:content?row.text.replaceAll(content.definition.name,extra.siteName as string??content.definition.name)
   .replaceAll(content.commander?.name??'\u0000',extra.commanderName as string??content.commander?.name??''):row.text}));
}

export function contactDialogue(faction:FactionId,intents:readonly string[],score:number){
 return packDialogue.filter(row=>row.factionId===packFactionIds[faction]&&intents.includes(row.intent)&&
  (!('standingMin' in row.criteria)||score>=row.criteria.standingMin)&&(!('standingMax' in row.criteria)||score<=row.criteria.standingMax));
}
