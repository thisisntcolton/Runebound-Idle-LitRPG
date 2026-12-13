import {createGameNarrator} from '../shared/narrative/game.js';
const narrator=createGameNarrator('runebound',[
  {id:'runebound.progression.level',event:'progression',outcome:'advanced',tag:'character',
    text:'The System records character level {metadata.level}.'},
],{id:'system-log',tone:'system'});
export function describeCharacterLevel(level) {
  if(!Number.isSafeInteger(level)||level<1) return null;
  return narrator.select({type:'progression',outcome:'advanced',tags:['character'],metadata:{level}});
}
