// ============================================================
// HEAT AND HABIT — how the creatures of Emberforge fight
//
// A creature with a `habit` does something on every Nth swing. This works
// out what, and what it does to the blow. It rolls no dice of its own, so a
// fight anywhere else is untouched, and it never asks the player to react:
// the answer to heat is what they wore, drank and learned before going in.
//
// What a creature is part-way through lives in state.combat.tactic and is
// dropped whenever a fresh one steps up.
// ============================================================
import { state, buffEffect, abilityBonus } from '../core/state.js';
import { getItem } from '../data/items.js';
import { emit } from '../core/events.js';

export const WARD_CAP = .80;

/** The share of a heat attack that is turned aside, and by what. */
export function heatWard() {
  let gear = 0;
  for (const id of Object.values(state.equipment || {})) gear += getItem(id)?.ward || 0;
  const drink = buffEffect('heat'), learned = abilityBonus('heat');
  return { gear, drink, learned, total: Math.min(WARD_CAP, gear + drink + learned) };
}

const fresh = () => ({ swings: 0, shut: 0, cool: 0 });
const tactic = () => state.combat.tactic ??= fresh();
export function clearTactic() { delete state.combat.tactic; }

/** The habit as it stands at this much health: the Warden speeds up as it fails. */
export function habitNow(monster) {
  const h = monster.habit;
  if (!h?.phases) return h;
  const left = state.combat.monsterHp / monster.hp;
  return h.phases.reduce((now, p, i) => left <= p.under ? { ...now, ...p, phase: i + 2 } : now, { ...h, phase: 1 });
}

/** What the arena should be showing: 'shut', 'open', 'tell' or null. */
export function foeStance(monster) {
  const t = state.combat.tactic, h = monster?.habit;
  if (!t || !h) return null;
  if (t.shut > 0) return 'shut';
  if (t.cool > 0) return 'open';
  return (t.swings + 1) % habitNow(monster).every === 0 ? 'tell' : null;
}

/** How much of `dt` the creature may spend winding up. None while shut or cooling. */
export function foeTime(dt, monster) {
  const t = tactic();
  for (const [key, event] of [['shut', 'foe-shell'], ['cool', 'foe-cooling']]) {
    if (!(t[key] > 0)) continue;
    const spare = dt - t[key];
    t[key] = Math.max(0, -spare);
    if (t[key] === 0) emit(event, { on: false, name: monster.name });
    return Math.max(0, spare);
  }
  return dt;
}

/** What a swing of yours is worth against it right now. */
export function foeTakes(monster, pierce = false) {
  const stance = foeStance(monster);
  if (stance === 'shut') return pierce ? 1 : monster.habit.take;
  return stance === 'open' ? monster.habit.open : 1;
}

/** Its swing is due. What kind is it? Call foeSwung() once it has landed or missed. */
export function foeSwing(monster) {
  const t = tactic(), h = habitNow(monster);
  t.swings++;
  const special = t.swings % h.every === 0;
  return { special, habit: h, mult: special ? h.mult || 1 : 1, heat: special && !!h.heat };
}

export function softenHeat(dmg) { return Math.max(1, Math.floor(dmg * (1 - heatWard().total))); }

export function foeSwung(monster, move) {
  const t = tactic(), h = move.habit;
  if (move.special) {
    if (h.kind === 'shell') { t.shut = h.ms; emit('foe-shell', { on: true, name: monster.name }); }
    if (h.kind === 'pulse') { t.cool = h.coolMs; t.swings = 0; emit('foe-cooling', { on: true, name: monster.name }); }
    if (h.kind === 'lunge') state.combat.monsterTimer = Math.max(state.combat.monsterTimer, monster.attackSpeed - h.quick);
  }
  if (foeStance(monster) === 'tell') emit('foe-tell', { kind: h.kind, name: h.name });
}
