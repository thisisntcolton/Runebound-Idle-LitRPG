import {createGameNarrator} from '../shared/narrative/game.js';
const narrator=createGameNarrator('gods-pit',[
  {id:'gods_pit.duel.victory',event:'duel',outcome:'victory',text:'{actor.name} prevails in the arena.'},
  {id:'gods_pit.duel.defeat',event:'duel',outcome:'defeat',text:'{target.name} prevails in the arena.'},
  {id:'gods_pit.duel.draw',event:'duel',outcome:'draw',text:'The bout ends without a victor.'},
],{id:'arena-report',tone:'ceremonial'});
const outcomes={player:'victory',enemy:'defeat',draw:'draw'};
export function describeDuel(match,outcome) {
  if(!match||!Object.hasOwn(outcomes,outcome)) return null;
  return narrator.select({id:'duel-'+match.seed,type:'duel',outcome:outcomes[outcome],
    actor:{name:match.player.name,role:'player'},target:{name:match.enemy.name,role:'enemy'}});
}
