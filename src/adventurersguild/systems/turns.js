import {spells, spellList, slots, slotMax} from '../core/spells.js';
import {sheet, die, d20, hpOf, random} from '../core/rules.js';
import {attackNarration,narrate,narrationSlug} from '../core/narration.js';

export const mobs = {
  merchant_harl:[8,13,3,4,1], merchant_scout:[6,12,3,4,1], wolf:[11,13,4,4,2],
  scout:[7,15,4,6,2], guard:[11,16,3,6,1], archer:[11,13,4,6,2],
  hound:[11,13,4,4,2], cultist:[9,12,3,6,1], shade:[16,12,4,6,2], warden:[32,15,4,8,2],
};

export const distance = (a,b) => Math.abs(a.pos-b.pos);
const conscious = unit => unit.hp > 0 && !unit.dead && !unit.escaped;
const adjacent = (a,b) => distance(a,b) <= 5;
const enemy = (a,b) => a.side !== b.side;
const nearbyThreat = (battle, actor) => battle.units.some(unit => enemy(actor,unit) && conscious(unit) && adjacent(actor,unit));
const effectiveSpeed = unit => Math.max(0,(unit.speed ?? 30)-(unit.slows ? 10 : 0));
export const armorClass = (battle, unit) => unit.ac +
  (battle.units.some(caster => caster.concentration?.target === unit.id && conscious(caster)) ? 2 : 0);

export function begin(heroes, foes, next, clockMinutes=0, playerId=heroes[0]?.id) {
  const allies = heroes.filter(h => !h.dead && h.hp>0).map((hero,formation) => {
    const t = sheet(hero);
    return {
      id:hero.id, formation, name:hero.name, side:0, role:hero.id===playerId?'player':'companion', type:hero.type, hp:hpOf(hero), max:t.max,
      tempHP:hero.tempUntil>clockMinutes*60?hero.tempHP||0:0,tempUntil:hero.tempUntil||0,
      ac:t.ac, attack:t.attack, dice:t.dice, damage:t.damage, dex:t.m[1], weapon:t.weapon,
      success:0, fail:0, wind:!!hero.wind, surge:!!hero.surge, level:hero.level,
      slots:slots(hero), slotMax:slotMax(hero), spells:spellList(hero),
      saveMods:t.m.map((value,i)=>value+(t.saves.includes(i)?t.p:0)),
      medicine:t.m[4]+(t.trained.includes('medicine')?t.p:0),
      spellMod:t.m[hero.type==='Wizard'?3:4], pb:t.p, pos:0, speed:t.speed, move:t.speed, range:t.range,
      armorUntrained:t.armorUntrained, armorId:hero.gear?.armor, shieldEquipped:!!hero.shield,
    };
  });
  const enemies = foes.map((kind,i)=>{
    const [hp,ac,attack,dice,damage] = mobs[kind] || mobs.guard;
    const profile = kind==='archer'?'ranged':kind==='guard'?'defensive':kind==='scout'?'skirmish':'melee';
    return {id:'e'+i,name:({merchant_harl:'Harl',merchant_scout:'Hired scout'})[kind]||kind+' '+(i+1),
      kind, side:1,role:'enemy',hp,max:hp,ac,attack,dice,damage,dex:2,saveMods:[0,2,0,0,0,0],
      profile,weapon:profile==='ranged'?'Shortbow':'Attack',pos:15,speed:30,move:30,
      range:profile==='ranged'?80:5};
  });
  return {next,clockSeconds:clockMinutes*60,round:1,index:0,turnNumber:0,started:false,log:['Roll initiative!'],units:[...allies,...enemies]};
}

export function outcome(battle) {
  if (!battle.units.some(unit=>unit.side===1&&conscious(unit))) return 'win';
  if (!battle.units.some(unit=>unit.side===0&&conscious(unit))) return 'loss';
  return null;
}

export function applyDamage(target, damage, critical=false, log=[]) {
  if (damage<=0 || target.dead) return;
  const absorbed = Math.min(damage,target.tempHP||0);
  if (absorbed) {
    target.tempHP -= absorbed;
    damage -= absorbed;
    log.push(`${target.name} absorbs ${absorbed} damage with temporary HP.`);
  }
  if (!damage) return;
  const before = target.hp;
  target.hp = Math.max(0,before-damage);
  if (target.side===0 && target.hp===0) {
    if (damage-before>=target.max) target.dead=true;
    else if (!before) {
      target.stable=false;
      target.fail=(target.fail||0)+(critical?2:1);
      if (target.fail>=3) target.dead=true;
    } else {
      target.success=target.fail=0;
      target.stable=false;
      log.push(`${target.name} falls unconscious at 0 HP. Healing can revive them.`);
    }
  }
  if (target.dead) log.push(`${target.name} has died.`);
  else if (target.side===1 && target.hp===0) log.push(`${target.name} is defeated.`);
}

export function deathSave(unit,rng,log) {
  rng.label = unit.name+' — death save';
  const roll = die(20,rng);
  unit.success ??= 0;
  unit.fail ??= 0;
  if (roll===20) {
    unit.hp=1;
    unit.success=unit.fail=0;
    unit.stable=false;
  } else if (roll===1) unit.fail+=2;
  else if (roll>=10) unit.success++;
  else unit.fail++;
  if (unit.fail>=3) unit.dead=true;
  if (unit.success>=3) {
    unit.stable=true;
    unit.success=unit.fail=0;
  }
  log.push(`${unit.name}: death save ${roll} — ${unit.dead?'died':unit.stable?'stable at 0 HP':roll===20?'awakens with 1 HP':unit.success+' successes, '+unit.fail+' failures'}.`);
  return roll;
}

const narrationOwners=new WeakMap();
function describe(battle,rng,context,logIndex=battle.log.length-1) {
  const receipt=narrate(narrationOwners.get(battle)??battle,context);
  if(!receipt) return;
  battle.narration??=[];
  battle.narration.push({...receipt,logIndex});
  rng.describe?.(receipt);
}

const weaponDamage={Longsword:'slashing',Shortsword:'piercing',Rapier:'piercing',Dagger:'piercing',
  Longbow:'piercing',Shortbow:'piercing',Quarterstaff:'bludgeoning',Mace:'bludgeoning',Warhammer:'bludgeoning',
  'Unarmed strike':'bludgeoning','Fire Bolt':'fire'};
const spellDamage={firebolt:'fire',sacred:'radiant',missile:'force',bolt:'radiant',ray:'cold',shocking:'lightning',
  acid:'acid',poison:'poison',chill:'necrotic',burning:'fire',thunder:'thunder',inflict:'necrotic'};

function combatantFacts(battle,unit){
  return {hp:unit.hp,maxHp:unit.max,armorClass:armorClass(battle,unit),armorId:unit.armorId,shieldEquipped:unit.shieldEquipped};
}

function resolvedImpact(battle,context,target,before,tempBefore,damage,critical){
  const hpLost=before-target.hp;
  const tempHpLost=tempBefore-(target.tempHP||0);
  const ratio=hpLost/target.max;
  return {...context,targetFacts:combatantFacts(battle,target),metadata:{...context.metadata,round:battle.round,
    damage:hpLost+tempHpLost,calculatedDamage:damage,hpLost,tempHpLost,hpBefore:before,critical,
    severity:hpLost===0?'none':ratio>=.5?'heavy':ratio>=.25?'moderate':'light'}};
}

function spellEvent(battle,actor,target,spell,key,result,metadata={}){
  return {event:'spell',outcome:result,actor:actor.name,actorId:actor.id,actorRole:actor.role,
    target:target.name,targetId:target.id,targetRole:target.role,targetKind:narrationSlug(target.kind),
    actorFacts:combatantFacts(battle,actor),targetFacts:combatantFacts(battle,target),spell:narrationSlug(spell.name),
    action:{method:'spell',damageType:spellDamage[key]},metadata:{round:battle.round,...metadata}};
}

function conditionNarration(battle,rng,target,condition,result){
  describe(battle,rng,{event:'condition',outcome:result,target:target.name,targetId:target.id,
    targetRole:target.role,targetKind:narrationSlug(target.kind),targetFacts:combatantFacts(battle,target),
    action:{condition},metadata:{round:battle.round}});
}


function takeDamage(battle,target,damage,critical,rng,attack) {
  const before=target.hp,tempBefore=target.tempHP||0,logIndex=battle.log.length-1;
  const wasConscious=conscious(target);
  applyDamage(target,damage,critical,battle.log);
  if(attack&&(attack.event!=='attack'||damage>0)) describe(battle,rng,resolvedImpact(battle,attack,target,before,tempBefore,damage,critical),logIndex);
  if(wasConscious&&!target.side&&!target.hp&&!target.dead){
    describe(battle,rng,{event:'defeat',outcome:'unconscious',target:target.name,
      targetId:target.id,targetRole:target.role,continues:!outcome(battle),metadata:{round:battle.round}});
  }
  if(wasConscious&&target.side&&!target.hp) describe(battle,rng,{event:'defeat',outcome:'enemy-defeated',
    target:target.name,targetId:target.id,targetRole:target.role,targetKind:narrationSlug(target.kind),targetFacts:combatantFacts(battle,target),metadata:{round:battle.round}});
  if (!target.concentration) return;
  if (!conscious(target)) {
    delete target.concentration;
    battle.log.push(target.name+' loses concentration while unconscious.');
    conditionNarration(battle,rng,target,'concentration','removed');
  } else if (damage>0) {
    rng.label=target.name+' — concentration';
    const dc=Math.max(10,Math.floor(damage/2));
    const roll=die(20,rng), modifier=target.saveMods?.[2] ?? 0;
    const keeps=roll+modifier>=dc;
    if (!keeps) delete target.concentration;
    battle.log.push(`${target.name}: concentration ${roll} + ${modifier} vs DC ${dc} — ${keeps?'maintained':'lost'}.`);
    if(!keeps) conditionNarration(battle,rng,target,'concentration','removed');
  }
}

function attackRange(actor) {
  if (actor.weapon==='Longbow') return 600;
  if (actor.weapon==='Shortbow') return 320;
  return actor.range || 5;
}

function attackRoll(battle,actor,target,rng,{ranged,longRange=false}={}) {
  const helper=battle.units.find(unit=>unit.help?.ally===actor.id&&unit.help.target===target.id);
  const advantage=!!helper || !target.hp || !!target.guided;
  const disadvantage=(target.dodge&&conscious(target)&&effectiveSpeed(target)>0)
    || (ranged && (longRange || nearbyThreat(battle,actor) || (!target.hp&&!adjacent(actor,target))))
    || actor.armorUntrained;
  if (helper) delete helper.help;
  delete target.guided;
  return d20(rng, advantage, disadvantage);
}

function hit(battle,actor,target,rng) {
  const ranged=actor.range>5;
  rng.label=actor.name+' — attack';
  const {roll,dice,edge}=attackRoll(battle,actor,target,rng,{
    ranged,longRange:distance(actor,target)>actor.range,
  });
  const ac=armorClass(battle,target);
  const hit=roll===20 || roll!==1&&roll+actor.attack>=ac;
  const critical=hit && (roll===20 || (!target.hp&&adjacent(actor,target)));
  let damage=0;
  if (hit) {
    rng.label=actor.name+' — damage';
    const multiplier=critical?2:1;
    damage=actor.damage;
    if(actor.dice)for(let i=0;i<multiplier;i++) damage+=die(actor.dice,rng);
    const finesseOrRanged=['Rapier','Shortsword','Dagger','Longbow','Shortbow'].includes(actor.weapon);
    const ally=battle.units.some(unit=>unit!==actor&&unit.side===actor.side&&conscious(unit)&&adjacent(unit,target));
    const sneak=actor.type==='Rogue'&&finesseOrRanged&&actor.sneakTurn!==battle.turnNumber&&edge!=='disadvantage'&&(edge==='advantage'||ally);
    if(sneak) {
      actor.sneakTurn=battle.turnNumber;
      for(let i=0;i<multiplier*Math.ceil(actor.level/2);i++) damage+=die(6,rng);
      battle.log.push(actor.name+' applies Sneak Attack.');
    }
    damage=Math.max(0,damage);
  }
  battle.log.push(`${actor.name} attacks ${target.name}: ${dice.join('/')} ${edge?'('+edge+', kept '+roll+') ':''}+ ${actor.attack} = ${roll+actor.attack} vs AC ${ac} — ${hit?damage+' damage'+(critical?' (critical)':''):'miss'}.`);
  const event=attackNarration(actor,target,critical?'critical':hit?'hit':'miss');
  event.actorFacts=combatantFacts(battle,actor);
  event.action={method:actor.weapon==='Fire Bolt'?'spell':ranged?'ranged':'melee',damageType:weaponDamage[actor.weapon]};
  event.metadata={attackTotal:roll+actor.attack,...(!hit&&{missReason:roll===1?'natural-one':'armor-class'})};
  if(hit) takeDamage(battle,target,damage,critical,rng,event);
  else describe(battle,rng,resolvedImpact(battle,event,target,target.hp,target.tempHP||0,0,false));
}

function reactionReady(unit) {
  return conscious(unit)&&!unit.reactionSpent&&!unit.reactionBlocked;
}

export function movementRisk(battle, mover, destination) {
  if(mover.disengage) return [];
  return battle.units.filter(unit=>enemy(mover,unit)&&reactionReady(unit)&&unit.range<=5
    && adjacent(mover,unit)&&Math.abs(unit.pos-destination)>5);
}

function moveUnit(battle, unit, destination, rng, {forced=false}={}) {
  if (!forced) {
    for (const attacker of movementRisk(battle,unit,destination)) {
      attacker.reactionSpent=true;
      battle.log.push(attacker.name+' makes an opportunity attack.');
      hit(battle,attacker,unit,rng);
      if(!conscious(unit)) return false;
    }
    unit.move-=Math.abs(destination-unit.pos);
  }
  const origin=unit.pos;
  unit.pos=destination;
  for(const watcher of battle.units){
    if(!watcher.readyStrike||!enemy(watcher,unit)||!reactionReady(watcher)||
      Math.abs(watcher.pos-origin)<=5||!adjacent(watcher,unit)||!conscious(unit)) continue;
    watcher.reactionSpent=true;
    delete watcher.readyStrike;
    battle.log.push(watcher.name+' uses their readied strike.');
    hit(battle,watcher,unit,rng);
  }
  return conscious(unit);
}

function resetTurn(battle) {
  const actor=battle.units[battle.index];
  battle.action=false;
  battle.bonus=false;
  battle.bonusSpell=false;
  battle.leveledSpell=false;
  battle.turnNumber=(battle.turnNumber||0)+1;
  actor.dodge=false;
  actor.disengage=false;
  actor.reactionSpent=false;
  actor.move=effectiveSpeed(actor);
  delete actor.help;
  delete actor.reactionBlocked;
  delete actor.readyStrike;
  for(const unit of battle.units){
    if(unit.slows===actor.id) delete unit.slows;
  }
  if(actor.tempUntil<=(battle.clockSeconds||0)+(battle.round-1)*6) actor.tempHP=0;
  if(actor.concentration?.untilRound<=battle.round) delete actor.concentration;
}

function advance(battle) {
  const previous=battle.units[battle.index];
  for(const unit of battle.units){
    if(unit.guided===previous.id&&unit.guidedUntil<=battle.round) delete unit.guided;
  }
  battle.index++;
  if(battle.index>=battle.units.length){
    battle.index=0;
    battle.round++;
  }
  resetTurn(battle);
}

function enemyTurn(battle,actor,rng) {
  const targets=battle.units.filter(unit=>enemy(actor,unit)&&conscious(unit));
  const target=targets.sort((a,b)=>actor.profile==='ranged'?distance(actor,a)-distance(actor,b):(a.formation??0)-(b.formation??0))[0];
  if(!target) return;
  if(actor.profile==='skirmish'&&actor.hp<=2&&battle.units.some(unit=>unit!==actor&&unit.side===actor.side&&conscious(unit))){
    actor.disengage=true;
    actor.escaped=true;
    battle.log.push(actor.name+' withdraws while their allies hold the line.');
    return;
  }
  if(actor.profile==='ranged'&&nearbyThreat(battle,actor)&&actor.move>=5) {
    actor.disengage=true;
    const direction=Math.sign(actor.pos-target.pos)||1;
    moveUnit(battle,actor,actor.pos+direction*Math.min(15,actor.move),rng);
    battle.log.push(actor.name+' disengages to open distance for their bow.');
    return;
  }
  if(actor.profile==='defensive'&&actor.hp<actor.max/2&&battle.units.some(unit=>unit!==actor&&unit.side===actor.side&&unit.hp>=actor.hp&&conscious(unit))){
    actor.dodge=true;
    battle.log.push(actor.name+' takes Dodge while a healthier ally presses the attack.');
    return;
  }
  const delta=target.pos-actor.pos;
  const travel=Math.min(actor.move,Math.max(0,Math.abs(delta)-actor.range));
  if(travel) moveUnit(battle,actor,actor.pos+Math.sign(delta)*travel,rng);
  if(conscious(actor)&&distance(actor,target)<=attackRange(actor)) hit(battle,actor,target,rng);
}

function pump(battle,rng) {
  while(!outcome(battle)){
    const actor=battle.units[battle.index];
    if(actor.side===0){
      if(conscious(actor)) return;
      if(!actor.dead&&!actor.stable){
        deathSave(actor,rng,battle.log);
        if(conscious(actor)) return;
      }
    }else if(conscious(actor)) enemyTurn(battle,actor,rng);
    advance(battle);
  }
}

function spellTarget(spell,actor,target) {
  if(!target||target.dead||target.escaped) return false;
  if(spell.tempHP) return target===actor;
  return spell.heal||spell.concentration ? actor.side===target.side : enemy(actor,target)&&conscious(target);
}

export function castReason(battle,actor,key,target) {
  const spell=spells[key];
  if(!spell||spell.reference||spell.exploration||!actor.spells?.includes(key)) return 'Not prepared';
  if(actor.armorUntrained) return 'Armor or shield proficiency required';
  if(!spellTarget(spell,actor,target)) return 'Invalid target';
  if(distance(actor,target)>spell.range) return 'Out of range';
  if(spell.bonus?battle.bonus:battle.action) return spell.bonus?'Bonus action spent':'Action spent';
  if(spell.level&&!actor.slots) return 'No spell slots';
  if(battle.bonusSpell&&spell.level || spell.bonus&&battle.leveledSpell) return 'Bonus-action spell rule: only an action cantrip can accompany it';
  return '';
}

function cast(battle,actor,key,target,rng) {
  if(castReason(battle,actor,key,target)) return false;
  const spell=spells[key];
  rng.label=actor.name+' — '+spell.name;
  if(spell.level) actor.slots--;
  if(spell.bonus) {
    battle.bonus=true;
    battle.bonusSpell=true;
  }else battle.action=true;
  if(spell.level) battle.leveledSpell=true;

  if(spell.tempHP) {
    const amount=die(4,rng)+4;
    const applied=amount>=(actor.tempHP||0);
    if(applied){
      actor.tempHP=amount;
      actor.tempUntil=(battle.clockSeconds||0)+(battle.round-1)*6+3600;
    }
    battle.log.push(actor.name+' uses False Life: '+actor.tempHP+' temporary HP (temporary HP do not add together).');
    if(applied) describe(battle,rng,spellEvent(battle,actor,target,spell,key,'effect-applied',{effect:'temporary-hp',temporaryHp:actor.tempHP}));
  }else if(spell.concentration) {
    actor.concentration={spell:key,target:target.id,untilRound:battle.round+10};
    battle.log.push(`${actor.name} casts ${spell.name} on ${target.name}: +2 AC while concentration lasts (up to 1 minute).`);
    describe(battle,rng,spellEvent(battle,actor,target,spell,key,'effect-applied',{effect:'shield-of-faith',armorClassBonus:2}));
  }else if(spell.heal){
    const amount=Math.max(0,die(spell.dice,rng)+actor.spellMod);
    const restored=Math.min(target.max-target.hp,amount);
    target.hp+=restored;
    if(restored>0){
      target.stable=false;
      target.success=target.fail=0;
    }
    battle.log.push(`${actor.name} casts ${spell.name}: ${target.name} recovers ${restored} HP.`);
    if(restored>0) describe(battle,rng,{event:'heal',outcome:'success',actor:actor.name,target:target.name,
      actorId:actor.id,targetId:target.id,actorRole:actor.role,targetRole:target.role,spell:narrationSlug(spell.name),metadata:{round:battle.round,hpRestored:restored}});
  }else if(spell.auto){
    const damage=3+die(4,rng)+die(4,rng)+die(4,rng);
    battle.log.push(`${spell.name}: ${damage} force damage.`);
    takeDamage(battle,target,damage,false,rng,spellEvent(battle,actor,target,spell,key,'automatic-hit'));
  }else if(spell.save!==undefined){
    const {roll,dice}=d20(rng,target.dodge&&spell.save===1&&effectiveSpeed(target)>0);
    const modifier=target.saveMods?.[spell.save]??0;
    const dc=8+actor.pb+actor.spellMod;
    const saved=roll+modifier>=dc;
    let damage=0;
    if(!saved||spell.half) for(let i=0;i<(spell.count||1);i++) damage+=die(spell.dice,rng);
    if(saved) damage=Math.floor(damage/2);
    battle.log.push(`${spell.name}: ${target.name} ${['STR','DEX','CON','INT','WIS','CHA'][spell.save]} save ${dice.join('/')} + ${modifier} = ${roll+modifier} vs DC ${dc} — ${saved?'success':'failure'}, ${damage} damage.`);
    takeDamage(battle,target,damage,false,rng,spellEvent(battle,actor,target,spell,key,saved?'save-succeeded':'save-failed',{saveTotal:roll+modifier,dc}));
    if(key==='thunder'&&!saved&&conscious(target)) moveUnit(battle,target,target.pos+10*(Math.sign(target.pos-actor.pos)||1),rng,{forced:true});
  }else{
    const {roll,dice,edge}=attackRoll(battle,actor,target,rng,{ranged:spell.range>5});
    const modifier=actor.pb+actor.spellMod, ac=armorClass(battle,target);
    const hit=roll===20||roll!==1&&roll+modifier>=ac;
    let damage=0;
    if(hit) for(let i=0;i<(spell.count||1)*(roll===20?2:1);i++) damage+=die(spell.dice,rng);
    battle.log.push(`${spell.name}: ${dice.join('/')} ${edge?'('+edge+', kept '+roll+') ':''}+ ${modifier} = ${roll+modifier} vs AC ${ac} — ${hit?damage+' damage':'miss'}.`);
    const event=attackNarration({...actor,weapon:null},target,roll===20?'critical':hit?'hit':'miss');
    event.action={method:'spell',damageType:spellDamage[key]};
    event.spell=narrationSlug(spell.name);
    event.actorFacts=combatantFacts(battle,actor);
    event.metadata={attackTotal:roll+modifier,...(!hit&&{missReason:roll===1?'natural-one':'armor-class'})};
    if(hit) takeDamage(battle,target,damage,roll===20,rng,event);
    else describe(battle,rng,resolvedImpact(battle,event,target,target.hp,target.tempHP||0,0,false));
    if(hit&&key==='shocking'){target.reactionBlocked=true;conditionNarration(battle,rng,target,'reaction-blocked','applied');}
    if(hit&&key==='ray'){target.slows=actor.id;conditionNarration(battle,rng,target,'slowed','applied');}
    if(hit&&key==='bolt'){target.guided=actor.id;target.guidedUntil=battle.round+1;conditionNarration(battle,rng,target,'guided','applied');}
  }
  return true;
}

export function eligibleHelp(battle,actor) {
  return battle.units.some(unit=>unit!==actor&&unit.side===actor.side&&conscious(unit)) &&
    battle.units.some(unit=>enemy(actor,unit)&&conscious(unit)&&adjacent(actor,unit));
}

export function turn(battle,action,target,rng=random,narrationOwner=battle) {
  narrationOwners.set(battle,narrationOwner);
  try {return resolveTurn(battle,action,target,rng);}
  finally {narrationOwners.delete(battle);}
}

function resolveTurn(battle,action,target,rng) {
  if(outcome(battle)) return false;
  if(action==='initiative'&&!battle.started) {
    for(const unit of battle.units){
      rng.label=unit.name+' — initiative';
      const {roll,dice}=d20(rng,false,!!unit.armorUntrained);
      unit.initiative=roll+unit.dex;
      battle.log.push(`${unit.name}: initiative ${dice.join('/')} + ${unit.dex} = ${unit.initiative}.`);
    }
    battle.units.sort((a,b)=>b.initiative-a.initiative);
    battle.started=true;
    resetTurn(battle);
    pump(battle,rng);
    return true;
  }
  const actor=battle.units[battle.index];
  battle.turnNumber??=0;
  if(!battle.started||actor.side||!conscious(actor)) return false;
  const unit=battle.units.find(unit=>String(unit.id)===String(target));

  if(action.startsWith('spell-')) return cast(battle,actor,action.slice(6),unit,rng);
  if(action==='attack'&&!battle.action&&unit&&enemy(actor,unit)&&conscious(unit)&&distance(actor,unit)<=attackRange(actor)){
    battle.action=true;
    hit(battle,actor,unit,rng);
  }else if(action==='wind'&&actor.type==='Fighter'&&!actor.wind&&!battle.bonus){
    rng.label=actor.name+' — Second Wind';
    actor.hp=Math.min(actor.max,actor.hp+die(10,rng)+actor.level);
    actor.wind=true;
    battle.bonus=true;
    battle.log.push(actor.name+' uses Second Wind.');
  }else if(action==='surge'&&actor.type==='Fighter'&&actor.level>=2&&!actor.surge&&battle.action){
    actor.surge=true;
    battle.action=false;
    battle.log.push(actor.name+' uses Action Surge to gain one additional action.');
  }else if(action==='end'){
    advance(battle);
    pump(battle,rng);
  }else if(action==='move'||action==='away'){
    const foe=battle.units.find(unit=>unit.side&&conscious(unit));
    if(action==='move'&&(!unit||!conscious(unit)||unit===actor)) return false;
    const delta=action==='away'?actor.pos-foe.pos:unit.pos-actor.pos;
    const travel=action==='away'?5:Math.min(actor.move,Math.max(0,Math.abs(delta)-5));
    if(!travel||travel>actor.move) return false;
    if(moveUnit(battle,actor,actor.pos+(Math.sign(delta)||(action==='away'?-1:1))*travel,rng)){
      battle.log.push(`${actor.name} moves ${travel} ft.`);
    }else{
      advance(battle);
      pump(battle,rng);
    }
  }else{
    const cunning=action.startsWith('cunning-');
    const kind=cunning?action.slice(8):action;
    if(cunning){
      if(actor.type!=='Rogue'||actor.level<2||battle.bonus||!['dash','disengage'].includes(kind)) return false;
    }else if(battle.action) return false;
    if(kind==='dash') actor.move+=effectiveSpeed(actor);
    else if(kind==='disengage') actor.disengage=true;
    else if(kind==='dodge') actor.dodge=true;
    else if(kind==='ready'&&actor.range<=5&&reactionReady(actor)) actor.readyStrike=true;
    else if(kind==='help'&&unit&&unit!==actor&&unit.side===actor.side&&conscious(unit)){
      const near=battle.units.find(candidate=>enemy(actor,candidate)&&conscious(candidate)&&adjacent(actor,candidate));
      if(!near) return false;
      actor.help={ally:unit.id,target:near.id};
      battle.log.push(`${actor.name} distracts ${near.name}; ${unit.name} has advantage on their next attack against that foe before ${actor.name} acts again.`);
    }else if(kind==='stabilize'&&unit&&!enemy(actor,unit)&&!unit.hp&&!unit.dead&&!unit.stable&&adjacent(actor,unit)){
      rng.label=actor.name+' — stabilize';
      const total=die(20,rng)+(actor.medicine||0);
      if(total>=10){unit.stable=true;unit.success=unit.fail=0;}
      battle.log.push(`${actor.name}: Medicine ${total} vs DC 10 — ${total>=10?unit.name+' is stable':unit.name+' remains unstable'}.`);
    }else return false;
    if(cunning) battle.bonus=true;
    else battle.action=true;
    if(['dash','disengage','dodge','ready'].includes(kind)) battle.log.push(`${actor.name} uses ${kind}.`);
  }
  return true;
}

export {attackRange};
