import {createGameNarrator} from '../../shared/narrative/game.js';
const narrator=createGameNarrator('blackroot',[
  {id:'blackroot.gather.first_tree',event:'gather',outcome:'collected',tag:'milestone/first-tree',text:'That first tree finally gave way.'},
],{id:'gruk',tone:'plainspoken'});
export function describeGatherReaction(reaction) {
  if(reaction.event!=='first-tree') return null;
  return narrator.select({type:'gather',outcome:'collected',tags:['milestone/first-tree']});
}
