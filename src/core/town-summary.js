// ============================================================
// TWO TOWNS, SIDE BY SIDE
//
// For the save-conflict message: what each town holds, and what it holds
// that the other does not. Every name comes from the game's own data and
// every figure is forced to a number, because one of the saves arrived over
// the network and all of this ends up in HTML.
// ============================================================
import { CIVIC_LIST } from '../data/town.js';
import { DISTRICTS, PROJECTS } from '../data/districts.js';

const count = n => Math.max(0, Math.floor(Number(n) || 0));
const many = (n, one, more = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`;

export function townFacts(save) {
  const town = save?.town || {};
  const plots = (Array.isArray(town.plots) ? town.plots : []).filter(p => p && typeof p === 'object');
  const built = plots.filter(p => p.building);
  const done = PROJECTS.filter(p => town.projects?.[p.id]?.doneAt);
  return {
    parcels: plots.filter(p => p.owned).length,
    buildings: built.length,
    levels: built.reduce((n, p) => n + count(p.level), 0),
    // What a player would know by name, in the order they earn it.
    names: [
      ...DISTRICTS.filter(d => d.project && done.some(p => p.id === d.project)).map(d => d.name),
      ...CIVIC_LIST.filter(c => built.some(p => p.building === c.id)).map(c => `the ${c.name}`),
      ...done.filter(p => !DISTRICTS.some(d => d.project === p.id)).map(p => p.name),
    ],
  };
}

export function townLine(t) {
  if (!t.parcels && !t.buildings) return 'no town yet';
  return `${many(t.buildings, 'building')} on ${many(t.parcels, 'parcel')} · ${many(t.levels, 'building level')}`;
}

/** What `mine` would lose if `other` replaced it. Empty when nothing would. */
export function onlyIn(mine, other) {
  const more = (key, one) => mine[key] > other[key] ? [many(mine[key] - other[key], `more ${one}`)] : [];
  return [...mine.names.filter(n => !other.names.includes(n)),
    ...more('parcels', 'parcel'), ...more('buildings', 'building'), ...more('levels', 'building level')];
}
