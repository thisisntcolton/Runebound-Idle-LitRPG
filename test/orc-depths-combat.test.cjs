const test=require('node:test');
const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const {ability,abilityIds,combatTuning,startingAbilities,weaponFamilies,weaponStyles}=load('src/orcvillage/data-combat.ts');
const {CombatDirector}=load('src/orcvillage/systems/CombatDirector.ts');
const {abilityUse,combatLoadout}=load('src/orcvillage/systems/CombatLoadout.ts');
const {equipAbility,freshCombat,lockReason,restoreCombat}=load('src/orcvillage/systems/CombatProgress.ts');
const {AXE,broken,condition,maxDurability,repairItem,repairOffer,wearItem}=load('src/orcvillage/systems/Durability.ts');
const {enemyTemper,staggerEnemy,strikeEnemyGuard}=load('src/orcvillage/systems/EnemyTactics.ts');
const {creaturePattern}=load('src/orcvillage/data-combat-enemies.ts');
const {guardingImplement}=load('src/orcvillage/systems/Guard.ts');
const {fly,launch}=load('src/orcvillage/systems/Projectiles.ts');
const {freshProgression,restoreProgression}=load('src/orcvillage/systems/Progression.ts');
const {chooseTarget,inFront}=load('src/orcvillage/systems/Targeting.ts');

function world({weapon,offhand,xp=0,targets=[{x:40,y:0}],stones=5,arrows=0,wall,slots}={}){
 const progress={...freshProgression(),xp:{Combat:xp},equipped:{...(weapon?{weapon}:{}),...(offhand?{offhand}:{})},combat:freshCombat()};
 progress.combat.arrows=arrows;if(slots)progress.combat.slots=slots;
 const w={progress,targets,stamina:100,stones,time:100000,blows:[],cues:[],performed:[],tired:0,position:{x:0,y:0}};
 const host={progress:()=>progress,kit:()=>combatLoadout(progress,1,w.time),now:()=>w.time,player:()=>w.position,
  stamina:()=>w.stamina,setStamina:value=>{w.stamina=value;},maxStamina:()=>100,effort:()=>1,tire:amount=>{w.tired+=amount;},
  stones:()=>w.stones,takeStone:()=>{w.stones--;},targets:()=>w.targets,preferred:()=>w.preferred,pointer:()=>w.pointer,
  reachable:()=>true,blocked:(x,y)=>!!wall?.(x,y),objection:()=>undefined,
  strike:(target,blow)=>w.blows.push({target,blow,at:w.director.fighter.clock}),perform:id=>w.performed.push(id),cue:cue=>w.cues.push(cue)};
 w.director=new CombatDirector(host);
 w.director.facing={x:1,y:0};
 w.run=(ms,step=16)=>{for(let left=ms;left>0;left-=step){const now=Math.min(step,left);w.time+=now;w.director.tick(now);}};
 w.tap=slot=>{w.director.press(slot);w.director.release(slot);};
 w.hit=(extra={},random=()=>.5)=>w.director.incoming({damage:20,attacker:{level:1},from:{x:30,y:0},...extra},random);
 return w;
}

test('Gruk starts with four real ability definitions in replaceable slots',()=>{
 assert.deepEqual(freshCombat().slots,['basic','heavy','throw','block']);
 assert.deepEqual(startingAbilities.map(id=>ability(id).name),['Light Attack','Heavy Attack','Throw Rock','Block']);
 for(const id of abilityIds){const entry=ability(id);assert.ok(entry.name&&entry.description&&entry.icon&&entry.timing&&entry.level>=1,id);}
 for(const id of startingAbilities)assert.equal(lockReason(id,{level:1}),undefined);
 const state=freshCombat();
 assert.equal(equipAbility(state,0,'cleave',{level:14}),false);
 assert.ok(equipAbility(state,0,'cleave',{level:15}));
 assert.deepEqual(state.slots,['cleave','heavy','throw','block']);
 assert.ok(equipAbility(state,0,'heavy',{level:15}));
 assert.deepEqual(state.slots,['heavy','cleave','throw','block'],'an equipped ability trades places');
 assert.equal(equipAbility(state,4,'heavy',{level:99}),false);
});

test('light and heavy attacks follow their timing, cost and damage share',()=>{
 for(const [slot,windup,total,cost,share] of [[0,160,550,3,1],[1,620,1350,12,2.25]]){
  const w=world({weapon:'sword'});
  // An iron sword swings every 900 ms, so everything is a tenth quicker than the reference.
  const use=abilityUse(w.progress,combatLoadout(w.progress,1,w.time),slot?'heavy':'basic');
  assert.deepEqual(use.timing.windup,Math.round(windup*.9));
  assert.equal(use.stamina,cost);
  w.tap(slot);
  assert.equal(w.stamina,100-cost);
  w.run(use.timing.windup-10);assert.equal(w.blows.length,0,'nothing lands during the windup');
  w.run(20);assert.equal(w.blows.length,1);
  assert.ok(Math.abs(w.blows[0].blow.coefficient-share*combatTuning.swingShare)<1e-9);
  assert.equal(w.blows[0].blow.breaksGuard,slot===1);
  w.run(2000);assert.equal(w.blows.length,1,'one press is one blow');
  assert.ok(w.director.fighter.idle);
  assert.ok(Math.abs(use.timing.windup+use.timing.active+use.timing.recovery-total*.9)<=2);
 }
});

test('pressing faster never attacks faster, and the result does not depend on frame rate',()=>{
 const spam=world({weapon:'sword'});
 for(let i=0;i<500;i++){spam.tap(0);spam.run(10,10);}
 const count=step=>{const w=world({weapon:'sword'});w.stamina=1e6;w.director.press(0);w.run(10000,step);return w.blows.length;};
 const steady=count(16);
 assert.ok(spam.blows.length<=steady/2+1,`${spam.blows.length} by hammering, ${steady/2} by holding`);
 for(const step of [4,33,50,100,200])assert.ok(Math.abs(count(step)-steady)<=1,step+' ms frames');
 const slow=world({weapon:'sword'});slow.tap(1);slow.run(250,250);slow.run(250,250);slow.run(250,250);slow.run(250,250);slow.run(250,250);
 assert.equal(slow.blows.length,1);
});

test('a second press near the end of a swing is remembered, an early one is not',()=>{
 const w=world({weapon:'sword'});
 w.tap(0);w.run(100);w.tap(1);w.run(700);assert.equal(w.director.fighter.idle,true);assert.equal(w.stamina>85,true);
 w.tap(0);w.run(300);w.tap(1);w.run(300);
 assert.equal(w.director.fighter.action,'heavy');
});

test('melee reaches only what is ahead and in range',()=>{
 for(const [target,lands] of [[{x:60,y:0},1],[{x:80,y:0},0],[{x:0,y:-75},0]]){
  const w=world({weapon:'sword',targets:[target]});w.tap(0);w.run(600);assert.equal(w.blows.length,lands,JSON.stringify(target));
 }
 const moved=world({weapon:'sword'});moved.tap(1);moved.run(200);moved.targets[0].x=-50;moved.run(1200);
 assert.equal(moved.blows.length,0,'an enemy that leaves the arc during the windup is missed');
 const crowd=[{x:40,y:0},{x:40,y:20},{x:40,y:-20},{x:45,y:5}];
 const sweep=world({weapon:'war.forge-greatsword',targets:crowd});sweep.tap(1);sweep.run(1500);
 assert.equal(sweep.blows.length,3);
 const empty=world({weapon:'sword',targets:[]});empty.tap(0);empty.run(600);
 assert.deepEqual(empty.cues.filter(cue=>cue.type==='release').map(cue=>cue.landed),[0]);
 assert.equal(empty.progress.combat.wear.sword,undefined,'a miss does not wear the weapon');
});

test('targeting prefers what Gruk faces and never reaches for the distance',()=>{
 const origin={x:0,y:0},ahead={x:60,y:0},behind={x:-55,y:0},far={x:300,y:0};
 assert.equal(chooseTarget(origin,{x:1,y:0},[behind,ahead],100),ahead);
 assert.equal(chooseTarget(origin,{x:1,y:0},[behind],100),behind,'a close one behind is better than nothing');
 assert.equal(chooseTarget(origin,{x:1,y:0},[{x:-90,y:0}],100),undefined);
 assert.equal(chooseTarget(origin,{x:1,y:0},[far],150),undefined);
 assert.equal(chooseTarget(origin,{x:1,y:0},[ahead,behind],100,behind),behind,'a chosen target is respected');
 assert.equal(chooseTarget(origin,{x:1,y:0},[ahead,far],100,far),ahead);
});

test('Gruk stays on his target when others crowd in, until he turns away',()=>{
 const boss={x:40,y:0},helper={x:30,y:12};
 const w=world({weapon:'sword',targets:[boss]});w.tap(0);w.run(600);
 w.targets.push(helper);w.director.facing={x:.9,y:.43};
 w.tap(0);w.run(600);assert.equal(w.blows[1].target,boss);assert.equal(w.director.focus,boss);
 w.director.face({x:-1,y:0});helper.x=-30;w.tap(0);w.run(600);assert.equal(w.blows[2].target,helper);
});

test('stamina: fighting spends it, most comes back, gathering stamina does not',()=>{
 const w=world({weapon:'sword',targets:[]});
 w.tap(1);assert.equal(w.stamina,88);assert.ok(Math.abs(w.tired-3)<1e-9);
 w.run(600);assert.equal(w.stamina,88,'no recovery straight away');
 w.run(4000);assert.ok(Math.abs(w.stamina-97)<.01,String(w.stamina));
 w.run(10000);assert.ok(Math.abs(w.stamina-97)<.01,'a quarter is lasting effort');
 w.stamina=50;w.run(5000);assert.equal(w.stamina,50,'stamina spent elsewhere does not come back');
 w.stamina=5;w.tap(1);
 assert.equal(w.director.fighter.idle,true);
 assert.deepEqual(w.cues.at(-1),{type:'issue',id:'heavy',text:'Not enough stamina.'});
});

test('a rock uses one carried stone when it leaves the hand, and hits once',()=>{
 const w=world({targets:[{x:120,y:0}],stones:1});
 w.tap(2);w.run(150);assert.equal(w.stones,1);w.run(100);assert.equal(w.stones,0);assert.equal(w.blows.length,0,'it has to get there');
 w.run(1000);assert.equal(w.blows.length,1);assert.equal(w.blows[0].blow.source,'rock');assert.equal(w.blows[0].blow.kit.damage,3);
 w.tap(2);assert.match(w.cues.at(-1).text,/stone/);w.run(1500);assert.equal(w.stones,0);assert.equal(w.blows.length,1);
 const cut=world({targets:[{x:120,y:0}],stones:1});cut.tap(2);cut.run(100);cut.director.reset();cut.run(1000);
 assert.equal(cut.stones,1,'an abandoned throw keeps its stone');assert.equal(cut.blows.length,0);
 const wall=world({targets:[{x:120,y:0}],wall:x=>x>60&&x<66});wall.tap(2);wall.run(1500);
 assert.equal(wall.blows.length,0);assert.equal(wall.director.shots.length,0);assert.equal(wall.stones,4);
 const far=world({targets:[{x:180,y:0}]});far.tap(2);far.run(2000);assert.equal(far.blows.length,0,'out of range');
});

test('arrows use the same projectiles and one arrow per shot',()=>{
 const w=world({weapon:'war.willow-shortbow',arrows:1,targets:[{x:100,y:0}]});
 w.tap(0);w.run(1500);assert.equal(w.progress.combat.arrows,0);assert.equal(w.blows.length,1);assert.equal(w.blows[0].blow.source,'arrow');
 w.tap(0);w.run(1500);assert.equal(w.blows.length,1);assert.match(w.cues.at(-1).text,/arrows/);
 const line=[{x:20,y:0},{x:40,y:0},{x:60,y:0}];
 const bolt=launch({x:0,y:0},{x:1,y:0},{speed:400,range:100,radius:5,pierce:1,payload:0});
 assert.deepEqual(fly(bolt,1000,line,()=>false),{hits:line.slice(0,2),done:true},'piercing is only a number');
 const slow=launch({x:0,y:0},{x:1,y:0},{speed:400,range:100,radius:5,pierce:0,payload:0});
 assert.equal(fly(slow,5000,[line[1]],()=>false).hits.length,1,'one long frame cannot skip a target');
});

test('blocking follows shield, weapon, tool, bare hands',()=>{
 const taken={};
 for(const [name,setup] of [['shield',{weapon:'sword',offhand:'shield'}],['two-handed',{weapon:'war.forge-greatsword'}],['one-handed',{weapon:'sword'}],['tool',{}],['unarmed',{bare:true}]]){
  const w=world(setup);if(setup.bare)w.progress.combat.wear[AXE]=1;
  w.director.press(3);w.run(400);
  const result=w.hit();assert.equal(result.outcome,'block',name);taken[name]=result.result.damage;
  assert.ok(w.stamina<100);
 }
 // A 20-point blow against no armor; the wooden shield also gives 3 armor, which takes its share first.
 assert.deepEqual(taken,{shield:3,'two-handed':9,'one-handed':12,tool:15,unarmed:18});
 const w=world({weapon:'sword',offhand:'shield'});
 assert.equal(guardingImplement(w.progress).item,'shield');
 w.progress.combat.wear.shield=1;assert.equal(guardingImplement(w.progress).item,'sword');
 w.progress.combat.wear.sword=1;assert.equal(guardingImplement(w.progress).item,AXE);
});

test('a guard covers the front only and slows Gruk',()=>{
 const w=world({offhand:'shield'});
 w.director.press(3);w.run(400);assert.equal(w.director.pace,.45);
 assert.equal(w.hit({from:{x:-30,y:0}}).outcome,'hit');
 assert.equal(w.hit({from:undefined}).outcome,'hit','poison has no direction to guard against');
 assert.equal(w.hit({from:{x:5,y:30}}).outcome,'hit');
 assert.equal(w.hit({from:{x:30,y:20}}).outcome,'block');
 w.director.release(3);assert.equal(w.hit().outcome,'hit');assert.equal(w.director.pace,1);
 assert.ok(inFront({x:0,y:0},{x:1,y:0},{x:0,y:0},10));
});

test('a perfect block needs timing, takes less and staggers',()=>{
 const w=world({weapon:'sword'});
 w.director.press(3);w.run(100);
 const perfect=w.hit();assert.equal(perfect.outcome,'perfect');assert.equal(perfect.counter,650);
 const spent=100-w.stamina;
 w.run(300);const normal=w.hit();assert.equal(normal.outcome,'block');assert.equal(normal.counter,0);
 assert.ok(normal.result.damage>perfect.result.damage*2);
 assert.ok(100-spent-w.stamina>spent*2);
 // Tapping block over and over does not count as timing it.
 w.director.release(3);w.run(100);w.director.press(3);w.run(20);assert.equal(w.hit().outcome,'block');
 w.director.release(3);w.run(500);w.director.press(3);w.run(20);assert.equal(w.hit().outcome,'perfect');
});

test('a guard breaks without stamina and cannot be raised again at once',()=>{
 const w=world({weapon:'sword'});
 w.director.press(3);w.run(400);w.stamina=6;
 const result=w.hit();
 assert.equal(result.outcome,'broken');assert.equal(w.stamina,0);assert.equal(result.result.damage,12);
 assert.equal(w.director.fighter.phase,'guardBroken');
 assert.equal(w.hit().result.damage,25,'open to more damage while broken');
 w.stamina=100;w.director.press(3);w.run(1000);assert.equal(w.director.fighter.blocking,false);
 w.director.release(3);w.run(300);assert.ok(w.director.fighter.idle);
 w.director.press(3);w.run(100);assert.equal(w.director.fighter.blocking,false,'the lockout outlasts the stumble');
 w.run(900);assert.equal(w.director.fighter.blocking,true,'then a held block comes up by itself');
 // Never a free lunch: holding block through a long assault ends in a break.
 const siege=world({offhand:'shield'});siege.director.press(3);
 let blows=0;while(siege.director.fighter.blocking&&blows<100){siege.run(1200);siege.hit();blows++;}
 assert.ok(blows<15,String(blows));
});

test('durability: tools suffer most, broken items stop working and stay owned',()=>{
 const blows=setup=>{const w=world(setup);w.director.press(3);w.run(400);let count=0;const item=guardingImplement(w.progress).item;
  while(!broken(w.progress.combat,item)&&count<999){w.stamina=100;w.run(16);w.hit();count++;}return count;};
 const counts={shield:blows({offhand:'shield'}),sword:blows({weapon:'sword'}),axe:blows({})};
 assert.ok(counts.shield>counts.sword*2&&counts.sword>counts.axe*3,JSON.stringify(counts));
 assert.ok(counts.axe>=5&&counts.axe<=8);
 const w=world({weapon:'sword'});const state=w.progress.combat;
 w.progress.owned.push('sword');
 const before=combatLoadout(w.progress,1,w.time).damage;
 assert.equal(wearItem(state,'sword',46),'worn');assert.equal(wearItem(state,'sword',1),undefined,'one warning per crossing');
 assert.equal(wearItem(state,'sword',500),'broken');assert.equal(wearItem(state,'sword',5),undefined);
 assert.equal(condition(state,'sword'),0);
 const after=combatLoadout(w.progress,1,w.time);
 assert.ok(after.damage<before);assert.equal(after.implement.item,AXE);
 assert.ok(w.progress.owned.includes('sword'));assert.equal(w.progress.equipped.weapon,'sword');
 state.wear[AXE]=1;const fists=combatLoadout(w.progress,1,w.time);assert.equal(fists.damage,2);assert.equal(fists.implement.styleId,'unarmed');
 // An hour of ordinary swings is affordable.
 const swings=maxDurability('sword')/weaponStyles.sword.swingWear;assert.ok(swings>=700,String(swings));
});

test('repairs: a workshop restores, the field only patches, and the axe can never strand a player',()=>{
 const state=freshCombat();
 assert.equal(repairOffer(state,'sword',true,0),undefined);
 state.wear.sword=1;
 const full=repairOffer(state,'sword',true,0);assert.deepEqual(full,{cost:{wood:4,iron:4},to:1,full:true});
 const patch=repairOffer(state,'sword',false,0);assert.equal(patch.to,.5);assert.equal(patch.cost.iron,undefined);
 repairItem(state,'sword',patch);assert.equal(condition(state,'sword'),.5);
 assert.equal(repairOffer(state,'sword',false,0),undefined);
 repairItem(state,'sword',repairOffer(state,'sword',true,0));assert.equal(state.wear.sword,undefined);
 state.wear[AXE]=1;assert.deepEqual(repairOffer(state,AXE,false,0),{cost:{wood:0},to:1,full:true});
 assert.equal(repairOffer(state,AXE,false,9).cost.wood,5);
});

test('stagger, defeat, menus and lost focus cancel cleanly',()=>{
 const w=world({weapon:'sword'});
 w.tap(1);w.run(200);
 w.hit({stagger:220,attacker:{level:1}});assert.equal(w.director.fighter.phase,'staggered');
 w.run(100);assert.equal(w.director.fighter.stagger(200),false,'not again straight away');
 w.run(1500);assert.equal(w.blows.length,0,'the interrupted blow never lands');
 w.director.press(0);w.run(100);w.director.reset();w.run(2000);assert.equal(w.blows.length,0);assert.ok(w.director.fighter.idle);
 w.director.press(3);w.run(50);w.director.reset();assert.equal(w.director.fighter.blocking,false);w.run(500);assert.ok(w.director.fighter.idle,'nothing is stuck down');
 w.director.press(0);w.director.fall();w.run(1000);assert.equal(w.director.fighter.phase,'dead');w.tap(0);assert.equal(w.blows.length,0);
 w.director.rise();w.tap(0);w.run(600);assert.equal(w.blows.length,1);
});

test('enemies: small ones are knocked about, large ones hold, bosses finish what they start',()=>{
 const heavy=ability('heavy').stagger,shove=(id,power,...rest)=>staggerEnemy(enemyTemper('wilds.creature.'+id,...rest),power);
 for(const id of ['giant-rat','goblin-scout','bandit-cutthroat','forest-wolf','wild-boar'])assert.ok(shove(id,heavy).interrupts,id);
 assert.equal(shove('giant-rat',ability('basic').stagger).interrupts,false,'light attacks do not interrupt');
 // Armored creatures also have tenacity in the resolver, so only a heavy head gets through.
 const armored=.72;
 assert.equal(shove('restless-skeleton',heavy*armored).interrupts,false);
 assert.ok(shove('restless-skeleton',heavy*armored*weaponStyles.mace.stagger).interrupts);
 const boss=shove('copperback',combatTuning.guard.perfectStagger,'normal',true);assert.equal(boss.interrupts,false);assert.ok(boss.time>50);
 assert.ok(shove('goblin-scout',400,'alpha').time<shove('goblin-scout',400).time);
 assert.ok(strikeEnemyGuard(false).taken<.5);assert.deepEqual(strikeEnemyGuard(true),{taken:1,stagger:700});
 const turns=[0,1,2].map(turn=>creaturePattern('wilds.creature.goblin-scout',turn));
 assert.deepEqual(turns.map(p=>p.name),['Quick Slash','Quick Slash','Overhead Smash']);
 assert.ok(turns[2].windup>turns[0].windup*1.5);
 assert.ok(Math.abs(turns.reduce((sum,p)=>sum+p.power,0)/3-1)<.06,'patterns change the rhythm, not the average damage');
 assert.equal(creaturePattern('wilds.creature.goblin-scout',2,true).name,'Savage Slam');
});

test('old saves gain the four abilities and keep everything else; new saves stay readable by the old rules',()=>{
 const old={mastery:{sword:5000},loadout:['cleave','execute','cry'],cooldowns:{},statuses:{},variants:{},bestiary:{},arrows:31};
 const progress=restoreProgression({xp:{Combat:9000},owned:['sword','shield'],equipped:{weapon:'sword',offhand:'shield'},discoveries:[],recruits:[],era:2,nextVisitor:5,combat:old});
 assert.deepEqual(progress.combat.slots,[...startingAbilities]);
 assert.deepEqual(progress.combat.loadout,old.loadout);assert.equal(progress.combat.arrows,31);assert.equal(progress.combat.mastery.sword,5000);
 assert.deepEqual(progress.combat.wear,{});assert.deepEqual(progress.owned,['sword','shield']);assert.deepEqual(progress.equipped,{weapon:'sword',offhand:'shield'});
 const state=progress.combat;state.slots=['cleave','block','basic','cry'];state.sets=[[...state.slots]];state.wear={sword:.4,[AXE]:1};state.breath=12.5;
 const saved=JSON.parse(JSON.stringify(progress));
 assert.deepEqual(restoreProgression(saved).combat,state);assert.deepEqual(restoreProgression(JSON.parse(JSON.stringify(restoreProgression(saved)))),restoreProgression(saved));
 const damaged=restoreCombat({slots:['cleave','cleave','nonsense',7],wear:{sword:'x','BAD KEY':.5,shield:9},breath:NaN});
 assert.deepEqual(damaged.slots,['cleave','basic','heavy','throw']);assert.deepEqual(damaged.wear,{shield:1});assert.equal(damaged.breath,0);
 for(const family of Object.keys(weaponFamilies))assert.ok(weaponStyles[family],family);
});

test('several blows on one guard each cost stamina and wear once',()=>{
 const w=world({weapon:'sword',offhand:'shield'}),front=[{x:30,y:0},{x:26,y:14},{x:26,y:-14}];
 w.director.press(3);w.run(900);
 const spent=[],worn=[];
 for(const from of front){const stamina=w.stamina,wear=JSON.stringify(w.progress.combat);assert.equal(w.hit({from}).outcome,'block');spent.push(stamina-w.stamina);worn.push(wear!==JSON.stringify(w.progress.combat));}
 assert.ok(spent.every(cost=>cost>0));assert.ok(Math.max(...spent)-Math.min(...spent)<1e-9,'the third blow costs what the first did');assert.deepEqual(worn,[true,true,true]);
 const stamina=w.stamina,behind=w.hit({from:{x:-30,y:0}});
 assert.equal(behind.outcome,'hit','one behind Gruk gets past');assert.equal(w.stamina,stamina);assert.ok(w.director.fighter.blocking,'and the guard towards the others stays up');
});

test('a perfect block answers each blow that lands in its window, and only those',()=>{
 const w=world({weapon:'sword',offhand:'shield'});
 w.director.press(3);w.run(60);
 assert.equal(w.hit({from:{x:30,y:0}}).outcome,'perfect');assert.equal(w.hit({from:{x:28,y:10}}).outcome,'perfect');
 w.run(900);assert.equal(w.hit({from:{x:30,y:0}}).outcome,'block');
});

test('pressed by several, a tired guard breaks once and the next blow lands',()=>{
 const w=world({weapon:'sword',offhand:'shield'});
 w.director.press(3);w.run(900);w.stamina=1;
 assert.equal(w.hit().outcome,'broken');assert.equal(w.hit({from:{x:28,y:10}}).outcome,'hit');
 assert.equal(w.cues.filter(cue=>cue.type==='guarded'&&cue.outcome==='broken').length,1);
});

test('a wide blow lands in full on the target and partly on the others, once each',()=>{
 const targets=[{x:26,y:0},{x:24,y:12},{x:24,y:-12},{x:-26,y:0}],w=world({weapon:'sword',xp:5e6,targets,slots:['cleave','heavy','throw','block']});
 w.tap(0);w.run(1500);
 const by=target=>w.blows.filter(entry=>entry.target===target).map(entry=>entry.blow.coefficient);
 const [full]=by(targets[0]);assert.equal(by(targets[0]).length,1);assert.equal(by(targets[3]).length,0,'nobody behind him');
 const share=ability('cleave').hit?.share??combatTuning.secondaryShare;
 for(const other of [targets[1],targets[2]]){assert.equal(by(other).length,1);assert.ok(Math.abs(by(other)[0]-full*share)<1e-9);}
});

test('peaceful bystanders are neither chosen nor caught by a wide blow, unless picked',()=>{
 const foe={x:28,y:0},friend={x:22,y:6,peaceful:true};
 const make=()=>{const w=world({weapon:'sword',xp:5e6,targets:[friend,foe],slots:['cleave','heavy','throw','block']});w.director.host.hostile=target=>!target.peaceful;return w;};
 const w=make();w.tap(0);w.run(1500);assert.deepEqual(w.blows.map(entry=>entry.target),[foe]);
 const picked=make();picked.preferred=friend;picked.tap(0);picked.run(1500);assert.ok(picked.blows.some(entry=>entry.target===friend));
});
