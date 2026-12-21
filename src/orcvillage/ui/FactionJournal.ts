import {factionIds,factionRelations,factions,factionSettlements,type FactionId} from '../data-factions';
import {factionStanding,hostileAt,pressureAt,retaliationEligible,settlementInhabitants,settlementStatus,type FactionWorld,type Settlement} from '../systems/FactionWorld';
import {authoredDiplomacy,authoredTrophy,authoredUnlocks,factionCulture,siteContent} from '../systems/FactionContent';
import type {ResponsiveUIManager} from './ResponsiveUIManager';

type Panel=ReturnType<ResponsiveUIManager['openDialog']>;
export function renderFactionJournal(ui:Panel,world:FactionWorld,now:number,day:number,regionName:(id:number)=>string,
 inspect:(id?:FactionId,site?:Settlement)=>void,id?:FactionId,selected?:Settlement){
 if(!id){
  const known=factionIds.filter(key=>world.reputation[key].known);
  ui.note(known.length?`${known.length} of ${factionIds.length} factions discovered. Walk to banners to record settlements.`:'No factions recorded. Explore beyond Blackroot and look for faction banners.');
  for(const key of known){
   const rep=world.reputation[key];
   const count=factionSettlements.filter(site=>site.faction===key&&world.sites[site.id]?.knownAt).length;
   ui.row(factions[key].name,`${factionStanding(rep.score).name} (${rep.score}) · ${count} known settlements`,'Inspect',()=>inspect(key));
  }
  return;
 }
 const definition=factions[id],rep=world.reputation[id],standing=factionStanding(rep.score);
 ui.row('Factions','','Back',()=>inspect(selected?id:undefined));
 if(selected){
  const state=world.sites[selected.id];
  ui.note(`${definition.name} · ${standing.name} · ${regionName(selected.region)} · ${selected.type} · Difficulty ${selected.tier}/3`);
  const content=siteContent(selected.id),guards=settlementInhabitants(selected).filter(member=>!member.commander);
  ui.note(`${settlementStatus(world,selected,now,day)} · ${guards.filter(member=>state.inhabitants[member.id]?.hp!==0).length}/${guards.length} defenders standing · ${content.civilians} civilians`);
  ui.note(`${content.definition.landmark} · ${content.definition.tradeGood}`);
  if(selected.commander&&state.commanderKnown){
   const commander=state.inhabitants.commander;
   const status=commander?.hp===0?'Defeated':commander?.defeats?'Returned':'Standing';
   ui.note(`${selected.commander.name}, ${selected.commander.title} · ${status} · ${selected.commander.equipment}. ${selected.commander.personality}`);
   if(world.receipts['trophy:'+selected.id]){
    const authored=authoredTrophy(selected.id);
    ui.note('Recorded trophy · '+(authored?.runtimeId==='Goblin King Trophy'?authored.runtimeId:selected.commander.trophy)+
     (authored&&authored.runtimeId!=='Goblin King Trophy'&&authored.name!==selected.commander.trophy?' · '+authored.name+' in local accounts':''));
   }
  }else if(selected.commander)ui.note('Commander unidentified.');
  if(state.cacheClaimed)ui.note(`Supplies recovered: ${selected.cache}. ${selected.lore}`);
  else ui.note(`Known supplies: ${selected.resource}.`);
  ui.note(`Confirmed victories: ${state.victories}`);
  return;
 }
 const culture=factionCulture(id);
 ui.note(`${definition.mark} · ${definition.species}. ${definition.history} ${culture.description} “${culture.saying}”`);
 ui.note(`${standing.name} (${rep.score})${standing.next===undefined?'':` · Next standing at ${standing.next}`}`);
 if(standing.next!==undefined)ui.progress('Progress to next standing',rep.score-standing.floor,standing.next-standing.floor);
 ui.note('Friendly standing opens talks and supply agreements. Honored standing unlocks faction caches. Riverhaven offers better prices as standing improves.');
 if(id==='ironfang')ui.note('Honored standing unlocks Oathwood recruitment if Blackroot has housing and Urga has returned.');
 const neighbors=factionIds.filter(key=>key!==id&&world.reputation[key].known);
 if(neighbors.length)ui.note(neighbors.map(key=>{
  const relation=authoredDiplomacy(id,key)?.relationship??0;
  return `${factions[key].name} (${factionRelations[id][key]??(relation>0?'trade partner':relation<0?'strained':'neutral')})`;
 }).join(' · '));
 const unlocked=authoredUnlocks(id).filter(unlock=>rep.score>=unlock.minReputation);
 if(unlocked.length)ui.note('Available now · '+unlocked.map(unlock=>unlock.name).join(' · '));
 ui.note(`Confirmed defeats ${rep.members} · Commanders ${rep.commanders} · Attacked sites ${rep.attacks} · Victories ${rep.victories}`);
 const pressure=pressureAt(rep,now);
 if(pressure)ui.note(`Retaliation pressure ${pressure}/100${retaliationEligible(rep,now)?' · Retaliation eligible':''}`);
 const incidents=world.history.filter(entry=>entry.faction===id&&entry.amount).slice(-5).reverse();
 if(incidents.length)ui.note('Recent changes · '+incidents.map(entry=>`${entry.amount>0?'+':''}${entry.amount} ${entry.event}`).join(' · '));
 for(const site of factionSettlements){
  if(site.faction!==id||!world.sites[site.id]?.knownAt)continue;
  ui.row(site.name,`${regionName(site.region)} · ${settlementStatus(world,site,now,day)}${hostileAt(world,site,now)?' · Hostile grounds':''}`,'Details',()=>inspect(id,site));
 }
}
