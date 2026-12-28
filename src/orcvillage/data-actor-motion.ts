import {livingSheets} from './data-living-motion';
import type {ActorMotion,Facing,Gait,MotionClip} from './systems/Motion';

/**
 * Which art plays for which actor. New sheets normally need only an import and, for a new species,
 * a gait here. Names and IDs belong to the game data; nothing in this file affects simulation.
 */
export const livingTexture=(actor:string,state:string)=>`living-${actor}-${state}`;

type ClipOptions=Partial<Pick<MotionClip,'columns'|'first'|'stride'|'fps'|'loop'|'weights'|'events'|'priority'|'interruptAt'|'sequence'|'ground'|'hold'|'anchors'|'reach'|'rest'>>;
function living(actor:string,state:string,scale:number,options:ClipOptions={}):MotionClip{
 const sheet=livingSheets[actor]?.[state];
 if(!sheet)throw new Error('No imported motion for '+actor+' '+state);
 return {texture:livingTexture(actor,state),frameWidth:sheet.frameWidth,frameHeight:sheet.frameHeight,columns:sheet.columns,
  rows:sheet.rows,pivot:sheet.pivot,fps:sheet.fps,loop:sheet.loop,rest:sheet.rest,scale,
  stride:sheet.columns,...options,...options.sequence&&{columns:options.sequence.length}};
}

/** Movement styles. Stride is measured in cell widths per cycle so cadence follows ground speed. */
export const gaits={
 hero:{stride:1.08,idle:'loop',idleRate:1,breathe:0},
 villager:{stride:1.15,idle:'rest',breathe:.012},
 stride:{stride:.95,idle:'rest',breathe:.014},
 prowl:{stride:1.15,idle:'rest',breathe:.014},
 hop:{stride:1.5,idle:'rest',breathe:.02},
 crawl:{stride:.85,idle:'rest',breathe:.018},
 slither:{stride:.9,idle:'loop',idleRate:.22,breathe:0},
 ooze:{stride:.8,idle:'loop',idleRate:.32,breathe:.02},
 fly:{stride:.7,idle:'loop',idleRate:1.1,breathe:0,hover:[7,1.6]},
 lumber:{stride:.9,idle:'rest',breathe:.016},
 portrait:{stride:1,idle:'rest',breathe:.01},
} satisfies Record<string,Gait>;
export type GaitName=keyof typeof gaits;

const cardinal:readonly Facing[]=['south','west','east','north'];
/** Tool strips drawn for the original Gruk: six frames per direction on the 48 by 56 cell. */
const tool=(name:string,options:ClipOptions={}):MotionClip=>({texture:'gruk-'+name,frameWidth:48,frameHeight:56,columns:6,
 rows:cardinal,pivot:[24,52],fps:12,loop:false,scale:.85,interruptAt:.2,events:{3:'strike'},...options});
const original=(first:number,columns:number,options:ClipOptions={}):MotionClip=>({texture:'gruk',frameWidth:48,frameHeight:56,
 columns,rows:cardinal,pivot:[24,52],fps:9,loop:true,scale:.85,stride:8,first,...options});
const gruk=(state:string,options?:ClipOptions)=>living('gruk',state,.85,options);

/** The gathering reward lands halfway through a swing, so the axe is drawn landing at .5. */
export const gatherStrike=.5;
const chopWeights=[.14,.36,.2,.3];
/** Four-pose work: ready, reach or lift, contact, recover. Contact starts with the reward. */
const work=(state:string,reach:number,options:ClipOptions={})=>
 gruk(state,{weights:chopWeights,events:{2:'strike'},interruptAt:.2,reach,...options});
/** Where the drawn float hangs on each rod pose, so the game's line can carry on from it. */
const rodLine:MotionClip['anchors']=[
 [[65,49],[64,19],[87,40],[72,50]],
 [[23,47],[19,20],[6,39],[21,47]],
 [[71,48],[72,20],[90,40],[74,49]],
 [[67,44],[73,16],[88,30],[68,42]],
];
const rod=(sequence:readonly number[],options:ClipOptions={})=>gruk('fish',{sequence,anchors:rodLine,...options});
/** Carried logs reuse the walking stride although their cell is wider. */
const carryGround=gaits.hero.stride*48;
/** Damage resolves on the button press, so guard and windup stay short and the blow carries the weight. */
const clubWeights=[.05,.19,.34,.42];

const waitingRod=tool('fish',{loop:true,fps:1.6,columns:3,first:3,stride:6,events:{}});

export const grukMotion:ActorMotion={
 id:'gruk',gait:gaits.hero,height:47,
 clips:{
  idle:[gruk('idle'),original(4,1)],
  walk:[gruk('walk'),original(0,4)],
  carry:[gruk('carry',{ground:carryGround,rest:[0,0,0,0]})],
  'carry-rest':[gruk('carry',{sequence:[0]})],
  chop:[work('chop',18),tool('chop')],
  // Damage resolves on the button press, so the windup is kept short.
  attack:[gruk('axe-attack',{weights:[.06,.16,.34,.44],events:{2:'strike'},priority:60,interruptAt:.5,reach:22}),tool('chop',{priority:60,interruptAt:.5})],
  club:[work('club',22,{weights:clubWeights,priority:60,interruptAt:.5}),tool('club',{priority:60,interruptAt:.5})],
  pickaxe:[work('pickaxe',18),tool('pickaxe')],gather:[work('gather',15),tool('gather')],
  harvest:[work('harvest',17),tool('harvest')],
  bucket:[gruk('bucket',{weights:[.16,.3,.26,.28],events:{1:'strike'},interruptAt:.45}),tool('bucket')],
  fish:[rod([0,1,2],{weights:[.16,.34,.5],events:{2:'cast'},interruptAt:.2}),tool('fish')],
  reel:[rod([2,1,3],{weights:[.24,.46,.3],interruptAt:.2}),tool('fish')],
  'work-fishing':[rod([3],{loop:true}),waitingRod],'work-hooked':[rod([2,3],{loop:true,fps:6}),waitingRod],
  hurt:[gruk('hurt',{weights:[.08,.34,.34,.24],priority:55,interruptAt:.45})],
  // These play once and hold. Player releases them, which plays the way back up.
  rest:[gruk('rest',{hold:true,priority:58})],
  sleep:[gruk('sleep',{hold:true,priority:58})],
  death:[gruk('death',{hold:true,priority:100,weights:[.16,.24,.22,.38]})],
 },
};

const residentScale=.38;
const residentActors:Readonly<Record<number,string>>={
 12001:'talla-reedhand',12002:'vasha-pitchbinder',12003:'brok-flintthumb',12004:'morga-bellkeeper',
 12005:'brena-waxhand',12006:'rusk-thornbinder',12007:'drega-reedcutter',12008:'korr-mosswise',
 12009:'nara-splitbark',12010:'thorn-stonewake',
};
/** Specialist work was drawn at a brisk review speed; these settle it to a working rhythm. */
const specialists:Readonly<Record<string,{jobs:readonly string[];clip:ClipOptions}>>={
 'talla-reedhand':{jobs:['food'],clip:{fps:2.6,weights:[.2,.3,.2,.3],events:{1:'strike'}}},
 'rusk-thornbinder':{jobs:['wood'],clip:{fps:3.4,weights:[.34,.26,.16,.24],events:{2:'strike'}}},
 'brok-flintthumb':{jobs:['stone','iron'],clip:{fps:3.4,weights:[.3,.28,.18,.24],events:{2:'strike'}}},
 'brena-waxhand':{jobs:['food'],clip:{fps:2.6,weights:[.32,.24,.22,.22],events:{2:'strike'}}},
};
export const workState=(job:string)=>'work-'+job;

function person(actor:string,scale=residentScale):ActorMotion{
 const clips:Record<string,readonly MotionClip[]>={walk:[living(actor,'walk',scale)]};
 const special=specialists[actor];
 for(const job of special?.jobs??[])clips[workState(job)]=[living(actor,'work',scale,special.clip)];
 return {id:actor,gait:gaits.villager,height:livingSheets[actor].walk.height,clips};
}
const people=new Map<string,ActorMotion>();
const personMotion=(actor:string)=>{
 let motion=people.get(actor);
 if(!motion){motion=person(actor);people.set(actor,motion);}
 return motion;
};

/** Ordinary recruits have no portrait or sheet of their own and keep the tinted orc stand-in. */
const recruitTints=[0xcdbc89,0xc0b2a0,0xcc9275,0xb1bd79];
const recruitScale=.64;
const shrink=(clip:MotionClip,options:ClipOptions={}):MotionClip=>({...clip,scale:recruitScale,loop:true,...options});
const recruitWork=(state:string,fps:number,options:ClipOptions={})=>
 grukMotion.clips[state].map((clip,index)=>shrink(clip,index?{fps:5}:{fps,...options}));
const recruitClips:ActorMotion['clips']={
 idle:grukMotion.clips.idle.map(clip=>shrink(clip)),walk:grukMotion.clips.walk.map(clip=>shrink(clip)),
 [workState('wood')]:grukMotion.clips.chop.map((clip,index)=>shrink(clip,{fps:index?5:3.4})),
 [workState('food')]:recruitWork('harvest',2.6),[workState('stone')]:recruitWork('pickaxe',3.4),
 [workState('iron')]:recruitWork('club',3.4,{weights:chopWeights}),
};
const recruits=recruitTints.map((tint,index):ActorMotion=>({id:'recruit-'+index,gait:gaits.hero,height:47,tint,clips:recruitClips}));

export const urgaMotion=personMotion('urga');
export const workerRoleMotion={guard:personMotion('role-guard'),fisher:personMotion('role-fisher'),cook:personMotion('role-cook')};

/** Named residents keep their own art. Recruits without any wear the guard role while posted. */
export function residentMotion(id:number,workplace?:string):ActorMotion{
 const named=residentActors[id];
 if(named)return personMotion(named);
 if(workplace==='barracks'||workplace==='tower')return workerRoleMotion.guard;
 return recruits[Math.abs(id)%recruits.length];
}
export const recruitFallback=(id:number)=>recruits[Math.abs(id)%recruits.length];

const townsfolk=new Map(Object.keys(livingSheets).flatMap(actor=>{
 const id=/^npc-(\d{3})-/.exec(actor)?.[1];
 return id?[[Number(id),actor] as const]:[];
}));
export const townsfolkIds=[...townsfolk.keys()];
/** Townsfolk without a full body stay on their portrait frame and never walk. */
export function townsfolkMotion(id:number,portraitFrame:string):ActorMotion{
 const actor=townsfolk.get(id);
 const portrait:MotionClip={texture:'npc',frameWidth:48,frameHeight:48,columns:1,rows:['south'],pivot:[24,48],
  fps:1,loop:true,scale:28/48,frameName:portraitFrame};
 if(!actor)return {id:'portrait-'+id,gait:gaits.portrait,height:48,clips:{idle:[portrait]}};
 const motion=personMotion(actor);
 return {...motion,clips:{walk:[...motion.clips.walk,portrait]}};
}

const species:Readonly<Record<string,readonly [gait:GaitName,scale?:number]>>={
 rabbit:['hop',.9],'red-fox':['prowl'],'meadow-deer':['prowl',1.1],'giant-rat':['prowl'],'wild-boar':['prowl',1.1],
 'forest-wolf':['prowl',1.1],'dire-wolf':['prowl',.8],'black-bear':['lumber'],
 'giant-hornet':['fly'],'venomfang-snake':['slither'],'forest-slime':['ooze'],
 'cave-spider':['crawl'],'giant-forest-spider':['crawl',1.1],'marsh-lurker':['crawl',.8],
 'goblin-scout':['stride'],'goblin-warrior':['stride',1.05],'goblin-berserker':['stride',1.1],
 'goblin-scavenger':['stride'],'goblin-archer':['stride'],'restless-skeleton':['stride',1.1],'grave-ghoul':['stride',1.1],
 'bandit-scout':['stride',1.15],'bandit-cutthroat':['stride',1.15],'bandit-enforcer':['stride',1.25],
 'young-treant':['lumber',1.2],'corrupted-treant':['lumber'],'mossback-troll':['lumber',.9],
 'rabbit-king':['hop',.95],'goblin-king':['stride',.95],'fenrir-the-white-fang':['prowl',1.2],
 bristleback:['prowl',.76],broodmother:['crawl',.76],'copperback-guardian':['lumber',.76],'forgotten-sentinel':['lumber',.76],
};
const creatureAliases:Readonly<Record<string,string>>={
 copperback:'copperback-guardian',goblin:'goblin-scout',bandit:'bandit-cutthroat',
};
/** The only drawn combat states so far. They come from the earlier reviewed wolf sheet. */
const wolfCombat=(first:number,columns:number,pivotY:number,options:ClipOptions):MotionClip=>({
 texture:'beyond-advanced-forest-wolf-combat',frameWidth:64,frameHeight:64,columns,rows:['west'],pivot:[32,pivotY],
 fps:12,loop:false,scale:.6,stride:4,first,...options});
const extraClips:Readonly<Record<string,ActorMotion['clips']>>={
 'forest-wolf':{
  contact:[wolfCombat(0,2,53,{priority:55})],
  hurt:[wolfCombat(2,1,56,{fps:7,priority:40})],
  death:[wolfCombat(2,2,56,{weights:[.3,.7],priority:100})],
 },
};
/** Plays some of a sheet's frames at their authored pace. */
function authored(actor:string,state:string,scale:number,frames:readonly number[],options:ClipOptions={}):MotionClip{
 const times=frames.map(frame=>livingSheets[actor][state].durations![frame]),total=times.reduce((sum,time)=>sum+time,0);
 return living(actor,state,scale,{sequence:frames,weights:times.map(time=>time/total),fps:frames.length*1000/total,...options});
}
/**
 * Combat clips for any creature whose sheets carry frame times. The attack is split at its contact frame:
 * the windup fills whatever time the encounter allows and waits there, and the blow follows the encounter's own hit.
 */
function combatClips(actor:string,scale:number):ActorMotion['clips']{
 const {attack,hurt,death}=livingSheets[actor],clips:Record<string,readonly MotionClip[]>={};
 const frames=(from:number,to:number)=>Array.from({length:to-from},(_,index)=>from+index);
 if(attack?.durations&&attack.contact){
  clips.attack=[authored(actor,'attack',scale,frames(0,attack.contact),{hold:true,priority:60})];
  clips.contact=[authored(actor,'attack',scale,frames(attack.contact,attack.columns),{priority:60,interruptAt:.45,events:{0:'strike'}})];
 }
 if(hurt?.durations)clips.hurt=[authored(actor,'hurt',scale,frames(0,hurt.columns),{priority:40,interruptAt:.5})];
 if(death?.durations)clips.death=[authored(actor,'death',scale,frames(0,death.columns),{priority:100,hold:true})];
 return clips;
}
const creatures=new Map<string,ActorMotion>();
export const creatureActor=(id:string)=>{
 const name=id.split('.').pop()!;
 return creatureAliases[name]??name;
};
export function creatureMotion(id:string):ActorMotion|undefined{
 const actor=creatureActor(id),entry=species[actor];
 if(!entry||!livingSheets[actor])return;
 let motion=creatures.get(actor);
 if(!motion){
  const [gait,size]=entry,sheet=livingSheets[actor].walk,scale=size??(sheet.frameWidth===32?1:sheet.frameWidth===64?.85:.76);
  motion={id:actor,gait:gaits[gait],height:sheet.height,clips:{walk:[living(actor,'walk',scale)],...combatClips(actor,scale),...extraClips[actor]}};
  creatures.set(actor,motion);
 }
 return motion;
}
export const livingCreatures=Object.keys(species);
