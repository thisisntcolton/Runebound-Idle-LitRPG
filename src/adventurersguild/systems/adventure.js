import {die,skillBonus,sheet,hpOf,setHP,xpThresholds,random} from '../core/rules.js';import {begin,outcome,turn,deathSave} from './turns.js';
import {scenes} from '../data/adventure.js';import {items} from '../data/content.js';
import {campaigns,deadline,campaignOf} from '../data/campaigns.js';
import {checkName,resolveCheck} from '../core/checks.js';
export function start(s,contract="ashmere"){const campaign=Object.hasOwn(campaigns,contract)&&campaigns[contract];if(!campaign)return false;if(s.tutorial&&s.tutorial.stage!=='done'&&(s.tutorial.stage!=='ready'||contract!=='ashmere'))return false;if(s.adventureHistory?.some(x=>x.contract===contract&&x.win))return false;if(s.run||!s.party.length||s.party.some(id=>!s.heroes.find(h=>h.id===id)?.hp))return false;s.run={contract,scene:s.tutorial?.stage==='ready'&&campaign.introduction?campaign.introduction:campaign.start,hours:0,flags:{},log:[],history:[],settled:false};return true;}
export function sceneBody(run) {
  const scene = scenes[run.scene];
  return scene.bodyVariants?.find(variant => run.flags[variant.requires])?.body ?? scene.body;
}

export const retreatScene = run => campaignOf(run).retreat ?? 'retreat';

function enter(run, next) {
  run.scene = next;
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
export function choose(s,index,heroId,rng=random){const r=s.run;if(!r||r.battle||r.pendingNarration||r.settled||scenes[r.scene].ending)return false;const c = available(r, s)[index];
  if (!c) return false;
  let next = c.next, time = c.time || 0;
  const checked = checkName(c);
  const h = checked && s.heroes.find(hero => hero.id === heroId && s.party.includes(hero.id) && hero.hp > 0 && (!c.requiresClass || c.requiresClass === hero.type));
  if (checked && !h) return false;
  r.log = [];
  let result;
  if (checked) {
    const { outcome, ...check } = resolveCheck(h, c, rng);
    next = outcome.next;
    time = outcome.time ?? time;
    result = check;
  }
  if(c.foes){r.battle=begin(s.party.map(id=>s.heroes.find(h=>h.id===id)).filter(Boolean),c.foes,next);r.battle.time=time;r.battle.choice={flag:c.flag,heal:c.heal,text:c.text,scene:r.scene};return true;}if(c.flag)r.flags[c.flag]=true;if(c.heal)for(const h of s.heroes.filter(h=>s.party.includes(h.id)&&h.hp>0))setHP(h,hpOf(h)+Math.ceil(sheet(h).max*c.heal/100));r.hours+=time;r.history.push({scene:r.scene,choice:c.text,...(result?{check:result}:{})});enter(r,destination(r,next));
  if (result) r.pendingNarration = { text:sceneBody(r), check:result, destination:scenes[r.scene].title };
  return true;}
export function settle(s,rng=random){const r=s.run;if(!r||r.settled||!scenes[r.scene].ending)return false;const ending=scenes[r.scene].ending;if(!meetsRequirements(r,r.scene))return false;const reward=campaignOf(r).rewards?.[ending];const win=reward?!reward.failed:ending==='success';const gold=reward?.gold??(win?100+(r.flags.rescued?40:0)+(r.flags.evidence?20:0):0);s.gold+=gold;s.reputation+=win?2:0;for(const h of s.heroes.filter(h=>s.party.includes(h.id)&&!h.dead)){const oldMax=sheet(h).max,oldHP=hpOf(h);h.xp+=reward?.xp??(win?100:15);while(h.level<20&&h.xp>=xpThresholds[h.level])h.level++;setHP(h,oldHP+sheet(h).max-oldMax);}if(win&&!reward)s.inventory.push(items[Math.floor(rng()*items.length)].id);s.adventureHistory??=[];s.adventureHistory.push({contract:r.contract||'ashmere',ending:r.scene,win,history:r.history,flags:{...r.flags}});if(s.tutorial?.stage==='ready'&&win&&r.contract==='ashmere')s.tutorial.stage='done';r.settled=true;r.reward=gold;return true;}

export function battleAction(s,action,target,rng=random){const r=s.run,b=r?.battle;if(!b)return false;if(action==='finish'||action==='withdraw'){
  const o=action==='withdraw'&&b.started&&!outcome(b)?'retreat':outcome(b);
  if(!o)return false;for(const u of b.units.filter(u=>!u.side)){const h=s.heroes.find(h=>h.id===u.id);if(u.hp===0&&!u.dead){if(o==='loss'||o==='retreat'){
  u.hp=1;u.stable=false;u.success=u.fail=0;
  b.log.push(`${u.name} survives the escape with 1 HP (adventure recovery rule).`);
}else{while(!u.dead&&!u.stable&&!u.hp)deathSave(u,rng,b.log);if(u.stable){rng.label=u.name+" — recovery hours";const hours=die(4,rng);u.hp=1;u.stable=false;b.time=(b.time||0)+hours;b.log.push(`${u.name} stabilizes and regains 1 HP after ${hours} hours of recovery.`);}}}h.dead=!!u.dead;h.slots=u.slots??h.slots;h.wind=!!u.wind;setHP(h,u.dead?0:u.hp);}s.party=s.party.filter(id=>!s.heroes.find(h=>h.id===id)?.dead);r.log=b.log;r.pendingNarration={text:o==='win'?'The fighting ends. Your party surveys the battlefield and tends to the wounded.':o==='retreat'?'The party withdraws and the contract ends. Injuries and spent spell slots carry back to the guild.':'The party is driven off. Survivors reach the guild, but the contract is lost.'};if(b.choice){r.history.push({scene:b.choice.scene,choice:b.choice.text});if(o==='win'){if(b.choice.flag)r.flags[b.choice.flag]=true;if(b.choice.heal)for(const h of s.heroes.filter(h=>s.party.includes(h.id)&&!h.dead))setHP(h,hpOf(h)+Math.ceil(sheet(h).max*b.choice.heal/100));}}r.hours+=b.time||0;enter(r,o==='loss'?(campaignOf(r).retreat ?? 'defeat'):o==='retreat'?retreatScene(r):destination(r,b.next));delete r.battle;return true;}return turn(b,action,target,rng);}
