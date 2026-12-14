import {die,skillBonus,sheet,hpOf,setHP,xpThresholds,random} from '../core/rules.js';import {begin,outcome,turn,deathSave,distance} from './turns.js';
import {scenes} from '../data/adventure.js';import {items,potionId} from '../data/content.js';
import {campaigns,deadline,campaignOf} from '../data/campaigns.js';
import {checkName,resolveCheck} from '../core/checks.js';
import {advanceTime,shortRest} from '../core/resources.js';
import {spellList,slots,slotMax} from '../core/spells.js';
import {affordances} from '../data/affordances.js';
import {narrate,narrationSlug} from '../core/narration.js';
export function start(s,contract="ashmere"){const campaign=Object.hasOwn(campaigns,contract)&&campaigns[contract];if(!campaign)return false;if(s.tutorial&&s.tutorial.stage!=='done'&&(s.tutorial.stage!=='ready'||contract!=='ashmere'))return false;if(s.adventureHistory?.some(x=>x.contract===contract&&x.win))return false;if(s.run||!s.party.length||s.party.some(id=>!s.heroes.find(h=>h.id===id)?.hp))return false;s.run={contract,scene:s.tutorial?.stage==='ready'&&campaign.introduction?campaign.introduction:campaign.start,hours:0,flags:{},log:[],history:[],settled:false};return true;}
export function sceneBody(run) {
  const scene = scenes[run.scene];
  return scene.bodyVariants?.find(variant => run.flags[variant.requires])?.body ?? scene.body;
}

export const retreatScene = run => campaignOf(run).retreat ?? 'retreat';

function enter(run, next) {
  run.scene = next;
  run.exploration??={};
  run.exploration.visited??={};
  run.exploration.visited[next]=true;
  const visited = scenes[next].visitFlag;
  if (visited) run.flags[visited] = true;
}

function meetsRequirements(run, next, granted) {
  return scenes[next].requiresAll?.every(flag => flag === granted || run.flags[flag]) ?? true;
}

export function available(run, state) {
  return scenes[run.scene].choices.filter(choice =>
    (!choice.requires || run.flags[choice.requires]) &&
    (!choice.unless || !run.flags[choice.unless]) &&
    (!choice.requiresTool || state?.heroes.some(hero=>state.party.includes(hero.id)&&hero.hp>0&&hasTool(hero,choice.requiresTool))) &&
    (choice.next ? meetsRequirements(run, choice.next, choice.flag) :
      choice.outcomes.every(route => meetsRequirements(run, route.next, choice.flag))) &&
    (choice.requiresItem === undefined || state?.inventory.includes(choice.requiresItem) ||
      state?.heroes.some(hero => state.party.includes(hero.id) && Object.values(hero.gear).includes(choice.requiresItem))) &&
    (!choice.requiresClass || state?.heroes.some(hero => state.party.includes(hero.id) && hero.hp > 0 && hero.type === choice.requiresClass))
  );
}

function destination(run, next) {
  return next !== 'defeat' && run.hours >= deadline(run) ? campaignOf(run).timeout : next;
}
export const bonus=skillBonus;
const hasTool = (hero,tool) => tool==='thieves-tools'&&hero.type==='Rogue';
export function choose(s,index,heroId,rng=random){
  if(s.run?.pendingCheck) return false;
  return resolveChoice(s,index,heroId,rng);
}
function resolveChoice(s,index,heroId,rng,committed){const r=s.run;if(!r||r.battle||r.pendingNarration||r.settled||scenes[r.scene].ending)return false;const c = available(r, s)[index];
  if (!c) return false;
  let next = c.next, time = c.time || 0;
  const checked = checkName(c);
  const h = checked && actorForCheck(s,c,heroId);
  if (checked && !h) return false;
  r.log = [];
  delete r.narration;
  let result;
  let narrationContext;
  if (checked) {
    const { outcome, ...check } = committed || resolveCheck(h, contextualCheck(s,c), rng);
    next = outcome.next;
    time = outcome.time ?? time;
    result = check;
    const thresholds=check.thresholds;
    const status=check.total>=thresholds[0]?'success':check.total<thresholds.at(-1)?'failure':null;
    if(status){
      const social=['persuasion','deception','intimidation'].includes(c.skill);
      const retry=r.history.some(entry=>entry.scene===r.scene&&entry.choice===c.text&&entry.check);
      narrationContext={event:social?'social':'check',outcome:status,actor:h.name,
        actorId:h.id,actorRole:h.id===s.heroes[0]?.id?'player':'companion',skill:narrationSlug(c.skill),retry,
        environment:{scene:r.scene},metadata:{contract:r.contract,total:check.total}};
    }
  }
  const grantedFlag=c.flag&&!r.flags[c.flag]?c.flag:undefined;
  if(c.foes){r.battle=begin(s.party.map(id=>s.heroes.find(h=>h.id===id)).filter(Boolean),c.foes,next,s.clockMinutes,s.heroes[0]?.id);r.battle.time=time;r.battle.choice={flag:c.flag,heal:c.heal,text:c.text,scene:r.scene};return true;}if(c.flag)r.flags[c.flag]=true;if(c.heal)for(const h of s.heroes.filter(h=>s.party.includes(h.id)&&h.hp>0))setHP(h,hpOf(h)+Math.ceil(sheet(h).max*c.heal/100));r.hours+=time;advanceTime(s,time*60);r.history.push({scene:r.scene,choice:c.text,...(result?{check:result}:{})});enter(r,destination(r,next));
  if(narrationContext&&r.scene===next){
    const receipt=narrate(s,{...narrationContext,metadata:{...narrationContext.metadata,destination:r.scene,grantedFlag}});
    if(receipt) result.narration=receipt;
  }
  if(result?.narration&&!committed) rng.describe?.(result.narration);
  if (result) r.pendingNarration = { text:sceneBody(r), check:result, destination:scenes[r.scene].title, action:c.text };
  return true;}
function actorForCheck(state,choice,id){
  return state.heroes.find(hero=>hero.id===id&&state.party.includes(id)&&hero.hp>0&&
    (!choice.requiresClass||choice.requiresClass===hero.type)&&(!choice.requiresTool||hasTool(hero,choice.requiresTool)));
}

function contextualCheck(state,choice) {
  if(state.run.scene==='mm_097' && state.run.exploration?.effects?.['light-culvert']>state.clockMinutes){
    return {...choice,edge:'advantage'};
  }
  return choice;
}

export function commitCheck(state,index,id,rng=random) {
  const run=state.run;
  if(!run||run.battle||run.pendingNarration||run.pendingCheck||run.settled||scenes[run.scene].ending) return false;
  const entry=available(run,state)[index];
  if(!entry||!checkName(entry)) return false;
  const hero=actorForCheck(state,entry,id);
  if(!hero) return false;
  const choice=contextualCheck(state,entry);
  // Seal the hidden result before showing a roll button. Refreshing either
  // screen never gives the committed decision a new random draw.
  const source=rng===random?random:()=>rng();
  if(rng!==random) source.secure=rng.secure;
  const check=resolveCheck(hero,choice,source);
  run.pendingCheck={scene:run.scene,index,id,action:choice.text,check};
  return true;
}

export function rollCommitted(state,rng=random) {
  const run=state.run;
  const pending=run?.pendingCheck;
  if(!pending||run.scene!==pending.scene) return false;
  if(!resolveChoice(state,pending.index,pending.id,rng,pending.check)) return false;
  delete run.pendingCheck;
  for(const value of pending.check.dice) rng.record?.(20,value,pending.check.hero+' — '+pending.check.name);
  const receipt=run.pendingNarration?.check?.narration;
  if(receipt) rng.describe?.(receipt);
  return true;
}

export function contextualActions(state) {
  const run=state.run;
  if(!run||run.battle||run.pendingCheck||run.pendingNarration||run.settled||scenes[run.scene].ending) return [];
  return (affordances[run.scene]||[]).flatMap(action=>{
    if(action.revisit){
      const seen=run.exploration?.visited?.[action.revisit]||run.history.some(entry=>entry.scene===action.revisit);
      return seen?[action]:[];
    }
    if(action.duration ? run.exploration?.effects?.[action.id]>state.clockMinutes : run.exploration?.entries?.[action.id]) return [];
    if(!action.spell) return [action];
    const casters=state.heroes.filter(hero=>state.party.includes(hero.id)&&hero.hp>0&&!sheet(hero).armorUntrained&&
      spellList(hero).includes(action.spell)&&(action.spell==='light'||slots(hero)>0));
    return casters.length?[{...action,casters}]:[];
  });
}

export function interact(state,id,casterId,rng=random) {
  const action=contextualActions(state).find(entry=>entry.id===id);
  if(!action) return false;
  const caster=action.casters?.find(hero=>hero.id===casterId);
  if(action.spell&&!caster) return false;
  const run=state.run;
  run.log=[];
  delete run.narration;
  run.history.push({scene:run.scene,choice:action.text,context:true});
  if(action.revisit){
    enter(run,action.revisit);
    return true;
  }
  run.exploration??={};
  run.exploration.entries??={};
  let consequence=action.clue;
  let complete=true;
  let restored=0;
  if(action.spell==='cure'){
    caster.slots=slots(caster)-1;
    rng.label=caster.name+' — Cure Wounds';
    const modifier=sheet(caster).m[caster.type==='Wizard'?3:4];
    restored=Math.min(3,Math.max(0,die(8,rng)+modifier));
    complete=restored===3;
    consequence=complete?action.clue:'Pip is still injured, but the spell closed some of the wound.';
    run.log=[caster.name+' casts Cure Wounds. Pip recovers '+restored+' HP.'];
  }
  run.exploration.entries[id]=consequence;
  if(action.duration){
    run.exploration.effects??={};
    run.exploration.effects[id]=state.clockMinutes+action.duration;
  }
  const grantedFlag=action.flag&&complete&&!run.flags[action.flag]?action.flag:undefined;
  if(action.flag&&complete) run.flags[action.flag]=true;
  const narration=restored>0?narrate(state,{event:'heal',outcome:'success',actor:caster.name,target:'Pip',
    actorId:caster.id,targetId:'pip',actorRole:caster.id===state.heroes[0]?.id?'player':'companion',targetRole:'npc',spell:'cure-wounds',environment:{scene:run.scene},metadata:{hpRestored:restored}}):
    !action.spell?narrate(state,{event:'exploration',outcome:'discovered',tags:['interaction'],environment:{scene:run.scene},metadata:{interactionId:id,grantedFlag}}):null;
  if(narration){
    run.history.at(-1).narration=[narration];
    rng.describe?.(narration);
  }
  run.pendingNarration={text:consequence,narration};
  return true;
}

export function restInAdventure(state,expenditure,rng=random) {
  if(!shortRest(state,expenditure,rng)) return false;
  const run=state.run;
  delete run.narration;
  run.history.push({scene:run.scene,choice:'Took a short rest'});
  const next=destination(run,run.scene);
  enter(run,next);
  const narration=next!==campaignOf(run).timeout?narrate(state,{event:'rest',outcome:'success',rest:'short'}):null;
  if(narration){run.history.at(-1).narration=[narration];rng.describe?.(narration);}
  run.pendingNarration={narration,text:next===campaignOf(run).timeout?sceneBody(run):
    'An hour passes in shelter. Hit dice and recovered features are recorded on your character sheet.'};
  return true;
}


export function settle(s,rng=random){const r=s.run;if(!r||r.settled||!scenes[r.scene].ending)return false;const ending=scenes[r.scene].ending;if(!meetsRequirements(r,r.scene))return false;const reward=campaignOf(r).rewards?.[ending];const win=reward?!reward.failed:ending==='success';const gold=reward?.gold??(win?100+(r.flags.rescued?40:0)+(r.flags.evidence?20:0):0);
const xp=reward?.xp??(win?100:15);
r.receipt={gold,xp,levels:[]};
s.gold+=gold;s.reputation+=win?2:0;for(const h of s.heroes.filter(h=>s.party.includes(h.id)&&!h.dead)){const oldMax=sheet(h).max,oldHP=hpOf(h),oldLevel=h.level,oldSlots=slotMax(h);h.xp+=xp;while(h.level<20&&h.xp>=xpThresholds[h.level])h.level++;setHP(h,oldHP+sheet(h).max-oldMax);
if(h.level>oldLevel){
  const messages=[];
  if(oldLevel<2&&h.level>=2&&h.type==='Fighter')messages.push('Action Surge grants an extra action once per short or long rest.');
  if(oldLevel<2&&h.level>=2&&h.type==='Rogue')messages.push('Cunning Action unlocks bonus-action Dash and Disengage.');
  if(oldLevel<2&&h.level>=2&&h.type==='Ranger')messages.push('Cure Wounds and first-level spell slots are unlocked.');
  if(slotMax(h)!==oldSlots)messages.push('First-level slot maximum: '+slotMax(h)+'.');
  r.receipt.levels.push({name:h.name,level:h.level,oldMax,max:sheet(h).max,proficiency:sheet(h).p,message:messages.join(' ')});
}}if(win&&!reward){
  const loot=items.filter(item=>item.slot!=='consumable');
  s.inventory.push(loot[Math.floor(rng()*loot.length)].id);
}s.adventureHistory??=[];s.adventureHistory.push({contract:r.contract||'ashmere',ending:r.scene,win,history:r.history,receipt:r.receipt,flags:{...r.flags}});if(s.tutorial?.stage==='ready'&&win&&r.contract==='ashmere')s.tutorial.stage='done';r.settled=true;r.reward=gold;return true;}

export function usePotion(state,targetId,rng=random) {
  const index=state.inventory.indexOf(potionId);
  if(index<0) return false;
  const run=state.run;
  if(run?.pendingCheck||run?.pendingNarration||run?.settled) return false;
  const battle=run?.battle;
  let target;
  if(battle){
    const actor=battle.units[battle.index];
    target=battle.units.find(unit=>String(unit.id)===String(targetId)&&!unit.side&&!unit.dead);
    if(!battle.started||outcome(battle)||actor.side||!actor.hp||battle.action||!target||
      distance(actor,target)>5||target.hp>=target.max) return false;
    battle.action=true;
  }else{
    target=state.heroes.find(hero=>hero.id===Number(targetId)&&!hero.dead&&state.party.includes(hero.id));
    if(!target||hpOf(target)<=0||hpOf(target)>=sheet(target).max) return false;
  }
  state.inventory.splice(index,1);
  rng.label=target.name+' — Potion of Healing';
  const healing=die(4,rng)+die(4,rng)+2;
  const before=battle?target.hp:hpOf(target);
  if(battle){
    target.hp=Math.min(target.max,target.hp+healing);
    target.stable=false;
    target.success=target.fail=0;
  }else setHP(target,before+healing);
  const restored=(battle?target.hp:hpOf(target))-before;
  const text=target.name+' recovers '+restored+' HP from a Potion of Healing.';
  if(battle) battle.log.push(text);
  else if(run) run.pendingNarration={text};
  return true;
}


export function battleAction(s,action,target,rng=random){const r=s.run,b=r?.battle;if(!b)return false;if(action==='potion')return usePotion(s,target,rng);if(action==='finish'||action==='withdraw'){
  const o=action==='withdraw'&&b.started&&!outcome(b)?'retreat':outcome(b);
  if(!o)return false;for(const u of b.units.filter(u=>!u.side)){const h=s.heroes.find(h=>h.id===u.id);if(u.hp===0&&!u.dead){if(o==='retreat'||(o==='loss'&&b.choice?.scene==='tutorial_wolf')){
  u.hp=1;u.stable=false;u.success=u.fail=0;
  b.log.push(`${u.name} is carried to safety with 1 HP (adventure evacuation rule).`);
}else{while(!u.dead&&!u.stable&&!u.hp)deathSave(u,rng,b.log);if(u.stable){rng.label=u.name+" — recovery hours";const hours=die(4,rng);u.hp=1;u.stable=false;b.time=(b.time||0)+hours;b.log.push(`${u.name} stabilizes and regains 1 HP after ${hours} hours of recovery.`);}}}h.dead=!!u.dead;h.slots=u.slots??h.slots;h.wind=!!u.wind;h.surge=!!u.surge;h.tempHP=u.tempHP||0;h.tempUntil=u.tempUntil||0;setHP(h,u.dead?0:u.hp);}s.party=s.party.filter(id=>!s.heroes.find(h=>h.id===id)?.dead);r.log=b.log;r.narration=b.narration;r.pendingNarration={text:o==='win'?'The fighting ends. Your party surveys the battlefield and tends to the wounded.':o==='retreat'?'The party withdraws and the contract ends. Injuries and spent spell slots carry back to the guild.':'The party is driven off. Survivors reach the guild, but the contract is lost.'};if(b.choice){r.history.push({scene:b.choice.scene,choice:b.choice.text,combatLog:b.log,...(b.narration?.length?{narration:b.narration}:{})});if(o==='win'){if(b.choice.flag)r.flags[b.choice.flag]=true;if(b.choice.heal)for(const h of s.heroes.filter(h=>s.party.includes(h.id)&&!h.dead))setHP(h,hpOf(h)+Math.ceil(sheet(h).max*b.choice.heal/100));}}r.hours+=b.time||0;advanceTime(s,(b.time||0)*60+Math.max(1,Math.ceil(b.round/10)));enter(r,o==='loss'?(campaignOf(r).retreat ?? 'defeat'):o==='retreat'?retreatScene(r):destination(r,b.next));delete r.battle;return true;}
return turn(b,action,target,rng,s);
}
