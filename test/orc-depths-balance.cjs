// Prints how long fights last and what they cost, using the real combat rules without a browser.
//   node test/orc-depths-balance.cjs
const load=require('./load-orc-typescript.cjs');
const {warGearById,earlyLegacyCombat}=load('src/orcvillage/data-combat.ts');
const {CombatDirector}=load('src/orcvillage/systems/CombatDirector.ts');
const {combatLoadout}=load('src/orcvillage/systems/CombatLoadout.ts');
const {freshCombat}=load('src/orcvillage/systems/CombatProgress.ts');
const {resolveStrike}=load('src/orcvillage/systems/CombatResolver.ts');
const {creaturePattern,enemyProfile,chooseBossPattern}=load('src/orcvillage/data-combat-enemies.ts');
const {enemyTemper,staggerEnemy,enemyRules}=load('src/orcvillage/systems/EnemyTactics.ts');
const {freshProgression,level}=load('src/orcvillage/systems/Progression.ts');
let seed=1;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};Math.random=random;
const xpFor=wanted=>{let xp=0;while(level(xp)<wanted)xp+=25;return xp;};
const foes=[
 ['Goblin Scout','goblin-scout',{hp:earlyLegacyCombat.goblin.health,damage:6,armor:7,attackMs:1900,rank:1}],
 ['Bandit','bandit-cutthroat',{hp:earlyLegacyCombat.bandit.health,damage:6,armor:6,attackMs:1950,rank:1}],
 ['Rabbit King','rabbit-king',{hp:460,damage:48,armor:0,attackMs:1500,rank:22,boss:true}],
];
const {frontierCreatures,frontierBosses}=load('src/orcvillage/data-frontier-creatures.ts');
for(const id of ['forest-slime','wild-boar','forest-wolf','restless-skeleton']){const c=frontierCreatures.find(c=>c.id.endsWith('.'+id));if(c)foes.push([c.name,id,{hp:c.hp,damage:c.damage,armor:c.defense,attackMs:c.attackMs,rank:Math.max(1,c.tier*8-7)}]);}
for(const c of frontierBosses)foes.push([c.name,c.id.split('.').pop(),{hp:c.hp,damage:c.damage,armor:c.defense,attackMs:c.attackMs,rank:Math.max(1,c.tier*8-7),boss:true}]);
const kits={starter:{level:1,weapon:undefined},club:{level:3,weapon:'club',offhand:'shield'},sword:{level:12,weapon:'sword',offhand:'shield'},greatsword:{level:25,weapon:'war.forge-greatsword'}};
for(const kit of Object.values(kits))kit.xp=xpFor(kit.level);
const staggers=(pattern,foe)=>(pattern?.power??0)>=(foe.boss?1:1.15);
/** Styles: old = instant hit every interval; trade = light attacks only; skilled = guards most blows and answers with a heavy. */
function fight(kit,id,foe,style){
 const progress={...freshProgression(),xp:{Combat:kit.xp},equipped:{...(kit.weapon?{weapon:kit.weapon}:{}),...(kit.offhand?{offhand:kit.offhand}:{})},combat:freshCombat()};
 let now=1e6,stamina=100,health=100,hp=foe.hp,hitAt=0,attackAt=600,turn=0,pattern,open=0,clock=0,low=100;
 const enemy={x:36,y:0},profile=enemyProfile('wilds.creature.'+id),stats={...profile.stats,level:foe.rank,armor:(profile.stats?.armor??0)+foe.armor},temper=enemyTemper('wilds.creature.'+id,'normal',!!foe.boss);
 const director=new CombatDirector({progress:()=>progress,kit:()=>combatLoadout(progress,2,now),now:()=>now,player:()=>({x:0,y:0}),stamina:()=>stamina,setStamina:v=>{stamina=v;low=Math.min(low,v);},maxStamina:()=>100,
  effort:()=>1,tire(){},stones:()=>0,takeStone(){},targets:()=>hp>0?[enemy]:[],preferred:()=>enemy,pointer(){},reachable:()=>true,blocked:()=>false,objection(){},perform(){},cue(){},
  strike:(_,blow)=>{const r=resolveStrike(blow.kit.stats,{...stats,vulnerability:blow.breaksGuard&&clock<open?enemyRules.openVulnerability:0},{damage:blow.kit.damage,coefficient:blow.coefficient,stagger:blow.stagger,type:blow.kit.type});
   hp-=r.damage;if(r.stagger){const s=staggerEnemy(temper,r.stagger);if(s.interrupts&&hitAt)hitAt=0;if(!hitAt)attackAt=Math.max(attackAt,clock+s.time);}}});
 director.facing={x:1,y:0};let swing=0,blocking=false;
 const guards=()=>random()<.8;let plan=true;
 while(hp>0&&health>0&&clock<180000){
  clock+=16;now+=16;
  if(!hitAt&&clock>=attackAt){pattern=foe.boss?chooseBossPattern(id,hp,foe.hp,turn++)??creaturePattern(id,turn):creaturePattern(id,turn++);hitAt=clock+(pattern?.windup??300);attackAt=Math.max(clock+foe.attackMs,hitAt+(pattern?.recovery??0));plan=guards();}
  if(style==='old'){
   if(clock>=swing){const k=combatLoadout(progress,2,now);if(stamina>=k.stamina){stamina-=k.stamina;low=Math.min(low,stamina);hp-=resolveStrike(k.stats,stats,{damage:k.damage,type:k.type}).damage;}swing=clock+k.interval;}
  }else{
   director.tick(16);
   if(style==='skilled'&&plan&&hitAt&&hitAt-clock<330){if(!blocking){director.press(3);blocking=true;}}
   else{if(blocking){director.release(3);blocking=false;}
    if(director.fighter.idle){if(style==='skilled'&&(clock<open-250||!hitAt&&attackAt-clock>700))director.use('heavy');else director.use('basic');}}
  }
  if(hitAt&&clock>=hitAt){hitAt=0;open=Math.max(clock+450,Math.min(attackAt,clock+1100));
   const damage=foe.damage*(pattern?.power??1);
   if(style==='old')health-=resolveStrike({level:foe.rank,accuracy:profile.stats?.accuracy},combatLoadout(progress,2,now).stats,{damage}).damage;
   else health-=director.incoming({damage,attacker:{level:foe.rank,accuracy:profile.stats?.accuracy},type:pattern?.type,from:enemy,heavy:staggers(pattern,foe),stagger:staggers(pattern,foe)?220:0},random).result.damage;}
 }
 return {win:hp<=0,time:clock/1000,health,stamina,low};
}
const rows=[];
for(const [name,kitNames] of [['Goblin Scout',['starter','club']],['Forest Slime',['starter','club']],['Bandit',['club','sword']],['Wild Boar',['club','sword']],['Forest Wolf',['club','sword']],['Restless Skeleton',['sword','greatsword']],['Rabbit King',['greatsword']],...frontierBosses.map(b=>[b.name,['sword','greatsword']])]){
 const foe=foes.find(f=>f[0]===name);if(!foe)continue;
 for(const kitName of kitNames){const row={foe:name,kit:kitName};
  for(const style of ['old','trade','skilled']){const runs=Array.from({length:60},()=>fight(kits[kitName],foe[1],foe[2],style)),avg=k=>runs.reduce((s,r)=>s+r[k],0)/runs.length;
   row[style]=`${Math.round(runs.filter(r=>r.win).length/.6)}% ${avg('time').toFixed(0)}s hp${Math.max(0,avg('health')).toFixed(0)} sta${avg('stamina').toFixed(0)}/${avg('low').toFixed(0)}`;}
  rows.push(row);}
}
console.log('win rate, seconds, health left, stamina left/lowest. Standing fights without movement, food or dodging.');console.table(rows);
