// Compares weapon families and techniques at five stages of the game with the real combat rules, without a browser.
//   node test/orc-art-of-war-balance.cjs [stage | techniques | defence | modifiers]
// Standing fights against one target: no movement, food, or enemy guards. Range and safety are therefore not priced in.
const load=require('./load-orc-typescript.cjs');
const {ability,abilityIds,warGear,weaponFamilies}=load('src/orcvillage/data-combat.ts');
const {CombatDirector,weaponIssue}=load('src/orcvillage/systems/CombatDirector.ts');
const {combatLoadout}=load('src/orcvillage/systems/CombatLoadout.ts');
const {freshCombat}=load('src/orcvillage/systems/CombatProgress.ts');
const {resolveStrike}=load('src/orcvillage/systems/CombatResolver.ts');
const {EffectBoard}=load('src/orcvillage/systems/EffectBoard.ts');
const {aimBlow,feedsBloodroot,markWounds}=load('src/orcvillage/systems/StrikeRules.ts');
const {maxDurability}=load('src/orcvillage/systems/Durability.ts');
const {freshProgression,threshold}=load('src/orcvillage/systems/Progression.ts');
let seed=7;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
/** Armor is that of ordinary enemies met then; skeletons, at 22, have their own column. Mastery is what a player of that Combat level typically has. */
const stages={
 new:{level:1,mastery:1,gear:0,hp:55,armor:2},early:{level:10,mastery:6,gear:12,hp:110,armor:2},intermediate:{level:25,mastery:14,gear:24,hp:260,armor:4},
 advanced:{level:50,mastery:35,gear:45,hp:520,armor:6},max:{level:99,mastery:99,gear:99,hp:900,armor:6},
};
const masteryXp=level=>Math.ceil(((level-1)/98)**2*1e6);
const best=(family,cap)=>warGear.filter(item=>item.family===family&&item.level<=Math.max(cap,...(cap?[]:[0]))).sort((a,b)=>b.level-a.level)[0]
 ??warGear.filter(item=>item.family===family).sort((a,b)=>a.level-b.level)[0];
const sharpen={brutal:.08,keen:.04,biting:7,farflung:.10,swift:.07};
function hero(family,stage,{item,traits=stage.level===99}={}){
 const gear=item??best(family,stage.gear),progress={...freshProgression(),xp:{Combat:threshold(stage.level)},equipped:{weapon:gear.id},combat:freshCombat()},state=progress.combat;
 state.mastery[family]=masteryXp(stage.mastery);state.arrows=9999;state.learned=abilityIds.filter(id=>ability(id).unlock&&ability(id).level<=stage.level);
 if(traits)state.traits[gear.id]=(['bow','crossbow'].includes(family)?['brutal','keen','farflung']:['brutal','keen','swift']).map(id=>({id,value:sharpen[id]}));
 return {progress,gear};
}
const allowed=(id,stage)=>ability(id).level<=stage.level;
/** Fights a dummy with the given techniques, strongest first, light attacks between them. */
function trial(family,stage,techniques,{seconds=60,hp=Infinity,item,traits,armor=stage.armor,crowd=1}={}){
 const {progress,gear}=hero(family,stage,{item,traits}),state=progress.combat,effects=new EffectBoard(),foes=Array.from({length:crowd},(_,index)=>({x:36+index*7,y:index?(index%2?14:-14):0,effects:index?new EffectBoard():effects})),foe=foes[0];
 let now=1e6,stamina=100,done=0,burst=0,spent=0,stagger=0;
 // Statistics change only with statuses, so reading them ten times a second is enough.
 let kept,keptAt=-Infinity;const kit=()=>{if(now-keptAt>=96){kept=combatLoadout(progress,2,now);keptAt=now;}return kept;};
 const stats={level:stage.level,armor};
 const hit=damage=>{done+=damage;if(now-1e6<=6000)burst+=damage;};
 const director=new CombatDirector({progress:()=>progress,kit,now:()=>now,player:()=>({x:0,y:0}),stamina:()=>stamina,setStamina:value=>{if(value<stamina)spent+=stamina-value;stamina=value;},maxStamina:()=>100,
  effort:()=>1,tire(){},stones:()=>0,takeStone(){},wood:()=>0,targets:()=>done<hp?foes:[],preferred:()=>foe,pointer(){},reachable:()=>true,blocked:()=>false,
  objection:id=>id==='execute'?'Healthy':undefined,perform(){},cue(){},
  strike:(target,blow)=>{
   const victim={creature:'wilds.creature.orc',stats,health:hp===Infinity?1:1-done/hp,effects:target.effects,now},aimed=aimBlow(blow,victim);
   const result=resolveStrike(aimed.attacker,aimed.defender,{damage:blow.kit.damage,coefficient:aimed.coefficient,stagger:aimed.stagger,type:blow.kit.type},random);
   hit(result.damage);stagger+=result.stagger;if(result.damage&&feedsBloodroot(blow,victim))director.feedBloodroot();markWounds(blow,result,victim);
  }});
 director.facing={x:1,y:0};state.slots=['basic','heavy','throw','block'];
 const start=now;let resting=false;
 while(now-start<seconds*1000&&done<hp){
  now+=16;director.tick(16);for(const one of foes)hit(one.effects.due(now));
  if(!director.fighter.idle)continue;
  // Out of breath: step back until most of it has returned, as a player does.
  if(stamina<14)resting=true;else if(stamina>60||state.breath<1)resting=false;
  if(resting)continue;
  const ready=techniques.find(id=>(state.cooldowns[id]??0)<=now&&director.describe(id).issue===undefined);
  director.use(ready??'basic');
 }
 const time=(now-start)/1000,wear=state.wear[gear.id]??0;
 return {dps:done/time,burst:burst/6,perStamina:done/Math.max(1,spent),time,stagger:stagger/time,uses:wear?Math.round(time/wear):0,points:maxDurability(gear.id,state)};
}
const average=(run,count=12)=>{const rows=Array.from({length:count},run),out={};for(const key of Object.keys(rows[0]))out[key]=rows.reduce((sum,row)=>sum+row[key],0)/count;return out;};
const damaging=id=>ability(id).kind==='strike'&&!ability(id).shield&&!ability(id).answers&&id!=='basic'&&id!=='heavy'&&id!=='execute'&&ability(id).tactic!=='battlecraft';
/** The three techniques worth most per second of action for this weapon at this stage. */
function rotation(family,stage){
 const kit=combatLoadout(hero(family,stage).progress,2,0),usable=abilityIds.filter(id=>damaging(id)&&allowed(id,stage)&&!weaponIssue(id,kit));
 const value=id=>{const {timing,coefficient}=ability(id),bleed=(ability(id).effects??[]).some(row=>row.id==='bleed')?.5:0;return (coefficient*(timing.strikes??1)+bleed)/(timing.windup+timing.active+timing.recovery);};
 // Area techniques worth less than light attacks on a single enemy are left for crowds.
 return usable.filter(id=>value(id)>1.25/1000).sort((a,b)=>value(b)-value(a)).slice(0,3);
}
function families(stageName){
 const stage=stages[stageName];
 return Object.keys(weaponFamilies).map(family=>{
  const plan=rotation(family,stage),light=average(()=>trial(family,stage,[])),full=average(()=>trial(family,stage,plan)),kill=average(()=>trial(family,stage,plan,{seconds:180,hp:stage.hp})),hard=average(()=>trial(family,stage,plan,{armor:22}),8);
  return {family,weapon:hero(family,stage).gear.name,plan:plan.join(', '),light:light.dps,sustained:full.dps,burst:full.burst,perStamina:full.perStamina,skeleton:hard.dps,defeat:kill.time,stagger:full.stagger,wearMinutes:full.uses/60};
 });
}
/** Damage per second of action for each technique alone, relative to Light Attack with the same weapon. */
function techniques(stageName='max'){
 const stage=stages[stageName];
 return abilityIds.filter(damaging).map(id=>{
  const family=Object.keys(weaponFamilies).filter(name=>!ability(id).weapons||ability(id).weapons.includes(name))[0],base=average(()=>trial(family,stage,[]));
  const one=average(()=>trial(family,stage,[id])),crowd=average(()=>trial(family,stage,[id],{crowd:3}),8),plain=average(()=>trial(family,stage,[],{crowd:3}),8);
  return {id,family,light:base.dps,with:one.dps,gain:one.dps/base.dps-1,burst:one.burst/base.burst-1,threeEnemies:crowd.dps/plain.dps-1};
 });
}
/** What a held guard costs and lets through: one ordinary blow of 20 damage from an equal, no perfect timing. */
function defence(){
 const {guardingImplement,resolveGuard}=load('src/orcvillage/systems/Guard.ts'),stage=stages.intermediate;
 return [...Object.keys(weaponFamilies).map(family=>[family]),['sword','shield'],['sword','war.ironwall-bulwark']].flatMap(([family,offhand])=>['block','ironGuard'].map(id=>{
  const {progress}=hero(family,stage);if(offhand)progress.equipped.offhand=offhand;
  const {stats}=combatLoadout(progress,2,0),technique=ability(id).guard,guard=guardingImplement(progress);
  const held=resolveGuard(guard,20,100,false,(1-(stats.stability??0))*(technique?.stamina??1),1,{strength:stats.guardStrength,technique:technique?.share});
  return {guard:offhand?'shield: '+offhand:family,technique:ability(id).name,taken:held.damage,stamina:held.stamina,wear:held.wear};
 }));
}
/** Worth of three of the best damage modifiers on a weapon at maximum level. */
function modifiers(){
 return Object.keys(weaponFamilies).map(family=>{const plan=rotation(family,stages.max),plain=average(()=>trial(family,stages.max,plan,{traits:false})),full=average(()=>trial(family,stages.max,plan,{traits:true}));return {family,plain:plain.dps,tempered:full.dps,gain:full.dps/plain.dps-1};});
}
module.exports={stages,families,techniques,trial,hero,average,rotation,defence,modifiers};
if(require.main===module){
 const round=row=>Object.fromEntries(Object.entries(row).map(([key,value])=>[key,typeof value==='number'?Math.round(value*100)/100:value]));
 const only=process.argv[2];
 for(const name of Object.keys(stages).filter(name=>!only||name===only)){
  const rows=families(name),mean=rows.reduce((sum,row)=>sum+row.sustained,0)/rows.length;
  console.log(`\n${name}: Combat ${stages[name].level}, mastery ${stages[name].mastery}, target armor ${stages[name].armor}, health ${stages[name].hp}`);
  console.table(rows.map(row=>({...round(row),relative:(row.sustained/mean).toFixed(2)})));
 }
 if(!only||only==='defence')console.log('\nOne blow of 20 against a held guard, Combat 25'),console.table(defence().map(round));
 if(!only||only==='modifiers')console.log('\nThree of the best damage modifiers at maximum level'),console.table(modifiers().map(round));
 if(!only||only==='techniques')console.log('\nEach technique added to Light Attack at maximum level'),console.table(techniques().map(round));
}
