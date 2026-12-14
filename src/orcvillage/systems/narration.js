import {createGameNarrator} from '../../shared/narrative/game.js';
import {createNarrationBatches} from '../../shared/narrative/batch.js';
const collect=createNarrationBatches();
const narrator=createGameNarrator('blackroot',[
  {id:'blackroot.gather.first_tree',event:'gather',outcome:'collected',tag:'milestone/first-tree',text:'That first tree finally gave way.'},
],{id:'gruk',tone:'plainspoken'});
export const registerBlackrootNarration=pack=>narrator.register(pack);
export const blackrootEvents={
  woodcutting:['gather','collected',true], mining:['gather','collected',true],
  fishing:['gather','collected',true], farming:['gather','collected',true],
  foraging:['gather','collected',true], hunting:['combat','victory',true],
  combat:['combat','victory',true], cooking:['cooking','prepared',true],
  crafting:['crafting','crafted',true], construction:['construction','built'],
  skill:['progression','advanced'], village:['milestone','reached'],
  discovery:['discovery','discovered'], recruitment:['recruitment','recruited'],
};
export function blackrootEvent(source,region,metadata) {
  const [type,outcome]=blackrootEvents[source];
  return {type,outcome,tags:[source],environment:{region},metadata};
}
export function describeBlackrootEvent(source,region,metadata) {
  const event=blackrootEvent(source,region,metadata);
  if(blackrootEvents[source][2]){
    const batch=collect(source,metadata.amount??1);
    if(!batch) return null;
    event.metadata={...metadata,batchCount:batch.count,batchTotal:batch.total};
  }
  return narrator.selectResolved(event);
}

export function describeGatherReaction(reaction) {
  if(reaction.event!=='first-tree') return null;
  return narrator.select({type:'gather',outcome:'collected',tags:['milestone/first-tree']});
}
