const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const {combatLoadout}=load('src/orcvillage/systems/CombatLoadout.ts');
const {criticalChance,hitChance,resolveStrike}=load('src/orcvillage/systems/CombatResolver.ts');
const {freshProgression,threshold}=load('src/orcvillage/systems/Progression.ts');
const {enemyProfile}=load('src/orcvillage/data-combat-enemies.ts');
const {earlyLegacyCombat}=load('src/orcvillage/data-combat.ts');
const {frontierCreatures}=load('src/orcvillage/data-frontier-creatures.ts');
const {wildCreatures}=load('src/orcvillage/data-wilds.ts');

function progression(weapon,experience=0,equipment={}){
 return {...freshProgression(),xp:{Combat:experience},equipped:{...equipment,...(weapon?{weapon}:{})}};
}

const axe=combatLoadout(progression(),1,0);
const club=combatLoadout(progression('club'),1,0);
const dirk=combatLoadout(progression('war.flint-dirk'),1,0);
const lateAxe=combatLoadout(progression(),70,0);
const veteran=combatLoadout(progression('club',threshold(20),{chest:'chest',offhand:'shield'}),1,0);
assert.deepEqual([axe.damage,axe.interval,lateAxe.damage,club.damage,club.interval],[4,1450,6,5,1150]);
assert.ok(axe.damage<club.damage&&club.damage<dirk.damage);
assert.equal(criticalChance(axe.stats),.05);
assert.ok(criticalChance(dirk.stats)>criticalChance(club.stats));
assert.ok(hitChance(veteran.stats,{level:9})>hitChance(club.stats,{level:9}));
const incoming=(kit)=>resolveStrike({level:1},kit.stats,{damage:8},()=>.1).damage;
assert.ok(incoming(veteran)<incoming(club));
assert.ok(resolveStrike(club.stats,{level:1},{damage:5,coefficient:1.75},()=>.5).damage>club.damage);

const readCreature=(entries,id)=>entries.find(creature=>creature.id==='wilds.creature.'+id);
const frontier=id=>readCreature(frontierCreatures,id);
const wild=id=>readCreature(wildCreatures,id);
const targets=[
 ['Rabbit',{hp:earlyLegacyCombat.rabbit.health,defense:earlyLegacyCombat.rabbit.armor,tier:1},10,0,2,4],
 ['Rat',frontier('giant-rat'),20,0,4,7],
 ['Slime',frontier('forest-slime'),19,0,6,10],
 ['Wolf',frontier('forest-wolf'),42,1,10,18],
 ['Wild Boar',frontier('wild-boar'),38,0,12,20],
 ['Goblin Scout',wild('goblin-scout'),55,2,15,25],
 ['Bandit Cutthroat',wild('bandit-cutthroat'),110,4,20,35],
];

function measure(kit,enemy,hp=enemy.hp,armor=enemy.defense){
 const profile=enemy.id?enemyProfile(enemy.id):undefined;
 const defender={...profile?.stats,armor,level:Math.max(1,enemy.tier*8-7)};
 let seed=1927;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const times=[];
 for(let trial=0;trial<2500;trial++){
  let remaining=hp,elapsed=0;
  while(remaining>0){
   remaining-=resolveStrike(kit.stats,defender,{damage:kit.damage,type:kit.type},random).damage;
   if(remaining>0)elapsed+=kit.interval;
  }
  times.push(elapsed/1000);
 }
 times.sort((a,b)=>a-b);
 return times[Math.floor(times.length/2)];
}

function banditSurvival(kit,{hp,damage,cadence,defense}){
 let seed=1927,wins=0;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const enemy={level:9};
 for(let trial=0;trial<2500;trial++){
  let playerHealth=100,enemyHealth=hp,playerAt=0,enemyAt=370;
  while(playerHealth>0&&enemyHealth>0){
   if(playerAt<=enemyAt){
    enemyHealth-=resolveStrike(kit.stats,{...enemy,armor:defense},{damage:kit.damage,type:kit.type},random).damage;
    playerAt+=kit.interval;
   }else{
    playerHealth-=resolveStrike(enemy,kit.stats,{damage},random).damage;
    enemyAt+=cadence;
   }
  }
  if(playerHealth>0)wins++;
 }
 return wins/2500;
}

const result={};
for(const [name,enemy,oldHp,oldArmor,min,max] of targets){
 const beforeAxe={...axe,damage:5,interval:1000};
 const beforeClub={...club,interval:1000};
 const durations=[measure(beforeAxe,enemy,oldHp,oldArmor),measure(beforeClub,enemy,oldHp,oldArmor),
  measure(axe,enemy),measure(club,enemy),measure(dirk,enemy)];
 assert.ok(durations[3]>=min&&durations[3]<=max,`${name}: ${durations[3]}s with the Crude Club`);
 assert.ok(durations[4]<durations[3]);
 result[name]=durations.map(value=>value.toFixed(1)).join(' / ');
}
assert.equal(resolveStrike(combatLoadout(progression('war.sentinels-greatblade'),1,0).stats,{level:1},{damage:40},()=>.5).damage,40);
console.log('Median seconds from first swing to victory, old axe / old club / new axe / new club / Flint Dirk');
console.table(result);
const bandit=wild('bandit-cutthroat');
const oldBandit={hp:110,defense:4,damage:13,cadence:1700};
const newBandit={...bandit,cadence:bandit.attackMs};
const armoredClub=combatLoadout(progression('club',0,{chest:'chest',offhand:'shield'}),1,0);
const oldAxeSurvival=banditSurvival({...axe,damage:5,interval:1000},oldBandit);
const axeSurvival=banditSurvival(axe,newBandit);
const clubSurvival=banditSurvival(club,newBandit);
const armorSurvival=banditSurvival(armoredClub,newBandit);
assert.ok(oldAxeSurvival<axeSurvival&&axeSurvival<clubSurvival&&clubSurvival<=armorSurvival);
console.log('Bandit wins out of 2500 standing fights, old axe / new axe / new club / club with armor and shield:',
 [oldAxeSurvival,axeSurvival,clubSurvival,armorSurvival].map(rate=>(rate*100).toFixed(1)+'%').join(' / '));
