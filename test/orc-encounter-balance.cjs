// Fights every placed encounter many times with the real rules and prints how they went. Needs no browser.
//   node test/orc-encounter-balance.cjs [runs]
// The simulated player walks, guards what is about to land from the front, steps out of the rest and picks one enemy at a time.
const load=require('./load-orc-typescript.cjs');
const {Battlefield}=load('src/orcvillage/systems/Battlefield.ts');
const {Encounters}=load('src/orcvillage/systems/Encounters.ts');
const {CreatureNavigation,creatureFootprint}=load('src/orcvillage/systems/CreatureNavigation.ts');
const {encounters,difficulties}=load('src/orcvillage/data-encounters.ts');
const {enemyRoles}=load('src/orcvillage/data-enemy-roles.ts');
const {CombatDirector}=load('src/orcvillage/systems/CombatDirector.ts');
const {combatLoadout}=load('src/orcvillage/systems/CombatLoadout.ts');
const {freshCombat}=load('src/orcvillage/systems/CombatProgress.ts');
const {resolveStrike}=load('src/orcvillage/systems/CombatResolver.ts');
const {enemyRules}=load('src/orcvillage/systems/EnemyTactics.ts');
const {freshProgression,level}=load('src/orcvillage/systems/Progression.ts');
const {wildCreatures}=load('src/orcvillage/data-wilds.ts'),{frontierCreatures}=load('src/orcvillage/data-frontier-creatures.ts'),{frontierBlocked,frontierLineClear}=load('src/orcvillage/data-frontier.ts');
let seed=1;const random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};Math.random=random;
const xpFor=wanted=>{let xp=0;while(level(xp)<wanted)xp+=25;return xp;};
const kits={'starter, level 1':{level:1},'club and shield, level 5':{level:5,weapon:'club',offhand:'shield'},'sword, shield, first armor, level 15':{level:15,weapon:'sword',offhand:'shield',head:'hood',chest:'chest',legs:'legs',feet:'boots'},'greatsword, forged armor, level 30':{level:30,weapon:'war.forge-greatsword',head:'war.copper-casque',chest:'war.river-mail',legs:'war.forge-greaves',feet:'war.iron-tread-boots'}};
for(const kit of Object.values(kits))kit.xp=xpFor(kit.level);
function fight(definition,kit,skill){
 const progress={...freshProgression(),xp:{Combat:kit.xp},equipped:Object.fromEntries(['weapon','offhand','head','chest','legs','feet'].filter(slot=>kit[slot]).map(slot=>[slot,kit[slot]])),combat:freshCombat()};
 const {region,members}=definition,centre={x:members[0].at[0],y:members[0].at[1]},player={x:Math.max(30,centre.x-(centre.x>180?70:-70)),y:Math.min(470,centre.y+55)};
 let now=1e9,health=100,stamina=100,low=100,taken=0,most=0;const records={},actors=new Map();
 const sheet=()=>combatLoadout(progress,2,now),line=(a,b)=>frontierLineClear(region,a.x,a.y,b.x,b.y);
 const field=new Battlefield({player:()=>player,facing:()=>director.facing,sight:from=>line(from,player),blocked:(x,y)=>frontierBlocked(region,x,y),move(){},shift(){},idle(){},relocate(){},cue:cue=>{if(cue.type==='alert')group.alert(cue.foe);},random,
  hit:(foe,blow)=>{const {outcome,result,counter}=director.incoming({damage:blow.damage,attacker:{level:foe.rank,accuracy:foe.profile.stats?.accuracy},type:blow.pattern.type,stagger:blow.heavy?220:0,from:blow.from,heavy:blow.heavy},random);health-=result.damage;taken+=result.damage;if(counter)field.stagger(foe,counter);}});
 const group=new Encounters(field,()=>records,{now:()=>now,changed(){},spawn:(d,m,g,id)=>{const kind='wilds.creature.'+m.creature,c=frontierCreatures.find(e=>e.id===kind&&e.region===region)??frontierCreatures.find(e=>e.id===kind)??wildCreatures.find(e=>e.id===kind);
  const route=new CreatureNavigation({x:m.at[0],y:m.at[1]},creatureFootprint(region,5,false,()=>false),field.mayPlan);
  return field.add({id,body:{},route,creature:c,x:m.at[0],y:m.at[1],rank:Math.max(1,c.tier*8-7),reach:enemyRoles[m.role].reach,detect:d.detect,leash:1e9,attackMs:c.attackMs,windup:400,role:m.role,group:g,elite:m.elite});}});
 const director=new CombatDirector({progress:()=>progress,kit:sheet,now:()=>now,player:()=>player,stamina:()=>stamina,setStamina:v=>{stamina=v;low=Math.min(low,v);},maxStamina:()=>100,effort:()=>1,tire(){},stones:()=>0,takeStone(){},
  targets:()=>field.foes,preferred(){},pointer(){},reachable:target=>line(target,player),blocked:()=>false,objection(){},perform(){},cue:cue=>{if(cue.type==='start')field.anticipate(cue.facing,sheet().range);},
  strike:(foe,blow)=>{const open=blow.breaksGuard&&field.open(foe),r=resolveStrike(blow.kit.stats,{...foe.profile.stats,level:foe.rank,armor:(foe.profile.stats?.armor??0)+foe.creature.defense,vulnerability:open?enemyRules.openVulnerability:0},{damage:blow.kit.damage,coefficient:blow.coefficient,stagger:blow.stagger,type:blow.kit.type},random);
   const guard=r.damage?field.guardAgainst(foe,!!blow.breaksGuard,player):undefined;if(guard){r.damage=Math.max(1,Math.round(r.damage*guard.taken));if(!guard.stagger)r.stagger=0;}
   if(r.stagger)field.stagger(foe,r.stagger);if(field.hurt(foe,r.damage))group.fallen(foe);}});
 group.start(definition);field.foes.forEach(foe=>{foe.aware=true;foe.provoked=true;});
 let clock=0,blocking=false,answers=new Map();
 const walk=(x,y,dt)=>{const length=Math.hypot(x,y)||1,step=112*director.pace*dt/1000,nx=Math.min(340,Math.max(20,player.x+x/length*step)),ny=Math.min(488,Math.max(104,player.y+y/length*step));if(!frontierBlocked(region,nx,player.y))player.x=nx;if(!frontierBlocked(region,player.x,ny))player.y=ny;};
 while(health>0&&clock<240000&&group.status(definition.id).phase!=='complete'){
  clock+=16;now+=16;director.tick(16);field.tick(16);group.tick();
  most=Math.max(most,field.engaged.length);
  const target=director.focus&&field.foes.includes(director.focus)?director.focus:[...field.foes].sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
  if(!target)continue;
  const range=sheet().range,away=Math.hypot(target.x-player.x,target.y-player.y);
  // Each warned blow is noticed or missed once, by skill.
  let threat;for(const foe of field.foes){const {strike}=foe;if(!strike||strike.until)continue;if(!answers.has(strike))answers.set(strike,random()<skill);
   if(answers.get(strike)&&strike.landsAt-field.clock<330&&(!threat||strike.landsAt<threat.strike.landsAt))threat=foe;}
  if(threat&&stamina>12&&progress.equipped.offhand){director.face({x:threat.x-player.x,y:threat.y-player.y});if(!blocking){director.press(3);blocking=true;}continue;}
  if(threat){walk(player.x-threat.x+(threat.y-player.y)*.8,player.y-threat.y-(threat.x-player.x)*.8,16);continue;}
  if(blocking){director.release(3);blocking=false;}
  if(away>range*.8){walk(target.x-player.x,target.y-player.y,16);director.face({x:target.x-player.x,y:target.y-player.y});}
  else if(director.fighter.idle)director.use(field.open(target)||field.clock<target.guardUntil?'heavy':'basic');
 }
 return {win:group.status(definition.id).phase==='complete',time:clock/1000,health:Math.max(0,health),low,taken,most};
}
const runs=Number(process.argv[2])||40,rows=[];
for(const definition of encounters)for(const [name,kit] of Object.entries(kits)){
 const row={encounter:definition.name,difficulty:difficulties[definition.difficulty].name,player:name};
 for(const [label,skill] of [['careless',.25],['careful',.8]]){const list=Array.from({length:runs},()=>fight(definition,kit,skill)),mean=key=>list.reduce((sum,entry)=>sum+Number(entry[key]),0)/runs;
  row[label]=`${Math.round(mean('win')*100)}% ${mean('time').toFixed(0)}s hp${mean('health').toFixed(0)} low sta${mean('low').toFixed(0)}`;}
 rows.push(row);
}
console.log('Share won, seconds, health left, lowest stamina. No food, dodging, stones or retreat; everyone alerted at once.');console.table(rows);
