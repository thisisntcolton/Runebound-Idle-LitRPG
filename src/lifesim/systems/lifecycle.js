import { expansion, progressExpansion, applyHouseholdFinances } from './expansion.js';
import { pilotChoiceQuote, applyPilotChoice } from './pilot.js';
import { startEncounter } from './dialogue.js';
import {paths,netWorth,refreshAchievements} from './paths.js';
import { initLife, finance, annualLife, seasonalFinance, financialRecovery, lifeOptions, syncChildren } from './life.js';
import { state, stageForAge, clampStat } from '../core/state.js';
import { isSaveCurrent, saveGame } from '../core/save.js';
import { getBackground, getTrait, rollDraftCharacter, FIRST_NAMES, pickRandom } from '../data/traits.js';
import { ACTIVITY_POINTS, SEASONS, initializeCalendar, npcAge } from '../core/calendar.js';
import { COMMITMENTS, canStartCommitment, startCommitment, progressCommitments } from './commitments.js';
import { drawSeasonEvent, eventById, scheduleEventConsequences, triggerEvent } from './events.js';
import { getActionById, getActionsForCharacter } from '../data/actions.js';

export function ensureDraft(overrides = {}) {
  if (!state.draft) {
    state.draft = rollDraftCharacter(overrides);
  }
  return state.draft;
}

export function rerollDraft(keepNames = false) {
  const prev = state.draft || {};
  state.draft = rollDraftCharacter(
    keepNames ? { firstName: prev.firstName, lastName: prev.lastName, birthYear: prev.birthYear, appearance: prev.appearance } : {}
  );
  if(keepNames)state.draft.appearance=prev.appearance;
  saveGame();
}

// Aggregate passive modifiers from a character's starting traits
export function traitPassives(c) {
  const agg = {
    smartsGainMult: 1,
    healthLossMult: 1,
    happyLossMult: 1,
    happyBaseline: 0,
    looksDecayMult: 1,
    riskBonus: 0,
    incomeMult: 1,
    incomeBonus: 0,
    smartsFloor: 0,
    strainGainMult: 1,
    strainRecoveryMult: 1,
  };
  for (const tid of c?.traits || []) {
    const p = getTrait(tid)?.passive;
    if (!p) continue;
    if (p.smartsGainMult) agg.smartsGainMult *= p.smartsGainMult;
    if (p.healthLossMult) agg.healthLossMult *= p.healthLossMult;
    if (p.happyLossMult) agg.happyLossMult *= p.happyLossMult;
    if (p.happyBaseline) agg.happyBaseline += p.happyBaseline;
    if (p.looksDecayMult) agg.looksDecayMult *= p.looksDecayMult;
    if (p.riskBonus) agg.riskBonus += p.riskBonus;
    if (p.incomeMult) agg.incomeMult *= p.incomeMult;
    if (p.incomeBonus) agg.incomeBonus += p.incomeBonus;
    if (p.smartsFloor) agg.smartsFloor = Math.max(agg.smartsFloor, p.smartsFloor);
    if (p.strainGainMult) agg.strainGainMult *= p.strainGainMult;
    if (p.strainRecoveryMult) agg.strainRecoveryMult *= p.strainRecoveryMult;
  }
  return agg;
}

// Qualitative hint of hidden Strain (the raw 0-100 meter stays hidden under the hood!)
export function strainOutlook(c) {
  return c.strain >= 75
    ? { label: 'Stressed', tone: 'warn', tip: 'Rest and treatment can help you recover.' }
    : { label: 'Managing well', tone: 'good', tip: 'Rest is available every season.' };
}

export function applyStatDelta(c, key, rawDelta) {
  if (!rawDelta || !(key in c.stats)) return 0;
  const p = traitPassives(c);
  const cur = c.stats[key];
  let d = rawDelta;

  if (key === 'smarts' && d > 0) d *= p.smartsGainMult;
  if (key === 'health' && d < 0) d *= p.healthLossMult;
  if (key === 'happiness' && d < 0) d *= p.happyLossMult;

  if (d > 0) {
    if (cur >= 88) d *= 0.35;
    else if (cur >= 75) d *= 0.62;
    if (key === 'smarts' || key === 'looks') {
      // Stochastic rounding preserves small gains without guaranteeing +1 per action.
      if (cur >= 95) d *= 0.25;
      else if (cur >= 88) d *= 0.5;
      const whole = Math.floor(d);
      d = whole + (Math.random() < d - whole ? 1 : 0);
    } else d = Math.max(1, Math.round(d));
  } else {
    d = Math.min(-1, Math.round(d));
  }

  const next = clampStat(cur + d);
  const actual = next - cur;
  c.stats[key] = next;
  return actual;
}

export function applyStrainDelta(c, rawStrain) {
  if (!rawStrain) return;
  const p = traitPassives(c);
  const scaled = rawStrain > 0
    ? rawStrain * p.strainGainMult
    : rawStrain * p.strainRecoveryMult;
  c.strain = Math.max(0, Math.min(100, Math.round((c.strain || 0) + scaled)));
}

export function startLifeFromDraft(custom = {}, persist = true) {
  const d = { ...(state.draft || rollDraftCharacter()), ...custom };
  const bg = getBackground(d.backgroundId);

  const stats = {
    health: 64 + Math.floor(Math.random() * 15),
    happiness: 58 + Math.floor(Math.random() * 15),
    smarts: 38 + Math.floor(Math.random() * 23),
    looks: 38 + Math.floor(Math.random() * 25),
  };

  for (const [k, v] of Object.entries(bg.mods || {})) {
    if (k in stats) stats[k] += v;
  }
  for (const tid of d.traits || []) {
    const tr = getTrait(tid);
    if (!tr) continue;
    for (const [k, v] of Object.entries(tr.mods || {})) {
      if (k in stats) stats[k] += v;
    }
  }
  for (const k of Object.keys(stats)) stats[k] = clampStat(stats[k]);

  const inheritedCash = Number(d.inheritedMoney || 0);
  const startingMoney = bg.startingMoney + inheritedCash;

  state.character = {
    firstName: (d.firstName || 'Alex').trim(),
    lastName: (d.lastName || 'Mercer').trim(),
    birthYear: Number(d.birthYear) || 1995,
    age: 0,
    year: Number(d.birthYear) || 1995,
    stage: 'Baby',
    alive: true,
    causeOfDeath: null,
    stats,
    appearance: d.appearance || {},
    threads: [],
    money: startingMoney,
    peakMoney: startingMoney,
    backgroundId: bg.id,
    traits: d.traits || [],
    flags: d.inheritedHome ? { homeowner: true } : {},
    children: [],
    strain: 0,
    yearActions: [],
    lastRoutine: [],
    lastRoutineStage: 'Baby',
    progress: {
      career: 0,
      promotions: 0,
      school: 0,
      social: 0,
      hustle: 0,
    },
  };

  initLife(state.character);
  if (d.inheritedAssets) Object.assign(state.character.life, d.inheritedAssets);
  initializeCalendar(state.character);
  expansion(state.character);

  if (!state.dynasty.familyName) {
    state.dynasty.familyName = state.character.lastName;
  }

  state.mode = 'live';
  state.pendingEvents = [];
  state.seenOnce = {};
  state.recentEvents = [];
  state.log = [
    {
      age: 0,
      year: state.character.year,
      season: state.character.season,
      stage: 'Baby',
      tone: 'milestone',
      text: `Born into the ${state.character.lastName} family (${bg.name}).${inheritedCash > 0 ? ` Inherited $${inheritedCash.toLocaleString()} from the family estate.` : ''}`,
    },
  ];
  state.draft = null;
  if (persist) saveGame();
}

export function addLog(text, tone = 'neutral') {
  const c = state.character;
  if (!c) return;
  state.log.unshift({
    age: c.age,
    year: c.year,
    season: c.season,
    stage: c.stage,
    tone,
    text,
  });
}

// Compute passive yearly net income/upkeep (including promotions & hustle mastery!)
export function yearlyCashDelta(c) {
  return finance(c, traitPassives(c)).net;
}

// Check availability before spending activity points.
export function canPerformAction(c, action) {
  if (!c || !c.alive || !action) return { ok: false, reason: 'Unavailable' };
  if (state.pendingEvents.length > 0 || c.encounter) return { ok: false, reason: 'Resolve event first' };
  if(c.paths?.sentence) return {ok:false,reason:'In prison'};
  if (action.id === "work_overtime" && !initLife(c).job) return {ok:false,reason:"Requires job"};
  if (action.seasons && !action.seasons.includes(SEASONS[c.season])) return { ok: false, reason: 'Wrong season' };
  if (!action.stages.includes(c.stage)) return { ok: false, reason: 'Wrong life stage' };
  if (c.activityPoints < action.cost) return { ok: false, reason: `Needs ${action.cost}⚡` };
  if (action.minMoney && c.money < action.minMoney) return { ok: false, reason: `Needs $${action.minMoney}` };
  if (action.maxPerYear) {
    const count = (c.yearActions || []).filter(id => id === action.id).length;
    if (count >= action.maxPerYear) return { ok: false, reason: `Max ${action.maxPerYear}/yr` };
  }
  return { ok: true };
}

export function performActivity(actionId, persist = true) {
  const c = state.character;
  const action = getActionById(actionId);
  const check = canPerformAction(c, action);
  if (!check.ok) return null;

  c.activityPoints -= action.cost;
  c.yearActions = c.yearActions || [];
  c.yearActions.push(action.id);
  c.seasonActions.push(action.id);

  const deltas = {};
  for (const [k, v] of Object.entries(action.effects || {})) {
    if (k === 'money') {
      c.money += v;
      deltas.money = (deltas.money || 0) + v;
      if (c.money > c.peakMoney) c.peakMoney = c.money;
    } else if (k === 'strain') {
      applyStrainDelta(c, v);
    } else if (k in c.stats) {
      const actual = applyStatDelta(c, k, v);
      if (actual !== 0) deltas[k] = (deltas[k] || 0) + actual;
    }
  }

  const l=initLife(c);
  if(action.progress?.school && c.age<18) l.education.grade=clampStat(l.education.grade+5*action.progress.school);
  if(l.job && action.progress?.career) l.job.performance=clampStat(l.job.performance+12*action.progress.career);
  if (action.strain) applyStrainDelta(c, action.strain);

  if (action.progress) {
    c.progress = c.progress || { career: 0, promotions: 0, school: 0, social: 0, hustle: 0 };
    for (const [pk, pv] of Object.entries(action.progress)) {
      c.progress[pk] = (c.progress[pk] || 0) + pv;
    }
  }

  if (c.stats.health <= 0) {
    finalizeDeath('Collapsed from severe exhaustion and failing health');
  }

  if (persist) saveGame();
  return { deltas, action };
}

// Execute a sequence of action IDs (for "Repeat Last Year" or a saved/preset Routine)
export function runActionRoutine(seq = []) {
  const c = state.character;
  if (!c || !c.alive || c.encounter || state.pendingEvents.length > 0) return null;

  const combinedDeltas = {};
  let executed = 0;

  for (const actId of seq) {
    const before={...c.stats,money:c.money};
    let res;
    if(getActionById(actId)) res=performActivity(actId);
    else { if(startEncounter(actId)) break; if(performLifeOption(actId)) res={deltas:Object.fromEntries(Object.entries(before).map(([k,v])=>[k,(k==='money'?c.money:c.stats[k])-v]))}; }
    if (!res) continue;
    executed += 1;
    for (const [k, v] of Object.entries(res.deltas || {})) {
      combinedDeltas[k] = (combinedDeltas[k] || 0) + v;
    }
    if (!c.alive || c.encounter) break;
  }

  saveGame();
  return { executed, deltas: combinedDeltas };
}

export function saveCurrentAsRoutine(name) {
  const c = state.character;
  if (!c || !c.seasonActions?.length) return false;
  const cleanName = (name || '').trim().slice(0, 28) || `${c.stage} Routine`;
  state.customRoutines = state.customRoutines || [];
  state.customRoutines.push({
    id: 'rt_' + Date.now().toString(36),
    name: cleanName,
    stage: c.stage,
    seq: c.seasonActions.filter(id => getActionById(id) || c.actionLabels?.[id]),
  });
  saveGame();
  return true;
}

export function deleteCustomRoutine(id) {
  state.customRoutines = (state.customRoutines || []).filter(r => r.id !== id);
  saveGame();
}

export function advanceSeason(expectedTick = state.character?.seasonTick) {
  const c = state.character;
  if (!c?.alive || c.seasonTick !== expectedTick || !isSaveCurrent() || c.encounter || state.pendingEvents.length) return null;

  const previousSentence = c.paths?.sentence;
  const summary = [];
  const deltas = {};
  const beforeCash = c.money;
  const actions = [...c.seasonActions];
  if (actions.length) {
    c.lastRoutine = actions.filter(id => getActionById(id) || c.actionLabels?.[id]);
    c.lastRoutineStage = c.stage;
  }
  applyStrainDelta(c, c.activityPoints > 0 ? -6 * c.activityPoints : -4);

  const commitmentCosts = progressCommitments(c, summary);
  const statement = seasonalFinance(c, traitPassives(c), commitmentCosts);
  applyHouseholdFinances(c, statement, message => summary.push(message));
  if (c.money < -5000) financialRecovery(c, summary);

  const winter = c.season === SEASONS.length - 1;
  if (winter) annualLife(c, summary, applyStatDelta);
  progressExpansion(c, previousSentence);
  const adjustment = c.money - beforeCash - statement.net;
  if (adjustment) {
    statement.adjustments = adjustment;
    statement.net += adjustment;
  }
  if (['Child', 'Teen'].includes(c.stage) && c.progress.school >= 5 && !c.flags.honor_scholar) {
    c.flags.honor_scholar = true;
    applyStatDelta(c, 'smarts', 4);
    summary.push('Named Top Honor Scholar.');
  }
  if (c.progress.social >= 4 && !c.flags.strong_circle) {
    c.flags.strong_circle = true;
    applyStatDelta(c, 'happiness', 4);
    summary.push('Built a circle of close friends.');
  }
  summary.forEach(message => addLog(message, 'milestone'));
  deltas.money = c.money - beforeCash;
  c.peakMoney = Math.max(c.peakMoney, c.money);
  if (c.stats.health <= 0) {
    finalizeDeath('Complications from failing health');
    saveGame();
    return { died: true, deltas };
  }

  c.seasonTick++;
  c.season = (c.season + 1) % SEASONS.length;
  c.activityPoints = ACTIVITY_POINTS;
  c.seasonActions = [];
  if (winter) {
    const previousStage = c.stage;
    c.age++;
    c.year++;
    c.stage = stageForAge(c.age);
    c.yearActions = [];
    applyYearlyDrift(c, deltas);
    if (c.stage !== previousStage) addLog('Entered ' + c.stage.toLowerCase() + ' life at age ' + c.age + '.', 'milestone');
    if (c.age % 10 === 0) addLog('Celebrated birthday ' + c.age + '.', 'milestone');
    if (checkDeath(c)) {
      saveGame();
      return { died: true, deltas };
    }
  }

  runRecurringRoutines(c);
  if (c.alive) drawSeasonEvent(state, c);
  const incident = getActiveEvent()?.pilot;
  const roll = incident && expansion(c).arcs[incident.arc]?.roll;
  if (incident?.incident === 'assault' && roll < 0.002 || incident?.incident === 'disaster' && roll < 0.001) {
    const tracker = expansion(c).arcs[incident.arc];
    tracker.status = 'ended';
    tracker.reason = 'Fatal incident';
    tracker.ended = c.seasonTick;
    finalizeDeath(incident.incident === 'assault' ? 'Fatal injuries after an assault' : 'Fatal injuries during a household disaster');
  }
  saveGame();
  return { died: !c.alive, deltas };
}

export const ageUp = advanceSeason;

function applyYearlyDrift(c, deltas) {
  const p = traitPassives(c);

  const baseline = clampStat(
    64 + p.happyBaseline
      + (c.flags.has_partner ? 4 : 0)
      + (c.flags.strong_circle ? 3 : 0)
      + (c.flags.homeowner ? 3 : 0)
      + (c.money < 0 ? -8 : 0)
  );
  const happyGap = c.stats.happiness - baseline;
  if (Math.abs(happyGap) >= 6) {
    const pull = happyGap > 0 ? -Math.ceil(happyGap * 0.14) : Math.ceil(Math.abs(happyGap) * 0.12);
    c.stats.happiness = clampStat(c.stats.happiness + pull);
  }

  if (c.age >= 15 && c.age <= 23 && Math.random() < 0.30 && c.stats.looks < 82) {
    c.stats.looks = clampStat(c.stats.looks + 1);
  } else if (c.age >= 32) {
    const fadeChance = (c.age >= 55 ? 0.68 : 0.45) * p.looksDecayMult;
    if (Math.random() < fadeChance) {
      const loss = c.age >= 68 && Math.random() < 0.35 ? 2 : 1;
      c.stats.looks = clampStat(c.stats.looks - loss);
    }
  }

  const floor = Math.max(58, p.smartsFloor);
  if (c.age >= 26 && c.stats.smarts > floor && Math.random() < 0.30) {
    c.stats.smarts = clampStat(c.stats.smarts - 1);
  }

  // Exceptional scores require maintenance, even before middle age.
  for (const key of ['smarts', 'looks']) {
    const current = c.stats[key];
    if (c.age >= 13 && current > 80) {
      const loss = Math.ceil((current - 80) * (key === 'looks' ? 0.18 : 0.15));
      const next = clampStat(current - loss);
      c.stats[key] = next;
      deltas[key] = (deltas[key] || 0) + next - current;
    }
  }

  if (c.age >= 65) {
    const rawWear = 1 + Math.floor((c.age - 62) / 9) + (Math.random() < 0.45 ? 2 : 0);
    const wear = Math.max(1, Math.round(rawWear * p.healthLossMult));
    c.stats.health = clampStat(c.stats.health - wear);
    deltas.health = (deltas.health || 0) - wear;
  } else if (c.age >= 38 && Math.random() < 0.42 * p.healthLossMult) {
    c.stats.health = clampStat(c.stats.health - 1);
  }
}

function checkDeath(c) {
  if (c.stats.health <= 0) {
    finalizeDeath('Complications from failing health');
    return true;
  }
  if (c.age >= 72) {
    const ageFactor = Math.pow(Math.max(0, c.age - 70) / 34, 2.4) * 0.42;
    const healthPenalty = c.stats.health < 35 ? (35 - c.stats.health) * 0.008 : 0;
    if (Math.random() < ageFactor + healthPenalty) {
      finalizeDeath('Passed away peacefully in their sleep of old age');
      return true;
    }
  }
  return false;
}

export function finalizeDeath(cause) {
  const c = state.character;
  if (!c?.alive) return;
  c.alive = false;
  c.causeOfDeath = cause;
  state.pendingEvents = [];
  state.mode = 'dead';
  addLog(`Died at age ${c.age} (${c.year}): ${cause}.`, 'bad');

  state.dynasty.ancestors.push({
    generation: state.dynasty.generation,
    name: `${c.firstName} ${c.lastName}`,
    birthYear: c.birthYear,
    deathYear: c.year,
    deathSeason: c.season,
    biography: state.log,
    estatePlanned: expansion(c).arcs.a23?.beat === 2,
    decisions: expansion(c).history,
    age: c.age,
    money: c.money,
    cause,
    childrenCount: c.children?.length || 0,
    traits: [...(c.traits || [])],
    storyHistory: c.journal?.history || [],
  });

  if (c.flags.wrote_memoirs) state.dynasty.legacyFlags.memoirs = true;
}

export function startPlayerEvent(id) {
  const c = state.character;
  const event = eventById(id);
  const cost = event?.pointCost ?? 0;
  if (!c?.alive || c.paths?.sentence || c.activityPoints < cost || !triggerEvent(state, c, id, "player")) return false;
  c.activityPoints -= cost;
  saveGame();
  return true;
}

export function getActiveEvent() {
  return eventById(state.pendingEvents[0]) || null;
}

export function resolveChoice(choiceIdx) {
  const c = state.character;
  const ev = getActiveEvent();
  if (!c || !ev || !isSaveCurrent()) return null;

  const choice = ev.choices[choiceIdx];
  if (choice && !pilotChoiceQuote(c, ev, choice).ok) return null;
  if (!choice || choice.startCommitment && !canStartCommitment(c, choice.startCommitment)) return null;

  state.pendingEvents.shift();
  const p = traitPassives(c);

  // Academic progress improves exam odds.
  const schoolBoost = (ev.id.includes('exam') || ev.id.includes('spelling')) && (c.progress?.school || 0) >= 2 ? 0.12 : 0;

  let outcome = choice;
  if (choice.risk) {
    const effectiveChance = Math.max(0.05, Math.min(0.95, choice.risk.chance + p.riskBonus + schoolBoost));
    const passed = Math.random() < effectiveChance;
    outcome = passed ? choice.risk.pass : choice.risk.fail;
  }

  const deltas = {};
  const effects = outcome.effects || {};
  for (const [k, v] of Object.entries(effects)) {
    if (k === 'money') {
      c.money += v;
      deltas.money = (deltas.money || 0) + v;
      if (c.money > c.peakMoney) c.peakMoney = c.money;
    } else if (k === "strain") {
      applyStrainDelta(c, v);
    } else if (k in c.stats) {
      const actual = applyStatDelta(c, k, v);
      if (actual !== 0) deltas[k] = (deltas[k] || 0) + actual;
    }
  }

  const commitment = outcome.startCommitment || choice.startCommitment;
  if (commitment && startCommitment(c, commitment)) addLog('Started ' + COMMITMENTS[commitment].label + '.', 'milestone');
  applyPilotChoice(c, ev, choice, choiceIdx);
  scheduleEventConsequences(c, choice, outcome);
  if (choice.setFlag) c.flags[choice.setFlag] = true;
  if (outcome.setFlag) c.flags[outcome.setFlag] = true;

  if (choice.addChild || outcome.addChild) {
    const childName = pickRandom(FIRST_NAMES);
    c.children.push({
      firstName: childName,
      lastName: c.lastName,
      birthYear: c.year,
      birthSeason: c.season,
    });
    addLog(`${childName} ${c.lastName} was born!`, 'milestone');
  }

  initLife(c); syncChildren(c);
  const netTone = (deltas.happiness || 0) + (deltas.health || 0) + ((deltas.money || 0) > 0 ? 4 : (deltas.money || 0) < -200 ? -4 : 0);
  const tone = netTone >= 4 ? 'good' : netTone <= -4 ? 'bad' : 'neutral';
  if (outcome.log) addLog(outcome.log, tone);

  if (c.stats.health <= 0) {
    finalizeDeath('Succumbed to critical injuries / poor health');
  }

  saveGame();
  return { deltas };
}

export function continueAsHeir(childIdx) {
  const prev = state.character;
  if (!prev || prev.alive || !prev.children?.length || !isSaveCurrent()) return false;
  const preferred = prev.children.find(child => child.npcId && child.npcId === expansion(prev).beneficiary);
  const child = prev.children[childIdx] || preferred || prev.children[0];

  const estateRate = prev.flags.estate_trust ? 0.9 : 0.7;
  const distributable = Math.max(0, prev.money + expansion(prev).savings - expansion(prev).arrears);
  const inheritedMoney = Math.floor(distributable * estateRate);

  state.dynasty.generation += 1;
  const rolled = rollDraftCharacter({
    firstName: child.firstName,
    lastName: child.lastName,
    birthYear: child.birthYear,
  });

  startLifeFromDraft({
    ...rolled,
    backgroundId: prev.backgroundId,
    inheritedMoney,
    inheritedHome: Boolean(prev.flags.homeowner),
    inheritedAssets: {home:prev.life.home,mortgage:prev.life.mortgage,investment:prev.life.investment,loan:prev.life.loan,car:prev.life.car,ambition: {...prev.life.ambition,skills:{},followers:0,views:0,posts:0,viral:0,creatorIncome:0}},
  }, false);
  const heir=state.character;heir.year=prev.year;heir.age=npcAge(prev,child);heir.stage=stageForAge(heir.age);heir.inheritedWorth=Math.max(0,netWorth(prev));heir.life.education.credentials=heir.age>=18?['highschool']:[];for(const [id,r] of Object.entries(paths(prev).active))if(+id>=81&&+id<=120)paths(heir).active[id]={...r};heir.season=prev.season;heir.seasonTick=heir.age*4+heir.season;state.log=[];addLog('Inherited the family estate at age '+heir.age,'milestone');
  if (expansion(prev).arcs.a23?.beat === 2) {
    const receipt = { event: 'a23_4', season: heir.seasonTick, fromGeneration: state.dynasty.generation - 1, inheritedMoney };
    expansion(heir).history.push(receipt);
    addLog('The family estate plan was settled at inheritance.', 'milestone');
  }
  saveGame();
  return true;
}

export function beginNewDynasty() {
  state.dynasty = {
    generation: 1,
    familyName: '',
    ancestors: [],
    legacyFlags: {},
  };
  state.mode = 'create';
  state.character = null;
  state.pendingEvents = [];
  state.draft = rollDraftCharacter();
  saveGame();
}

export { getActionsForCharacter };

export function performLifeOption(id, persist = true) {
  const c = state.character;
  if (!c?.alive || c.encounter || state.pendingEvents.length) return false;
  const option = lifeOptions(c).find(item => item.id === id);
  if (!option?.ok) return false;
  const previousChildren = c.children.length;
  const previousJob = c.life.job?.id;
  const discoveries = Object.keys(paths(c).discovered).length;
  c.activityPoints -= option.cost;
  c.money -= option.cash;
  option.run();
  refreshAchievements(c);
  if (Object.keys(paths(c).discovered).length > discoveries) addLog('Unlocked a life path through ' + option.label + '.', 'milestone');
  if (c.life.job?.id !== previousJob && c.life.job) addLog('Started work as ' + c.life.job.name + '.', 'milestone');
  for (const child of c.children.slice(previousChildren)) addLog(child.firstName + ' was born!', 'milestone');
  if (/^(?:course:|marry:|date:|divorce:|clinic:|home:|business:|recovery:bankruptcy|retire$)/.test(id)) addLog(option.label, 'milestone');
  c.peakMoney = Math.max(c.peakMoney, c.money);
  (c.actionLabels ??= {})[id] = option.label;
  c.yearActions.push(id);
  c.seasonActions.push(id);
  if (option.cooldownKey !== id) c.seasonActions.push(option.cooldownKey);
  if (persist) saveGame();
  return true;
}

const recurringOptions = new Set(['invest']);
const recurringInteractive = /^(?:skill:|time:)/;

export function routineChoices(c) {
  return [
    ...getActionsForCharacter(c).map(action => ({ id: action.id, label: action.name })),
    ...lifeOptions(c).filter(option => recurringOptions.has(option.id) || recurringInteractive.test(option.id)),
  ];
}

export function configureRoutine(id, action) {
  const c = state.character;
  if (!c?.alive || c.encounter || state.pendingEvents.length) return false;
  const routine = c.routines.find(item => item.id === id);
  if (action === 'cancel' && routine) c.routines = c.routines.filter(item => item !== routine);
  else if (action === 'pause' && routine) routine.paused = !routine.paused;
  else if (action === 'priority' && routine) c.routines = [routine, ...c.routines.filter(item => item !== routine)];
  else if (action === 'add' && !routine && routineChoices(c).some(item => item.id === id)) {
    c.routines.push({ id, paused: false, status: '' });
  } else return false;
  saveGame();
  return true;
}

function runRecurringRoutines(c) {
  for (const routine of c.routines) {
    if (routine.paused || !c.alive || routine.lastTick === c.seasonTick) continue;
    routine.lastTick = c.seasonTick;
    const action = getActionById(routine.id);
    const availability = action ? canPerformAction(c, action)
      : lifeOptions(c).find(option => option.id === routine.id);
    routine.status = availability?.ok ? 'Completed this season' : availability?.reason || 'Unavailable this season';
    if (!availability?.ok) continue;
    if (action) performActivity(routine.id, false);
    else performLifeOption(routine.id, false);
  }
}
