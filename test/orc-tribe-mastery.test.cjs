const test=require('node:test');
const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const catalog=load('src/orcvillage/systems/SkillCatalog.ts');
const mastery=load('src/orcvillage/systems/TribeMastery.ts');
const progression=load('src/orcvillage/systems/Progression.ts');
const frontier=load('src/orcvillage/data-frontier.ts');
const {fish}=load('src/orcvillage/systems/Fish.ts');
const {crops}=load('src/orcvillage/systems/Farming.ts');
const {wildPool}=load('src/orcvillage/data-wilds.ts');
const {frontierCreatures,frontierBosses}=load('src/orcvillage/data-frontier-creatures.ts');
const fromRegion=region=>[...wildPool(region),...frontierCreatures.filter(row=>row.region===region),...frontierBosses.filter(row=>row.region===region)];


test('skill catalog covers twelve skills, all achievement slots, and known material rewards',()=>{
 const materials=new Set([
  ...frontier.frontierNodes.flatMap(node=>[node.id,node.rare].filter(Boolean)).map(frontier.frontierItem),
  ...frontier.frontierFinds.filter(row=>row.reward).map(row=>frontier.frontierItem(row.reward)),
  ...Array.from({length:11},(_,region)=>fromRegion(region)).flat().flatMap(row=>[row.lootId,row.extra&&frontier.frontierItem(row.extra)].filter(Boolean)),
 ]);
 mastery.validateSkillCatalog(id=>materials.has(id));
 assert.equal(catalog.skills.length,12);
 assert.equal(catalog.challenges.length,36);
 assert.equal(catalog.grandmasters.length,12);
 assert.equal(catalog.achievements.length,120);
 assert.equal(catalog.rareDiscoveries.length,60);
 assert.equal(catalog.skillMilestones.length,120);
 assert.deepEqual(catalog.specialistGear.filter(row=>!row.acquisition).map(row=>row.id),['mastery.forester-wrap','mastery.forager-satchel']);
 assert.equal(catalog.workOrders.length,12);
});

test('legacy XP, equipment and discoveries survive; all twelve skills resolve levels 1–99',()=>{
 const old={xp:{Woodcutting:4200,Mining:200_000},owned:['club'],equipped:{weapon:'club'},discoveries:['Ancient Oak Seed']};
 const record=progression.restoreProgression(old);
 assert.deepEqual(record.xp,old.xp);
 assert.deepEqual(record.discoveries,old.discoveries);
 assert.deepEqual(record.equipped,old.equipped);
 assert.equal(record.tribe,undefined);
 for(const skill of catalog.skills){
  for(let level=1;level<=99;level++){
   const xp=Math.round(10_000_000*((level-1)/98)**3.5);
   assert.equal(mastery.threshold(level),xp);
   assert.equal(mastery.level(xp),level);
  }
  mastery.addSkillXP(record,skill,10_000_000);
  assert.equal(record.xp[skill],10_000_000);
  assert.equal(mastery.level(record.xp[skill]),99);
 }
});

test('discoveries require real action context and each reward survives reload as a single discovery',()=>{
 let record=progression.freshProgression();
 record.xp.Mining=mastery.threshold(5);
 const context={skill:'Mining',activity:'harvest',region:5,source:'stone',toolLevel:1};
 assert.equal(mastery.rollSkillDiscovery(record,{...context,source:'iron'},()=>0),undefined);
 assert.equal(mastery.rollSkillDiscovery(record,{...context,toolLevel:0},()=>0),undefined);
 assert.equal(mastery.rollSkillDiscovery(record,context,()=>.9),undefined);
 assert.equal(mastery.rollSkillDiscovery(record,context,()=>0).itemId,'wilds.item.flint');
 record=progression.restoreProgression(JSON.parse(JSON.stringify(record)));
 assert.deepEqual(record.tribe.discoveries,['flint-find']);
 assert.equal(mastery.rollSkillDiscovery(record,context,()=>0).id,'tribe-find.quartz-vein');
 assert.deepEqual(record.tribe.discoveries,['flint-find','tribe-find.quartz-vein']);
});

test('each new find can award once through its actual source and persists on reload',()=>{
 const rows=catalog.rareDiscoveries.filter(row=>row.id.startsWith('tribe-find.'));
 assert.equal(rows.length,53);
 const contextFor={
  Woodcutting:row=>({region:row.regions?.[0]??4,toolLevel:row.toolLevel??1}),
  Mining:row=>({region:row.regions?.[0]??0,toolLevel:row.toolLevel??(row.source==='iron'?11:1)}),
  Fishing:row=>fish.find(f=>f.id===row.source)&&({region:5}),
  Farming:row=>crops.find(c=>c.id===row.source)&&({region:4}),
  Hunting:row=>{const region=Array.from({length:11},(_,i)=>i).find(i=>fromRegion(i).some(c=>c.id===row.source));return region===undefined?null:{region};},
  Foraging:row=>{const node=frontier.frontierNodes.find(n=>n.id===row.source&&n.kind==='food');return node&&{region:node.region};},
 };
 for(const row of rows){
  const facts=contextFor[row.skill](row);
  assert.ok(facts,row.id);
  const p=progression.freshProgression();
  p.xp[row.skill]=mastery.threshold(Math.max(row.level,fish.find(f=>f.id===row.source)?.level??1,crops.find(c=>c.id===row.source)?.level??1));
  p.tribe=mastery.restoreTribe({discoveries:catalog.rareDiscoveries.filter(other=>other!==row).map(other=>other.id)});
  const context={skill:row.skill,activity:row.activity,source:row.source,...facts};
  assert.equal(mastery.rollSkillDiscovery(p,{...context,source:'ineligible'},()=>0),undefined,row.id);
  if(row.toolLevel)assert.equal(mastery.rollSkillDiscovery(p,{...context,toolLevel:row.toolLevel-1},()=>0),undefined,row.id);
  if(row.regions)assert.equal(mastery.rollSkillDiscovery(p,{...context,region:row.regions.includes(4)?0:4},()=>0),undefined,row.id);
  assert.equal(mastery.rollSkillDiscovery(p,context,()=>0)?.id,row.id);
  const equipment=mastery.discoveryEquipment(row.id);
  if(equipment)assert.ok(p.owned.includes(equipment),row.id);
  const restored=progression.restoreProgression(JSON.parse(JSON.stringify(p)));
  assert.equal(mastery.rollSkillDiscovery(restored,context,()=>0),undefined,row.id);
  if(equipment)assert.equal(restored.owned.filter(id=>id===equipment).length,1,row.id);
 }
});

test('new XP milestones apply below the cap without altering the level curve',()=>{
 const p=progression.freshProgression();
 p.xp.Woodcutting=mastery.threshold(10);
 mastery.addSkillXP(p,'Woodcutting',10);
 assert.equal(p.xp.Woodcutting,mastery.threshold(10)+11);
 for(const skill of catalog.skills){
  p.xp[skill]=mastery.threshold(98);
  assert.ok(mastery.skillEffect(p,skill,'xp')>0&&mastery.skillEffect(p,skill,'xp')<=.25);
 }
});

test('multiple requirements gate staged claims, and grandmaster requires all tiers and level 99',()=>{
 let record=progression.freshProgression();
 const skill='Woodcutting';
 record.xp[skill]=mastery.threshold(99);
 mastery.recordTraining(record,skill,300);
 assert.equal(mastery.stageMasteryClaim(record,'woodcutting-expert',4),null);
 assert.equal(mastery.stageMasteryClaim(record,'woodcutting-grandmaster',4),null);
 mastery.recordGathered(record,'wood',200);
 const staged=mastery.stageMasteryClaim(record,'woodcutting-apprentice',4);
 assert.equal(staged.reward.itemId,'mastery.forester-wrap');
 assert.deepEqual(record.owned,[],'failed save can discard the staged change');
 record=progression.restoreProgression(JSON.parse(JSON.stringify(staged.progression)));
 assert.equal(mastery.stageMasteryClaim(record,'woodcutting-apprentice',4),null);
 for(const tier of ['expert','master'])record=mastery.stageMasteryClaim(record,'woodcutting-'+tier,4).progression;
 assert.equal(mastery.stageMasteryClaim(record,'woodcutting-grandmaster',4).reward.title,'Keeper of the Heartwood');
 assert.equal(mastery.skillAchievementCount(record,4),10);
});

test('advanced field study requires both skill rank and a qualifying resolved source',()=>{
 const record=progression.freshProgression();
 record.xp.Woodcutting=mastery.threshold(60);
 assert.equal(mastery.fieldTrainingXP(record,'Woodcutting','timber',30),35);
 assert.equal(mastery.fieldTrainingXP(record,'Woodcutting','timber',31),130);
 assert.equal(mastery.fieldTrainingXP(record,'Woodcutting','unknown',70),0);
 assert.equal(mastery.fieldTrainingXP(record,'Mining','iron',31),0);
});

test('specialist bonuses are scope gated and restore only owned, eligible equipment',()=>{
 const record=progression.freshProgression();
 record.owned=['mastery.forester-wrap'];
 progression.equip(record,'mastery.forester-wrap');
 assert.deepEqual(record.equipped,{});
 record.xp.Woodcutting=mastery.threshold(20);
 progression.equip(record,'mastery.forester-wrap');
 assert.equal(mastery.skillEffect(record,'Woodcutting','speed'),.11);
 assert.equal(mastery.skillEffect(record,'Mining','speed'),0);
 assert.equal(progression.restoreProgression(record).equipped.hands,'mastery.forester-wrap');
 progression.equip(record,'mastery.forester-wrap');
 assert.equal(mastery.skillEffect(record,'Woodcutting','speed'),.05);
 assert.equal(mastery.skillEffect({...record,xp:{Stewardship:mastery.threshold(30)}},'Stewardship','recruit-cost'),.1);
});

test('all 46 specialist items have functional, non-stacking modifiers and independent routes',()=>{
 const counts={recipe:0,accomplishment:0,discovery:0};
 for(const item of catalog.specialistGear.filter(row=>row.acquisition)){
  counts[item.acquisition.kind]++;
  const p=progression.freshProgression();
  p.xp[item.skill]=mastery.threshold(item.level);
  p.owned=[item.id];
  const effect=Object.keys(item.modifiers)[0];
  const baseline=mastery.skillEffect(p,item.skill,effect);
  progression.equip(p,item.id);
  assert.ok(mastery.skillEffect(p,item.skill,effect)>baseline,item.id);
 }
 assert.deepEqual(counts,{recipe:18,accomplishment:24,discovery:4});
 const p=progression.freshProgression();
 const items=catalog.specialistGear.filter(row=>row.skill==='Combat');
 p.xp.Combat=mastery.threshold(99);
 p.owned=items.map(row=>row.id);
 const base=mastery.skillEffect(p,'Combat','xp');
 progression.equip(p,items.find(row=>row.level===60).id);
 progression.equip(p,items.find(row=>row.level===90).id);
 assert.equal(mastery.skillEffect(p,'Combat','xp'),Math.min(.25,base+.09));
});

test('specialist recipes stage inventory and stock together and cannot award twice',()=>{
 const item=catalog.specialistGear.find(row=>row.id==='mastery.tribe-stonebreaker-grips');
 const route=item.acquisition;
 const p=progression.freshProgression();
 p.xp.Mining=mastery.threshold(item.level);
 const stock={wood:40,stone:0,iron:10,food:0};
 const materials={[route.material]:route.quantity};
 const craft=(record=p,facilities=['smith'],storage=stock,loot=materials)=>
  mastery.stageSpecialistRecipe(record,item.id,facilities,storage,loot);
 assert.equal(craft(),null,'cross-skill prerequisite');
 p.xp[route.craftSkill]=mastery.threshold(route.craftLevel);
 assert.equal(craft(p,[]),null,'facility prerequisite');
 assert.equal(craft(p,['smith'],{...stock,iron:0}),null,'stock prerequisite');
 assert.equal(craft(p,['smith'],stock,{}),null,'material prerequisite');
 const done=craft();
 assert.equal(done.storage.wood,stock.wood-route.stock.wood);
 assert.equal(done.loot[route.material],0);
 assert.equal(materials[route.material],route.quantity);
 assert.deepEqual(p.owned,[],'failed save can discard staged changes');
 const restored=progression.restoreProgression(JSON.parse(JSON.stringify(done.progression)));
 assert.ok(restored.owned.includes(item.id));
 assert.equal(craft(restored),null);
});

test('existing challenge receipts qualify for distinct specialist claims without replaying old rewards',()=>{
 const p=progression.freshProgression();
 const item=catalog.specialistGear.find(row=>row.id==='mastery.tribe-forester-cord');
 p.tribe=mastery.restoreTribe({claimed:['woodcutting-apprentice','woodcutting-expert']});
 p.owned=['mastery.forester-wrap'];
 p.xp.Woodcutting=mastery.threshold(30);
 assert.equal(mastery.stageMasteryClaim(p,item.id,2),null);
 p.xp.Smithing=mastery.threshold(15);
 assert.equal(mastery.stageMasteryClaim(p,item.id,1),null);
 const claimed=mastery.stageMasteryClaim(p,item.id,2);
 assert.deepEqual(claimed.progression.owned,['mastery.forester-wrap',item.id]);
 const restored=progression.restoreProgression(JSON.parse(JSON.stringify(claimed.progression)));
 assert.deepEqual(restored.tribe.claimed,['woodcutting-apprentice','woodcutting-expert',item.id]);
 assert.equal(mastery.stageMasteryClaim(restored,item.id,2),null);
 assert.equal(mastery.stageMasteryClaim(restored,'woodcutting-expert',2),null);
 assert.equal(mastery.grandmasterReady(restored,'Woodcutting'),false);
});

test('all twelve level-99 milestones are non-XP, and scoped benefits respect their thresholds',()=>{
 const maxima=catalog.skillMilestones.filter(row=>row.level===99);
 assert.equal(maxima.length,12);
 const p=progression.freshProgression();
 for(const row of maxima){
  assert.notEqual(row.effect,'xp');
  if(!row.effect)continue;
  p.xp[row.skill]=mastery.threshold(98);
  const before=mastery.skillEffect(p,row.skill,row.effect);
  p.xp[row.skill]=mastery.threshold(99);
  assert.ok(mastery.skillEffect(p,row.skill,row.effect)>before,row.skill);
 }
 const order=catalog.workOrders.find(row=>row.skill==='Construction'&&row.level===75);
 assert.equal(mastery.workOrderCost(p,order,10).wood,(order.cost.wood-Math.floor(order.cost.wood*.08))*10);
 assert.equal(mastery.workOrderCost(p,order,10).stone,order.cost.stone*10);
 assert.equal(mastery.skillBonusUnit(p,'Fishing','catch',()=>.079),1);
 assert.equal(mastery.skillBonusUnit(p,'Fishing','catch',()=>.08),0);
 p.xp.Fishing=mastery.threshold(98);
 assert.equal(mastery.skillBonusUnit(p,'Fishing','catch',()=>0),0);
});
