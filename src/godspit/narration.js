import {createGameNarrator} from '../shared/narrative/game.js';
const narrator=createGameNarrator('gods-pit',[
  {id:'gods_pit.duel.victory',event:'duel',outcome:'victory',text:'{actor.name} prevails in the arena.'},
  {id:'gods_pit.duel.defeat',event:'duel',outcome:'defeat',text:'{target.name} prevails in the arena.'},
  {id:'gods_pit.duel.draw',event:'duel',outcome:'draw',text:'The bout ends without a victor.'},
],{id:'arena-report',tone:'ceremonial'});
export const registerPitNarration=pack=>narrator.register(pack);
const fighterProfile=(fighter,side)=>fighter&&({
  name:fighter.name, role:side, classId:fighter.classId, level:fighter.level,
  weaponRank:fighter.weapon, armorRank:fighter.armor, stance:fighter.stance,
});
const duelHistory=save=>({wins:save.wins,losses:save.losses,draws:save.draws,lastDuelOutcome:save.lastDuelNarration?.outcome});

export function pitExchangeEvent(event,previous,current,save,version){
  const actor=fighterProfile(save.pending[event.side],event.side);
  const target=event.target&&fighterProfile(save.pending[event.target],event.target);
  const base={actor,target,tags:[event.kind],history:duelHistory(save),
    metadata:{tick:event.tick,duelVersion:version},action:{label:event.label,kind:event.actionKind}};
  if(event.kind==='miss') return {...base,type:'attack',outcome:'miss'};
  if(['block','parry','dodge'].includes(event.kind)){
    return {...base,type:'defense',outcome:event.kind,metadata:{...base.metadata,prevented:event.prevented}};
  }
  if(!['attack','critical','skill'].includes(event.kind)||!target||typeof event.amount!=='number') return null;
  if(event.kind!=='skill') base.action.weaponFamily=actor.classId==='knight'?'sword':actor.classId==='berserker'?'axe':undefined;
  const hp=current[event.target].hp;
  const hpBefore=previous[event.target].hp;
  const critical=event.kind==='critical'||event.critical===true;
  return {...base,type:'attack',outcome:critical?'critical':'hit',
    metadata:{...base.metadata,damage:Math.max(0,hpBefore-hp),critical,hp,hpBefore,maxHp:current[event.target].maxHp}};
}

export function pitProgressEvent(type,slot,before,next){
  const previousRank=before.champion[slot];
  const rank=next.champion[slot];
  if(rank<=previousRank) return null;
  return {type,outcome:type==='equipment'?'upgraded':'advanced',tags:[slot],
    actor:fighterProfile(next.champion,'player'),history:duelHistory(next),
    metadata:{slot,rank,previousRank}};
}
export const describePitEvent=event=>event&&narrator.selectResolved(event);

const outcomes={player:'victory',enemy:'defeat',draw:'draw'};
export function describeDuel(match,outcome,save) {
  if(!match||!Object.hasOwn(outcomes,outcome)) return null;
  return narrator.select({id:'duel-'+match.seed,type:'duel',outcome:outcomes[outcome],
    actor:fighterProfile(match.player,'player'),target:fighterProfile(match.enemy,'enemy'),history:save&&duelHistory(save)});
}
