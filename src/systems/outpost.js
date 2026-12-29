// ============================================================
// THE OUTPOST — one licensed plot in another world
//
// A shift happens whole or not at all: provisions, materials, wages and
// room for the result are all checked before anything moves. When one is
// missing the crew waits, unpaid and uncharged, and the clock on the shift
// stops with them. It makes goods, never gold or XP.
// ============================================================
import { state, questDone, buyPrice, realmOpen } from '../core/state.js';
import { getOutpost } from '../data/realms.js';
import { rollApplicant, STAFF_TRAITS, INPUT_CATEGORIES, REROLL_COST } from '../data/town.js';
import { getItem } from '../data/items.js';
import { spendGold, hasInputs, consumeInputs } from './inventory.js';
import { realms, note } from './portals.js';
import { depot, shedUse, unitsOf } from './cargo.js';
import { emit } from '../core/events.js';

export const outpost = id => realms().outposts[id] || null;
const changed = () => emit('state-changed');

export function licenseBlocked(id) {
  const def = getOutpost(id);
  if (!def || outpost(id)?.licensedAt) return 'Already licensed.';
  if (!questDone(def.quest)) return 'Ister wants to see you pour Ember Steel first.';
  return null;
}
/** The next thing to pay for: the license, then each improvement. Null when finished. */
export function nextLevel(id) { return getOutpost(id)?.levels[outpost(id)?.licensedAt ? outpost(id).level : 0] || null; }
export const priceOf = level => ({ gold: buyPrice(level.cost.gold), items: level.cost.items });

export function improve(id) {
  const o = outpost(id), next = nextLevel(id);
  if (!next || (!o?.licensedAt && licenseBlocked(id))) return false;
  const price = priceOf(next);
  if (state.gold < price.gold || !hasInputs(price.items)) return false;
  spendGold(price.gold);
  consumeInputs(price.items);
  if (o?.licensedAt) o.level++;
  else {
    realms().outposts[id] = { licensedAt: Date.now(), level: 1, crew: [], applicants: rollCrew(), job: 'survey', progress: 0, paused: false, shifts: 0 };
    note('outpost.licensed');
  }
  emit('notify', { type: 'gold', text: `🏕️ ${getOutpost(id).name}: ${next.name}.` });
  changed();
  return true;
}

// ---------------- Crew ----------------

const rollCrew = () => Array.from({ length: 3 }, (_, i) => rollApplicant(Math.random, i));
export function rerollCrew(id) {
  const o = outpost(id);
  if (!o || !spendGold(buyPrice(REROLL_COST))) return false;
  o.applicants = rollCrew(); changed();
  return true;
}
export function hireCrew(id, applicantId) {
  const o = outpost(id), i = o?.applicants?.findIndex(a => a.id === applicantId) ?? -1;
  if (i < 0 || o.crew.length >= getOutpost(id).levels[o.level - 1].crew) return false;
  const { assigned, ...worker } = o.applicants[i];
  if (!spendGold(buyPrice(worker.wage * 5))) return false;
  o.crew.push(worker); o.applicants.splice(i, 1);
  if (!o.applicants.length) o.applicants = rollCrew();
  changed();
  return true;
}
export function dismissCrew(id, workerId) {
  const o = outpost(id);
  if (!o?.crew.some(w => w.id === workerId)) return false;
  o.crew = o.crew.filter(w => w.id !== workerId); changed();
  return true;
}
export function setJob(id, jobId) {
  const o = outpost(id), job = getOutpost(id)?.jobs.find(j => j.id === jobId);
  if (!o || !job || (job.quest && !questDone(job.quest)) || o.job === jobId) return false;
  o.job = jobId; o.progress = 0; changed();
  return true;
}
export function setPaused(id, paused) { const o = outpost(id); if (o) { o.paused = !!paused; changed(); } }

// ---------------- A shift ----------------

const skillFactor = w => (.7 + .15 * w.skill) * (1 + (STAFF_TRAITS[w.trait]?.output || 0));
const mean = (crew, key) => crew.reduce((n, w) => n + (STAFF_TRAITS[w.trait]?.[key] || 0), 0) / (crew.length || 1);
/** Cheapest meal in the shed. One feeds the whole crew for a shift. */
const meal = stock => Object.keys(stock).map(getItem).filter(i => i && INPUT_CATEGORIES.any_food.match(i)).sort((a, b) => a.sell - b.sell)[0] || null;

/** What the next shift takes and gives, and what is stopping it. The panel and the shift both read this. */
export function shiftPlan(id) {
  const def = getOutpost(id), o = outpost(id);
  if (!def || !o?.licensedAt) return null;
  const level = def.levels[o.level - 1], crew = o.crew.slice(0, level.crew), job = def.jobs.find(j => j.id === o.job) || def.jobs[0];
  const factor = crew.reduce((n, w) => n + skillFactor(w), 0), stock = depot(id).stock;
  const inputs = Object.fromEntries(Object.entries(job.inputs).map(([k, q]) => [k, Math.max(1, Math.ceil(q * factor * (1 - mean(crew, 'inputSave'))))]));
  const makes = Object.fromEntries(Object.entries(job.makes).map(([k, q]) => [k, Math.max(1, Math.round(q * factor))]));
  const wages = Math.round(crew.reduce((n, w) => n + w.wage, 0) * def.wageFactor * (1 + .25 * (o.level - 1)));
  const food = meal(stock), short = Object.keys(inputs).filter(k => (stock[k] || 0) < inputs[k]);
  const frees = unitsOf(inputs) + (food ? 1 : 0), use = shedUse(id);
  const status = o.paused ? 'paused' : !crew.length ? 'unstaffed' : !food ? 'hungry' : short.length ? 'short'
    : use.room + frees < unitsOf(makes) ? 'full' : state.gold < wages ? 'unpaid' : 'working';
  return { def, o, level, crew, job, inputs, makes, wages, food, short, use, status,
    shiftMs: Math.max(60_000, def.shiftMs * (1 - mean(crew, 'speed'))) };
}

function workShift(id, plan) {
  const { o, inputs, makes, wages, food } = plan, stock = depot(id).stock;
  spendGold(wages);
  const used = { ...inputs, [food.id]: (inputs[food.id] || 0) + 1 };
  for (const [k, n] of Object.entries(used)) { stock[k] -= n; if (stock[k] <= 0) delete stock[k]; }
  for (const [k, n] of Object.entries(makes)) stock[k] = (stock[k] || 0) + n;
  o.shifts = (o.shifts || 0) + 1;
  note(`shift.${id}`);
  emit('outpost-shift', { id, job: plan.job.id, used, makes, wages });
}

/** Play `ms` of work. Stops where a shift cannot start, and picks up from there. */
export function runOutposts(ms) {
  for (const id of Object.keys(realms().outposts)) {
    if (!realmOpen(getOutpost(id)?.realm)) continue;   // a closed realm stands still and charges nothing
    let left = ms;
    for (let guard = 0; left > 0 && guard < 50; guard++) {
      const plan = shiftPlan(id);
      if (!plan) break;
      if (plan.status !== plan.o.status) { const was = plan.o.status; plan.o.status = plan.status; if (was) report(plan); }
      if (plan.status !== 'working') break;
      const step = Math.min(left, plan.shiftMs - plan.o.progress);
      plan.o.progress += Math.max(0, step); left -= Math.max(0, step);
      if (plan.o.progress < plan.shiftMs) break;
      plan.o.progress = 0;
      workShift(id, plan);
    }
  }
}

export const STATUS_TEXT = {
  working: 'Working', paused: 'Paused by you', unstaffed: 'Nobody hired', hungry: 'Out of provisions', short: 'Short of materials', full: 'The shed is full', unpaid: 'Wages not covered',
};
function report({ def, status }) {
  if (['hungry', 'short', 'full', 'unpaid'].includes(status)) emit('notify', { type: 'combat', text: `⚠️ ${def.name} has stopped: ${STATUS_TEXT[status].toLowerCase()}. Nobody was charged.` });
  emit('outpost-status', { id: def.id, status });
}
