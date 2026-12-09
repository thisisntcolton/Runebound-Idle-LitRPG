const assert = require('node:assert/strict');
const load = require('./load-orc-typescript.cjs');
const root = 'src/orcvillage/';
const data = load(root + 'data-frontier.ts');
const {frontierCreatures,frontierBosses,frontierBossSites} = load(root + 'data-frontier-creatures.ts');
const {exitRegion} = load(root + 'systems/Wilderness.ts');
const {rollFrontierLoot} = load(root + 'systems/WildLoot.ts');
const progression = load(root + 'systems/Progression.ts');
const quests = load(root + 'systems/SideQuests.ts');
const cooking = load(root + 'systems/Cooking.ts');

const edges = [[16,260,-1,0],[344,260,1,0],[180,100,0,-1],[180,492,0,1]];
for (const region of Object.keys(data.frontierNames).map(Number)) {
 const blocked = (x,y) => data.frontierBlocked(region,x,y);
 const visit = [[180,260]], seen = new Set(['180:260']);
 for (let i=0;i<visit.length;i++) {
  const [x,y]=visit[i];
  for (const [dx,dy] of [[4,0],[-4,0],[0,4],[0,-4]]) {
   const xx=x+dx, yy=y+dy, key=xx+':'+yy;
   if(xx<16||xx>344||yy<100||yy>492||blocked(xx,yy)||seen.has(key))continue;
   seen.add(key);visit.push([xx,yy]);
  }
 }
 for (const [x,y,dx,dy] of edges) {
  if(exitRegion(region,dx,dy)!==region)assert.ok(seen.has(x+':'+y), 'Unreachable exit in '+region);
 }
 const points=[...data.frontierNodes,...data.frontierFinds,...data.frontierSurvivors,...frontierCreatures,...frontierBossSites.map(site=>({...site,region:site.boss.region}))]
  .filter(entry=>entry.region===region);
 for(const item of points)
  assert.ok(visit.some(([x,y])=>Math.hypot(x-item.x,y-item.y)<=21), 'No approach for '+(item.id??item.name??item.boss.name));
}
assert.ok(data.frontierBlocked(5,180,200));
assert.ok(!data.frontierBlocked(5,180,260));
assert.ok(!data.frontierBlocked(5,180,384));
assert.ok(data.frontierBlocked(6,231,340));
assert.ok(!data.frontierBlocked(6,273,412));
assert.ok(!data.frontierLineClear(5,141,200,217,200));
assert.ok(data.frontierLineClear(5,141,260,217,260));
assert.ok(!data.frontierLineClear(6,220,340,250,340));
const discoveries=new Set(data.frontierFinds.map(item=>item.name));
for(const [name,clue] of Object.entries(data.frontierClues))
 assert.ok(discoveries.has(name)&&discoveries.has(clue.requires)&&name!==clue.requires);

const nodeTypes = new Set(data.frontierNodes.map(node=>node.id));
const drops = new Set([...frontierCreatures,...frontierBosses].flatMap(c=>rollFrontierLoot(c,()=>0).drops.map(d=>d.id)));
const lootSupply = new Set([...nodeTypes].map(data.frontierItem).concat([...drops],data.frontierFinds.map(find=>data.frontierItem(find.reward??''))));
for (const item of data.frontierGear) {
 if(item.recipe)for(const [id] of item.recipe)assert.ok(lootSupply.has(data.frontierItem(id)),item.name+' cannot get '+id);
 else assert.ok(drops.has(data.frontierItem(item.id)),item.name+' has no drops');
}
for (const c of frontierBosses) {
 assert.equal(rollFrontierLoot(c,()=>.99).drops.some(drop=>drop.equipment),false);
 assert.equal(rollFrontierLoot(c,()=>.1).drops.find(drop=>drop.equipment)?.id,data.frontierItem(c.signature));
}

const state=progression.freshProgression();
state.owned=[data.frontierItem('flint-knife'),data.frontierItem('reed-gaiters')];
for(const item of state.owned)progression.equip(state,item);
const restored=progression.restoreProgression(JSON.parse(JSON.stringify(state)));
assert.deepEqual(restored.equipped,state.equipped);
assert.equal(progression.weapon(restored).interval,710);
assert.equal(progression.armor(restored),1);
assert.equal(data.frontierPerk(restored.equipped,'Mining'),.08);

const side={};
for(const contract of data.frontierContracts){
 const def=quests.sideQuestRegistry.find(entry=>entry.id===contract.id);
 assert.ok(quests.acceptSideQuest(side,def));
 quests.recordSideQuestEvent(side,quests.sideQuestRegistry,contract.event,contract.target);
 assert.equal(side[contract.id].status,'complete');
 side[contract.id].status='claimed';
 assert.equal(quests.restoreSideQuests(side)[contract.id].status,'claimed');
}

const recipe=cooking.recipesById.get('berry-skillet');
const pack={state:cooking.restoreCulinary({learned:[recipe.id],produce:{berries:1}}),food:50,water:10,wood:20,gold:0,fish:{},
 loot:{[data.frontierItem('blueberry')]:2},health:100,stamina:100,hunger:80,thirst:100};
assert.equal(cooking.ingredientAmount(pack,'berries'),3);
const cooked=cooking.prepareRecipe(recipe,pack,{level:99,regions:[],quest:0,met:{},kills:{},caught:{}},true,false);
assert.ok(cooked.ok);
assert.equal(cooked.pack.loot[data.frontierItem('blueberry')],1);
assert.equal(pack.loot[data.frontierItem('blueberry')],2);
console.log(data.frontierNodes.length+' harvest sites, '+nodeTypes.size+' distinct node materials, '+new Set(frontierCreatures.map(c=>c.id)).size+
 ' frontier creatures, '+frontierBosses.length+' bosses, '+data.frontierGear.length+' gear, '+data.frontierFinds.length+' discoveries, '+
 data.frontierContracts.length+' contracts and '+data.frontierSurvivors.length+' survivors verified');
