// ============================================================
// SPECIALISTS — a second, professional pair of hands in each trade
//
// The first hirelings are untouched. A specialist is signed for a fee, set
// to one piece of work, and paid by the piece: wage and materials leave
// together with the goods arriving, or nothing happens at all and they
// stop and say why. They earn goods, not experience.
// ============================================================
import { state, actionOpen, actionTime, buyPrice, doubleChance, skillLevel } from '../core/state.js';
import { SKILLS, getAction, TRAINABLE_SKILLS } from '../data/skills.js';
import { HIRELINGS } from '../data/upgrades.js';
import { getItem } from '../data/items.js';
import { SPECIALISTS, WORKFORCE, getSpecialist } from '../data/dominion.js';
import { emit } from '../core/events.js';
import { hasInputs, spendGold } from './inventory.js';
import { completeAction, hirelingTask } from './skills.js';
import { note, tally } from './portals.js';

const crew = () => state.dominion.specialists;
export const onStaff = skill => crew()[skill] || null;
export const hirelingOf = skill => HIRELINGS.find(h => h.skill === skill);
export const rateOf = skill => WORKFORCE.RATE[(onStaff(skill)?.rank || 1) - 1];
export const canDo = (skill, action) => !!action && !action.realm && actionOpen(action) && skillLevel(skill) >= action.level;

/** What signing them, or the next rank, costs. Null at the top. */
export function feeFor(skill) {
  const times = WORKFORCE.RANK_COST[onStaff(skill)?.rank || 0];
  return times ? buyPrice(hirelingOf(skill).baseCost * WORKFORCE.FEE_TIMES * times) : null;
}
/** Everything that has to be true before they will sign. */
export function requirements(skill) {
  const first = hirelingOf(skill);
  return [
    { text: 'Era II', met: (state.era || 1) >= 2 },
    { text: `${SKILLS[skill].name} level ${WORKFORCE.SKILL_LEVEL}`, met: skillLevel(skill) >= WORKFORCE.SKILL_LEVEL },
    { text: `${first.name} at rank ${WORKFORCE.HIRELING_RANK}`, met: (state.hirelings[first.id] || 0) >= WORKFORCE.HIRELING_RANK },
  ];
}

export function sign(skill) {
  const who = getSpecialist(skill), fee = who && feeFor(skill), held = onStaff(skill);
  if (!who || fee === null || requirements(skill).some(r => !r.met)) return false;
  if (!spendGold(fee)) return false;
  state.dominion.since ||= Date.now();
  if (held) held.rank++;
  else {
    const known = getAction(skill, hirelingTask(skill));
    const usual = canDo(skill, known) ? known : SKILLS[skill].actions.filter(a => canDo(skill, a)).at(-1);
    // They start paused, so that nobody is paid for work that was never asked for.
    crew()[skill] = { rank: 1, action: usual.id, carry: 0, paused: true, limit: 0, spent: 0, made: {}, paid: 0, worked: 0 };
    note('dom.hired');
    const trades = Object.keys(crew()).length - tally('dom.trades');
    if (trades > 0) note('dom.trades', trades);          // the most ever signed at once
  }
  state.dominion.books.wages += fee;
  emit('notify', { type: 'gold', text: held ? `${who.name} is now a rank ${held.rank} ${who.title}.` : `${who.name}, ${who.title}, has signed. Set them to work from the Workforce page.` });
  emit('state-changed');
  return true;
}

export function assign(skill, actionId) {
  const s = onStaff(skill), action = getAction(skill, actionId);
  if (!s || !canDo(skill, action)) return false;
  s.action = actionId; s.carry = 0;
  emit('state-changed');
  return true;
}
export function setPaused(skill, paused) { const s = onStaff(skill); if (s) { s.paused = !!paused; emit('state-changed'); } }
export function setLimit(skill, limit) { const s = onStaff(skill); if (s && WORKFORCE.LIMITS.includes(limit)) { s.limit = limit; s.spent = 0; emit('state-changed'); } }
export function renewLimit(skill) { const s = onStaff(skill); if (s) { s.spent = 0; emit('state-changed'); } }

const value = goods => Object.entries(goods || {}).reduce((n, [id, q]) => n + (getItem(id)?.sell || 0) * q, 0);
/** What they are paid for one piece of this work. */
export const wageFor = action => Math.max(Math.ceil(action.level * WORKFORCE.WAGE_FLOOR), Math.round(WORKFORCE.WAGE_SHARE * (value(action.output) - value(action.input))));

/** Why nothing is happening, or 'working'. */
export function statusOf(skill) {
  const s = onStaff(skill);
  if (!s) return 'unsigned';
  const action = getAction(skill, s.action);
  if (s.paused) return 'paused';
  if (!canDo(skill, action)) return 'unavailable';
  if (!hasInputs(action.input)) return 'materials';
  const wage = wageFor(action);
  if (s.limit && s.spent + wage > s.limit) return 'budget';
  return state.gold < wage ? 'unpaid' : 'working';
}
export const STATUS_TEXT = { working: 'Working', paused: 'Paused by you', unavailable: 'Cannot do that work now', materials: 'Stopped: out of materials', budget: 'Stopped: spending limit reached', unpaid: 'Stopped: you cannot cover the wage', unsigned: 'Not signed' };

/** What an hour of their work makes, uses and costs. */
export function hourly(skill, action = getAction(skill, onStaff(skill)?.action)) {
  if (!action) return null;
  const pieces = 3_600_000 / (actionTime(skill, action) / rateOf(skill)), times = (goods, by) => Object.fromEntries(Object.entries(goods || {}).map(([id, n]) => [id, n * by]));
  const makes = times(action.output, pieces * (1 + doubleChance(skill))), uses = times(action.input, pieces);
  return { pieces, makes, uses, wages: pieces * wageFor(action), madeValue: value(makes), usedValue: value(uses), everyMs: actionTime(skill, action) / rateOf(skill) };
}
export function progressOf(skill) {
  const s = onStaff(skill), action = s && getAction(skill, s.action);
  return action ? Math.min(1, s.carry / actionTime(skill, action)) : 0;
}

/** Watched or away, the same work at the same pace. */
export function runSpecialists(ms) {
  let worked = 0;
  for (const skill of TRAINABLE_SKILLS) {
    const s = onStaff(skill);
    if (!s || s.paused) continue;
    const was = s.stopped, now = statusOf(skill);
    s.stopped = now === 'working' ? null : now;
    if (now !== 'working') {
      s.carry = 0;
      if (was !== now) emit('notify', { type: 'combat', text: `${getSpecialist(skill).name} has stopped work: ${STATUS_TEXT[now].replace('Stopped: ', '').replace('Cannot', 'cannot')}.` });
      continue;
    }
    const action = getAction(skill, s.action), time = actionTime(skill, action), wage = wageFor(action);
    s.carry += ms * rateOf(skill);
    while (s.carry >= time && statusOf(skill) === 'working') {
      const before = Object.fromEntries(Object.keys(action.output).map(id => [id, state.inventory[id] || 0]));
      s.carry -= time;
      if (!completeAction(skill, action, { announce: false, xp: WORKFORCE.XP })) break;   // consumed nothing
      spendGold(wage);
      s.spent += wage; s.paid += wage; s.worked++; worked++;
      state.dominion.books.wages += wage;
      for (const id in before) s.made[id] = (s.made[id] || 0) + (state.inventory[id] || 0) - before[id];
    }
  }
  if (worked) note('dom.worked', worked);
  return worked;
}
export { SPECIALISTS };
