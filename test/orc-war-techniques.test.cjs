const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=require('./load-orc-typescript.cjs');
const {ability,abilityIds,catalogueIds,combatTuning,startingAbilities,warGear,weaponFamilies}=load('src/orcvillage/data-combat.ts');
const armory=load('src/orcvillage/data-armory.ts');
const {enemyEffects,playerEffects}=load('src/orcvillage/data-effects.ts');
const {statIds,statRules}=load('src/orcvillage/data-stats.ts');
const {CombatDirector,weaponIssue}=load('src/orcvillage/systems/CombatDirector.ts');
const {abilityUse,combatLoadout,rollWarGear}=load('src/orcvillage/systems/CombatLoadout.ts');
const progressRules=load('src/orcvillage/systems/CombatProgress.ts');
const {freshCombat,restoreCombat,learnTechniques,lockReason,requirements,equipAbility,switchLoadout,loadoutsOpen,searchManuals,hasStatus,masteryLevel}=progressRules;
const {bodyBonus}=load('src/orcvillage/systems/CombatStats.ts');
const {EffectBoard}=load('src/orcvillage/systems/EffectBoard.ts');
const smith=load('src/orcvillage/systems/GearTraits.ts');
const {compareGear,gearFacts}=load('src/orcvillage/systems/GearInspection.ts');
const {aimBlow,feedsBloodroot,markWounds}=load('src/orcvillage/systems/StrikeRules.ts');
const {freshProgression,restoreProgression,threshold,gear}=load('src/orcvillage/systems/Progression.ts');

const everything={skill:()=>99,built:()=>true,victories:()=>999,owns:()=>true};
function hero({weapon,offhand,level=99,mastery={},arrows=99,learned=abilityIds.filter(id=>ability(id).unlock),slots}={}){
 const progress={...freshProgression(),xp:{Combat:threshold(level)},owned:[weapon,offhand].filter(Boolean),equipped:{...(weapon?{weapon}:{}),...(offhand?{offhand}:{})},combat:freshCombat()};
 Object.assign(progress.combat,{mastery,arrows,learned:[...learned]});if(slots)progress.combat.slots=slots;
 return progress;
}
function world({targets=[{x:40,y:0}],stones=5,wood=5,stamina=100,...options}={}){
 const progress=hero(options),w={progress,targets,stamina,stones,wood,time:1e6,blows:[],cues:[],performed:[]};
 w.director=new CombatDirector({progress:()=>progress,kit:()=>combatLoadout(progress,1,w.time),now:()=>w.time,player:()=>({x:0,y:0}),stamina:()=>w.stamina,setStamina:v=>{w.stamina=v;},maxStamina:()=>100,
  effort:()=>1,tire(){},stones:()=>w.stones,takeStone:()=>{w.stones--;},wood:()=>w.wood,takeWood:()=>{w.wood--;},targets:()=>w.targets,preferred(){},pointer(){},reachable:()=>true,blocked:()=>false,objection(){},
  strike:(target,blow)=>w.blows.push({target,blow,at:w.time}),perform:id=>w.performed.push(id),cue:cue=>w.cues.push(cue)});
 w.director.facing={x:1,y:0};
 w.run=ms=>{for(let left=ms;left>0;left-=16){w.time+=16;w.director.tick(16);}};
 w.hit=(extra={})=>w.director.incoming({damage:20,attacker:{level:1},from:{x:30,y:0},...extra},()=>.5);
 return w;
}
const weaponFor=id=>{
 const styles=ability(id).weapons;
 if(!styles)return 'sword';
 return styles.includes('unarmed')&&styles.length===1?undefined:warGear.find(item=>styles.includes(item.family)).id;
};

test('the catalogue holds the 24 requested techniques, six of each kind, all described and drawable',()=>{
 assert.equal(catalogueIds.length,24);
 for(const tactic of ['light','heavy','ranged','defensive'])assert.equal(catalogueIds.filter(id=>ability(id).tactic===tactic).length,6,tactic);
 assert.deepEqual(catalogueIds.map(id=>ability(id).name),['Light Attack','Double Slash','Rend','Piercing Strike','Blood Cleave','Frenzy','Heavy Attack','Crushing Blow','Ground Slam','Execution','Whirlwind','Earthshatter',
  'Throw Rock','Throwing Axe','Shortbow Shot','Crossbow Shot','Piercing Bolt','Explosive Bolt','Block','Shield Bash','Iron Guard','Retaliation','Deflection','Unbreakable']);
 for(const id of catalogueIds){
  const {icon,description,name}=ability(id);assert.ok(name&&description.length>10,id);
  assert.ok(icon==='shield'||fs.existsSync(`public/assets/blackroot/beyond/icons/${icon}.png`),icon);
 }
});

test('every catalogue technique does something real with a fitting weapon',()=>{
 for(const id of catalogueIds){
  const w=world({weapon:weaponFor(id),offhand:ability(id).shield?'shield':undefined,slots:id==='block'?[id,'basic','heavy','throw']:[id,...['basic','heavy','throw'].filter(other=>other!==id).slice(0,2),'block']}),entry=ability(id);
  assert.equal(weaponIssue(id,combatLoadout(w.progress,1,w.time)),undefined,id);
  if(entry.kind==='guard'){w.director.press(0);w.run(400);const {outcome,result}=w.hit();assert.equal(outcome,'block',id);assert.ok(result.damage<20,id);continue;}
  if(entry.answers){assert.equal(w.director.use(id),false,'nothing to answer yet');w.director.press(3);w.run(400);w.hit();w.director.release(3);w.run(40);}
  assert.ok(w.director.use(id),id);w.run(3500);
  if(entry.kind==='self')assert.deepEqual(w.performed,[id]);
  else{
   assert.equal(w.blows.length,entry.timing.strikes??1,id);
   assert.ok(w.blows.every(({blow})=>blow.id===id&&blow.coefficient>0),id);
  }
 }
});

test('locks: nothing is free, every requirement can be met, and no technique waits for a boss that does not exist',()=>{
 const none={level:1,mastery:{},taught:[],learned:[],feats:{}};
 assert.deepEqual(catalogueIds.filter(id=>!lockReason(id,none)),[...startingAbilities]);
 for(const id of catalogueIds)assert.ok(!(ability(id).unlock??[]).some(need=>'depths' in need),id);
 const state=freshCombat();
 for(const family of Object.keys(weaponFamilies))state.mastery[family]=1_000_000;
 state.taught=[...armory.training,...armory.manuals].map(row=>row.id);state.feats={blocks:999,perfectBlocks:999};
 const learned=learnTechniques(state,{level:99,...everything});
 assert.equal(catalogueIds.filter(id=>lockReason(id,{level:99,...state})).length,0);
 assert.equal(learned.length,abilityIds.filter(id=>ability(id).unlock).length);assert.deepEqual(learnTechniques(state,{level:99,...everything}),[]);
 for(const row of requirements('deflection',{...none,level:30,feats:{perfectBlocks:12}}))if(row.needed===40)assert.equal(row.done,12);
 assert.equal(equipAbility(freshCombat(),0,'earthshatter',none),false);
});

test('the wrong weapon is refused with a reason and costs nothing',()=>{
 const w=world({weapon:'war.reed-pike',slots:['whirlwind','slam','crossbowShot','block']});
 for(const id of ['whirlwind','slam','crossbowShot'])assert.equal(w.director.use(id),false);
 assert.equal(w.stamina,100);assert.ok(w.cues.filter(cue=>cue.type==='issue').every(cue=>/^Needs/.test(cue.text)));
 assert.match(w.cues.at(-1).text,/crossbow/);assert.deepEqual(w.progress.combat.cooldowns,{});
});

test('loadouts open at 1, 20 and 45 and change nothing but the slots',()=>{
 assert.deepEqual([1,19,20,44,45].map(loadoutsOpen),[1,1,2,2,3]);
 const state=freshCombat();Object.assign(state,{cooldowns:{heavy:123},breath:9,arrows:4,wear:{sword:.5}});
 assert.equal(switchLoadout(state,1,19),false);assert.ok(switchLoadout(state,1,20));
 equipAbility(state,0,'bash',{level:20});assert.ok(switchLoadout(state,0,20));assert.deepEqual(state.slots,[...startingAbilities]);
 assert.ok(switchLoadout(state,1,20));assert.equal(state.slots[0],'bash');
 assert.deepEqual([state.cooldowns,state.breath,state.arrows,state.wear],[{heavy:123},9,4,{sword:.5}]);
 assert.equal(switchLoadout(state,2,20),false);assert.equal(switchLoadout(state,NaN,99),false);
 const back=restoreCombat(JSON.parse(JSON.stringify(state)));assert.deepEqual([back.sets,back.set,back.slots],[state.sets,1,state.slots]);
});

test('ammunition: axes take wood, bolts take arrows, and nothing is spent on a refused shot',()=>{
 const axe=world({weapon:'sword',slots:['throwingAxe','heavy','throw','block'],wood:1});
 assert.ok(axe.director.use('throwingAxe'));axe.run(1500);assert.equal(axe.wood,0);assert.equal(axe.blows[0].blow.source,'axe');
 axe.time+=10000;assert.equal(axe.director.use('throwingAxe'),false);assert.equal(axe.wood,0);
 const bolt=world({weapon:'war.siege-arbalest',arrows:4,targets:[{x:80,y:0},{x:95,y:20},{x:300,y:0}]});
 assert.ok(bolt.director.use('explosiveBolt'));bolt.run(2500);assert.equal(bolt.progress.combat.arrows,1);
 assert.equal(bolt.blows.length,2,'the burst reaches the neighbour once, and nobody far away');assert.ok(bolt.blows[1].blow.coefficient<bolt.blows[0].blow.coefficient);
 bolt.time+=60000;assert.equal(bolt.director.use('explosiveBolt'),false);assert.equal(bolt.progress.combat.arrows,1);
});

test('defence: Iron Guard stops more, Deflection returns arrows, Unbreakable cannot be broken',()=>{
 const taken=id=>{const w=world({weapon:'sword',slots:[id,'basic','heavy','throw']});w.director.press(0);w.run(600);const before=w.stamina,{result}=w.hit({damage:40});return {damage:result.damage,stamina:before-w.stamina,pace:w.director.pace};};
 const plain=taken('block'),iron=taken('ironGuard');
 assert.ok(iron.damage<plain.damage&&iron.stamina<plain.stamina&&iron.pace<plain.pace);
 const w=world({weapon:'sword',slots:['deflection','basic','heavy','throw']});w.director.press(0);w.run(200);
 assert.equal(w.hit({missile:true}).outcome,'perfect');assert.ok(hasStatus(w.progress.combat,'focus',w.time));assert.equal(w.director.shots.length,1);
 w.run(600);assert.equal(w.blows.length,1);assert.equal(w.blows[0].blow.source,'returned');assert.equal(w.progress.combat.feats.perfectBlocks,1);
 const firm=world({weapon:'sword',stamina:4});firm.progress.combat.statuses.unbreakable=firm.time+5000;firm.director.press(3);firm.run(400);
 assert.equal(firm.hit({damage:300}).outcome,'block');assert.ok(firm.stamina>=0);
});

test('lasting effects stack to their limit, refresh, expire and cannot feed themselves',()=>{
 const board=new EffectBoard();
 for(let i=0;i<9;i++)board.apply('bleed',0,{power:10});
 assert.equal(board.stacks('bleed',1),enemyEffects.bleed.maxStacks);
 let total=0;for(let now=0;now<=60000;now+=16)total+=board.due(now);
 assert.ok(Math.abs(total-10*.12*3*6)<=1,'six seconds of three wounds: '+total);assert.equal(board.active('bleed',6001),false);
 board.apply('sunder',0);assert.ok(board.exposed(1)>0);assert.equal(board.exposed(9000),0);
 const kit=combatLoadout(hero({weapon:'war.ridge-axe'}),1,0),blow={id:'heavy',kit,coefficient:1,stagger:10,source:'melee'};
 const bones={creature:'wilds.creature.restless-skeleton',stats:{},health:1,effects:new EffectBoard(),now:0};
 assert.deepEqual(markWounds(blow,{outcome:'hit',damage:5},bones),[],'bones do not bleed');
 const wolf={...bones,creature:'wilds.creature.forest-wolf',effects:new EffectBoard()};
 assert.deepEqual(markWounds(blow,{outcome:'miss',damage:0},wolf),[]);assert.deepEqual(markWounds(blow,{outcome:'hit',damage:5},wolf),['Bleeding']);
 for(const effect of Object.values(playerEffects))assert.ok(effect.name&&effect.text);
});

test('statistics are the sum of their named sources and never pass their limits',()=>{
 const progress=hero({weapon:'war.hollow-oath',offhand:'war.bramble-shield',mastery:{sword:1_000_000}}),state=progress.combat;
 for(const item of ['war.hollow-oath','war.bramble-shield'])state.traits[item]=smith.possibleAffixes(state,item,'Epic').slice(0,3).map(({id,max})=>({id,value:max}));
 const kit=combatLoadout(progress,1,0);
 for(const id of statIds){
  const sum=kit.sources.reduce((total,row)=>row.stat===id?total+row.value:total,0);
  assert.ok(Math.abs(kit.stats[id]-Math.min(sum,statRules[id].cap))<1e-9,id);
 }
 // Every modifier at its best on every slot at once.
 for(const item of gear)state.traits[item.id]=smith.possibleAffixes(state,item.id,'Epic').map(({id,max})=>({id,value:max}));
 progress.equipped={};for(const item of gear)progress.equipped[item.slot]=item.id;
 const wild=combatLoadout(progress,1,0);
 for(const id of statIds)assert.ok(wild.stats[id]<=statRules[id].cap,id);
 for(const id of abilityIds){const use=abilityUse(progress,wild,id);assert.ok(use.stamina>=0&&(ability(id).stamina===0||use.stamina>0),id+' always costs stamina');}
 assert.ok(bodyBonus(progress).health<=60&&bodyBonus(progress).stamina<=40);
});

test('modifier rolls stay in range, never repeat on an item and are not drawn again by loading',()=>{
 const purse=()=>({stock:{wood:9999,stone:9999,iron:9999,food:9999},gold:9999});
 for(let run=0;run<300;run++)for(const item of ['sword','war.willow-shortbow','shield','chest']){
  const state=freshCombat();state.scrap=999;const money=purse();
  while(smith.temper(state,item,99,money));
  const list=smith.traitsOf(state,item);assert.equal(new Set(list.map(row=>row.id)).size,list.length);
  assert.equal(smith.gearRarity(state,item),'Epic',item);
  for(const trait of list){const {min,max}=smith.affixOf(trait);assert.ok(trait.value>=min-1e-9&&trait.value<=max+1e-9);}
  assert.deepEqual(restoreCombat(JSON.parse(JSON.stringify(state))).traits,state.traits);
 }
 const state=freshCombat(),poor={stock:{wood:0,stone:0,iron:0,food:0},gold:0};
 assert.equal(smith.temper(state,'sword',99,poor),undefined);assert.deepEqual(state.traits,{});
 state.scrap=50;const money=purse();assert.equal(smith.temper(state,'sword',5,money),undefined,'needs Smithing');assert.equal(money.gold,9999);
 smith.temper(state,'sword',99,money);const [old]=smith.traitsOf(state,'sword');smith.rework(state,'sword',0,99,money);assert.notEqual(smith.traitsOf(state,'sword')[0].id,old.id);
});

test('relics need proof, are paid for once and are never found by chance',()=>{
 for(const recipe of armory.relicRecipes){
  const state=freshCombat(),owned=[],money={stock:{wood:999,stone:999,iron:999,food:999},gold:999};state.scrap=99;
  assert.equal(smith.forgeRelic(recipe.item,state,owned,99,money),false,'no proof yet');
  for(const {creature,count} of recipe.proof)state.bestiary[creature]={kills:count,won:count,bestVariant:'normal',loot:[],claimed:[]};
  assert.ok(smith.forgeRelic(recipe.item,state,owned,99,money));assert.equal(money.gold,999-recipe.gold);assert.equal(state.scrap,99-recipe.scrap);
  assert.equal(smith.forgeRelic(recipe.item,state,owned,99,money),false);assert.deepEqual(owned,[recipe.item]);assert.equal(money.gold,999-recipe.gold);
 }
 const relics=new Set(armory.relicRecipes.map(row=>row.item));
 for(const source of ['wild','rare','bristleback','broodmother','copperback','forgotten-sentinel','rabbit-king'])for(let i=0;i<400;i++){const found=rollWarGear(source,11,'legendary');assert.ok(!found||!relics.has(found.id));}
});

test('unique effects work and are bounded',()=>{
 const blow=(weapon,id,source='melee')=>({id,kit:combatLoadout(hero({weapon}),1,0),coefficient:1,stagger:100,source}),victim=(extra={})=>({creature:'wilds.creature.forest-wolf',stats:{armor:20},health:1,effects:new EffectBoard(),now:0,...extra});
 assert.ok(aimBlow(blow('war.hunters-fang','basic'),victim({health:.4})).coefficient>aimBlow(blow('war.hunters-fang','basic'),victim()).coefficient);
 const crush=armor=>aimBlow(blow('war.stonebreaker','heavy'),victim({stats:{armor}})).stagger;assert.ok(crush(20)>crush(2)*1.3);
 assert.ok(aimBlow(blow('war.windpiercer','basic','arrow'),victim()).attacker.penetration>=14);
 const cleaver=blow('war.bloodroot-cleaver','heavy'),bleeding=victim();assert.equal(feedsBloodroot(cleaver,bleeding),false);bleeding.effects.apply('bleed',0);assert.ok(feedsBloodroot(cleaver,bleeding));
 const w=world({weapon:'war.bloodroot-cleaver',stamina:50});w.run(16);assert.ok(w.director.feedBloodroot());assert.equal(w.director.feedBloodroot(),false);assert.equal(w.stamina,56);
 const through=world({weapon:'war.windpiercer',targets:[{x:50,y:0},{x:80,y:0},{x:110,y:0}]});through.director.use('basic');through.run(2500);assert.equal(through.blows.length,2);
 const wall=world({weapon:'sword',offhand:'war.ironwall-bulwark'});wall.director.press(3);wall.run(32);assert.equal(wall.hit().outcome,'perfect');assert.ok(hasStatus(wall.progress.combat,'bulwark',wall.time));
});

test('manuals turn up once, at the latest on their certain try',()=>{
 const state=freshCombat();let tries=0;
 while(!searchManuals(state,'wilds.creature.bandit-scout',()=>.999).length)tries++;
 assert.equal(tries+1,armory.manuals[0].certain);assert.deepEqual(searchManuals(state,'wilds.creature.bandit-scout',()=>0),[]);
 assert.deepEqual(searchManuals(freshCombat(),'wilds.creature.giant-rat',()=>0),[]);
});

test('mastery stays slow and small game cannot be farmed',()=>{
 const state=freshCombat();for(let i=0;i<500;i++)progressRules.masteryCredit(state,'sword',60,1,true);
 assert.deepEqual(state.mastery,{});progressRules.masteryCredit(state,'sword',60,17,true);assert.ok(state.mastery.sword>0&&state.mastery.sword<100);
 progressRules.masteryCredit(state,'axe',10,17,false);assert.equal(state.mastery.axe,undefined);
 assert.ok(masteryLevel(500*(32+17*8))<30);
});

test('older saves keep everything, gain the new fields once and survive damage',()=>{
 const old={mastery:{warhammer:40000,sword:900},slots:['cleave','heavy','throw','block'],loadout:['cleave','execute','cry'],wear:{sword:.4},breath:3,cooldowns:{},statuses:{},variants:{},bestiary:{},arrows:12};
 const save=restoreProgression({xp:{Combat:90000},owned:['club','sword','war.quarry-maul'],equipped:{weapon:'club'},discoveries:[],recruits:[],era:1,nextVisitor:1,combat:old});
 const {combat}=save;assert.deepEqual([combat.mastery.warhammer,combat.mastery.mace,combat.mastery.sword],[40000,40000,900]);
 assert.deepEqual(combat.slots,old.slots);assert.deepEqual(combat.sets,[old.slots]);assert.equal(combat.arrows,12);assert.deepEqual(save.owned,['club','sword','war.quarry-maul']);
 const twice=JSON.parse(JSON.stringify(save));twice.combat.mastery.warhammer=90000;assert.equal(restoreProgression(twice).combat.mastery.mace,40000,'copied once only');
 const broken=restoreCombat({art:1,traits:{sword:[{id:'keen',value:99},{id:'keen',value:.02},{id:'nonsense',value:1}],'BAD ID':[{id:'keen',value:.02}],shield:'x'},sets:'no',set:9,learned:['earthshatter','fake'],taught:['rend','x'],scrap:-4,feats:{blocks:'many'},searches:{'blood-cleave':3}});
 assert.deepEqual(broken.traits,{sword:[{id:'keen',value:.04}]});assert.deepEqual([broken.learned,broken.taught,broken.scrap,broken.feats,broken.searches],[['earthshatter'],['rend'],0,{},{'blood-cleave':3}]);
});

test('item cards name gains and losses instead of a verdict',()=>{
 const progress=hero({weapon:'war.ironhide-smiter',level:40});progress.owned.push('war.flint-dirk');const sheet=p=>combatLoadout(p,1,0),before=JSON.stringify(progress);
 const changes=compareGear(progress,'war.flint-dirk',sheet);
 assert.ok(changes.some(row=>row.better)&&changes.some(row=>!row.better));assert.equal(JSON.stringify(progress),before,'looking changes nothing');
 assert.deepEqual(compareGear(progress,'war.ironhide-smiter',sheet),[]);
 for(const item of gear){const facts=gearFacts(progress,item.id,sheet);assert.ok(facts.name&&facts.lines.length&&facts.tags.length,item.id);}
 progress.combat.slots=['whirlwind','heavy','throw','block'];assert.deepEqual(gearFacts(progress,'war.flint-dirk',sheet).clashes,['Whirlwind']);
});

test('no weapon family is left behind',()=>{
 const {families,stages}=require('./orc-art-of-war-balance.cjs');
 for(const stage of Object.keys(stages)){const rows=families(stage),mean=rows.reduce((sum,row)=>sum+row.sustained,0)/rows.length;
  for(const row of rows)assert.ok(row.sustained>mean*.6&&row.sustained<mean*1.7,`${stage} ${row.family}: ${row.sustained/mean}`);}
 assert.ok(combatTuning.swingShare>0);
});
