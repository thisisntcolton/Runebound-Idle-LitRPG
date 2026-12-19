import {factions,factionIds,factionRelations,factionSettlements,type FactionId} from '../data-factions';
import type {EnemyProfile,BossPattern} from '../data-combat-enemies';
import type {WildCreature} from '../data-wilds';

export type Settlement=typeof factionSettlements[number];
type Event='member'|'commander'|'attack'|'victory'|'delivery'|'trade';
type Incident={faction:FactionId;event:Event;at:number;amount:number;site?:string};
type Reputation={score:number;known:boolean;members:number;commanders:number;attacks:number;victories:number;pressure:number;lastHostile:number};
type Inhabitant={hp:number;defeats:number;returnsAt:number};
type SettlementState={knownAt:number;inhabitants:Record<string,Inhabitant>;attackedAt:number;clearedAt:number;victories:number;restorations:number;cacheClaimed:boolean;marketSold:number};
export type FactionWorld={version:1;reputation:Record<FactionId,Reputation>;sites:Record<string,SettlementState>;receipts:Record<string,true>;history:Incident[]};

const hour=3_600_000;
const minute=60_000;
const integer=(value:unknown,low=0,high=Number.MAX_SAFE_INTEGER)=>typeof value==='number'&&Number.isFinite(value)?Math.min(high,Math.max(low,Math.trunc(value))):low;
const range=[[-100,'Hated'],[-74,'Hostile'],[-39,'Unfriendly'],[-9,'Neutral'],[10,'Friendly'],[40,'Honored'],[75,'Revered'],[100,'Allied']] as const;
export function factionStanding(score:number){
 let i=0;
 while(i+1<range.length&&score>=range[i+1][0])i++;
 return {name:range[i][1],floor:range[i][0],next:range[i+1]?.[0] as number|undefined};
}
const change:Record<Event,readonly [number,number]>={member:[-3,3],commander:[-12,17],attack:[-4,7],victory:[-15,22],delivery:[18,0],trade:[4,0]};
export const settlementById=new Map(factionSettlements.map(site=>[site.id,site]));
export const settlementInhabitants=(site:Settlement)=>[
 ...Array.from({length:site.guards},(_,index)=>({id:`guard-${index+1}`,commander:false,index})),
 ...(site.commander?[{id:'commander',commander:true,index:site.guards}]:[]),
];

export function settlementCreature(site:Settlement,id:string):WildCreature{
 const commander=id==='commander',gunner=commander?site.commander?.style==='archer':site.tier>1&&id==='guard-2';
 const hp=commander?80+site.tier*36:26+site.tier*17;
 return {id:`wilds.creature.faction-${site.id}-${id}`,name:commander?site.commander!.name:site.name+(gunner?' Archer':' Guard'),
  region:site.region,tier:site.tier,hp,damage:(commander?6:2)+site.tier*4,defense:site.tier+(commander?2:0),speed:gunner?51:62,
  attackMs:gunner?1980:commander?1480:1710,detect:75,respawnMs:0,lootId:'',lootName:'',rare:false};
}

export function settlementCombat(site:Settlement,id:string):{profile:EnemyProfile;pattern?:BossPattern}{
 const style=id==='commander'?site.commander!.style:site.tier>1&&id==='guard-2'?'archer':'guard';
 const profile:EnemyProfile={behavior:'melee',reach:32,leash:90,windup:510,recovery:480};
 if(style==='archer')return {profile:{...profile,behavior:'ranged',reach:68,windup:620},pattern:{name:'Aimed Shot',shape:'arc',range:76,angle:33,windup:620,recovery:650,power:1}};
 if(style==='shield')return {profile:{...profile,behavior:'defensive',stats:{block:.28,armor:5}},pattern:{name:'Shield Bash',shape:'arc',range:40,angle:88,windup:595,recovery:620,power:1,status:'slow'}};
 if(style==='crusher')return {profile:{...profile,reach:36,windup:800},pattern:{name:'Cairn Slam',shape:'circle',range:38,angle:360,windup:820,recovery:740,power:1.22}};
 if(style==='duelist')return {profile:{...profile,stats:{evasion:9},windup:380},pattern:{name:'Quick Cut',shape:'arc',range:42,angle:53,windup:440,recovery:410,power:1}};
 return {profile};
}

export function restoreFactionWorld(raw?:Partial<FactionWorld>,legacyKing=false):FactionWorld{
 const reputation=Object.fromEntries(factionIds.map(id=>{
  const item=raw?.reputation?.[id];
  return [id,{score:integer(item?.score??factions[id].standing,-100,100),known:item?.known===true,
   members:integer(item?.members),commanders:integer(item?.commanders),attacks:integer(item?.attacks),victories:integer(item?.victories),
   pressure:integer(item?.pressure,0,100),lastHostile:integer(item?.lastHostile)}];
 })) as FactionWorld['reputation'];
 const world:FactionWorld={version:1,reputation,sites:{},
  receipts:Object.fromEntries(Object.entries(raw?.receipts??{}).filter(([key,value])=>/^(?:trade:[a-z]+|trophy:[a-z-]+|delivery:[a-z-]+|recruit:[a-z-]+)$/.test(key)&&value===true)),
  history:Array.isArray(raw?.history)?raw.history.filter(item=>item&&factionIds.includes(item.faction)&&Object.hasOwn(change,item.event)&&Number.isFinite(item.amount)&&Number.isFinite(item.at)).slice(-40):[]};
 for(const site of factionSettlements){
  const saved=raw?.sites?.[site.id];
  if(!saved&&!(legacyKing&&site.id==='crown-clearing'))continue;
  const state=siteState(world,site);
  Object.assign(state,{knownAt:integer(saved?.knownAt),attackedAt:integer(saved?.attackedAt),clearedAt:integer(saved?.clearedAt),
   victories:integer(saved?.victories),restorations:integer(saved?.restorations),cacheClaimed:saved?.cacheClaimed===true,
   marketSold:integer(saved?.marketSold,0,site.tier*3)});
  for(const {id} of settlementInhabitants(site)){
   const inhabitant=saved?.inhabitants?.[id];
   if(inhabitant)state.inhabitants[id]={hp:integer(inhabitant.hp,0,settlementCreature(site,id).hp),defeats:integer(inhabitant.defeats),returnsAt:integer(inhabitant.returnsAt)};
  }
  if(legacyKing&&site.id==='crown-clearing')state.inhabitants.commander={hp:0,defeats:state.inhabitants.commander?.defeats??0,returnsAt:0};
  if(state.knownAt)reputation[site.faction].known=true;
 }
 return world;
}

export function siteState(world:FactionWorld,site:Settlement){
 return world.sites[site.id]??={knownAt:0,inhabitants:{},attackedAt:0,clearedAt:0,victories:0,restorations:0,cacheClaimed:false,marketSold:0};
}
export function discoverSettlement(world:FactionWorld,site:Settlement,now:number){
 const state=siteState(world,site);
 if(state.knownAt)return false;
 state.knownAt=now;world.reputation[site.faction].known=true;
 return true;
}
export const pressureAt=(reputation:Reputation,now:number)=>Math.max(0,reputation.pressure-Math.floor(Math.max(0,now-reputation.lastHostile)/hour)*4);
export const retaliationEligible=(reputation:Reputation,now:number)=>pressureAt(reputation,now)>=60&&reputation.commanders+reputation.victories>0;
export const tradeQuoteFactor=(score:number,buy:boolean)=>score>=75?(buy ? .85 : 1.15):score>=40?(buy ? .9 : 1.1):score>=10?(buy ? .95 : 1.05):score<=-10?(buy ? 1.2 : .85):1;
export const canTrade=(score:number)=>score>=-39;

export function recordFactionEvent(world:FactionWorld,id:FactionId,event:Event,now:number,site?:string,receipt?:string){
 if(receipt&&world.receipts[receipt])return [];
 if(receipt)world.receipts[receipt]=true;
 const rep=world.reputation[id],[impact,pressure]=change[event];
 if(pressure){
  rep.pressure=Math.min(100,pressureAt(rep,now)+pressure);rep.lastHostile=now;
  if(event==='member'||event==='commander')rep.members++;
  if(event==='commander')rep.commanders++;
  if(event==='attack')rep.attacks++;
  if(event==='victory')rep.victories++;
 }
 const incident=(id:FactionId,impact:number):Incident=>{
  const target=world.reputation[id],before=target.score;
  target.score=integer(before+impact,-100,100);target.known=true;
  return {faction:id,event,at:now,amount:target.score-before,site};
 };
 const incidents=[incident(id,impact)];
 if(pressure&&event!=='attack'){
  // Apply direct relationships only. Unknown secondary factions remain hidden until encountered.
  for(const related of factionIds){
   const relation=factionRelations[id][related];
   if(!relation)continue;
   const known=world.reputation[related].known;
   const entry=incident(related,(relation==='ally'?-1:1)*(event==='member'?1:3));
   world.reputation[related].known=known;
   incidents.push(entry);
  }
 }
 world.history=[...world.history,...incidents].slice(-40);
 return incidents;
}

export function memberHealth(world:FactionWorld,site:Settlement,id:string){
 return world.sites[site.id]?.inhabitants[id]?.hp??settlementCreature(site,id).hp;
}
export function hostileAt(world:FactionWorld,site:Settlement,now:number){
 const score=world.reputation[site.faction].score,state=world.sites[site.id];
 return score<=-40||(!site.peaceful&&score<10)||!!(state?.attackedAt&&now-state.attackedAt<12*minute);
}
export function settlementStatus(world:FactionWorld,site:Settlement,now:number){
 const state=world.sites[site.id];
 if(!state?.knownAt)return 'Undiscovered';
 const fallen=Object.values(state.inhabitants).filter(member=>member.hp===0&&member.returnsAt>0).length;
 if(state.clearedAt&&now-state.clearedAt<5*minute)return 'Defeated';
 if(state.clearedAt&&fallen)return 'Recovering';
 if(fallen)return 'Weakened';
 if(state.attackedAt&&now-state.attackedAt<12*minute)return 'Alerted';
 if(state.restorations)return 'Restored';
 return 'Active';
}
export function recoverSettlement(world:FactionWorld,site:Settlement,now:number){
 const state=world.sites[site.id];
 if(!state)return false;
 let changed=false;
 for(const [id,member] of Object.entries(state.inhabitants)){
  if(member.hp||!member.returnsAt||now<member.returnsAt)continue;
  member.hp=settlementCreature(site,id).hp;member.returnsAt=0;changed=true;
 }
 if(changed&&state.clearedAt&&!Object.values(state.inhabitants).some(member=>member.returnsAt)){
  state.clearedAt=0;state.restorations++;
 }
 return changed;
}

export function damageSettlement(world:FactionWorld,site:Settlement,id:string,hp:number,now:number,legacy=false){
 const slot=settlementInhabitants(site).find(member=>member.id===id);
 if(!slot||memberHealth(world,site,id)<=0)return;
 const state=siteState(world,site),before=state.inhabitants[id];
 const health=integer(hp,0,settlementCreature(site,id).hp);
 const incidents:Incident[]=[],awards:string[]=[];
 if(!state.attackedAt||now-state.attackedAt>=12*minute){
  state.attackedAt=now;incidents.push(...recordFactionEvent(world,site.faction,'attack',now,site.id));
 }
 const recovery=(slot.commander?45:12+slot.index*2)+site.tier*2;
 state.inhabitants[id]={hp:health,defeats:(before?.defeats??0)+Number(!health),returnsAt:!health&&!legacy?now+recovery*minute:0};
 if(health)return {incidents,awards,victory:false};
 incidents.push(...recordFactionEvent(world,site.faction,slot.commander?'commander':'member',now,site.id));
 if(slot.commander&&!world.receipts['trophy:'+site.id]){
  world.receipts['trophy:'+site.id]=true;awards.push('faction.trophy.'+site.id);
 }
 const victory=settlementInhabitants(site).every(member=>memberHealth(world,site,member.id)===0);
 if(victory){
  state.clearedAt=now;state.victories++;
  incidents.push(...recordFactionEvent(world,site.faction,'victory',now,site.id));
 }
 return {incidents,awards,victory};
}

export function cacheAvailable(world:FactionWorld,site:Settlement,now:number){
 const state=world.sites[site.id];
 return !!state?.knownAt&&!state.cacheClaimed&&(state.victories>0||(world.reputation[site.faction].score>=40&&!hostileAt(world,site,now)));
}

export function creatureFaction(id:string):FactionId|undefined{
 if(id.includes('goblin'))return 'goblins';
 if(id.includes('bandit'))return 'bandits';
}
