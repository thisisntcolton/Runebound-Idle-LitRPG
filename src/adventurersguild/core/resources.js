import {die, hpOf, setHP, sheet, random} from './rules.js';
import {slots, slotMax} from './spells.js';
import {narrate} from './narration.js';

export const hitDiceLeft = hero => Math.max(0,hero.level-(hero.hitDiceSpent||0));
export const partyMembers = state => state.heroes.filter(hero=>state.party.includes(hero.id)&&!hero.dead);
export const availableRest = run => !!run && ['shrine','mm_059','tutorial_rest'].includes(run.scene) &&
  !run.battle && !run.pendingCheck && !run.pendingNarration && !run.exploration?.rests?.[run.scene];

export function advanceTime(state,minutes) {
  state.clockMinutes=(state.clockMinutes||0)+minutes;
}

export function shortRest(state, expenditure, rng=random) {
  const run=state.run;
  if(!availableRest(run)) return false;
  const party=partyMembers(state);
  if(!party.some(hero=>hpOf(hero)>0)) return false;
  if(party.some(hero=>{
    const count=expenditure[hero.id]??0;
    return !Number.isInteger(count)||count<0||count>hitDiceLeft(hero)||(hpOf(hero)===0&&count>0);
  })) return false;
  run.exploration??={};
  run.exploration.rests??={};
  run.exploration.rests[run.scene]=true;
  advanceTime(state,60);
  run.hours++;
  const log=[];
  for(const hero of party.filter(hero=>hpOf(hero)>0)){
    const count=expenditure[hero.id]??0;
    const stats=sheet(hero);
    for(let i=0;i<count;i++){
      rng.label=hero.name+' — hit die';
      const face=die(stats.hd,rng);
      const before=hpOf(hero);
      setHP(hero,before+Math.max(0,face+stats.m[2]));
      log.push(`${hero.name}: d${stats.hd} ${face} + CON ${stats.m[2]} restores ${hpOf(hero)-before} HP.`);
    }
    hero.hitDiceSpent=(hero.hitDiceSpent||0)+count;
    if(hero.type==='Fighter'){
      hero.wind=false;
      hero.surge=false;
    }
    if(hero.type==='Wizard'&&hero.arcaneRecoveryDay!==Math.floor(state.clockMinutes/1440)&&slots(hero)<slotMax(hero)){
      hero.arcaneRecoveryDay=Math.floor(state.clockMinutes/1440);
      const restored=Math.min(slotMax(hero)-slots(hero),Math.ceil(hero.level/2));
      hero.slots=slots(hero)+restored;
      log.push(`${hero.name}: Arcane Recovery restores ${restored} first-level spell slot(s).`);
    }
  }
  run.log=log;
  return true;
}

export function guildLongRest(state) {
  if(state.run) return false;
  // Secure guild downtime can include waiting until the next eligible rest.
  const nextCompletion=Math.max((state.clockMinutes||0)+480,(state.lastLongRest??-1440)+1440);
  state.clockMinutes=nextCompletion;
  state.lastLongRest=nextCompletion;
  const resting=state.heroes.filter(hero=>!hero.dead&&hpOf(hero)>0);
  for(const hero of resting){
    setHP(hero,sheet(hero).max);
    hero.slots=slotMax(hero);
    hero.wind=hero.surge=false;
    hero.hitDiceSpent=Math.max(0,(hero.hitDiceSpent||0)-Math.max(1,Math.floor(hero.level/2)));
  }
  if(resting.length) state.lastRestNarration=narrate(state,{event:'rest',outcome:'success',rest:'long'});
  return true;
}
