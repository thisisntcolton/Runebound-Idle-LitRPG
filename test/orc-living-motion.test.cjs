const test=require('node:test');
const assert=require('node:assert/strict');
const {existsSync,readFileSync}=require('node:fs');
const {join}=require('node:path');
const load=require('./load-orc-typescript.cjs');
const {livingSheets}=load('src/orcvillage/data-living-motion.ts');
const actors=load('src/orcvillage/data-actor-motion.ts');
const {ActorClips,MotionState,actionColumn,bodyPose,facingOf,rowFor,strideRate}=load('src/orcvillage/systems/Motion.ts');
const {AmbientRoutine,stayPut}=load('src/orcvillage/systems/AmbientRoutine.ts');
const {wildCreatures}=load('src/orcvillage/data-wilds.ts');
const {frontierCreatures,frontierBosses}=load('src/orcvillage/data-frontier-creatures.ts');
const {frontierSurvivors}=load('src/orcvillage/data-frontier.ts');
const {npcs}=load('src/orcvillage/systems/Npcs.ts');
const root='public/assets/blackroot/living';
const state=motion=>new MotionState(new ActorClips(motion));

test('every imported sheet exists with the geometry the registry promises',()=>{
 const sheets=Object.values(livingSheets).flatMap(states=>Object.values(states));
 assert.equal(sheets.length,81);
 let cells=0;
 for(const sheet of sheets){
  const file=join(root,sheet.file);
  assert.ok(existsSync(file),file);
  const image=readFileSync(file);
  assert.equal(image.readUInt32BE(16),sheet.frameWidth*sheet.columns,file);
  assert.equal(image.readUInt32BE(20),sheet.frameHeight*sheet.rows.length,file);
  assert.equal(sheet.rest.length,sheet.rows.length,file);
  assert.ok(sheet.rest.every(column=>column>=0&&column<sheet.columns),file);
  assert.ok(sheet.pivot[0]<sheet.frameWidth&&sheet.pivot[1]<sheet.frameHeight,file);
  cells+=sheet.columns*sheet.rows.length;
 }
 assert.equal(cells,720);
});

test('every creature, boss, resident and drawn townsperson resolves to its own art',()=>{
 const ids=[...wildCreatures,...frontierCreatures,...frontierBosses].map(creature=>creature.id);
 ids.push('rabbit','goblin','bandit','rabbit-king','goblin-king','wilds.creature.fenrir-the-white-fang');
 for(const id of ids){
  const motion=actors.creatureMotion(id);
  assert.ok(motion,id);
  assert.ok(motion.clips.walk[0].texture.startsWith('living-'),id);
 }
 assert.equal(actors.livingCreatures.length,34);
 const drawn=frontierSurvivors.map(person=>{
  const motion=actors.residentMotion(person.id);
  assert.equal(motion.id,person.name.toLowerCase().replaceAll(' ','-'));
  return motion.id;
 });
 assert.equal(new Set(drawn).size,10);
 assert.equal(actors.urgaMotion.id,'urga');
 assert.deepEqual(actors.townsfolkIds.toSorted((a,b)=>a-b),Array.from({length:25},(_,index)=>index+1));
 for(const id of actors.townsfolkIds){
  const person=npcs.find(npc=>npc.id===id),slug=person.name.toLowerCase().replaceAll(/[“”"'’.]/g,'').replaceAll(/[ -]+/g,'-');
  assert.equal(actors.townsfolkMotion(id,person.frame).id,'npc-'+String(id).padStart(3,'0')+'-'+slug);
 }
 const portrait=actors.townsfolkMotion(68,'npc-068');
 assert.equal(portrait.clips.walk,undefined);
 assert.equal(portrait.clips.idle[0].frameName,'npc-068');
});

test('recruits keep their orc stand-in except while posted as guards',()=>{
 assert.match(actors.residentMotion(-3,'yard').id,/^recruit-/);
 assert.equal(actors.residentMotion(-3,'barracks').id,'role-guard');
 assert.equal(actors.residentMotion(12001,'tower').id,'talla-reedhand');
});

test('specialists work only at their own trade; everyone else stands instead of miming',()=>{
 const rusk=state(actors.residentMotion(12006));
 rusk.locomote(actors.workState('wood'));
 assert.equal(rusk.view().clip.texture,'living-rusk-thornbinder-work');
 const nara=state(actors.residentMotion(12009));
 nara.locomote(actors.workState('wood'));
 const before=nara.view().frame;
 for(let step=0;step<40;step++)nara.update(50);
 assert.equal(nara.view().frame,before);
});

test('a missing sheet falls back to the original Gruk art',()=>{
 const clips=new ActorClips(actors.grukMotion,key=>!key.startsWith('living-'));
 for(const [name,texture] of [['idle','gruk'],['walk','gruk'],['chop','gruk-chop'],['attack','gruk-chop'],['pickaxe','gruk-pickaxe']])
  assert.equal(clips.resolve(name).clip.texture,texture);
 const gruk=new MotionState(clips);
 gruk.face(0,-1);
 assert.equal(gruk.view().frame,3*8+4);
});

test('the drawn axe lands with the gathering reward and each cue fires once',()=>{
 const gruk=state(actors.grukMotion),cues=[];
 gruk.face(-1,0);
 assert.ok(gruk.act('chop',1000));
 let landed;
 for(let time=10;time<=1000;time+=10){
  const result=gruk.update(10);
  if(result.cues.length)landed=time;
  cues.push(...result.cues);
 }
 assert.deepEqual(cues,['strike']);
 assert.ok(Math.abs(landed/1000-actors.gatherStrike)<=.02,String(landed));
 assert.equal(gruk.acting,undefined);
 assert.equal(gruk.view().state,'idle');
});

test('a long frame cannot skip a cue',()=>{
 const gruk=state(actors.grukMotion);
 gruk.act('attack',400);
 assert.deepEqual(gruk.update(399).cues,['strike']);
});

test('priorities protect important actions and movement interrupts only after the stroke',()=>{
 const gruk=state(actors.grukMotion);
 gruk.act('attack',400);
 assert.equal(gruk.act('gather',400),false);
 gruk.update(80);gruk.interrupt();
 assert.equal(gruk.acting,'attack');
 gruk.update(160);gruk.interrupt();
 assert.equal(gruk.acting,undefined);
 const wolf=state(actors.creatureMotion('wilds.creature.forest-wolf'));
 assert.ok(wolf.act('death',600));
 assert.equal(wolf.act('hurt'),false);
});

test('stopping finishes the step without a flicker of the standing pose',()=>{
 const rusk=state(actors.residentMotion(12006));
 rusk.face(1,0);
 for(let stop=1;stop<30;stop++){
  rusk.locomote('walk',1);
  for(let step=0;step<stop;step++)rusk.update(16);
  rusk.locomote('idle');
  const shown=[];
  for(let step=0;step<25;step++){rusk.update(16);shown.push(rusk.view().state);}
  assert.equal(shown.at(-1),'idle');
  assert.equal(shown.lastIndexOf('walk')<shown.indexOf('idle'),true,shown.join());
  assert.ok(shown.filter(name=>name==='walk').length*16<=200);
 }
});

test('side-only art keeps its side on vertical paths and mirrored-only art flips',()=>{
 const boar=state(actors.creatureMotion('wild-boar'));
 boar.face(5,0);boar.face(.5,9);
 assert.equal(boar.facing,'south');
 assert.equal(boar.side,'east');
 assert.equal(boar.view().row,1);
 const clip=actors.creatureMotion('forest-wolf').clips.contact[0];
 assert.deepEqual(rowFor(clip,'east','east'),{row:0,flip:true});
 assert.deepEqual(rowFor(clip,'west','west'),{row:0,flip:false});
 assert.equal(facingOf(-3,2),'west');
 assert.equal(facingOf(0,-1),'north');
});

test('cadence follows ground speed within the readable range',()=>{
 const clip=actors.grukMotion.clips.walk[0],gait=actors.grukMotion.gait;
 const slow=strideRate(clip,gait,60),fast=strideRate(clip,gait,112);
 assert.ok(slow<fast);
 assert.ok(Math.abs(fast/slow-112/60)<.01);
 assert.equal(strideRate(clip,gait,5000),2.1);
 assert.equal(actionColumn({columns:4,weights:[.1,.2,.3,.4]},.31),2);
});

test('stand-in poses start and end where the drawn art does',()=>{
 for(const kind of ['lunge','recoil']){
  const end=bodyPose(kind,1);
  assert.ok(Math.abs(end.forward)<1e-9&&Math.abs(end.scaleX-1)<1e-9&&end.alpha===1,kind);
 }
 assert.equal(Math.abs(bodyPose('windup',0).forward),0);
 assert.equal(bodyPose('windup',1).forward,bodyPose('lunge',0).forward);
 assert.ok(bodyPose('collapse',1).alpha<1e-9);
});

test('wandering stays inside its area, waits for company and returns before travel',()=>{
 const routine=new AmbientRoutine(12001),spec={range:[20,9],pause:[200,500],speed:40},anchor=Object.freeze({x:300,y:400});
 let now=1000,moved=0,last={x:0,y:0};
 for(let step=0;step<2000;step++){
  now+=16;
  const {x,y}=routine.update(now,16,anchor,spec,false,()=>true);
  assert.ok(Math.abs(x)<=20&&Math.abs(y)<=9);
  assert.ok(Math.hypot(x-last.x,y-last.y)<=.65,'no jumps');
  moved+=Math.hypot(x-last.x,y-last.y);last={x,y};
 }
 assert.ok(moved>100);
 const held={...routine.offset};
 for(let step=0;step<200;step++)routine.update(now+=16,16,anchor,spec,true,()=>true);
 assert.deepEqual({...routine.offset},held);
 for(let step=0;step<100;step++)routine.update(now+=16,16,anchor,stayPut,false,()=>true);
 assert.deepEqual({...routine.offset},{x:0,y:0});
});

test('a blocked route is never taken',()=>{
 const routine=new AmbientRoutine(5),spec={range:[20,9],pause:[50,90],speed:40};
 for(let now=1;now<20000;now+=16)routine.update(now,16,{x:0,y:0},spec,false,()=>false);
 assert.deepEqual({...routine.offset},{x:0,y:0});
});
