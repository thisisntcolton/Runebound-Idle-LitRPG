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
 assert.equal(sheets.length,104);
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
 assert.equal(cells,1088);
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
 for(const [name,texture] of [['idle','gruk'],['walk','gruk'],['chop','gruk-chop'],['attack','gruk-chop'],['pickaxe','gruk-pickaxe'],['fish','gruk-fish'],['work-hooked','gruk-fish'],['carry','gruk']])
  assert.equal(clips.resolve(name).clip.texture,texture);
 const gruk=new MotionState(clips);
 gruk.face(0,-1);
 assert.equal(gruk.view().frame,3*8+4);
 for(const pose of ['hurt','rest','sleep','death'])assert.equal(gruk.act(pose),false,pose);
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

const newActions=['pickaxe','gather','harvest','bucket','fish','club','carry','hurt','death','rest','sleep'];
/** Body height in each direction of the first frame, from the sheet's own pixels. */
function standing(sheet){
 const image=readFileSync(join(root,sheet.file)),width=image.readUInt32BE(16),data=[];
 for(let at=8;at<image.length;){
  const length=image.readUInt32BE(at);
  if(image.toString('ascii',at+4,at+8)==='IDAT')data.push(image.subarray(at+8,at+8+length));
  at+=length+12;
 }
 const raw=require('node:zlib').inflateSync(Buffer.concat(data)),span=width*4,out=Buffer.alloc(span*image.readUInt32BE(20));
 for(let y=0;y<out.length/span;y++)for(let x=0;x<span;x++){
  const left=x>3?out[y*span+x-4]:0,up=y?out[(y-1)*span+x]:0,corner=x>3&&y?out[(y-1)*span+x-4]:0,guess=left+up-corner;
  const [a,b,c]=[left,up,corner].map(value=>Math.abs(guess-value)),paeth=a<=b&&a<=c?left:b<=c?up:corner;
  out[y*span+x]=raw[y*(span+1)+1+x]+[0,left,up,left+up>>1,paeth][raw[y*(span+1)]];
 }
 return sheet.rows.map((_,row)=>{
  let top=sheet.frameHeight,bottom=0;
  for(let y=0;y<sheet.frameHeight;y++)for(let x=0;x<sheet.frameWidth;x++)if(out[(row*sheet.frameHeight+y)*span+x*4+3]>127){top=Math.min(top,y);bottom=Math.max(bottom,y);}
  return {height:sheet.pivot[1]-top+1,foot:bottom-sheet.pivot[1]};
 });
}

test('Gruk is one size on one ground line in every sheet',()=>{
 const idle=standing(livingSheets.gruk.idle);
 for(const [state,clips] of Object.entries(actors.grukMotion.clips))assert.equal(clips[0].scale,.85,state);
 for(const state of newActions){
  const sheet=livingSheets.gruk[state];
  assert.deepEqual([sheet.frameWidth,sheet.frameHeight,...sheet.pivot],state==='fish'?[96,72,48,64]:[64,72,32,64],state);
  assert.deepEqual(sheet.rows,['south','west','east','north'],state);
  assert.deepEqual(sheet.mirrored,[],state);
  standing(sheet).forEach(({height,foot},row)=>{
   assert.ok(Math.abs(height-idle[row].height)<=3,`${state} row ${row}: ${height} against ${idle[row].height}`);
   assert.ok(Math.abs(foot)<=1,`${state} row ${row} stands ${foot} off the ground`);
  });
 }
});

test('every new action plays its own row and frames in four directions',()=>{
 const states=[...newActions.filter(state=>state!=='carry'),'reel'];
 [[0,1],[-1,0],[1,0],[0,-1]].forEach(([x,y],row)=>{
  for(const name of states){
   const gruk=state(actors.grukMotion),shown=new Set();
   gruk.face(x,y);assert.ok(gruk.act(name,800),name);
   for(let time=0;time<790;time+=10){const view=gruk.view();shown.add(view.frame);assert.equal(view.flip,false);gruk.update(10);}
   assert.ok([...shown].every(frame=>Math.floor(frame/4)===row),name);
   assert.equal(shown.size,actors.grukMotion.clips[name][0].columns,name);
  }
 });
});

test('Gruk never borrows another tool for his bow',()=>{
 assert.equal(state(actors.grukMotion).act('bow',500),false);
});

const bosses=['bristleback','broodmother','copperback-guardian','forgotten-sentinel'];
test('boss combat art uses its declared cells, ground line and the size of the walk',()=>{
 const wide={'broodmother/attack':160,'broodmother/hurt':152,'forgotten-sentinel/attack':144};
 for(const id of bosses){
  const motion=actors.creatureMotion(id),walk=motion.clips.walk[0];
  assert.deepEqual(walk.rows,['west','east'],id);
  for(const name of ['attack','hurt','death']){
   const sheet=livingSheets[id][name],width=wide[id+'/'+name]??128;
   assert.deepEqual([sheet.frameWidth,sheet.frameHeight,...sheet.pivot],[width,128,width/2,120],id+' '+name);
   assert.deepEqual(sheet.rows,['south','west','east','north']);assert.deepEqual(sheet.mirrored,[]);
   assert.equal(sheet.durations.length,sheet.columns);assert.equal(sheet.contact,name==='attack'?2:undefined);
   for(const {height,foot} of standing(sheet))assert.ok(Math.abs(foot)<=1&&height>=60&&height<=100,id+' '+name+' '+height+' '+foot);
  }
  for(const name of ['attack','contact','hurt','death'])assert.equal(motion.clips[name][0].scale,walk.scale,id+' '+name);
 }
});

test('a boss winds up for as long as the encounter says and strikes only when told',()=>{
 for(const id of bosses)for(const windup of [450,900,1400])[[0,1],[-1,0],[1,0],[0,-1]].forEach(([x,y],row)=>{
  const boss=state(actors.creatureMotion(id)),shown=[],cues=[],run=time=>{for(;time>0;time-=10){shown.push(boss.view().frame);cues.push(...boss.update(10).cues);}};
  boss.face(x,y);boss.locomote('run',1);boss.update(40);boss.locomote('idle');
  assert.ok(boss.act('attack',windup));run(windup+300);
  assert.deepEqual([...new Set(shown)],[row*4,row*4+1],'the windup waits for the encounter');
  assert.deepEqual(cues,[]);assert.equal(boss.act('hurt'),false,'a hit does not hide the warning');
  shown.length=0;assert.ok(boss.act('contact'));assert.equal(boss.view().frame,row*4+2,'the blow shows at once');
  run(400);assert.deepEqual([...new Set(shown)].slice(0,2),[row*4+2,row*4+3]);
  assert.deepEqual(cues,['strike']);assert.equal(boss.acting,undefined);
 });
});

test('boss hurt and defeat play once, defeat holds, and a new windup replaces recovery',()=>{
 for(const id of bosses){
  const boss=state(actors.creatureMotion(id)),shown=[];
  boss.act('hurt');boss.update(60);assert.ok(boss.act('attack',800),id);
  boss.act('contact');assert.equal(boss.act('hurt'),false);boss.update(200);assert.ok(boss.act('hurt'));
  assert.ok(boss.act('death'));
  for(let step=0;step<400;step++){shown.push(boss.view().column);boss.update(16);}
  assert.deepEqual([...new Set(shown)],[0,1,2,3]);assert.ok(shown.lastIndexOf(2)<shown.indexOf(3));
  assert.equal(boss.holding,true);
  for(const later of ['attack','contact','hurt'])assert.equal(boss.act(later),false,later);
 }
});

test('tools land when the reward does',()=>{
 for(const tool of ['pickaxe','gather','harvest']){
  const gruk=state(actors.grukMotion);let landed;
  gruk.act(tool,1200);
  for(let time=10;time<=1200;time+=10)if(gruk.update(10).cues.includes('strike'))landed=time;
  assert.ok(Math.abs(landed/1200-actors.gatherStrike)<=.02,tool+' '+landed);
 }
});

test('rest, sleep and defeat play once, hold, and are left backwards',()=>{
 for(const pose of ['rest','sleep','death']){
  const gruk=state(actors.grukMotion),down=[],up=[];
  gruk.act(pose);
  for(let step=0;step<600;step++){gruk.update(16);down.push(gruk.view().column);}
  assert.deepEqual([...new Set(down)],[0,1,2,3],pose);
  assert.equal(gruk.holding,true);
  assert.equal(down.lastIndexOf(2)<down.indexOf(3),true,pose+' does not replay');
  gruk.release(pose,400);gruk.release(pose,400);
  for(let step=0;step<40&&gruk.acting;step++){up.push(gruk.view().column);gruk.update(16);}
  assert.deepEqual([...new Set(up)],[3,2,1,0],pose);
  assert.equal(gruk.acting,undefined);
  assert.equal(gruk.view().state,'idle');
 }
});

test('walking off cuts the way up short and nothing sticks',()=>{
 const gruk=state(actors.grukMotion);
 gruk.act('rest');for(let step=0;step<100;step++)gruk.update(16);
 gruk.release('rest',360);gruk.interrupt();
 assert.equal(gruk.acting,'rest','a first moment of standing up is seen');
 gruk.update(160);gruk.interrupt();
 assert.equal(gruk.acting,undefined);
 gruk.act('sleep');for(let step=0;step<100;step++)gruk.update(16);
 gruk.interrupt();
 assert.equal(gruk.acting,undefined,'movement always wins over a pose left behind');
});

test('a hit shows over work, waits for a swing to land, and never hides defeat',()=>{
 const gruk=state(actors.grukMotion);
 gruk.act('pickaxe',1000);assert.ok(gruk.act('hurt',340));
 gruk.cancel();gruk.act('club',600);
 assert.equal(gruk.act('hurt',340),false);
 gruk.update(320);assert.ok(gruk.act('hurt',340));
 gruk.update(340);assert.equal(gruk.acting,undefined);
 assert.ok(gruk.act('rest'));assert.equal(gruk.act('hurt',340),false);
 assert.ok(gruk.act('death'));gruk.update(5000);
 for(const later of ['hurt','club','rest','sleep'])assert.equal(gruk.act(later),false,later);
 assert.equal(gruk.view().column,3);
});

test('carried logs stay in his arms through stops, turns and the last step',()=>{
 const gruk=state(actors.grukMotion),walk=actors.grukMotion.clips.walk[0],carry=actors.grukMotion.clips.carry[0];
 assert.equal(strideRate(carry,actors.grukMotion.gait,112),strideRate(walk,actors.grukMotion.gait,112));
 for(const [x,y] of [[0,1],[-1,0],[1,0],[0,-1]]){
  gruk.face(x,y);gruk.locomote('carry',1);
  for(let step=0;step<37;step++){assert.equal(gruk.view().clip.texture,'living-gruk-carry');gruk.update(16);}
  gruk.locomote('carry-rest');
  for(let step=0;step<40;step++){assert.equal(gruk.view().clip.texture,'living-gruk-carry');gruk.update(16);}
  assert.equal(gruk.view().state,'carry-rest');assert.equal(gruk.view().frame%4,0);
 }
});

test('the rod marks a line point on every pose it shows',()=>{
 for(const name of ['fish','reel','work-fishing','work-hooked']){
  const clip=actors.grukMotion.clips[name][0];
  assert.equal(clip.anchors.length,4);
  for(const row of clip.anchors){assert.equal(row.length,4);for(const [x,y] of row)assert.ok(x>=0&&x<96&&y>=0&&y<72);}
 }
});
