// ============================================================
// THE AGE OF DOMINION, AS ONE CLOCK
//
// Specialists and workshops run on time played or caught up on, inside the
// same offline limit as the town. Parties travel by the calendar.
// ============================================================
import { state, defaultState, projectDone } from '../core/state.js';
import { on } from '../core/events.js';
import { save } from '../core/save.js';
import { GREAT_WORKS } from '../data/dominion.js';
import { runSpecialists } from './workforce.js';
import { refreshOrders, runBatches } from './works.js';
import { guild, refreshBoard, watchGate } from './guild.js';
import { workStage } from './projects.js';
import { note, tally } from './portals.js';

let sinceLook = 0;
export function playDominion(ms) {
  if ((state.era || 1) < 2) return;
  runSpecialists(ms);
  runBatches(ms);
  sinceLook += ms;
  if (sinceLook >= 1000) { sinceLook = 0; look(); }
}
function look() { refreshOrders(); refreshBoard(); watchGate(); }

/**
 * What an Ascension leaves. The charter, records, discoveries and people's
 * ranks are the town's and stay; everything under contract or half made ends.
 * Districts and the Great Works live in town.projects, which is kept whole.
 */
export function strainDominion(old) {
  const d = JSON.parse(JSON.stringify(old)), fresh = defaultState().dominion;
  const stay = projectDone('gw_legends_3');
  for (const p of Object.values(d.guild.people)) { p.hurtUntil = 0; if (!stay) p.signed = false; }
  return { ...fresh, since: d.since, orders: { ...fresh.orders, seq: d.orders.seq }, guild: { ...d.guild, missions: {}, board: [], boardAt: 0 } };
}

/** Repair the shape of a loaded save. Never deletes anybody. */
export function settleDominion() {
  const fresh = defaultState().dominion, d = state.dominion = { ...fresh, ...(state.dominion && typeof state.dominion === 'object' && !Array.isArray(state.dominion) ? state.dominion : {}) };
  const plain = (o, key, or) => { if (!o[key] || typeof o[key] !== 'object' || Array.isArray(o[key])) o[key] = or; };
  for (const key of ['specialists', 'batches', 'orders', 'guild', 'books']) plain(d, key, fresh[key]);
  for (const key of ['people', 'missions', 'found', 'kinds']) plain(d.guild, key, {});
  for (const key of ['board', 'reports']) if (!Array.isArray(d.guild[key])) d.guild[key] = [];
  if (!Array.isArray(d.orders.list)) d.orders.list = [];
  for (const key of Object.keys(fresh.books)) d.books[key] = Number(d.books[key]) || 0;
  d.guild.level = Math.max(1, Math.min(3, Math.floor(d.guild.level) || 1));
  credit(); look();
}
/** Count what the town has built towards quests, once each, whenever it was built. */
function credit() {
  const upTo = (key, n) => { if (n > tally(key)) note(key, n - tally(key)); };
  if (projectDone('craftsmens_charter')) upTo('dom.ward', 1);
  if (projectDone('arcane_charter')) upTo('dom.arcane', 1);
  upTo('dom.stages', GREAT_WORKS.reduce((n, w) => n + workStage(w.id), 0));
  upTo('dom.wonders', GREAT_WORKS.filter(w => workStage(w.id) === 3).length);
  if ((state.town?.plots || []).some(p => p.building === 'pr_expedition_hall')) upTo('dom.built.pr_expedition_hall', 1);
}

let wired = false;
export function initDominion() {
  settleDominion();
  if (wired) return;
  wired = true;
  on('project-done', credit);
  on('town-changed', credit);
  on('save-now', () => save());
}
export { guild };
