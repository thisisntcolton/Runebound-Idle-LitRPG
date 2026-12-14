import {createGameNarrator} from '../../shared/narrative/game.js';
import {PATHS} from '../data/paths.js';
import {pathType} from '../data/progression.js';
const narrator=createGameNarrator('lineage',[
  {id:'lineage.risk.success',event:'life-choice',outcome:'success',tag:'risk',text:'Taking the chance paid off this time.'},
  {id:'lineage.risk.failure',event:'life-choice',outcome:'failure',tag:'risk',text:'This time, the risk did not pay off.'},
],{id:'life-journal',tone:'reflective'});
export const registerLineageNarration=pack=>narrator.register(pack);

export function snapshotLife(c,discovered){
  const life=c.life;
  return {money:c.money,health:c.stats.health,children:c.children.length,jobId:life?.job?.id,
    occupation:life?.job?.name,retired:life?.retired,credentials:new Set(life?.education.credentials),
    people:new Map(life?.people.map(person=>[person.id,{...person}])),achievements:new Set(Object.keys(discovered))};
}

const signedOutcome=(delta,up,down)=>delta>0?up:down;
export function lineageEvent(c,type,outcome,source,metadata={},target){
  return {type,outcome,tags:[source],actor:{name:[c.firstName,c.lastName].filter(Boolean).join(' '),role:'player'},
    target,history:{year:c.year,age:c.age,stage:c.stage},metadata:{occupation:c.life?.job?.name,...metadata}};
}
export function lifeOutcomeEvents(c,before,discovered,source,optionId){
  const after=snapshotLife(c,discovered);
  const events=[];
  const add=(type,outcome,metadata,target)=>events.push(lineageEvent(c,type,outcome,source,metadata,target));
  for(const credential of after.credentials) if(!before.credentials.has(credential)) add('education','completed',{credential});
  if(after.jobId&&after.jobId!==before.jobId) add('employment','started',{jobId:after.jobId});
  if(before.jobId&&!after.jobId&&!after.retired) add('employment','ended',{jobId:before.jobId,previousOccupation:before.occupation});
  if(after.jobId&&after.jobId===before.jobId&&after.occupation!==before.occupation&&source==='season') add('employment','promoted',{jobId:after.jobId,previousOccupation:before.occupation});
  if(after.retired&&!before.retired) add('retirement','retired',{previousOccupation:before.occupation});
  const cashDelta=after.money-before.money;
  const healthDelta=after.health-before.health;
  if(cashDelta) add('finance',signedOutcome(cashDelta,'gain','loss'),{cashDelta,balance:after.money});
  if(healthDelta) add('health',signedOutcome(healthDelta,'improved','declined'),{healthDelta,health:after.health});
  if(after.children>before.children) add('parenthood','birth',{children:after.children,births:after.children-before.children});
  if(optionId){
    const id=optionId.split(':')[1];
    const person=[...after.people.values()].find(entry=>String(entry.id)===id);
    const prior=person&&before.people.get(person.id);
    if(prior){
      const target={id:person.id,name:person.name,role:person.role};
      const metadata={relationshipScore:person.score,previousRole:prior.role};
      if(person.role!==prior.role) add('relationship',person.role==='Spouse'?'married':person.role==='Ex-spouse'?'divorced':'changed',metadata,target);
      else if(person.score!==prior.score) add('relationship',signedOutcome(person.score-prior.score,'strengthened','weakened'),metadata,target);
    }
  }
  for(const id of after.achievements){
    const definition=PATHS[Number(id)-1];
    if(!before.achievements.has(id)&&definition&&pathType(definition)==='earned') add('achievement','unlocked',{achievementId:Number(id),achievementName:definition.name});
  }
  return events;
}
export const describeLineageEvent=event=>narrator.selectResolved(event);

export function describeResolvedRisk(event,passed,character) {
  if(typeof passed!=='boolean') return null;
  return narrator.select({type:'life-choice',outcome:passed?'success':'failure',tags:['risk'],
    history:{stage:character.stage,year:character.year},metadata:{eventId:event.id}});
}
