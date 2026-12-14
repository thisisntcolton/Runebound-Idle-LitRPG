import {createGameNarrator} from '../shared/narrative/game.js';
import {createNarrationBatches} from '../shared/narrative/batch.js';
const collect=createNarrationBatches();
const narrator=createGameNarrator('runebound',[
  {id:'runebound.progression.level',event:'progression',outcome:'advanced',tag:'character',
    text:'The System records character level {metadata.level}.'},
],{id:'system-log',tone:'system'});
export const registerRuneboundNarration=pack=>narrator.register(pack);

export const runeboundEvents={
  kill:['combat','enemy-defeated','combat',true],
  loot:['loot','acquired','loot',true],
  death:['combat','player-defeated','combat'],
  'level-up':['progression','advanced','skill'],
  'equipment-changed':['equipment','equipped','equipment'],
  achievement:['achievement','unlocked','achievement'],
  'dungeon-complete':['adventure','completed','dungeon'],
  'encounter-resolved':['encounter','resolved','encounter'],
  'adventure-outcome':['adventure','resolved','road'],
};

export function runeboundEvent(source,metadata) {
  const [type,outcome,tag]=runeboundEvents[source];
  if(source==='adventure-outcome'){
    const {chain,option,chosen,ended}=metadata;
    return {type,outcome:ended?'completed':outcome,tags:[tag],metadata:{chainId:chain.id,optionId:option.id,chosen}};
  }
  return {type,outcome,tags:[tag],metadata};
}
export function describeRuneboundEvent(source,facts) {
  const event=runeboundEvent(source,facts);
  if(runeboundEvents[source][3]){
    const batch=collect(source,source==='loot'?facts.qty:1);
    if(!batch) return null;
    event.metadata={...facts,batchCount:batch.count,batchTotal:batch.total};
  }
  return narrator.selectResolved(event);
}

export function describeCharacterLevel(level) {
  if(!Number.isSafeInteger(level)||level<1) return null;
  return narrator.select({type:'progression',outcome:'advanced',tags:['character'],metadata:{level}});
}
