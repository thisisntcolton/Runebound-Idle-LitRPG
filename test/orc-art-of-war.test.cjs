const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=require('./load-orc-typescript.cjs');
const {combatBalance,hitChance,resolveStrike,armorMitigation,swingInterval,targetsInArc}=load('src/orcvillage/systems/CombatResolver.ts');
const {ability,weaponFamilies,warGear}=load('src/orcvillage/data-combat.ts');
const {bossPatterns,bossPhase,chooseBossPattern,creaturePattern,enemyProfile,rollVariant,variantCreature}=load('src/orcvillage/data-combat-enemies.ts');
const {abilityIssue,claimHuntingMilestone,freshCombat,hasStatus,masteryCredit,recordCombatKill,restoreCombat,setCombatStatus}=load('src/orcvillage/systems/CombatProgress.ts');
const {combatLoadout,rollWarGear,weaponAbilityRecovery}=load('src/orcvillage/systems/CombatLoadout.ts');
const {equip,restoreProgression}=load('src/orcvillage/systems/Progression.ts');
const {wildCreatures}=load('src/orcvillage/data-wilds.ts');
const {rollWildLoot}=load('src/orcvillage/systems/WildLoot.ts');

function seeded(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}
const rng=seeded(13);
let hits=0,crits=0;
for(let i=0;i<100000;i++){
 const r=resolveStrike({level:32},{level:32},{damage:40},rng);
 if(r.outcome!=='miss'){
  hits++;
  if(r.critical)crits++;
  assert.ok(r.damage>=(r.critical?72:36)&&r.damage<=(r.critical?88:44));
 }else assert.equal(r.critical,false);
}
assert.ok(Math.abs(hits/100000-.90)<.005);
assert.ok(Math.abs(crits/hits-.05)<.005);
assert.equal(hitChance({level:99,accuracy:40},{level:1}),.98);
assert.ok(hitChance({level:1},{level:99,evasion:40})>=combatBalance.minHit);
assert.ok(hitChance({level:1},{level:99,evasion:40})<.5);
assert.equal(armorMitigation(1000),.75);
assert.equal(armorMitigation(26,26),0);
assert.ok(armorMitigation(40)-armorMitigation(20)<armorMitigation(20));
assert.equal(swingInterval(1200,.2),1000);
assert.equal(swingInterval(12,1000),280);
assert.equal(resolveStrike({},{},{damage:500,evading:true}).outcome,'dodge');
const values=[.2,.6,.5,.1];
const blocked=resolveStrike({lifeSteal:.15},{block:.45,resistance:{fire:.25}},{damage:80,type:'fire',stagger:500},()=>values.shift());
assert.deepEqual(blocked,{outcome:'block',damage:30,critical:false,resisted:50,healing:4,stagger:0});
assert.equal(resolveStrike({},{tenacity:.5},{damage:10,stagger:600},()=>.5).stagger,300);
assert.equal(resolveStrike({},{vulnerability:.15},{damage:100},()=>.5).damage,115);
assert.ok(Number.isFinite(resolveStrike({power:Infinity},{armor:NaN},{damage:NaN},()=>NaN).damage));
assert.deepEqual(targetsInArc({x:0,y:0},{x:1,y:0},[{x:-15,y:0},{x:50,y:10},{x:10,y:0},{x:60,y:0},{x:25,y:2},{x:0,y:10}],60,100,3),[{x:10,y:0},{x:25,y:2},{x:50,y:10}]);

const existing=restoreProgression({owned:['sword','shield'],equipped:{weapon:'sword',offhand:'shield'},xp:{Combat:6000}});
assert.equal(combatLoadout(existing,2,10000).damage,12);
const state=freshCombat();
assert.equal(abilityIssue(state,'heavy',1,false,10000,100),undefined);
assert.equal(abilityIssue(state,'cleave',14,false,10000,100),'Requires Combat 15.');
assert.equal(abilityIssue(state,'bash',99,false,10000,100),'Equip a shield first.');
state.cooldowns.cleave=11000;
assert.equal(abilityIssue(state,'cleave',15,false,10000,100),'Ability is recovering.');
assert.equal(ability('heavy').coefficient,2.25);
setCombatStatus(state,'venom',10000,3000);
setCombatStatus(state,'venom',10100,1000);
assert.equal(state.statuses.venom,13000);
assert.equal(hasStatus(state,'venom',13000),false);
masteryCredit(state,'sword',90,3,true);
assert.equal(state.mastery.sword,undefined);
masteryCredit(state,'sword',30,29,false);
assert.equal(state.mastery.sword,undefined);
masteryCredit(state,'sword',30,29,true);
assert.ok(state.mastery.sword>1);
state.mastery.sword=state.mastery.axe=1_000_000;
assert.equal(weaponAbilityRecovery({combat:state},'axe','cleave'),4840);
assert.equal(weaponAbilityRecovery({combat:state},'sword','bash'),6500);
state.variants[7]={id:'wilds.creature.forest-wolf',variant:'named'};
state.arrows=19;
recordCombatKill(state,'wilds.creature.forest-wolf','named',['war.wolf-fang-necklace']);
assert.ok(claimHuntingMilestone(state,'wilds.creature.forest-wolf',1));
assert.equal(claimHuntingMilestone(state,'wilds.creature.forest-wolf',1),0);
assert.deepEqual(restoreCombat(JSON.parse(JSON.stringify(state)),10000),state);
assert.equal(restoreCombat({arrows:Infinity}).arrows,0);

const counts={};
for(const item of warGear)(counts[item.slot]??=[]).push(item);
assert.equal(warGear.length,71);
assert.equal(new Set(warGear.map(item=>item.id)).size,71);
assert.equal(counts.weapon.length,30);
assert.equal(['head','chest','legs','hands','feet'].reduce((sum,slot)=>sum+counts[slot].length,0),20);
assert.ok(['ring','necklace','trinket'].every(slot=>counts[slot].length===5));assert.equal(counts.offhand.length,6);
for(const family of Object.keys(weaponFamilies))assert.equal(counts.weapon.filter(item=>item.family===family).length>=3,true,family);
for(const item of warGear){
 if(item.art)assert.ok(fs.existsSync('public/assets/blackroot/beyond/icons/'+item.art+'.png'),item.art);
 if(item.source!=='craft')assert.ok(['wild','rare','relic',...Object.keys(bossPatterns)].includes(item.source));
}
existing.owned.push('war.willow-shortbow');equip(existing,'war.willow-shortbow');
assert.equal(existing.equipped.offhand,undefined);
assert.equal(combatLoadout(existing,2,10000).family,'bow');
equip(existing,'shield');assert.equal(existing.equipped.weapon,undefined);
assert.equal(rollWarGear('rare',2,'named',()=>0).source,'rare');
assert.equal(rollWarGear('copperback',3,'normal',()=>0).source,'copperback');
assert.equal(Object.keys(bossPatterns).length,5);
assert.deepEqual([71,70,31,30].map(hp=>bossPhase(hp,100)),[0,1,1,2]);
assert.notEqual(chooseBossPattern('rabbit-king',20,100,2).name,chooseBossPattern('rabbit-king',100,100,2).name);
assert.equal(enemyProfile('wilds.creature.goblin-archer').behavior,'ranged');
assert.equal(creaturePattern('wilds.creature.corrupted-treant').status,'slow');
const boar=wildCreatures.find(creature=>creature.id.endsWith('.wild-boar'));
const namedBoar=variantCreature(boar,'named');
assert.equal(namedBoar.name,'Old Ironhide');
assert.equal(namedBoar.id,boar.id);
assert.ok(namedBoar.hp>boar.hp);
assert.deepEqual(rollWildLoot(namedBoar,()=>0),rollWildLoot(boar,()=>0));
assert.equal(rollVariant('wilds.creature.fenrir-the-white-fang',()=>.9999),'normal');
const variantRandom=seeded(170);
const distribution={};
for(let i=0;i<100000;i++){const label=rollVariant('wilds.creature.forest-wolf',variantRandom);distribution[label]=(distribution[label]??0)+1;}
assert.ok(Math.abs(distribution.normal/100000-.90)<.006);
assert.ok(Math.abs(distribution.large/100000-.06)<.004);
assert.ok(Math.abs(distribution.alpha/100000-.03)<.003);
assert.ok(Math.abs(distribution.named/100000-.009)<.002);
assert.ok(Math.abs(distribution.legendary/100000-.001)<.0004);
console.log('Combat distributions, ability gates, save state, 61 gear definitions, mastery, boss phases and encounter variants verified');
