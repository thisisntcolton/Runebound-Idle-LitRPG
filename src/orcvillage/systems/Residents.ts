import {empty, resources, type Building, type Resource, type Stock} from './Economy';
import type {Recruit} from './Progression';

export const workplaces = {
 yard:{name:'Lumber Yard', job:'wood', tool:'Lumber tools', rate:30},
 mill:{name:'Lumber Mill', job:'wood', tool:'Mill tools', rate:30},
 farm:{name:'Farm', job:'food', tool:'Farm tools', rate:25},
 quarry:{name:'Quarry', job:'stone', tool:'Quarry tools', rate:20},
 smith:{name:'Smithy', job:'iron', tool:'Smithy tools', rate:10},
 barracks:{name:'Barracks',job:undefined,tool:'Guard',rate:0},
 tower:{name:'Watchtower',job:undefined,tool:'Lookout',rate:0},
} as const;

export type Workplace=keyof typeof workplaces;
export type ResidentOrigin='legacy'|'local'|'visitor'|'frontier';
export type VillageWorkplaces={
 built:readonly Building[];
 yardLevel:number;
 millLevel:number;
 housing:number;
};

export const workplaceIds=Object.keys(workplaces) as Workplace[];
export function isWorkplace(value:unknown):value is Workplace {
 return typeof value==='string'&&Object.hasOwn(workplaces,value);
}
export function workplaceCapacity(site:Workplace,village:VillageWorkplaces){
 if(!village.built.includes(site))return 0;
 if(site==='barracks')return 2;
 if(site==='tower')return 1;
 if(site==='yard')return village.yardLevel;
 if(site==='mill')return 2+village.millLevel;
 return village.housing;
}

export function residentAssignments(residents:readonly Recruit[],village:VillageWorkplaces){
 const bySite=new Map<Workplace,Recruit[]>(workplaceIds.map(site=>[site,[]]));
 for(const resident of residents){
  const site=resident.workplace;
  if(!site||(workplaces[site].job&&workplaces[site].job!==resident.job))continue;
  const workers=bySite.get(site)!;
  if(workers.length<workplaceCapacity(site,village))workers.push(resident);
 }
 return bySite;
}

export function workerTotals(residents:readonly Recruit[],village:VillageWorkplaces):Stock {
 const counts=empty();

 for(const [site,workers] of residentAssignments(residents,village)){
  const job=workplaces[site].job;
  if(job)counts[job]+=workers.length;
 }
 return counts;
}

export function moveResident(residents:readonly Recruit[],id:number,site:Workplace|undefined,village:VillageWorkplaces){
 const resident=residents.find(person=>person.id===id);
 if(!resident||site===resident.workplace)return undefined;
 if(site&&residentAssignments(residents,village).get(site)!.length>=workplaceCapacity(site,village))return undefined;
 return residents.map(person=>person===resident?{...person,workplace:site,job:(site&&workplaces[site].job)||person.job}:person);
}

const localNames=['Barka','Dorga','Kella','Murn','Ogra','Rusk','Shava','Torga','Vek','Zura'];
export function localResident(residents:readonly Recruit[],job:Resource,origin:ResidentOrigin,day?:number):Recruit{
 const id=residents.reduce((lowest,person)=>Math.min(lowest,person.id),0)-1;
 const name=localNames[(-id-1)%localNames.length]+' '+['Ashhand','Oakstep','Stonebrow','Ironroot','Reedward'][Math.floor((-id-1)/localNames.length)%5];
 return {id,name,job,rarity:'Common',trait:'Steady',relationship:0,origin,joinedDay:day};
}

export function availableWorkplace(residents:readonly Recruit[],job:Resource,village:VillageWorkplaces){
 const assignments=residentAssignments(residents,village);
 return workplaceIds.find(site=>workplaces[site].job===job&&assignments.get(site)!.length<workplaceCapacity(site,village));
}

export function migrateResidents(saved:readonly Recruit[],counts:Stock,village:VillageWorkplaces,version?:number):Recruit[]{
 const occupied=new Set<number>();
 const residents=saved.flatMap(resident=>{
  if(!Number.isSafeInteger(resident.id)||occupied.has(resident.id))return [];
  occupied.add(resident.id);
  return [{...resident,origin:resident.origin??'legacy',
   workplace:version===1&&isWorkplace(resident.workplace)?resident.workplace:undefined} as Recruit];
 });
 if(version===1)return residents;
 for(const job of resources){
  const matching=residents.filter(resident=>resident.job===job);
  // No supported village layout can house more than 281 inhabitants.
  for(let i=0;i<Math.min(281,counts[job]);i++){
   const person=matching[i]??localResident(residents,job,'legacy');
   person.workplace=availableWorkplace(residents,job,village);
   if(i>=matching.length)residents.push(person);
  }
 }
 return residents;
}
