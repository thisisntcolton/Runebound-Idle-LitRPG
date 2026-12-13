import {availableRest,hitDiceLeft} from '../core/resources.js';
import {hpOf,sheet} from '../core/rules.js';
import {armorClass,attackRange,castReason,distance,eligibleHelp,movementRisk,outcome} from '../systems/turns.js';

export const lessons = {
  check:'A check adds an ability modifier and, if trained, proficiency. A natural 1 or 20 is not an automatic result for an ordinary check.',
  reaction:'Leaving an enemy’s melee reach can trigger an opportunity attack. Disengaging prevents it. A spent reaction returns at the start of that creature’s next turn.',
  bonus:'A bonus action is available only when a spell or class feature grants one. Casting a bonus-action spell limits other spellcasting on that turn to an action cantrip.',
  concentration:'You can concentrate on one spell at a time. Damage calls for a Constitution save (DC 10 or half the damage, whichever is higher); falling unconscious ends it.',
  rest:'A short rest takes an hour and spends chosen hit dice. A long rest at the guild takes eight hours and cannot grant benefits more than once in 24 in-game hours.',
  defeat:'At 0 HP, death saves determine whether an adventurer stabilizes or dies. If nobody can act, the encounter ends; an unstable adventurer can still die while resolving the aftermath. A voluntary withdrawal or the tutorial rescue uses narrative evacuation.',
};

export function lessonReference(state) {
  return Object.entries(lessons).map(([id,text])=>
    `<details><summary>${id[0].toUpperCase()+id.slice(1)}${state.lessons?.[id]?' · encountered':''}</summary><p>${text}</p></details>`).join('');
}

export function showLesson(state,id) {
  if(state.assistance!=='Apprentice'||state.lessons?.[id]) return '';
  state.lessons??={};
  state.lessons[id]=true;
  return lessons[id];
}

export function pendingRollView(pending, mode, btn, escape) {
  const {check}=pending;
  return `<section class="story ag-paper ag-outcome"><h1>${escape(pending.action)}</h1>
    <p>${escape(check.hero)} · ${escape(check.name)} ${check.save?'save':'check'}</p>
    ${mode==='Veteran'?'':`<p>Ability ${check.ability>=0?'+':''}${check.ability} · Proficiency +${check.proficiency}
      ${check.edge?' · '+check.edge:''}${check.thresholds.length?' · Route DC '+check.thresholds.join(' / '):''}</p>`}
    ${btn('Roll d20','commitroll')}
    ${mode==='Apprentice'?'<details><summary>How does this check work?</summary><p>'+lessons.check+'</p></details>':''}</section>`;
}

export function explorationView(state,actions,btn,escape) {
  const rest=availableRest(state.run);
  if(!actions.length&&!rest) return '';
  return `<details><summary>Explore this location</summary>
    ${actions.map(action=>`<div class="choice">
      ${action.casters?`<label>Cast with <select id="caster-${action.id}">${action.casters.map(hero=>`<option value="${hero.id}">${escape(hero.name)}</option>`).join('')}</select></label>`:''}
      ${btn(escape(action.text)+(action.spell==='cure'?' · 1 slot':''),'interact:'+action.id)}</div>`).join('')}
    ${rest?`<h3>Short rest · 1 in-game hour</h3><p>Spend hit dice to heal. Fighters regain Second Wind and Action Surge; eligible wizards can recover spell slots once per day.</p>
      ${state.heroes.filter(hero=>state.party.includes(hero.id)&&hpOf(hero)>0).map(hero=>`<div class="choice">
        <label>${escape(hero.name)} · ${hpOf(hero)}/${sheet(hero).max} HP · d${sheet(hero).hd}
        <select data-hit-dice="${hero.id}">${Array.from({length:hitDiceLeft(hero)+1},(_,i)=>`<option value="${i}">Spend ${i}</option>`).join('')}</select></label></div>`).join('')}
      ${btn('Take a short rest','shortrest')}`:''}</details>`;
}

export function combatHistory(lines, narration, escape, limit=lines.length) {
  const first=Math.max(0,lines.length-limit);
  const details=new Map();
  for(const receipt of narration||[]){
    if(receipt.logIndex<first) continue;
    const group=details.get(receipt.logIndex)||[];
    group.push(receipt);
    details.set(receipt.logIndex,group);
  }
  return lines.slice(first).map((line,offset)=>
    (details.get(first+offset)||[]).map(receipt=>`<p><em>${escape(receipt.text)}</em></p>`).join('')+
    `<div>${escape(line)}</div>`).join('');
}

export function combatView(battle,{mode,btn,escape,icon,spells,hasPotion}) {
  const actor=battle.units[battle.index];
  const result=outcome(battle);
  const active=battle.started&&!result;
  const foes=battle.units.filter(unit=>unit.side&&unit.hp>0&&!unit.escaped);
  const allies=battle.units.filter(unit=>!unit.side&&!unit.dead);
  const aware=mode!=='Veteran';
  const portrait=unit=>unit.name==='Harl'?icon('npcs/harl'):unit.side?icon('choices/combat'):icon('classes/'+unit.type.toLowerCase());
  const unitView=unit=>{
    const status=unit.escaped?'Withdrawn':unit.dead?'Slain':unit.stable?'Stable':unit.hp===0?'Unconscious':[
      unit.dodge?'Dodging':'',unit.concentration?'Concentrating':'',unit.readyStrike?'Readied strike':'',
      unit.reactionBlocked?'Cannot react':'',unit.slows?'Slowed':'',
    ].filter(Boolean).join(' · ');
    return `<div class="ag-battle-unit ${unit===actor&&active?'current':''} ${unit.side?'foe':''}">${portrait(unit)}
      <h3>${escape(unit.name)}</h3>
      ${aware||!unit.side?`<progress max="${unit.max}" value="${unit.hp}" aria-label="${escape(unit.name)} health"></progress><small>HP ${unit.hp}/${unit.max} · AC ${armorClass(battle,unit)}${unit.tempHP?' · '+unit.tempHP+' temp HP':''}</small>`:''}
      <small>${battle.started?' · Initiative '+unit.initiative:''}${active?' · '+distance(actor,unit)+' ft from '+escape(actor.name):''}${status?' · '+status:''}</small></div>`;
  };
  const strike=unit=>{
    const reason=battle.action?'Action spent':distance(actor,unit)>attackRange(actor)?'Out of range':
      distance(actor,unit)>actor.range?'Long range: disadvantage':'';
    const title='Attack '+escape(unit.name)+' · '+escape(actor.weapon)+(reason?' · '+reason:'');
    return btn(title,'battle:attack:'+unit.id,battle.action||distance(actor,unit)>attackRange(actor));
  };
  const spellsForTurn=(actor.spells||[]).filter(key=>spells[key]&&!spells[key].reference&&!spells[key].exploration);
  const spellActions=spellsForTurn.map(key=>{
    const spell=spells[key];
    const targets=spell.tempHP?[actor]:spell.heal||spell.concentration?allies:foes;
    return targets.map(target=>{
      const reason=castReason(battle,actor,key,target);
      const type=spell.bonus?'Bonus action':'Action';
      const cost=spell.level?' · 1 slot':' · Cantrip';
      return btn(spell.name+' → '+escape(target.name)+' · '+type+cost+(reason?' · '+reason:''),'battle:spell-'+key+':'+target.id,!!reason);
    }).join('');
  }).join('');
  const move=unit=>{
    const delta=unit.pos-actor.pos;
    const travel=Math.min(actor.move,Math.max(0,Math.abs(delta)-5));
    const risk=travel&&movementRisk(battle,actor,actor.pos+Math.sign(delta)*travel).length;
    return btn('Move toward '+escape(unit.name)+' · '+distance(actor,unit)+' ft'+(risk?' · reaction risk':''),'battle:move:'+unit.id,!travel);
  };
  const away=foes[0]&&movementRisk(battle,actor,actor.pos+5*(Math.sign(actor.pos-foes[0].pos)||-1)).length;
  const rogue=actor.type==='Rogue'&&actor.level>=2;
  const controls=active?`<div class="ag-combat-actions">
    <h2>${escape(actor.name)} — your turn</h2>
    <p>Action ${battle.action?'spent':'available'} · Movement ${actor.move} / ${actor.speed||30} ft
      · Reaction ${actor.reactionSpent||actor.reactionBlocked?'unavailable':'available'}
      ${rogue||actor.type==='Fighter'||spellsForTurn.some(key=>spells[key].bonus)?' · Bonus action '+(battle.bonus?'spent':'available when eligible'):''}
      ${actor.slotMax?' · Level 1 slots '+actor.slots+'/'+actor.slotMax:''}</p>
    ${btn('End turn','battle:end')}
    <h3>Actions</h3>${foes.map(strike).join('')}
    ${hasPotion?allies.filter(unit=>distance(actor,unit)<=5&&unit.hp<unit.max).map(unit=>btn('Potion of Healing → '+escape(unit.name),'battle:potion:'+unit.id,battle.action)).join(''):''}
    ${['Dodge','Dash','Disengage'].map(label=>btn(label,'battle:'+label.toLowerCase(),battle.action)).join('')}
    ${actor.range<=5&&foes.some(foe=>distance(actor,foe)>5)&&!actor.reactionSpent&&!actor.reactionBlocked?btn('Ready melee strike · enemy enters reach','battle:ready',battle.action):''}
    ${eligibleHelp(battle,actor)?allies.filter(unit=>unit!==actor&&unit.hp>0).map(unit=>btn('Help '+escape(unit.name),'battle:help:'+unit.id,battle.action)).join(''):''}
    ${allies.filter(unit=>!unit.hp&&!unit.stable&&distance(actor,unit)<=5).map(unit=>btn('Stabilize '+escape(unit.name)+' · Medicine DC 10','battle:stabilize:'+unit.id,battle.action)).join('')}
    ${actor.type==='Fighter'&&!actor.wind?btn('Second Wind · bonus action','battle:wind',battle.bonus):''}
    ${actor.type==='Fighter'&&actor.level>=2&&!actor.surge&&battle.action?btn('Action Surge · gain one action','battle:surge'):''}
    ${rogue?btn('Cunning Action: Dash','battle:cunning-dash',battle.bonus)+btn('Cunning Action: Disengage','battle:cunning-disengage',battle.bonus):''}
    <h3>Movement</h3>${[...foes,...allies.filter(unit=>unit!==actor&&unit.hp>0)].map(move).join('')}
    ${btn('Step back 5 ft'+(away?' · reaction risk':''),'battle:away',actor.move<5)}
    ${spellActions?`<h3>Spells</h3>${spellActions}`:''}
    ${btn('View character sheet','inspect:'+actor.id)} ${btn('Withdraw from contract','battle:withdraw')}</div>`:'';
  return `<section class="story ag-battle"><h1>${result?(result==='win'?'Victory':'Defeat'):active?'Round '+battle.round:'Roll initiative'}</h1>
    ${!battle.started&&mode==='Apprentice'?'<p>Initiative is d20 + Dexterity. At 0 HP, you fall unconscious. If no adventurer can act, death saves may still decide who survives the adventure’s defeat route.</p>':''}
    <div class="ag-battle-roster" aria-label="Initiative order">${battle.units.map(unitView).join('')}</div>
    ${active&&battle.log.length?`<div role="status">${combatHistory(battle.log,battle.narration,escape,1)}</div>`:''}
    <details ${result?'open':''}><summary>Combat log</summary><div class="log">${combatHistory(battle.log,battle.narration,escape,12)}</div></details>
    ${result?btn('Continue adventure','battle:finish'):!active?btn('Roll initiative','battle:initiative'):controls}</section>`;
}
