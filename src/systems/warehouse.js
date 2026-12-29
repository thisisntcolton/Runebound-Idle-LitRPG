// ============================================================
// THE WAREHOUSE — one store, many businesses
//
// Goods move between your bags, the shelves and a business's own stockroom.
// Nothing here makes, sells or destroys anything: every move is checked
// first and then happens whole, so the three always add up.
//
// By hand from the start. Once the Great Warehouse is finished a business
// that is about to run short is topped up as its shift begins, which works
// the same whether anybody is watching. A raid that shuts the Warehouse
// shuts that off too; what is on the shelves stays there.
// ============================================================
import { state, projectDone } from '../core/state.js';
import { getItem } from '../data/items.js';
import { fitsNeed } from '../data/town.js';
import { addItem, removeItem, itemCount } from './inventory.js';
import { emit } from '../core/events.js';

export const DEFAULT_SHIFTS = 20;
export const SHIFT_CHOICES = [5, 20, 100, 500];

/** Raw goods, food and finished parts. Not gear, tomes, potions or eggs. */
const STORABLE = new Set(['resource', 'food', 'component']);
export const storable = itemId => STORABLE.has(getItem(itemId)?.type);

export function warehouse() {
  const w = state.town.warehouse ??= {};
  w.stock ??= {}; w.keep ??= {}; w.routes ??= {};
  return w;
}
const itsPlot = () => (state.town?.plots || []).find(p => p.building === 'pr_warehouse');
export const hasWarehouse = () => !!itsPlot();
/** `at` is the moment being played out, which while catching up is in the past. */
export const warehouseShut = (at = Date.now()) => (itsPlot()?.haltedUntil || 0) > at;
/** Does it work by itself? */
export const automatic = (at = Date.now()) => hasWarehouse() && !warehouseShut(at) && projectDone('great_warehouse');

export const shelved = itemId => warehouse().stock[itemId] || 0;
export const keptBack = itemId => warehouse().keep[itemId] || 0;
/** What may leave for a business: everything above the amount kept back. */
export const spare = itemId => Math.max(0, shelved(itemId) - keptBack(itemId));

function shelve(itemId, n) { const s = warehouse().stock; s[itemId] = (s[itemId] || 0) + n; }
function unshelve(itemId, n) { const s = warehouse().stock; s[itemId] -= n; if (s[itemId] <= 0) delete s[itemId]; }
const changed = () => { emit('town-changed', {}); emit('state-changed'); };

export function deposit(itemId, qty = 'all') {
  if (!hasWarehouse() || !storable(itemId)) return 0;
  const have = itemCount(itemId), n = Math.floor(Math.min(have, qty === 'all' ? have : qty));
  if (!(n > 0) || !removeItem(itemId, n)) return 0;
  shelve(itemId, n); changed();
  return n;
}

/** Back into your bags. What is kept back is kept from businesses, not from you. */
export function withdraw(itemId, qty = 'all') {
  const have = shelved(itemId), n = Math.floor(Math.min(have, qty === 'all' ? have : qty));
  if (!(n > 0)) return 0;
  unshelve(itemId, n); addItem(itemId, n); changed();
  return n;
}

/** Never let businesses take the last `qty` of something. */
export function setKeep(itemId, qty) {
  const n = Math.max(0, Math.min(1e9, Math.floor(Number(qty) || 0))), w = warehouse();
  if (n) w.keep[itemId] = n; else delete w.keep[itemId];
  changed();
}

/** Off the shelves and onto a cart. The caller has checked spare(). */
export function takeFromShelves(itemId, n) { unshelve(itemId, n); }

export const routeOf = plotIndex => ({ on: true, shifts: DEFAULT_SHIFTS, ...warehouse().routes[plotIndex] });
export function setRoute(plotIndex, change) {
  const next = { ...routeOf(plotIndex), ...change };
  warehouse().routes[plotIndex] = { on: !!next.on, shifts: SHIFT_CHOICES.includes(next.shifts) ? next.shifts : DEFAULT_SHIFTS };
  changed();
}
export function setCollect(on) { warehouse().collect = !!on; changed(); }

/**
 * Move goods from the shelves until `plot` holds `shifts` shifts' worth.
 * Cheapest first, like the shifts themselves.
 * @returns how much was moved
 */
export function fill(plot, needs, shifts) {
  let moved = 0;
  for (const [need, perShift] of Object.entries(needs)) {
    let held = 0;
    for (const [id, qty] of Object.entries(plot.stock)) { const it = getItem(id); if (it && fitsNeed(need, it)) held += qty; }
    let want = perShift * shifts - held;
    if (want <= 0) continue;
    const usable = Object.keys(warehouse().stock).map(getItem).filter(it => it && fitsNeed(need, it))
      .sort((a, b) => (a.sell || 0) - (b.sell || 0));
    for (const it of usable) {
      if (want <= 0) break;
      const n = Math.min(want, spare(it.id));
      if (n <= 0) continue;
      unshelve(it.id, n);
      plot.stock[it.id] = (plot.stock[it.id] || 0) + n;
      want -= n; moved += n;
    }
  }
  return moved;
}

/** Could the shelves complete the next shift by themselves? */
export function willFill(plotIndex, plot, needs) {
  if (!automatic() || !routeOf(plotIndex).on) return false;
  const have = (list, need, count) => Object.keys(list).reduce((n, id) => { const it = getItem(id); return n + (it && fitsNeed(need, it) ? count(id) : 0); }, 0);
  return Object.entries(needs).every(([need, n]) => have(plot.stock, need, id => plot.stock[id]) + have(warehouse().stock, need, spare) >= n);
}

/** As a shift is about to start: top the business up if it would fall short. */
export function autoFill(plotIndex, plot, needs, at) {
  if (!automatic(at)) return 0;
  const route = routeOf(plotIndex);
  return route.on ? fill(plot, needs, route.shifts) : 0;
}

/** Where goods a business makes or gathers go: the shelves if asked, else your bags. */
export function receive(itemId, n, at) {
  if (warehouse().collect && automatic(at) && getItem(itemId)?.type === 'resource') shelve(itemId, n);
  else addItem(itemId, n);
}

/** Everything back to your bags, for when the building comes down. */
export function emptyShelves() {
  const w = warehouse();
  for (const [id, n] of Object.entries(w.stock)) addItem(id, n);
  w.stock = {};
}
