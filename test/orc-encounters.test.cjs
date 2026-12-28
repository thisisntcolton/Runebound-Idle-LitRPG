const test=require('node:test');
const assert=require('node:assert/strict');
const load=require('./load-orc-typescript.cjs');
const {Battlefield}=load('src/orcvillage/systems/Battlefield.ts');
const {Encounters,recordFall,restoreEncounters,settlingHostility,standing}=load('src/orcvillage/systems/Encounters.ts');
const {CreatureNavigation,creatureFootprint}=load('src/orcvillage/systems/CreatureNavigation.ts');
const {difficulties,encounters,encounterMembers}=load('src/orcvillage/data-encounters.ts');
const {enemyRoles}=load('src/orcvillage/data-enemy-roles.ts');
const {enemiesHit}=load('src/orcvillage/systems/HitShapes.ts');
const {wildCreatures}=load('src/orcvillage/data-wilds.ts');
const {frontierCreatures}=load('src/orcvillage/data-frontier-creatures.ts');
const {frontierBlocked,frontierNodes,frontierSurvivors}=load('src/orcvillage/data-frontier.ts');

const creature=id=>frontierCreatures.find(entry=>entry.id.endsWith('.'+id))??wildCreatures.find(entry=>entry.id.endsWith('.'+id));
/** A battlefield without a screen. Walls are rectangles [x,y,w,h]; Gruk is `w.player`. */
function arena({player={x:180,y:300},walls=[],hostility}={}){
 let seed=7;
 const w={player,facing:{x:0,y:-1},hits:[],cues:[],moves:0,safe:false,records:{},changes:[],now:1e9};
 const solid=(x,y)=>walls.some(([left,top,width,height])=>x>=left&&x<=left+width&&y>=top&&y<=top+height);
 const sight=(from,_ranged)=>{const x=w.player.x-from.x,y=w.player.y-from.y,n=Math.ceil(Math.hypot(x,y)/4);for(let i=1;i<n;i++)if(solid(from.x+x*i/n,from.y+y*i/n))return false;return true;};
 w.field=new Battlefield({player:()=>w.player,facing:()=>w.facing,sight,blocked:solid,safe:()=>w.safe,hostility:foe=>hostility?.(foe)??1,
  hit:(foe,blow)=>{w.hits.push({at:w.field.clock,id:foe.id,...blow});w.onHit?.(foe,blow);},move:()=>{w.moves++;},shift(){},idle(){},relocate(){},cue:cue=>{w.cues.push(cue);if(cue.type==='alert')w.encounters.alert(cue.foe);},
  random:()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;}});
 const blocked=(x,y)=>solid(x,y);
 w.route=(x,y)=>new CreatureNavigation({x,y},creatureFootprint(2,5,false,blocked),w.field.mayPlan);
 w.encounters=new Encounters(w.field,()=>w.records,{now:()=>w.now,changed:(change,definition)=>w.changes.push(change+':'+definition.id),
  spawn:(definition,member,group,id)=>{const c=creature(member.creature);return w.field.add({id,body:{},route:w.route(...member.at),creature:c,x:member.at[0],y:member.at[1],rank:1,
   reach:enemyRoles[member.role].reach,detect:definition.detect,leash:definition.leash,attackMs:1500,windup:400,role:member.role,group,elite:member.elite});}});
 w.run=(ms,step=16)=>{for(let t=0;t<ms;t+=step){w.field.tick(step);w.encounters.tick();w.each?.();}};
 w.group=(roles,extra={})=>{const definition={id:'t',name:'Test',region:2,difficulty:'standard',mood:'hostile',detect:200,alarm:200,leash:300,respawn:{kind:'timed',ms:60000},
   members:roles.map((entry,i)=>{const [role,at,more]=Array.isArray(entry)?entry:[entry];return {slot:'s'+i,creature:{archer:'goblin-archer',guardian:'goblin-warrior',brute:'bandit-enforcer',support:'goblin-scavenger'}[role]??'goblin-scout',role,at:at??[130+i*30,220],...more};}),...extra};
  w.definition=definition;w.encounters.start(definition);return w.field.foes;};
 return w;
}
const apart=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('every enemy keeps its own health, timing and place',()=>{
 const w=arena(),foes=[...w.group(['grunt','grunt','grunt'])];w.run(1500);
 assert.equal(w.field.hurt(foes[0],10),false);
 assert.deepEqual(foes.map(foe=>foe.maxHealth-foe.health),[10,0,0]);
 w.run(9000);
 assert.equal(new Set(foes.map(foe=>foe.lastAttackAt)).size,3);assert.equal(new Set(foes.map(foe=>foe.id)).size,3);
 assert.equal(new Set(w.hits.map(hit=>hit.id)).size,3,'all three get their turn');
 const waiting=foes.map(foe=>foe.attackAt);w.field.stagger(foes[1],700);
 assert.equal(w.field.phase(foes[1]),'staggered');assert.equal(foes[0].attackAt,waiting[0]);assert.equal(foes[2].attackAt,waiting[2]);
 assert.notEqual(w.field.phase(foes[0]),'staggered');
});
test('a death is reported once and leaves the others fighting',()=>{
 const w=arena(),[a,b]=w.group(['grunt','grunt']);w.run(1200);
 assert.equal(w.field.hurt(a,9999),true);assert.equal(w.field.hurt(a,9999),false);assert.equal(w.field.phase(a),'dead');
 assert.equal(w.encounters.fallen(a),true);assert.equal(w.encounters.fallen(a),false);
 const before=w.hits.length;w.run(6000);
 assert.ok(w.hits.length>before&&w.hits.slice(before).every(hit=>hit.id===b.id));
});
test('commitments, gaps and landing times follow the difficulty',()=>{
 for(const difficulty of ['easy','standard','elite']){
  const w=arena(),profile=difficulties[difficulty];w.group(['grunt','skirmisher','grunt','brute','grunt','skirmisher'],{difficulty});
  let most=0;w.each=()=>{most=Math.max(most,w.field.foes.filter(foe=>foe.strike&&!foe.strike.until).length);};w.run(25000);
  assert.ok(most<=profile.commitments,difficulty+' '+most);if(difficulty!=='easy')assert.equal(most>1,true,'attacks overlap');
  const landed=w.hits.map(hit=>hit.at).sort((a,b)=>a-b);
  for(let i=1;i<landed.length;i++)assert.ok(landed[i]-landed[i-1]>=profile.spacing-140,`${difficulty}: blows ${landed[i]-landed[i-1]} ms apart`);
  assert.ok(new Set(w.hits.map(hit=>hit.id)).size>=5,'nobody is left out');
 }
});
test('those waiting for a turn keep moving, and nobody stands inside anyone else',()=>{
 const w=arena(),foes=w.group(Array(6).fill('grunt'));w.run(5000);
 let closest=Infinity,idle=0,samples=0;const last=foes.map(foe=>({x:foe.x,y:foe.y}));
 for(let i=0;i<40;i++){w.run(400);
  for(const [n,foe] of foes.entries()){samples++;if(apart(foe,last[n])<1&&w.field.phase(foe)==='ready'&&!foe.wantSince)idle++;last[n]={x:foe.x,y:foe.y};
   for(const other of foes)if(other!==foe)closest=Math.min(closest,apart(foe,other));}}
 assert.ok(closest>9,'closest pair '+closest);assert.ok(idle/samples<.25,'standing still '+idle/samples);
});
test('enemies starting on one spot are pushed apart',()=>{
 const w=arena({player:{x:40,y:470}}),foes=w.group(Array(4).fill(['grunt',[250,180]]),{detect:10});w.run(3000);
 for(const a of foes)for(const b of foes)if(a!==b)assert.ok(apart(a,b)>=15,String(apart(a,b)));
});
test('group members walk around walls',()=>{
 const wall=[120,240,130,14],w=arena({walls:[wall],hostility:()=>1}),foes=w.group([['grunt',[180,200]],['grunt',[205,195]]]);
 foes.forEach(foe=>{foe.aware=true;});let inside=0;
 w.each=()=>{for(const foe of foes)if(foe.x>=wall[0]&&foe.x<=wall[0]+wall[2]&&foe.y>=wall[1]&&foe.y<=wall[1]+wall[3])inside++;};w.run(8000);
 assert.equal(inside,0);assert.ok(foes.every(foe=>apart(foe,w.player)<75));assert.ok(w.hits.length>0);
});
test('an archer keeps away, warns, and its arrow is a real missile',()=>{
 const w=arena(),[bow]=w.group([['archer',[180,190]]]);w.run(900);
 const first=w.cues.find(cue=>cue.type==='windup');assert.equal(first.pattern.shape,'line');assert.ok(first.ms>=700);
 w.run(900);assert.ok(w.field.shots.length||w.hits.length);w.run(1200);assert.ok(w.hits.length&&w.hits.every(hit=>hit.missile));
 w.player={x:bow.x,y:bow.y+30};w.run(2500);assert.ok(apart(bow,w.player)>55,'it backs off');
 // A sidestep during the warning is enough.
 const count=w.hits.length;let dodged=false;w.each=()=>{if(bow.strike&&!dodged){dodged=true;}if(w.field.shots.length&&dodged){w.player={x:w.player.x+1.8,y:w.player.y};}};
 w.run(2600);assert.equal(w.hits.length,count);
});
test('walls stop arrows and the archer does not shoot into them',()=>{
 const w=arena({walls:[[60,240,240,14]]});const [bow]=w.group([['archer',[180,180]]]);bow.aware=true;
 let through=false;w.each=()=>{for(const shot of w.field.shots)if(shot.y>256&&shot.dy>0&&shot.x>60&&shot.x<300&&bow.y<240)through=true;};
 w.run(1500);assert.equal(w.cues.filter(cue=>cue.type==='windup').length,0);w.run(4000);assert.equal(through,false);
});
test('a supporter mends a few times, never past full, and a hit stops the chant',()=>{
 const w=arena({player:{x:180,y:340}}),[a,,healer]=w.group([['grunt',[170,300]],['grunt',[200,300]],['support',[180,235]]]);
 w.run(300);w.each=()=>{if(a.alive&&a.health>20)a.health=20;};w.run(40000);
 const mends=w.cues.filter(cue=>cue.type==='mended'),chants=w.cues.filter(cue=>cue.type==='chant');
 assert.ok(mends.length>=1);assert.ok(chants.length<=enemyRoles.support.support.charges,'chants '+chants.length);assert.equal(healer.charges,0);
 assert.ok(mends.every(cue=>cue.amount<=cue.target.maxHealth*.25+1));
 const v=arena({player:{x:180,y:340}}),[b,,c]=v.group([['grunt',[170,300]],['grunt',[200,300]],['support',[180,235]]]);b.health=15;v.run(200);
 for(let i=0;i<300&&!c.chant;i++)v.run(16);assert.ok(c.chant);assert.equal(v.field.stagger(c,420),true);assert.equal(c.chant,undefined);v.run(1500);assert.equal(b.health,15);
});
test('a rally adds damage for a while only',()=>{
 const w=arena(),[a,b]=w.group([['grunt',[160,270]],['support',[180,210]]]);for(let i=0;i<400&&!a.ralliedUntil;i++)w.run(16);assert.ok(a.ralliedUntil>w.field.clock);
 b.charges=0;w.hits.length=0;w.run(12000);const powers=w.hits.filter(hit=>hit.id===a.id&&hit.pattern.name==='Swing').map(hit=>hit.damage);assert.ok(Math.max(...powers)/Math.min(...powers)>1.15);
});
test('guardians cover their front only, and heavy blows open them',()=>{
 const w=arena(),[g]=w.group([['guardian',[180,270]]]);w.run(300);g.strike=undefined;g.attackAt=1e9;g.openUntil=g.recoverUntil=0;
 for(let i=0;i<40&&w.field.clock>=g.guardUntil;i++){g.guardReady=0;w.field.anticipate({x:g.x-w.player.x,y:g.y-w.player.y},90);}
 assert.equal(w.field.phase(g),'guarding');
 const back={x:g.x-g.guardFacing.x*30,y:g.y-g.guardFacing.y*30};
 assert.equal(w.field.guardAgainst(g,false,back),undefined);assert.ok(w.field.guardAgainst(g,false,w.player).taken<.5);
 assert.equal(w.field.guardAgainst(g,true,w.player).taken,1);assert.equal(w.field.phase(g),'staggered');assert.ok(w.field.open(g));
});
test('brutes shrug off light blows and leave a long opening',()=>{
 const w=arena(),[b]=w.group([['brute',[180,270]]]);for(let i=0;i<200&&!b.strike;i++)w.run(16);
 assert.ok(b.strike.landsAt-b.strike.startedAt>=900);assert.equal(w.field.stagger(b,120),false);assert.ok(b.strike);
 while(b.strike)w.run(16);assert.ok(b.recoverUntil-w.field.clock>700);assert.ok(w.field.open(b));
});
test('skirmishers go for the back and step away after a blow',()=>{
 const w=arena(),[s]=w.group([['skirmisher',[180,240]]]);w.facing={x:0,y:-1};w.run(3500);assert.ok(w.hits.length);
 const behind=w.hits.filter(hit=>hit.from.y>=w.player.y-6).length;assert.ok(s.y>w.player.y-16||behind,'ends up beside or behind');
});
test('the alarm reaches linked friends nearby and nobody else',()=>{
 const w=arena({player:{x:60,y:460}}),spots=[['grunt',[60,400]],['grunt',[90,385]],['grunt',[300,130]]],foes=[...w.group(spots,{detect:70,alarm:60})];
 const other={...w.definition,id:'u',members:[{slot:'x',creature:'goblin-scout',role:'grunt',at:[300,200]}]};w.encounters.start(other);
 w.run(700);assert.deepEqual([...foes.map(foe=>foe.aware)],[true,true,false]);
 assert.equal(w.encounters.status('t').phase,'active');assert.equal(w.encounters.status('u').phase,'dormant');
});
test('a faction at peace watches until struck; then only that group answers',()=>{
 let share=0;const w=arena({hostility:()=>share}),foes=[...w.group(['grunt','archer'])];w.run(6000);
 assert.equal(w.hits.length,0);assert.ok(foes.every(foe=>foe.mood==='watching'&&!foe.hostile));
 w.field.hurt(foes[0],5);w.run(4000);assert.ok(foes.every(foe=>foe.aware));assert.ok(w.hits.length>0);
 const goblins=encounters.find(entry=>entry.faction==='goblins');
 assert.deepEqual(['Neutral','Unfriendly','Hostile','Hated'].map(name=>settlingHostility(goblins,name)),[0,.6,1,1.2]);
 assert.equal(settlingHostility({...goblins,mood:'passive'},'Hated'),0);assert.equal(settlingHostility(encounters[0]),1);
});
test('past the leash they go home, recover and calm down, and nothing is paid',()=>{
 const w=arena(),foes=[...w.group(['grunt','grunt'],{leash:70,detect:120})];w.run(1500);w.field.hurt(foes[0],20);
 w.player={x:320,y:470};w.run(15000);
 assert.ok(foes.every(foe=>apart(foe,foe.route.home)<12&&foe.health===foe.maxHealth&&!foe.aware));
 assert.ok(w.changes.includes('reset:t'));assert.equal(w.encounters.status('t').phase,'dormant');assert.deepEqual(w.records,{});assert.equal(w.changes.includes('completed:t'),false);
 w.player={x:160,y:260};w.run(2500);assert.equal(w.encounters.status('t').phase,'active','it can start again');
});
test('completion is reported once, after the reinforcements',()=>{
 const w=arena();w.group(['grunt','grunt'],{reinforcements:{when:'half',delay:500,announce:'x',members:[{slot:'r',creature:'goblin-archer',role:'archer',at:[300,200]}]}});
 const kill=()=>{const foe=w.field.foes[0];w.field.hurt(foe,9999);return w.encounters.fallen(foe);};
 w.run(500);kill();kill();assert.equal(w.encounters.status('t').phase,'active');assert.equal(w.encounters.status('t').reinforcementsPending,true);
 w.run(1200);assert.equal(w.field.foes.length,1);assert.equal(w.field.foes[0].roleId,'archer');kill();w.run(1000);
 const status=w.encounters.status('t');assert.deepEqual([status.phase,status.defeated,status.required,status.alive],['complete',3,3,0]);
 assert.deepEqual(w.changes.filter(change=>change.startsWith('completed')),['completed:t']);
});
test('the fallen stay down through resets, reloads and returns until the whole group is due',()=>{
 const definition=encounters.find(entry=>entry.id==='goblin-watchfire'),records={};
 assert.equal(recordFall(definition,records,'bow',1000),true);assert.equal(recordFall(definition,records,'bow',2000),false);assert.equal(records[definition.id].until,1000+definition.respawn.ms);
 assert.equal(standing(definition,records,5000).length,3);
 const reloaded=restoreEncounters(JSON.parse(JSON.stringify(records)),5000);assert.deepEqual(reloaded,records);
 assert.equal(standing(definition,reloaded,1000+definition.respawn.ms).length,4);assert.deepEqual(reloaded,{});
 for(const bad of [null,5,'x',[],{nope:{down:['a'],until:9}},{[definition.id]:{down:'bow',until:1}},{[definition.id]:{down:['zz'],until:1}},{[definition.id]:{down:['bow'],until:NaN}}])assert.deepEqual(restoreEncounters(bad,0),{});
 assert.equal(restoreEncounters({[definition.id]:{down:['bow'],until:1e15}},0)[definition.id].until,definition.respawn.ms,'a wrong clock cannot lock it for ever');
 const w=arena();w.group(['grunt','grunt']);const foe=w.field.foes[0];w.field.hurt(foe,999);w.encounters.fallen(foe);
 w.field.clear();w.encounters.clear();w.encounters.start(w.definition);assert.equal(w.field.foes.length,1);
});
test('Gruk falling clears the field in the middle of a blow',()=>{
 const w=arena();w.group(['grunt','grunt','archer']);w.onHit=()=>{w.field.clear();w.encounters.clear();};w.run(8000);
 assert.equal(w.hits.length,1);assert.equal(w.field.foes.length,0);assert.equal(w.field.shots.length,0);
});
test('timing is the same at any frame rate',()=>{
 const counts=[8,16,33,100].map(step=>{const w=arena();w.group([['grunt',[180,270]]]);w.run(20000,step);return w.hits.length;});assert.ok(Math.max(...counts)-Math.min(...counts)<=1,counts.join());
});
test('hit shapes reach the right enemies, each once, with the chosen one first',()=>{
 const at=(x,y)=>({x,y}),o=at(0,0),right=at(1,0),a=at(30,0),b=at(30,25),c=at(-30,0),d=at(60,2);const all=[a,b,c,d,a];
 assert.deepEqual(enemiesHit(o,right,all,{shape:'single',range:70,arc:90,targets:5}),[a]);
 assert.deepEqual(enemiesHit(o,right,all,{shape:'cone',range:70,arc:100,targets:2},d),[d,a]);
 assert.deepEqual(enemiesHit(o,right,all,{shape:'sweep',range:70,arc:100,targets:9}),[a,b,d]);
 assert.deepEqual(enemiesHit(o,right,all,{shape:'circle',range:45,targets:9}),[a,c,b]);
 assert.deepEqual(enemiesHit(o,right,all,{shape:'line',range:70,width:10,targets:9}),[a,d]);
 assert.deepEqual(enemiesHit(o,right,[c],{shape:'cone',range:70,arc:100,targets:3},c),[],'a chosen enemy out of the arc is not hit');
});
test('placed encounters are well formed, off the entrances and clear of people',()=>{
 const entrances=[[180,110],[180,482],[25,260],[335,260]];
 assert.equal(new Set(encounters.map(entry=>entry.id)).size,encounters.length);assert.ok(new Set(encounters.map(entry=>entry.region)).size>=3);
 for(const definition of encounters){
  const members=encounterMembers(definition);assert.equal(new Set(members.map(member=>member.slot)).size,members.length);
  for(const {creature:id,role,at:[x,y]} of members){
   assert.ok(creature(id),id);assert.ok(enemyRoles[role]);assert.equal(frontierBlocked(definition.region,x,y),false,definition.id);
  }
  for(const {at:[x,y]} of definition.members){
   for(const [ex,ey] of entrances)assert.ok(Math.hypot(x-ex,y-ey)>definition.detect*1.2,`${definition.id} waits at an entrance`);
   for(const person of frontierSurvivors.filter(person=>person.region===definition.region))assert.ok(Math.hypot(person.x-x,person.y-y)>definition.detect,`${definition.id} besets ${person.name}`);
  }
 }
 const starters=encounters.filter(entry=>entry.region===5).flatMap(encounterMembers).map(member=>creature(member.creature).tier);assert.ok(starters.every(tier=>tier===1));
 assert.ok(frontierNodes.length);
});
