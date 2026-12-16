import {empty,type Stock} from './Economy';
import type {Recruit} from './Progression';
import {residentAssignments,workplaces,type VillageWorkplaces,type Workplace} from './Residents';

export const productionInterval=3_600_000;
const rarityBonus:Readonly<Record<string,number>>={Common:0,Uncommon:.15,Rare:.35,Epic:.6,Legendary:1};
type Status='Defense assignment'|'Ready for next cycle'|'No assigned worker'|'Workplace inaccessible'|'Needs stored food'|'Storage limit reached'|'Requires Urga';
type SiteResult={crew:Recruit[];eligible:Recruit[];rate:number;status:Status};

export function villageProduction(
 residents:readonly Recruit[],village:VillageWorkplaces,storage:Stock,urga:boolean,
 unreachable:(resident:Recruit,site:Workplace)=>boolean=()=>false,
){
 const sites=new Map<Workplace,SiteResult>();
 const output=empty(),bonuses=empty();
 let upkeep=0;
 for(const [site,crew] of residentAssignments(residents,village)){
  const {job,rate}=workplaces[site];
  const eligible=crew.filter(resident=>!unreachable(resident,site));
  if(!job){
   sites.set(site,{crew,eligible,rate:0,status:eligible.length?'Defense assignment':crew.length?'Workplace inaccessible':'No assigned worker'});
   continue;
  }
  const level=site==='yard'?village.yardLevel:site==='mill'?village.millLevel:1;
  const base=Math.floor(eligible.length*rate*(1+.1*(level-1)));
  const bonus=eligible.reduce((sum,resident)=>sum+(rarityBonus[resident.rarity]??0)*rate,0);
  output[job]+=base;bonuses[job]+=bonus;
  upkeep+=eligible.length;
  sites.set(site,{crew,eligible,rate:base+bonus,status:eligible.length?'Ready for next cycle':crew.length?'Workplace inaccessible':'No assigned worker'});
 }
 for(const job of ['wood','stone','iron','food'] as const)output[job]+=Math.floor(bonuses[job]);
 const canFund=urga&&storage.food>=upkeep;
 const next={...storage};
 const limited=new Set<keyof Stock>();
 let paid=upkeep;
 if(canFund)for(const job of ['wood','stone','iron'] as const){
  if(Number.isSafeInteger(next[job]+output[job]))next[job]+=output[job];
  else limited.add(job);
 }
 if(canFund){
  for(const [site,result] of sites){
   const job=workplaces[site].job;
   if(job&&limited.has(job))paid-=result.eligible.length;
  }
  next.food-=paid;
  if(Number.isSafeInteger(next.food+output.food))next.food+=output.food;
  else{
   limited.add('food');
   next.food+=sites.get('farm')!.eligible.length;
  }
 }
 for(const [site,result] of sites){
  if(!result.eligible.length)continue;
  const job=workplaces[site].job;
  if(!job)continue;
  if(!urga)result.status='Requires Urga';
  else if(!canFund)result.status='Needs stored food';
  else if(limited.has(job))result.status='Storage limit reached';
 }
 return {sites,output,next,upkeep,canFund,woodAwarded:canFund&&!limited.has('wood')?output.wood:0};
}
