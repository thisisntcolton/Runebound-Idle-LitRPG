import Phaser from 'phaser';
import type {Recruit} from '../systems/Progression';
import type {ResidentActivity,ResidentSchedule} from '../systems/ResidentSchedule';
import type {Resource} from '../systems/Economy';
import type {Point,RoutineSpec} from '../systems/AmbientRoutine';
import {workplaces} from '../systems/Residents';
import {villageCommons,villageProductionPlots} from '../systems/VillageLayout';
import {residentMotion,workState} from '../data-actor-motion';
import {AmbientActor,type Clear} from './AmbientActor';

type Person={actor:AmbientActor;definition:string;activity?:ResidentActivity;routine?:RoutineSpec;cargo?:Phaser.GameObjects.Image};
const cargoArt:Readonly<Record<Resource,string>>={wood:'wood',food:'berries',stone:'stone',iron:'iron-ore'};
const cargoKey=(job:Resource)=>'resident-cargo-'+job;
const chips:Readonly<Record<Resource,number>>={wood:0xb48a50,food:0x83b34e,stone:0xa3a39a,iron:0xf9b86a};

/** How far a person strolls while the schedule keeps them at one place. */
const strolls:Partial<Record<ResidentActivity,RoutineSpec>>={
 'Working':{range:[24,9],pause:[9000,17000],speed:34},
 'At the commons':{range:[9,6],pause:[5000,14000],speed:30},
 'At the stockpile':{range:[36,14],pause:[2500,6500],speed:36},
 'On guard duty':{range:[38,12],pause:[2500,6500],speed:36},
 'Keeping watch':{range:[30,8],pause:[4000,9000],speed:32},
 'Waiting for stored food':{range:[14,6],pause:[6000,12000],speed:28},
 'Storage limit reached':{range:[14,6],pause:[6000,12000],speed:28},
 'Requires Urga':{range:[14,6],pause:[6000,12000],speed:28},
};
/** Seats around the hearth, so an evening crowd forms a ring rather than a queue. */
function seat(index:number,anchor:Point):Point{
 const angle=index*2.4+.7,ring=index%3;
 return {x:villageCommons.fire.x+Math.cos(angle)*(50+ring*19)-anchor.x,y:villageCommons.fire.y+22+Math.sin(angle)*(25+ring*11)-anchor.y};
}
const hauling=(activity:ResidentActivity)=>activity==='Delivering';

export function preloadResidentCargo(scene:Phaser.Scene){
 const base=import.meta.env.BASE_URL+'assets/blackroot/beyond/icons/resources/';
 for(const [job,file] of Object.entries(cargoArt))scene.load.image(cargoKey(job as Resource),base+file+'.png');
}

/** Draws the settlement's roster. Positions and activities are read from the schedule, never written. */
export class ResidentActors {
 private people=new Map<number,Person>();

 constructor(private scene:Phaser.Scene){}

 update(visible:boolean,residents:readonly Recruit[],schedule:ResidentSchedule,now=0,delta=0,
  visitor?:{x:number;y:number},clear:Clear=()=>true){
  if(!visible){
   for(const {actor,cargo} of this.people.values()){actor.hide();cargo?.setVisible(false);}
   return;
  }
  const present=new Set(residents.map(resident=>resident.id));
  for(const id of this.people.keys())if(!present.has(id))this.remove(id);
  for(const [index,resident] of residents.entries()){
   const state=schedule.view(resident.id);
   if(!state)continue;
   const definition=residentMotion(resident.id,resident.workplace);
   let person=this.people.get(resident.id);
   if(person&&person.definition!==definition.id){this.remove(resident.id);person=undefined;}
   if(!person){
    person={actor:new AmbientActor(this.scene,definition,resident.id,state.position),definition:definition.id};
    this.people.set(resident.id,person);
    person.actor.art.onCue=()=>this.strike(resident.id);
   }
   if(state.moving)person.activity=undefined;
   else if(person.activity!==state.activity){
    person.activity=state.activity;
    const stroll=strolls[state.activity];
    person.routine=stroll&&state.activity==='At the commons'?{...stroll,around:seat(index,state.position)}:stroll;
   }
   const working=state.activity==='Working',site=resident.workplace&&workplaces[resident.workplace].job?resident.workplace:undefined;
   person.actor.update(now,delta,{
    anchor:state.position,travelling:state.moving,visitor:working?undefined:visitor,brief:true,routine:person.routine,
    state:working?workState(resident.job):undefined,
    facing:working&&site?villageProductionPlots[site as keyof typeof villageProductionPlots]:
     state.activity==='At the commons'?villageCommons.fire:undefined,
   },clear);
   this.carry(person,hauling(state.activity)&&state.moving&&!!site?resident.job:undefined);
  }
 }

 /** Goods on the shoulder make a delivery readable from across the village. */
 private carry(person:Person,job?:Resource){
  if(!job||!this.scene.textures.exists(cargoKey(job))){person.cargo?.setVisible(false);return;}
  const {sprite,art}=person.actor;
  person.cargo??=this.scene.add.image(0,0,cargoKey(job)).setScale(.5);
  if(person.cargo.texture.key!==cargoKey(job))person.cargo.setTexture(cargoKey(job));
  const back=art.motion.side==='west'?5:-5;
  person.cargo.setPosition(sprite.x+back,sprite.y-art.headroom*.62).setDepth(sprite.depth+.1).setVisible(true);
 }

 /** Chips and sparks fall with the drawn stroke. Output is unrelated and stays with production. */
 private strike(id:number){
  const actor=this.people.get(id)?.actor,resident=actor&&actor.sprite;
  if(!resident||!this.scene.cameras.main.worldView.contains(resident.x,resident.y))return;
  const job=this.jobOf(actor);
  if(!job)return;
  const side=actor.art.motion.side==='west'?-1:1;
  for(let index=0;index<3;index++){
   const chip=this.scene.add.rectangle(resident.x+side*10,resident.y-5,1.6,1.6,chips[job]).setDepth(resident.depth+.2);
   this.scene.tweens.add({targets:chip,x:chip.x+Phaser.Math.Between(-7,7),y:chip.y-Phaser.Math.Between(3,11),alpha:0,
    duration:320,onComplete:()=>chip.destroy()});
  }
 }
 private jobOf(actor:AmbientActor){
  const state=actor.art.motion.view()?.state??'';
  return (Object.keys(chips) as Resource[]).find(job=>state===workState(job));
 }

 private remove(id:number){
  const person=this.people.get(id);
  person?.actor.destroy();person?.cargo?.destroy();
  this.people.delete(id);
 }
 destroy(){for(const id of [...this.people.keys()])this.remove(id);}
}
