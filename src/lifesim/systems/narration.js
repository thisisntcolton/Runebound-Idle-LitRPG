import {createGameNarrator} from '../../shared/narrative/game.js';
const narrator=createGameNarrator('lineage',[
  {id:'lineage.risk.success',event:'life-choice',outcome:'success',tag:'risk',text:'Taking the chance paid off this time.'},
  {id:'lineage.risk.failure',event:'life-choice',outcome:'failure',tag:'risk',text:'This time, the risk did not pay off.'},
],{id:'life-journal',tone:'reflective'});
export function describeResolvedRisk(event,passed,character) {
  if(typeof passed!=='boolean') return null;
  return narrator.select({type:'life-choice',outcome:passed?'success':'failure',tags:['risk'],
    history:{stage:character.stage,year:character.year},metadata:{eventId:event.id}});
}
