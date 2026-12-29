// ============================================================
// OFFLINE PROGRESS — simulate gains while the game was closed
// Active skill action + hirelings progress; combat pauses
// ("your hero makes camp").
// ============================================================
import { state, actionTime, hirelingRate, skillLevel, offlineCapHours, perkEffect, homeBonus } from '../core/state.js';
import { SKILLS, getAction, TRAINABLE_SKILLS } from '../data/skills.js';
import { getItem } from '../data/items.js';
import { hasInputs } from './inventory.js';
import { completeAction, hirelingTask } from './skills.js';
import { processTownOffline } from './town.js';
import { playRealms } from './realmclock.js';
import { playDominion } from './dominion.js';
import { missions, ready } from './guild.js';

const staffTotals = () => Object.values(state.dominion?.specialists || {}).reduce((t, s) => ({ worked: t.worked + s.worked, paid: t.paid + s.paid }), { worked: 0, paid: 0 });
import { settleAll } from './pets.js';
import { getSpecies } from '../data/pets.js';

// Returns a summary { seconds, cappedSeconds, gains: [{icon,text}] } or null.
export function processOffline(elapsedOverride) {
  const now = Date.now();
  const elapsed = Math.floor(elapsedOverride ?? (now - (state.lastSeen || now)) / 1000);
  state.lastSeen = now;
  if (elapsed < 1) return null;

  const capSeconds = offlineCapHours() * 3600;
  const seconds = Math.min(elapsed, capSeconds);
  const gains = [];
  const beforeItems = {...state.inventory};
  const beforeXp = Object.fromEntries(Object.entries(state.skills).map(([id, skill]) => [id, skill.xp]));
  const beforeGold = state.gold;

  // Active skill action
  const act = state.activity;
  if (act?.type === 'skill') {
    const action = getAction(act.skillId, act.actionId);
    if (action) {
      const time = actionTime(act.skillId, action) / 1000;
      let completions = Math.floor(seconds / time);

      while (completions-- > 0) {
        if (action.input && !hasInputs(action.input)) break;
        if (!completeAction(act.skillId, action, { announce: false })) break;

      }

    }
  } else if (act?.type === 'combat') {
    gains.push({ icon: '⛺', text: 'Your hero made camp — combat pauses while you\'re away.' });
    state.activity = null;
  }

  // Hirelings
  for (const skillId of TRAINABLE_SKILLS) {
    const rate = hirelingRate(skillId);
    if (rate <= 0) continue;
    const actionId = hirelingTask(skillId);
    const action = getAction(skillId, actionId);
    if (!action || skillLevel(skillId) < action.level) continue;
    const time = actionTime(skillId, action) / 1000;
    // Unspent Hours makes the time you were away count for more.
    const offlineRate = rate * (1 + perkEffect('offline_rate') + homeBonus('offline_rate'));
    let completions = Math.floor((seconds * offlineRate) / time);

    while (completions-- > 0) {
      if (action.input && !hasInputs(action.input)) break;
      if (!completeAction(skillId, action, { announce: false })) break;

    }

  }

  // Hearthwick keeps trading while you're away
  const pr = state.portalRealms, arrived = pr.applied.length, shifts = Object.values(pr.outposts).reduce((n, o) => n + (o.shifts || 0), 0);
  const lastBefore = pr.applied.at(-1), staffBefore = staffTotals();
  const townGains = processTownOffline(seconds, elapsed, (ms, until) => { playRealms(ms, until); playDominion(ms, until); });
  if (townGains) {
    gains.push({ icon: '🏘️', text: `Hearthwick worked ${townGains.cycles} shift${townGains.cycles > 1 ? 's' : ''} — net 🪙 ${Math.floor(townGains.gold).toLocaleString()}` });

  }

  const worked = Object.values(pr.outposts).reduce((n, o) => n + (o.shifts || 0), 0) - shifts;
  if (worked) gains.push({ icon: '🏕️', text: `The outpost worked ${worked} shift${worked > 1 ? 's' : ''}.` });
  const staffed = staffTotals();
  if (staffed.worked > staffBefore.worked) gains.push({ icon: '🧰', text: `Specialists finished ${(staffed.worked - staffBefore.worked).toLocaleString()} pieces of work for 🪙 ${(staffed.paid - staffBefore.paid).toLocaleString()} in wages.` });
  const back = missions().filter(m => ready(m, now)).length;
  if (back) gains.push({ icon: '🧭', text: `${back === 1 ? 'A party is' : `${back} parties are`} back at the Guild with a report.` });
  const delivered = lastBefore ? pr.applied.length - 1 - pr.applied.lastIndexOf(lastBefore) : pr.applied.length - arrived;
  if (delivered) gains.push({ icon: '📦', text: `${delivered} shipment${delivered > 1 ? 's' : ''} arrived.` });

  // Pets: care decays against the wall clock, so this is just a report.
  // Eggs, notably, are NOT capped by offline hours — they warm on real time.
  settleAll();
  const hatching = (state.pets?.incubator || []).filter(e => now >= e.readyAt);
  if (hatching.length) {
    gains.push({ icon: '🥚', text: `${hatching.length} egg${hatching.length > 1 ? 's are' : ' is'} ready to hatch — ${
      hatching.map(e => getSpecies(e.species)?.eggName).join(', ')}` });
  }
  const neglected = Object.values(state.pets?.owned || {})
    .filter(p => Math.min(p.hunger ?? 100, p.happy ?? 100) < 30);
  if (neglected.length) {
    gains.push({ icon: '😖', text: `${neglected.map(p => p.name).join(', ')} ${
      neglected.length > 1 ? 'are' : 'is'} sulking and needs feeding.` });
  }

  for (const [skillId, skill] of Object.entries(state.skills)) {
    const xp = skill.xp - (beforeXp[skillId] || 0);
    if (xp) gains.push({ icon: SKILLS[skillId]?.icon || '✨', text: `${SKILLS[skillId]?.name || skillId}: +${Math.floor(xp)} XP` });
  }
  for (const itemId of new Set([...Object.keys(beforeItems), ...Object.keys(state.inventory)])) {
    const qty = (state.inventory[itemId] || 0) - (beforeItems[itemId] || 0);
    if (qty) gains.push({ icon: getItem(itemId)?.icon || '📦', text: `${getItem(itemId)?.name || itemId}: ${qty > 0 ? '+' : ''}${qty} (net)` });
  }
  const gold = state.gold - beforeGold;
  if (gold) gains.push({ icon: '🪙', text: `Gold: ${gold > 0 ? '+' : ''}${Math.floor(gold).toLocaleString()} (net)` });

  if (gains.length === 0) return null;
  return { seconds: elapsed, cappedSeconds: seconds, capped: elapsed > capSeconds, gains };
}
