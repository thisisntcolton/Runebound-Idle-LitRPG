const test=require('node:test');
const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const catalog=load('src/orcvillage/systems/SkillCatalog.ts');
const mastery=load('src/orcvillage/systems/TribeMastery.ts');
const progression=load('src/orcvillage/systems/Progression.ts');
const frontier=load('src/orcvillage/data-frontier.ts');


test('skill catalog covers twelve skills, all achievement slots, and known material rewards',()=>{
 const materials=new Set(frontier.frontierNodes.flatMap(node=>[node.id,node.rare].filter(Boolean)).map(frontier.frontierItem));
 materials.add('wilds.item.living-heartwood');
 mastery.validateSkillCatalog(id=>materials.has(id));
 assert.equal(catalog.skills.length,12);
 assert.equal(catalog.challenges.length,36);
 assert.equal(catalog.grandmasters.length,12);
 assert.equal(catalog.achievements.length,120);
 assert.equal(catalog.rareDiscoveries.length,7);
 assert.equal(catalog.skillMilestones.length,37);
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
 assert.equal(mastery.rollSkillDiscovery(record,context,()=>0),undefined);
 assert.deepEqual(record.tribe.discoveries,['flint-find']);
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
