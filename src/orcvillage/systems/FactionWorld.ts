import {factions,factionIds,factionRelations,factionSettlements,type FactionId} from '../data-factions';
import type {EnemyProfile,BossPattern} from '../data-combat-enemies';
import type {WildCreature} from '../data-wilds';
import {advancedRequests,authoredDiplomacy,authoredTrophy,packFactionIds,siteContent} from './FactionContent';
import {packRules} from '../data-faction-pack';
import type {Stock} from './Economy';

export type Settlement=typeof factionSettlements[number];
type Event='member'|'elite'|'commander'|'attack'|'victory'|'delivery'|'trade';
type Incident={faction:FactionId;event:Event;at:number;amount:number;site?:string;before?:number;pressureBefore?:number;pressureAfter?:number};
type Reputation={score:number;known:boolean;members:number;commanders:number;attacks:number;victories:number;pressure:number;lastHostile:number;pressureUpdatedAt?:number};
type Inhabitant={hp:number;defeats:number;returnsAt:number;returnsDay?:number};
type SettlementState={knownAt:number;inhabitants:Record<string,Inhabitant>;attackedAt:number;clearedAt:number;victories:number;restorations:number;cacheClaimed:boolean;marketSold:number;
 recoveredDay:number;clearedDay:number;spoilsVictory:number;spoilsDay:number;specialistSold:number;commanderKnown:boolean};
export type FactionWorld={version:1|2;reputation:Record<FactionId,Reputation>;sites:Record<string,SettlementState>;receipts:Record<string,true>;history:Incident[];deliveryDay?:Partial<Record<FactionId,number>>};

const hour=3_600_000;
const minute=60_000;
const integer=(value:unknown,low=0,high=Number.MAX_SAFE_INTEGER)=>typeof value==='number'&&Number.isFinite(value)?Math.min(high,Math.max(low,Math.trunc(value))):low;
export function factionStanding(score:number){
 const range=packRules.tiers;
 let i=0;
 while(i+1<range.length&&score>=range[i+1].min)i++;
 return {name:range[i].name,floor:range[i].min,next:range[i+1]?.min as number|undefined};
}
const authoredEvent=(id:keyof typeof packRules.events)=>[packRules.events[id].reputation,packRules.events[id].pressure] as const;
const change:Record<Event,readonly [number,number]>={member:authoredEvent('defender_defeated'),elite:authoredEvent('elite_defeated'),
 commander:authoredEvent('commander_defeated'),attack:[-4,7],victory:authoredEvent('settlement_defeated'),delivery:[18,0],trade:[0,0]};
export const settlementById=new Map(factionSettlements.map(site=>[site.id,site]));
const inhabitantsBySite=new Map(factionSettlements.map(site=>{
 const {guards}=siteContent(site.id);
 return [site.id,[...guards.map((variant,index)=>({id:`guard-${index+1}`,commander:false,index,variant})),
  ...(site.commander?[{id:'commander',commander:true,index:guards.length,variant:undefined}]:[])]] as const;
}));
export const settlementInhabitants=(site:Settlement)=>inhabitantsBySite.get(site.id)!;

export function settlementCreature(site:Settlement,id:string):WildCreature{
 const commander=id==='commander',variant=settlementInhabitants(site).find(slot=>slot.id===id)?.variant;
 const role=variant?.combatProfileHint,gunner=commander?site.commander?.style==='archer':role==='ranged';
 const hp=commander?80+site.tier*36:Math.round((26+site.tier*17)*Math.min(1.3,variant?.healthMultiplier??1));
 return {id:`wilds.creature.faction-${site.id}-${id}`,name:commander?site.commander!.name:variant?.name??site.name+' Guard',
  region:site.region,tier:site.tier,hp,damage:Math.round(((commander?6:2)+site.tier*4)*Math.min(1.3,variant?.damageMultiplier??1)),
  defense:site.tier+(commander?2:role==='defensive'?3:0),speed:gunner?51:role==='mobile'?84:62,
  attackMs:gunner?1980:commander?1480:role==='mobile'?1430:1710,detect:75,respawnMs:0,lootId:'',lootName:'',rare:false};
}

export function settlementCombat(site:Settlement,id:string):{profile:EnemyProfile;pattern?:BossPattern}{
 const role=settlementInhabitants(site).find(slot=>slot.id===id)?.variant?.combatProfileHint;
 const style=id==='commander'?site.commander!.style:role==='ranged'?'archer':role==='defensive'?'shield':role==='mobile'?'duelist':role==='elite'?'crusher':role;
 const named=siteContent(site.id).ability?.name;
 const move=(fallback:string)=>id==='commander'&&named&&site.id!=='crown-clearing'?named:fallback;
 const profile:EnemyProfile={behavior:'melee',reach:32,leash:90,windup:510,recovery:480};
 if(style==='archer')return {profile:{...profile,behavior:'ranged',reach:68,windup:620},pattern:{name:move('Aimed Shot'),shape:'arc',range:76,angle:33,windup:620,recovery:650,power:1}};
 if(style==='shield')return {profile:{...profile,behavior:'defensive',stats:{block:.28,armor:5}},pattern:{name:move('Shield Bash'),shape:'arc',range:40,angle:88,windup:595,recovery:620,power:1,status:'slow'}};
 if(style==='crusher')return {profile:{...profile,reach:36,windup:800},pattern:{name:move('Cairn Slam'),shape:'circle',range:38,angle:360,windup:820,recovery:740,power:1.22}};
 if(style==='duelist')return {profile:{...profile,stats:{evasion:9},windup:380},pattern:{name:move('Quick Cut'),shape:'arc',range:42,angle:53,windup:440,recovery:410,power:1}};
 if(style==='support')return {profile:{...profile,behavior:'defensive',reach:37,stats:{tenacity:.22}},pattern:{name:'Hampering strike',shape:'arc',range:43,angle:58,windup:680,recovery:680,power:.65,status:'slow'}};
 return {profile};
}

export function restoreFactionWorld(raw?:Partial<FactionWorld>,legacyKing=false):FactionWorld{
 const reputation=Object.fromEntries(factionIds.map(id=>{
  const item=raw?.reputation?.[id];
  return [id,{score:integer(item?.score??factions[id].standing,-100,100),known:item?.known===true,
   members:integer(item?.members),commanders:integer(item?.commanders),attacks:integer(item?.attacks),victories:integer(item?.victories),
   pressure:integer(item?.pressure,0,100),lastHostile:integer(item?.lastHostile),pressureUpdatedAt:integer(item?.pressureUpdatedAt)}];
 })) as FactionWorld['reputation'];
 const world:FactionWorld={version:2,reputation,sites:{},deliveryDay:Object.fromEntries(factionIds.flatMap(id=>{
  const day=integer(raw?.deliveryDay?.[id]);return day?[[id,day]]:[];
 })),
  receipts:Object.fromEntries(Object.entries(raw?.receipts??{}).filter(([key,value])=>/^(?:trade:[a-z]+|(?:trophy|delivery|recruit|commission):[a-z-]+)$/.test(key)&&value===true)),
  history:Array.isArray(raw?.history)?raw.history.filter(item=>item&&factionIds.includes(item.faction)&&Object.hasOwn(change,item.event)&&Number.isFinite(item.amount)&&Number.isFinite(item.at)).slice(-40):[]};
 for(const site of factionSettlements){
  const saved=raw?.sites?.[site.id];
  if(!saved&&!(legacyKing&&site.id==='crown-clearing'))continue;
  const state=siteState(world,site);
  Object.assign(state,{knownAt:integer(saved?.knownAt),attackedAt:integer(saved?.attackedAt),clearedAt:integer(saved?.clearedAt),
   victories:integer(saved?.victories),restorations:integer(saved?.restorations),cacheClaimed:saved?.cacheClaimed===true,
   marketSold:integer(saved?.marketSold,0,site.tier*3),specialistSold:integer(saved?.specialistSold,0,3),
   clearedDay:integer(saved?.clearedDay),recoveredDay:integer(saved?.recoveredDay),
   spoilsVictory:integer(saved?.spoilsVictory??(saved?.cacheClaimed?saved.victories:0)),spoilsDay:integer(saved?.spoilsDay),
   commanderKnown:saved?.commanderKnown===true||!!saved?.inhabitants?.commander?.defeats||!!world.receipts['trophy:'+site.id]});
  for(const {id,index,commander} of settlementInhabitants(site)){
   const inhabitant=saved?.inhabitants?.[id];
   if(inhabitant)state.inhabitants[id]={hp:integer(inhabitant.hp,0,settlementCreature(site,id).hp),defeats:integer(inhabitant.defeats),returnsAt:integer(inhabitant.returnsAt),returnsDay:integer(inhabitant.returnsDay)||undefined};
   else if(raw?.version===1&&saved?.clearedAt&&(commander||index>=site.guards)){
    state.inhabitants[id]={hp:0,defeats:0,returnsAt:0,returnsDay:1};
   }
  }
  if(legacyKing&&site.id==='crown-clearing')state.inhabitants.commander={hp:0,defeats:state.inhabitants.commander?.defeats??0,returnsAt:0};
  if(state.knownAt)reputation[site.faction].known=true;
 }
 return world;
}

export function siteState(world:FactionWorld,site:Settlement){
 return world.sites[site.id]??={knownAt:0,inhabitants:{},attackedAt:0,clearedAt:0,victories:0,restorations:0,cacheClaimed:false,marketSold:0,
  clearedDay:0,recoveredDay:0,spoilsVictory:0,spoilsDay:0,specialistSold:0,commanderKnown:false};
}
export function discoverSettlement(world:FactionWorld,site:Settlement,now:number){
 const state=siteState(world,site);
 if(state.knownAt)return false;
 state.knownAt=now;world.reputation[site.faction].known=true;
 return true;
}
export const pressureAt=(reputation:Reputation,now:number)=>Math.max(0,reputation.pressure-Math.floor(Math.max(0,now-(reputation.pressureUpdatedAt||reputation.lastHostile))/hour)*4);
export const retaliationEligible=(reputation:Reputation,now:number)=>pressureAt(reputation,now)>=60&&reputation.commanders+reputation.victories>0;
export const tradeQuoteFactor=(score:number,buy:boolean)=>buy?(packRules.priceMultipliers[factionStanding(score).name]??1):1;
export const canTrade=(score:number)=>score>=-39;

export function recordFactionEvent(world:FactionWorld,id:FactionId,event:Event,now:number,site?:string,receipt?:string,delta=change[event]){
 if(receipt&&world.receipts[receipt])return [];
 if(receipt)world.receipts[receipt]=true;
 const rep=world.reputation[id],[impact,pressure]=delta,pressureBefore=pressureAt(rep,now);
 if(pressure){
  rep.pressure=Math.min(100,Math.max(0,pressureBefore+pressure));
  rep.pressureUpdatedAt=now;
  if(pressure>0)rep.lastHostile=now;
  if(event==='member'||event==='elite'||event==='commander')rep.members++;
  if(event==='commander')rep.commanders++;
  if(event==='attack')rep.attacks++;
  if(event==='victory')rep.victories++;
 }
 const incident=(id:FactionId,impact:number):Incident=>{
  const target=world.reputation[id],before=target.score;
  target.score=integer(before+impact,-100,100);target.known=true;
  return {faction:id,event,at:now,amount:target.score-before,before,site};
 };
 const incidents:Incident[]=[{...incident(id,impact),pressureBefore,pressureAfter:pressureAt(rep,now)}];
 if(pressure>0&&event!=='attack'){
  const neighbors=factionIds.flatMap(related=>{
   if(related===id)return [];
   const established=factionRelations[id][related],hint=authoredDiplomacy(id,related)?.relationship??0;
   const impact=established?(established==='ally'?-1:1)*(event==='member'?1:3):
    event==='commander'||event==='victory'?Math.max(-3,Math.min(3,Math.trunc(delta[0]*hint/8))):0;
   return impact?[{related,impact,established:!!established}]:[];
  }).sort((a,b)=>Number(b.established)-Number(a.established)||a.related.localeCompare(b.related)).slice(0,2);
  for(const {related,impact} of neighbors){
   const known=world.reputation[related].known;
   const entry=incident(related,impact);
   world.reputation[related].known=known;
   incidents.push(entry);
  }
 }
 world.history=[...world.history,...incidents].slice(-40);
 return incidents;
}

export function deliverFactionRequest(world:FactionWorld,site:Settlement,request:{factionId:string;minReputation:number;resourceHint:unknown;quantityHint:number;reputationDeltaHint:number;pressureDeltaHint:number},
 inventory:Stock,day:number,now:number,authorized:boolean){
 const id=site.faction,score=world.reputation[id].score,key=request.resourceHint as keyof Stock;
 if(request.factionId!==packFactionIds[id]||!world.sites[site.id]?.knownAt||(world.deliveryDay?.[id]??0)>=day||score<request.minReputation||
  (request.minReputation>-100&&!authorized)||(request.minReputation>=10&&score<advancedRequests(id).minReputation)||
  !Object.hasOwn(inventory,key)||inventory[key]<request.quantityHint)return;
 (world.deliveryDay??={})[id]=day;
 const events=recordFactionEvent(world,id,'delivery',now,site.id,undefined,[request.reputationDeltaHint,request.pressureDeltaHint]);
 return {events,inventory:{...inventory,[key]:inventory[key]-request.quantityHint}};
}

export function memberHealth(world:FactionWorld,site:Settlement,id:string){
 return world.sites[site.id]?.inhabitants[id]?.hp??settlementCreature(site,id).hp;
}
export function hostileAt(world:FactionWorld,site:Settlement,now:number){
 const score=world.reputation[site.faction].score,state=world.sites[site.id];
 return score<=-40||(!site.peaceful&&siteContent(site.id).definition.defeatAllowed&&score<10)||!!(state?.attackedAt&&now-state.attackedAt<12*minute);
}
export function settlementStatus(world:FactionWorld,site:Settlement,now:number,day?:number){
 const state=world.sites[site.id];
 if(!state?.knownAt)return 'Undiscovered';
 const fallen=Object.values(state.inhabitants).filter(member=>member.hp===0&&(member.returnsAt||member.returnsDay)).length;
 if(state.clearedAt&&(state.clearedDay&&day!==undefined?day<state.clearedDay+siteContent(site.id).recovery.cooldownAfterDefeatDays:now-state.clearedAt<5*minute))return 'Defeated';
 if(state.clearedAt&&fallen)return 'Recovering';
 if(fallen)return 'Weakened';
 if(state.attackedAt&&now-state.attackedAt<12*minute)return 'Alerted';
 if(state.restorations)return 'Restored';
 return 'Active';
}
export function recoverSettlement(world:FactionWorld,site:Settlement,now:number,day:number){
 const state=world.sites[site.id];
 if(!state)return false;
 const profile=siteContent(site.id).recovery;
 if(state.recoveredDay===day||state.clearedDay&&day<state.clearedDay+profile.cooldownAfterDefeatDays)return false;
 let restored=0;
 for(const [id,member] of Object.entries(state.inhabitants)){
  if(restored>=profile.reinforcementsPerActiveDay)break;
  if(member.hp||!(member.returnsDay?day>=member.returnsDay:member.returnsAt&&now>=member.returnsAt))continue;
  member.hp=settlementCreature(site,id).hp;member.returnsAt=0;delete member.returnsDay;restored++;
 }
 if(restored&&state.clearedAt&&!Object.values(state.inhabitants).some(member=>member.returnsAt||member.returnsDay)){
  state.clearedAt=0;state.restorations++;
 }
 if(restored)state.recoveredDay=day;
 return restored>0;
}

export function damageSettlement(world:FactionWorld,site:Settlement,id:string,hp:number,now:number,legacy=false,day=1){
 const slot=settlementInhabitants(site).find(member=>member.id===id);
 if(!slot||memberHealth(world,site,id)<=0)return;
 const state=siteState(world,site),before=state.inhabitants[id];
 if(slot.commander)state.commanderKnown=true;
 const health=integer(hp,0,settlementCreature(site,id).hp);
 const incidents:Incident[]=[],awards:string[]=[];
 if(!state.attackedAt||now-state.attackedAt>=12*minute){
  state.attackedAt=now;incidents.push(...recordFactionEvent(world,site.faction,'attack',now,site.id));
 }
 const profile=siteContent(site.id).recovery;
 state.inhabitants[id]={hp:health,defeats:(before?.defeats??0)+Number(!health),returnsAt:0,
  returnsDay:!health&&!legacy?day+(slot.commander?profile.commanderReturnDays:profile.minimumRecoveryGameDays):undefined};
 if(health)return {incidents,awards,victory:false};
 incidents.push(...recordFactionEvent(world,site.faction,slot.commander?'commander':slot.variant?.role==='elite'?'elite':'member',now,site.id));
 if(slot.commander&&!world.receipts['trophy:'+site.id]){
  world.receipts['trophy:'+site.id]=true;
  awards.push((site.id==='crown-clearing'?undefined:authoredTrophy(site.id)?.runtimeId)??'faction.trophy.'+site.id);
 }
 const victory=siteContent(site.id).definition.defeatAllowed&&settlementInhabitants(site).every(member=>memberHealth(world,site,member.id)===0);
 if(victory){
  state.clearedAt=now;state.clearedDay=day;state.victories++;
  incidents.push(...recordFactionEvent(world,site.faction,'victory',now,site.id));
 }
 return {incidents,awards,victory};
}

export function availableSpoils(world:FactionWorld,site:Settlement,day:number){
 const state=world.sites[site.id];
 return !!state?.clearedAt&&state.victories>state.spoilsVictory&&siteContent(site.id).definition.defeatAllowed&&
  (!state.spoilsDay||day>=state.spoilsDay+siteContent(site.id).recovery.stockpileReplenishDays);
}

export function cacheAvailable(world:FactionWorld,site:Settlement,now:number){
 const state=world.sites[site.id];
 return !!state?.knownAt&&!state.cacheClaimed&&(state.victories>0||(world.reputation[site.faction].score>=40&&!hostileAt(world,site,now)));
}

export function creatureFaction(id:string):FactionId|undefined{
 if(id.includes('goblin'))return 'goblins';
 if(id.includes('bandit'))return 'bandits';
}
