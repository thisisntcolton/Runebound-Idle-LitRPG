import {resources,type Resource} from './Economy';
import {skills,skillId,skillActivities,skillMilestones,fieldTechniques,rareDiscoveries,specialistGear,challenges,grandmasters,achievements,milestoneLevels,
 type Activity,type Skill,type SkillEffect,type Criterion,type Challenge,type Discovery,type Reward} from './SkillCatalog';

export const maxSkillXP=10_000_000;
export const threshold=(level:number)=>Math.round(maxSkillXP*Math.pow((level-1)/98,3.5));
export function level(xp:number){let l=1;while(l<99&&xp>=threshold(l+1))l++;return l;}
export interface TribeProgress {
 actions:Partial<Record<Skill,number>>;
 activities:Record<string,number>;
 gathered:Partial<Record<Resource,number>>;
 discoveries:string[];
 claimed:string[];
}
export interface SkillRecord {
 xp:Partial<Record<Skill,number>>;
 owned:string[];
 equipped:Record<string,string>;
 tribe?:TribeProgress;
}
const discoveryIds=new Set(rareDiscoveries.map(row=>row.id));
const rewardIds=new Set([...challenges,...grandmasters].map(row=>row.id));
const knownActivities=new Set(skills.map(skill=>activityId(skill,skillActivities[skill])));
export function activityId(skill:Skill,activity:Activity){return skillId(skill)+'.'+activity;}
const count=(value:unknown)=>typeof value==='number'&&Number.isSafeInteger(value)?Math.max(0,value):0;
const ids=(input:unknown,allowed:Set<string>)=>Array.isArray(input)?[...new Set(input.filter((id):id is string=>typeof id==='string'&&allowed.has(id)))]:[];

export function restoreTribe(raw?:Partial<TribeProgress>):TribeProgress {
 const actions:TribeProgress['actions']={};
 const activities:TribeProgress['activities']={};
 for(const skill of skills) {const value=count(raw?.actions?.[skill]);if(value)actions[skill]=value;}
 for(const id of knownActivities) {const value=count(raw?.activities?.[id]);if(value)activities[id]=value;}
 const gathered:TribeProgress['gathered']={};
 for(const resource of resources){const value=count(raw?.gathered?.[resource]);if(value)gathered[resource]=value;}
 return {actions,activities,gathered,discoveries:ids(raw?.discoveries,discoveryIds),claimed:ids(raw?.claimed,rewardIds)};
}

export function recordTraining(record:SkillRecord,skill:Skill,amount=1){
 const state=record.tribe??=restoreTribe();
 const id=activityId(skill,skillActivities[skill]);
 state.actions[skill]=Math.min(Number.MAX_SAFE_INTEGER,(state.actions[skill]??0)+count(amount));
 state.activities[id]=Math.min(Number.MAX_SAFE_INTEGER,(state.activities[id]??0)+count(amount));
}

export function recordGathered(record:SkillRecord,resource:Resource,quantity:number){
 const state=record.tribe??=restoreTribe();
 state.gathered[resource]=Math.min(Number.MAX_SAFE_INTEGER,(state.gathered[resource]??0)+count(quantity));
}

export function skillEffect(record:SkillRecord,skill:Skill,effect:SkillEffect){
 const current=level(record.xp[skill]??0);
 const milestonesBonus=skillMilestones.filter(row=>row.skill===skill&&row.level<=current&&row.effect===effect)
  .reduce((total,row)=>total+(row.amount??0),0);
 const gearBonus=Math.max(0,...specialistGear.filter(row=>row.skill===skill&&row.level<=current&&record.equipped[row.slot]===row.id)
   .map(row=>row.modifiers[effect]??0));
 return Math.min(effect==='discovery'?.75:.25,milestonesBonus+gearBonus);
}

export function fieldTrainingXP(record:SkillRecord,skill:Skill,source:string,difficulty:number){
 const current=level(record.xp[skill]??0);
 return Math.max(0,...fieldTechniques.filter(row=>row.skill===skill&&row.source===source&&current>=row.level&&difficulty>=row.minimum).map(row=>row.bonusXP));
}

export function addSkillXP(record:SkillRecord,skill:Skill,base:number,otherBonus=0){
 const previous=record.xp[skill]??0;
 const amount=Math.max(0,Math.round(base*(1+otherBonus+skillEffect(record,skill,'xp'))));
 record.xp[skill]=Math.min(maxSkillXP,previous+amount);
 return level(previous);
}

export interface DiscoveryContext {skill:Skill;activity:Activity;region:number;source?:string;toolLevel?:number}
const discoveryDice=new Uint32Array(1);
function discoveryRandom(){return globalThis.crypto.getRandomValues(discoveryDice)[0]/0x100000000;}
export function rollSkillDiscovery(record:SkillRecord,context:DiscoveryContext,random=discoveryRandom):Discovery|undefined {
 const current=level(record.xp[context.skill]??0);
 const state=record.tribe??=restoreTribe();
 let multiplier:number|undefined;
 for(const row of rareDiscoveries){
  if(state.discoveries.includes(row.id)||row.skill!==context.skill||row.activity!==context.activity||current<row.level)continue;
  if(row.regions&&!row.regions.includes(context.region)||row.source!==undefined&&row.source!==context.source||
    row.toolLevel!==undefined&&(context.toolLevel??0)<row.toolLevel)continue;
  multiplier??=1+skillEffect(record,context.skill,'discovery');
  if(random()<Math.min(1,row.chance*multiplier)){
   state.discoveries.push(row.id);
   return row;
  }
 }
 return undefined;
}

export function criterionProgress(record:SkillRecord,skill:Skill,criterion:Criterion,regions:number){
 switch(criterion.kind){
  case 'level':return {current:level(record.xp[criterion.skill??skill]??0),target:criterion.value,label:(criterion.skill??skill)+' level'};
  case 'actions':return {current:record.tribe?.actions[criterion.skill??skill]??0,target:criterion.value,label:(criterion.skill??skill)+' actions'};
  case 'activity':return {current:record.tribe?.activities[criterion.id]??0,target:criterion.value,label:criterion.id};
  case 'resource':return {current:record.tribe?.gathered[criterion.resource]??0,target:criterion.value,label:criterion.resource+' gathered'};
  case 'regions':return {current:regions,target:criterion.value,label:'regions discovered'};
  case 'discovery':return {current:Number(record.tribe?.discoveries.includes(criterion.id)??false),target:1,label:rareDiscoveries.find(row=>row.id===criterion.id)?.name??criterion.id};
 }
}

export function requirementsMet(record:SkillRecord,skill:Skill,objectives:readonly Criterion[],regions:number){
 return objectives.every(criterion=>{const {current,target}=criterionProgress(record,skill,criterion,regions);return current>=target;});
}
export function grandmasterReady(record:SkillRecord,skill:Skill){
 return level(record.xp[skill]??0)===99&&challenges.filter(row=>row.skill===skill).every(row=>record.tribe?.claimed.includes(row.id));
}

export function masteryClaim(record:SkillRecord,id:string,regions:number):Reward|undefined {
 if(record.tribe?.claimed.includes(id))return undefined;
 const challenge=challenges.find(row=>row.id===id);
 if(challenge)return requirementsMet(record,challenge.skill,challenge.objectives,regions)?challenge.reward:undefined;
 const grandmaster=grandmasters.find(row=>row.id===id);
 return grandmaster&&grandmasterReady(record,grandmaster.skill)?{kind:'title',title:grandmaster.title}:undefined;
}

export function stageMasteryClaim<T extends SkillRecord>(record:T,id:string,regions:number){
 const reward=masteryClaim(record,id,regions);
 if(!reward)return null;
 const tribe=restoreTribe(record.tribe);
 tribe.claimed.push(id);
 const owned=reward.kind==='gear'?[...new Set([...record.owned,reward.itemId])]:record.owned;
 return {progression:{...record,tribe,owned},reward};
}

export const skillAchievementCount=(record:SkillRecord,regions:number)=>achievements.filter(row=>requirementsMet(record,row.skill,row.objectives,regions)).length;

export function validateSkillCatalog(validMaterial:(id:string)=>boolean){
 const knownSkills=new Set(skills);
 const gearIds=new Set(specialistGear.map(row=>row.id));
 const stable=(id:string)=>/^[a-z][a-z0-9.-]*$/.test(id);
 const unique=(rows:readonly {id:string}[])=>new Set(rows.map(row=>row.id)).size===rows.length&&rows.every(row=>stable(row.id));
 const positive=(n:number)=>Number.isSafeInteger(n)&&n>0;
 const effectSupported=(skill:Skill,effect:SkillEffect)=>{
  switch(effect){
   case 'speed':case 'yield':return skill==='Woodcutting'||skill==='Mining';
   case 'craft':return skill==='Leatherworking'||skill==='Smithing';
   case 'discovery':return rareDiscoveries.some(row=>row.skill===skill);
   case 'xp':return true;
   case 'recruit-cost':return skill==='Stewardship';
   default:return false;
  }
 };
 const criteria=(rows:readonly Criterion[])=>rows.length>0&&rows.every(row=>
  row.kind==='discovery'?discoveryIds.has(row.id):
   positive(row.value)&&(row.kind==='activity'?knownActivities.has(row.id):
   row.kind==='resource'?resources.includes(row.resource):row.kind==='regions'?row.value<=11:(!row.skill||knownSkills.has(row.skill))&&(row.kind!=='level'||row.value<=99)));
 const validReward=(reward:Reward)=>reward.kind==='title'?!!reward.title:reward.kind==='gear'?gearIds.has(reward.itemId):
  validMaterial(reward.itemId)&&positive(reward.quantity);
 if(!unique([...rareDiscoveries,...challenges,...achievements,...grandmasters,...specialistGear]))throw Error('Duplicate or invalid skill content IDs');
 if(new Set(skillMilestones.map(row=>row.skill+':'+row.level)).size!==skillMilestones.length||skillMilestones.some(row=>
  !knownSkills.has(row.skill)||!milestoneLevels.includes(row.level)||!row.label||
  (row.effect===undefined?row.amount!==undefined:!effectSupported(row.skill,row.effect)||!(row.amount&&row.amount>0&&row.amount<=.75))))throw Error('Invalid milestone');
 if(rareDiscoveries.some(row=>!knownSkills.has(row.skill)||row.activity!==skillActivities[row.skill]||
  !positive(row.level)||row.level>99||!(row.chance>0&&row.chance<=1)||!positive(row.quantity)||!validMaterial(row.itemId)||
  row.toolLevel!==undefined&&(!positive(row.toolLevel)||row.toolLevel>70)||
  row.regions?.some(region=>!Number.isInteger(region)||region<0||region>10)))throw Error('Invalid rare discovery');
 if(challenges.some((row:Challenge)=>!knownSkills.has(row.skill)||!criteria(row.objectives)||!validReward(row.reward))||
  achievements.some(row=>!knownSkills.has(row.skill)||!criteria(row.objectives))||
  specialistGear.some(row=>!knownSkills.has(row.skill)||!positive(row.level)||row.level>99||
   Object.entries(row.modifiers).some(([effect,amount])=>!effectSupported(row.skill,effect as SkillEffect)||!(amount>0&&amount<=.75))))throw Error('Invalid skill progression content');
}
