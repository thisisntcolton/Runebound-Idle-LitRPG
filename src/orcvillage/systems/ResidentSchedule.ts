import {creaturePath,nearestCreatureTile} from './CreatureNavigation';
import type {Recruit} from './Progression';
import type {Workplace} from './Residents';
import {raidRules} from './VillageRaid';
import {hutPlot,villageCommons,villageProductionPlots} from './VillageLayout';

type Point={x:number;y:number};
type Blocked=(x:number,y:number)=>boolean;
type Destination='rally'|'watch'|'shelter'|'home'|'work'|'stockpile'|'commons';
export type ResidentActivity='Moving to shelter'|'Sheltering at the commons'|'Heading to rally'|'Holding rally'|'Heading to watch'|'Keeping watch'|'On guard duty'|'Resting'|'Traveling to work'|'Working'|'Delivering'|'At the stockpile'|'Returning to rest'|'At the commons'|'Waiting for stored food'|'Workplace inaccessible'|'Storage limit reached'|'Requires Urga';
export const residentHours={communalStart:390,workStart:450,deliver:1020,communalEvening:1080,rest:1230};
const bounds={left:22,right:698,top:112,bottom:922};
const speed=56;
const near=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);

export function residentDestination(id:number,minute:number,working:boolean):Destination{
 const hour=(minute+1440-((Math.abs(id)%9)*5))%1440;
 if(hour<residentHours.communalStart||hour>=residentHours.rest)return 'home';
 if(!working||hour<residentHours.workStart||hour>=residentHours.communalEvening)return 'commons';
 return hour>=residentHours.deliver?'stockpile':'work';
}

export function residentPath(from:Point,target:Point,blocked:Blocked){
 const invalid=(x:number,y:number)=>x<bounds.left||x>bounds.right||y<bounds.top||y>bounds.bottom||blocked(x,y);
 return creaturePath(from,target,invalid,bounds);
}

export function residentStepClear(from:Point,to:Point,blocked:Blocked){
 const steps=Math.ceil(near(from,to));
 for(let step=1;step<=steps;step++){
  const fraction=step/steps;
  if(blocked(from.x+(to.x-from.x)*fraction,from.y+(to.y-from.y)*fraction))return false;
 }
 return true;
}

type Movement={position:Point;goal?:Destination;site?:Workplace;waypoints:Point[];retry:number;failedFor?:Destination;workBlocked?:boolean;arrived?:boolean;moving:boolean;activity:ResidentActivity};
export type ResidentView=Readonly<Pick<Movement,'position'|'moving'|'activity'>>;

export class ResidentSchedule {
 private states=new Map<number,Movement>();
 private cursor=0;
 pathRequests=0;

 invalidateRoutes(){
  for(const state of this.states.values()){
   state.waypoints=[];state.retry=0;state.arrived=false;state.failedFor=undefined;
  }
 }
 view(id:number):ResidentView|undefined{return this.states.get(id);}
 unreachable(id:number,site:Workplace){
  const state=this.states.get(id);
  return state?.site===site&&!!state.workBlocked;
 }

 update(residents:readonly Recruit[],sites:ReadonlyMap<number,Workplace>,minute:number,huts:number,foodAvailable:boolean,
  now:number,delta:number,blocked:Blocked,halted?:ReadonlyMap<Workplace,ResidentActivity>,raidActive=false){
  const ids=new Set(residents.map(person=>person.id));
  for(const id of this.states.keys())if(!ids.has(id))this.states.delete(id);
  let budget=1;
  for(let offset=0;offset<residents.length;offset++){
   const index=(this.cursor+offset)%residents.length,person=residents[index],site=sites.get(person.id);
   const hut=hutPlot(index%Math.max(1,huts));
   const home={x:hut.x+((index%5)-2)*6,y:hut.y+30};
   const target=site?villageProductionPlots[site]:undefined;
   const work=target?{x:target.x+(index%7-3)*7,y:target.y+30+Math.floor(index%21/7)*7}:home;
   const commons={x:villageCommons.fire.x+((index%9)-4)*10,y:446+Math.floor(index%27/9)*13};
   const delivery={x:villageCommons.stock.x+(index%7-3)*7,y:villageCommons.stock.y+23};
   const scheduled=residentDestination(person.id,minute,!!site);
   const defensive=site==='barracks'||site==='tower';
   const goal=raidActive?(site==='barracks'?'rally':site==='tower'?'watch':'shelter'):
    scheduled==='stockpile'?(defensive?'work':!foodAvailable||(site&&halted?.has(site))?'commons':'stockpile'):scheduled;
   const rally={x:raidRules.rally.x+(index%5-2)*10,y:raidRules.rally.y+20};
   const destination={home,work,commons,stockpile:delivery,rally,watch:work,shelter:commons}[goal];
   let state=this.states.get(person.id);
   if(!state){
    const position=nearestCreatureTile(home,blocked,64,bounds)??nearestCreatureTile(commons,blocked,64,bounds);
    if(!position)continue;
    state={position,waypoints:[],retry:0,moving:false,activity:'Resting'};
    this.states.set(person.id,state);
   }
   if(state.site!==site||state.goal!==goal){
    if(state.site!==site){state.failedFor=undefined;state.workBlocked=false;}
    state.site=site;state.goal=goal;state.waypoints=[];state.retry=0;state.arrived=false;
   }
   if(blocked(state.position.x,state.position.y)){
    const safe=nearestCreatureTile(state.position,blocked,48,bounds);
    if(!safe){state.moving=false;state.failedFor=goal;state.activity='Workplace inaccessible';continue;}
    state.position=safe;state.waypoints=[];state.retry=0;state.arrived=false;
   }
   const distance=near(state.position,destination);
   if(!state.arrived&&!state.waypoints.length&&distance>2&&budget&&now>=state.retry){
    budget--;this.pathRequests++;
    const path=residentPath(state.position,destination,blocked);
    if(path){
     state.waypoints=path;
     if(state.failedFor===goal)state.failedFor=undefined;
     if(goal==='work')state.workBlocked=false;
     // Fitted destinations can be a few units from the original work marker.
     state.retry=now+4000;
    }else{
     state.failedFor=goal;state.retry=now+8000+Math.abs(person.id)%1500;
     if(goal==='work')state.workBlocked=true;
    }
   }
   const next=state.waypoints[0];
   state.moving=false;
   if(next){
    const length=near(state.position,next),step=speed*Math.min(delta,100)/1000;
    const scale=length?Math.min(1,step/length):1;
    const x=state.position.x+(next.x-state.position.x)*scale,y=state.position.y+(next.y-state.position.y)*scale;
    if(!residentStepClear(state.position,{x,y},blocked)){state.waypoints=[];state.retry=now+300;}
    else{
     state.position={x,y};state.moving=length>0;
     if(scale===1){state.waypoints.shift();state.arrived=!state.waypoints.length;}
    }
   }
   const away=!state.arrived&&near(state.position,destination)>2;
   state.activity=state.failedFor===goal?'Workplace inaccessible':
    goal==='rally'?(away?'Heading to rally':'Holding rally'):
    goal==='watch'?(away?'Heading to watch':'Keeping watch'):
    goal==='shelter'?(away?'Moving to shelter':'Sheltering at the commons'):
    goal==='home'?(away?'Returning to rest':'Resting'):
    goal==='work'?(away?'Traveling to work':site==='barracks'?'On guard duty':site==='tower'?'Keeping watch':(site&&halted?.get(site))||(foodAvailable?'Working':'Waiting for stored food')):
    goal==='stockpile'?(away?'Delivering':'At the stockpile'):'At the commons';
  }
  if(residents.length)this.cursor=(this.cursor+1)%residents.length;
 }
}
