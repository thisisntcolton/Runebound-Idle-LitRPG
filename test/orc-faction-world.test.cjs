const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const {factions,factionIds,factionSettlements,factionRewardNames,settlementEquipment}=load('src/orcvillage/data-factions.ts');
const {warGearById}=load('src/orcvillage/data-combat.ts');
const {authoredRequests,authoredUnlocks,factionCommissions,factionNarrative,contactDialogue,siteContent}=load('src/orcvillage/systems/FactionContent.ts');
const {frontierBlocked}=load('src/orcvillage/data-frontier.ts');
const {creaturePath}=load('src/orcvillage/systems/CreatureNavigation.ts');
const {villageBlocked}=load('src/orcvillage/systems/Riverhaven.ts');
const {
 restoreFactionWorld,settlementById,factionStanding,discoverSettlement,recordFactionEvent,retaliationEligible,pressureAt,
 hostileAt,tradeQuoteFactor,canTrade,memberHealth,settlementCombat,settlementInhabitants,damageSettlement,
 settlementStatus,recoverSettlement,siteState,cacheAvailable,deliverFactionRequest,availableSpoils,
}=load('src/orcvillage/systems/FactionWorld.ts');
const now=1_800_000_000_000;
assert.equal(factionIds.length,5);
assert.deepEqual(factionIds.map(id=>factionSettlements.filter(site=>site.faction===id).length),[4,3,3,3,2]);
assert.equal(new Set(factionSettlements.map(site=>site.id)).size,15);
assert.equal(new Set(factionSettlements.map(site=>site.type)).size,7);
assert.equal(new Set(factionSettlements.filter(site=>site.commander).map(site=>site.commander.name)).size,11);
assert.equal(Object.keys(factionRewardNames).length,26);
assert.equal(Object.keys(settlementEquipment).length,5);
for(const id of Object.values(settlementEquipment))assert.equal(warGearById.get(id).source,'faction');
for(const site of factionSettlements){
 assert.ok(!frontierBlocked(site.region,site.x,site.y),site.id+' banner is navigable');
 const blocked=(x,y)=>frontierBlocked(site.region,x,y)||(site.region===9&&villageBlocked(x,y))||
  (site.region===10&&Math.abs(x-180)<20&&Math.abs(y-260)>22);
 assert.ok(creaturePath({x:25,y:260},site,blocked),site.id+' can be reached from a regional entry');
 assert.equal(new Set(settlementInhabitants(site).map(member=>member.id)).size,siteContent(site.id).guards.length+Number(!!site.commander));
}
assert.equal(new Set(factionSettlements.flatMap(site=>settlementInhabitants(site).flatMap(slot=>slot.variant?[slot.variant.id]:[]))).size,30);
assert.equal(factionCommissions.length,30);
assert.equal(factionIds.flatMap(authoredUnlocks).length,40);
assert.equal(factionIds.flatMap(authoredRequests).length,20);
for(const [min,max,name] of [[-100,-75,'Hated'],[-74,-40,'Hostile'],[-39,-10,'Unfriendly'],[-9,9,'Neutral'],[10,39,'Friendly'],[40,74,'Honored'],[75,99,'Revered'],[100,100,'Allied']]){
 assert.equal(factionStanding(min).name,name);assert.equal(factionStanding(max).name,name);
}

let world=restoreFactionWorld();
assert.deepEqual(factionIds.map(id=>world.reputation[id].score),factionIds.map(id=>factions[id].standing));
assert.ok(factionIds.every(id=>!world.reputation[id].known));
const bandits=settlementById.get('red-knot'),humans=settlementById.get('riverhaven');
assert.ok(hostileAt(world,bandits,now));
assert.ok(!hostileAt(world,humans,now));
assert.equal(settlementStatus(world,bandits,now),'Undiscovered');
assert.ok(discoverSettlement(world,bandits,now));
assert.ok(!discoverSettlement(world,bandits,now+1));
assert.equal(settlementStatus(world,bandits,now),'Active');
assert.deepEqual(recordFactionEvent(world,'bandits','member',now).map(event=>[event.faction,event.amount]),[['bandits',-2],['humans',1]]);
assert.equal(world.reputation.humans.known,false);
assert.equal(world.reputation.ironfang.score,0); // Effects never cascade through the human alliance.
assert.equal(world.reputation.bandits.members,1);
assert.equal(world.reputation.bandits.pressure,3);
recordFactionEvent(world,'humans','trade',now,'riverhaven','trade:humans');
assert.deepEqual(recordFactionEvent(world,'humans','trade',now,'riverhaven','trade:humans'),[]);
recordFactionEvent(world,'humans','delivery',now,'riverhaven','delivery:riverhaven');
assert.equal(world.reputation.humans.score,19);
assert.ok(tradeQuoteFactor(40,true)<tradeQuoteFactor(0,true));
assert.equal(tradeQuoteFactor(40,false),tradeQuoteFactor(0,false));
assert.equal(canTrade(-40),false);
assert.equal(canTrade(-39),true);

const initial=memberHealth(world,bandits,'guard-1');
damageSettlement(world,bandits,'guard-1',7,now);
assert.ok(7<initial);
assert.equal(settlementStatus(world,bandits,now),'Alerted');
world=restoreFactionWorld(JSON.parse(JSON.stringify(world)));
assert.equal(memberHealth(world,bandits,'guard-1'),7);
const commander=damageSettlement(world,bandits,'commander',0,now+1);
assert.deepEqual(commander.awards,['faction.trophy.red-knot']);assert.equal(commander.victory,false);
assert.equal(damageSettlement(world,bandits,'commander',0,now+2),undefined);
assert.equal(settlementStatus(world,bandits,now+2),'Weakened');
assert.equal(cacheAvailable(world,bandits,now+2),false);
const guards=settlementInhabitants(bandits).filter(slot=>!slot.commander).map(slot=>slot.id);
for(const id of guards.slice(0,-1))assert.equal(damageSettlement(world,bandits,id,0,now+3).victory,false);
assert.equal(damageSettlement(world,bandits,guards.at(-1),0,now+4).victory,true);
assert.equal(settlementStatus(world,bandits,now+5),'Defeated');
assert.equal(cacheAvailable(world,bandits,now+5),true);
siteState(world,bandits).cacheClaimed=true;
while(world.reputation.bandits.pressure<60)recordFactionEvent(world,'bandits','member',now+6);
assert.equal(retaliationEligible(world.reputation.bandits,now+7),true);
assert.ok(pressureAt(world.reputation.bandits,now+24*3_600_000)<60);
assert.equal(settlementStatus(world,bandits,now+6*60_000),'Recovering');
assert.equal(availableSpoils(world,bandits,1),true);
siteState(world,bandits).spoilsVictory=1;
assert.equal(availableSpoils(world,bandits,2),false);
assert.equal(recoverSettlement(world,bandits,now+60*60_000,2),false);
assert.equal(recoverSettlement(world,bandits,now+60*60_000,9),true);
assert.equal(recoverSettlement(world,bandits,now+70*60_000,9),false);
for(let day=10;day<16;day++)recoverSettlement(world,bandits,now+60*60_000,day);
assert.equal(settlementStatus(world,bandits,now+60*60_000,16),'Restored');
assert.equal(memberHealth(world,bandits,'guard-1'),initial);
world=restoreFactionWorld(JSON.parse(JSON.stringify(world)));
assert.equal(cacheAvailable(world,bandits,now+60*60_000),false);
assert.deepEqual(damageSettlement(world,bandits,'commander',0,now+60*60_000).awards,[]);
assert.ok(new Set(factionSettlements.filter(site=>site.commander).map(site=>settlementCombat(site,'commander').pattern?.name)).size>=10);

const migrated=restoreFactionWorld(undefined,true),king=settlementById.get('crown-clearing');
assert.equal(memberHealth(migrated,king,'commander'),0);
assert.equal(migrated.history.length,0);
assert.equal(migrated.reputation.goblins.commanders,0);
assert.equal(migrated.sites[king.id].knownAt,0);
assert.equal(factionNarrative('settlement_discovered','goblins','crown-clearing',{siteName:king.name}).length,1);
assert.equal(contactDialogue('goblins',['greeting'],-40).length,0);
let recovery=restoreFactionWorld();
recovery.reputation.bandits.score=-100;
discoverSettlement(recovery,bandits,now);
const requests=authoredRequests('bandits');
let inventory={wood:900,stone:1000,food:500,iron:500};
for(let day=1;day<=67;day++){
 const result=deliverFactionRequest(recovery,bandits,requests[0],inventory,day,now+day,false);
 assert.ok(result);inventory=result.inventory;
 recovery=restoreFactionWorld(JSON.parse(JSON.stringify(recovery)));
 assert.equal(deliverFactionRequest(recovery,bandits,requests[1],inventory,day,now+day,true),undefined);
}
assert.equal(recovery.reputation.bandits.score,100);
assert.equal(inventory.wood,900-67*requests[0].quantityHint);
const old=restoreFactionWorld();old.version=1;
discoverSettlement(old,bandits,now);
old.reputation.bandits.score=-82;
old.receipts['trophy:red-knot']=true;
Object.assign(old.sites['red-knot'],{clearedAt:now,victories:1,cacheClaimed:true,spoilsVictory:undefined});
old.sites['red-knot'].inhabitants['guard-1']={hp:0,defeats:1,returnsAt:now+3000};
const upgraded=restoreFactionWorld(JSON.parse(JSON.stringify(old)));
assert.equal(upgraded.version,2);
assert.equal(upgraded.reputation.bandits.score,-82);
assert.equal(upgraded.receipts['trophy:red-knot'],true);
assert.equal(upgraded.sites['red-knot'].inhabitants['guard-1'].returnsAt,now+3000);
assert.equal(memberHealth(upgraded,bandits,'guard-4'),0);
assert.equal(availableSpoils(upgraded,bandits,4),false);
console.log('PASS BR-016-01 roster, paths, active-day recovery, trade gates, Hated-to-Allied deliveries, receipts and campaign migration');
