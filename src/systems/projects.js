// ============================================================
// CIVIC PROJECTS AND DISTRICTS
//
// A project is a fixed list of goods, given once, at any pace. What has
// been given is never asked for again and what is finished stays finished:
// both live in state.town.projects, which Ascension in Era II keeps.
//
// Land follows from finished projects rather than being saved separately,
// so a save can never say it paid for a district and not have it.
// ============================================================
import { state, projectDone, questDone } from '../core/state.js';
import { DISTRICTS, PROJECTS, getProject, districtOfPlot } from '../data/districts.js';
import { getItem } from '../data/items.js';
import { getQuest } from '../data/quests.js';
import { removeItem, itemCount, spendGold } from './inventory.js';
import { emit } from '../core/events.js';

export const hasBuilding = id => (state.town?.plots || []).some(p => p.building === id);

/** 'open' (yours), 'available' (can be worked on), 'later' or 'hidden'. */
export function districtStatus(d) {
  if (!d.project && !d.later) return 'open';
  if ((state.era || 1) < 2) return 'hidden';
  if (d.later) return 'later';
  return projectDone(d.project) ? 'open' : 'available';
}
export const visibleDistricts = () => DISTRICTS.filter(d => districtStatus(d) !== 'hidden');

/** Plots the finished projects entitle this town to. */
export function plotsEarned() {
  return Math.max(...DISTRICTS.filter(d => !d.later && (!d.project || projectDone(d.project))).map(d => d.first + d.plots));
}

/** Why a project cannot take goods yet, or null. */
export function projectBlocked(p) {
  if ((state.era || 1) < 2 || !state.town?.unlocked) return 'Hearthwick is not ready for this yet.';
  const before = (p.after || []).find(id => !projectDone(id));
  if (before) return `Finish ${getProject(before).name} first.`;
  if (p.quest && !questDone(p.quest)) return `Finish the quest “${getQuest(p.quest).name}” first.`;
  if (p.building && !hasBuilding(p.building)) {
    return `Build the ${p.building === 'pr_town_hall' ? 'Town Hall' : 'Warehouse'} in the Merchant Quarter first.`;
  }
  return null;
}

export function projectView(p) {
  const record = state.town?.projects?.[p.id];
  const lines = Object.entries(p.needs).map(([key, need]) => {
    const given = Math.min(need, record?.given?.[key] || 0);
    const have = key === 'gold' ? Math.floor(state.gold) : itemCount(key);
    return { key, need, given, left: need - given, have, item: key === 'gold' ? null : getItem(key) };
  });
  return { p, lines, done: projectDone(p.id), blocked: projectBlocked(p),
    pct: lines.reduce((n, l) => n + l.given / l.need, 0) / lines.length };
}
export const projectViews = () => PROJECTS.filter(p => !p.work).map(projectView);
/** Finished stages of a Great Work, 0 to 3. */
export const workStage = id => PROJECTS.filter(p => p.work === id && projectDone(p.id)).length;

/**
 * Give what the project still needs of one good, up to what you have.
 * @returns how much was taken
 */
export function contribute(projectId, key, amount = Infinity) {
  const p = getProject(projectId);
  const line = p && !projectDone(projectId) && !projectBlocked(p) && projectView(p).lines.find(l => l.key === key);
  if (!line) return 0;
  const n = Math.floor(Math.min(line.left, line.have, amount));
  if (!(n > 0)) return 0;
  if (key === 'gold' ? !spendGold(n) : !removeItem(key, n)) return 0;
  const record = (state.town.projects ??= {})[projectId] ??= { given: {}, doneAt: null };
  record.given[key] = line.given + n;
  if (projectView(p).lines.every(l => l.left === 0)) finish(p, record);
  emit('town-changed', {});
  emit('state-changed');
  return n;
}

export function contributeAll(projectId) {
  const p = getProject(projectId);
  return p ? Object.keys(p.needs).reduce((n, key) => n + contribute(projectId, key), 0) : 0;
}

function finish(p, record) {
  record.doneAt = Date.now();
  grantLand();
  if (p.dominion) state.dominion.since ||= Date.now();
  emit('notify', { type: 'gold', text: `${p.icon} ${p.name} is finished. ${p.reward}` });
  emit('project-done', { id: p.id, name: p.name });
}

/** Lay out every plot the finished projects have paid for. Adds; never removes. */
export function grantLand() {
  const t = state.town;
  if (!Array.isArray(t.plots)) t.plots = [];
  const earned = plotsEarned();
  for (let i = 0; i < Math.max(earned, t.plots.length); i++) {
    const p = t.plots[i];
    if (!p || typeof p !== 'object') t.plots[i] = { owned: false, building: null, level: 0, stock: {}, progress: 0 };
    else if (!p.stock || typeof p.stock !== 'object') p.stock = {};
    const d = districtOfPlot(i);
    if (d?.project && projectDone(d.project)) t.plots[i].owned = true;      // the charter bought the ground
  }
}
