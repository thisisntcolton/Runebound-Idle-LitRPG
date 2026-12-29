// ============================================================
// CARGO — goods that have to travel
//
//   draft → reserved → in transit → delivered
//
// Goods and fee leave together, in full, when a shipment is reserved. Until
// it departs it can be cancelled for exactly what was paid. After that the
// only thing it can do is arrive, once: its number is written down as it
// does, and a number that has been written down is never paid out again.
//
// The time a shipment has left is counted down by the same clock that runs
// the town (systems/realmclock.js), not read off the wall, so reloading,
// travelling, opening a second tab or changing the device's clock adds
// nothing to it.
//
// Room at the far end is kept from the moment goods are reserved. The shed
// counts what is in it, what is promised to it and what is still being
// loaded out of it, so an arrival always fits and a cancellation always
// has somewhere to go back to.
// ============================================================
import { state, buyPrice, questDone } from '../core/state.js';
import { HOME, CARGO, OUTPOSTS, getRealm } from '../data/realms.js';
import { getItem } from '../data/items.js';
import { addItem, removeItem, itemCount, spendGold } from './inventory.js';
import { storable, spare, takeFromShelves, receive } from './warehouse.js';
import { realms, note, door } from './portals.js';
import { emit } from '../core/events.js';

export const UNLICENSED_SHED = 120;
export const unitsOf = goods => Object.values(goods || {}).reduce((n, q) => n + q, 0);
const count = n => Number.isSafeInteger(n) && n > 0;

export const depot = realmId => {
  const d = realms().depots[realmId] ??= { stock: {} };
  d.stock ??= {};
  return d;
};
export function shedSize(realmId) {
  const o = realms().outposts[realmId], def = OUTPOSTS[realmId];
  return o?.licensedAt && def ? def.levels[o.level - 1].shed : UNLICENSED_SHED;
}
export const shipments = () => Object.values(realms().shipments);
export function shedUse(realmId) {
  const all = shipments(), stored = unitsOf(depot(realmId).stock);
  const coming = all.filter(s => s.to === realmId).reduce((n, s) => n + unitsOf(s.goods), 0);
  const loading = all.filter(s => s.from === realmId && s.state === 'reserved').reduce((n, s) => n + unitsOf(s.goods), 0);
  const size = shedSize(realmId);
  return { size, stored, coming, loading, room: Math.max(0, size - stored - coming - loading) };
}

/** What could be sent from a place. From home that is your bags, then whatever the Warehouse can spare. */
export function sendable(from, itemId) {
  if (!storable(itemId)) return 0;
  return from === HOME ? itemCount(itemId) + spare(itemId) : depot(from).stock[itemId] || 0;
}
export function sendableItems(from) {
  const ids = from === HOME ? new Set([...Object.keys(state.inventory), ...Object.keys(state.town.warehouse?.stock || {})]) : Object.keys(depot(from).stock);
  return [...ids].map(id => ({ item: getItem(id), have: sendable(from, id) })).filter(x => x.item && x.have > 0);
}

// ---------------- The draft ----------------

export function draft() { return realms().draft ??= { from: HOME, to: 'emberforge', goods: {} }; }
export function setRoute(from) {
  if (![HOME, 'emberforge'].includes(from)) return;
  realms().draft = { from, to: from === HOME ? 'emberforge' : HOME, goods: {} };
  emit('state-changed');
}
/** Set how much of one good is in the draft, up to what there is and what the hold takes. */
export function pack(itemId, qty) {
  const d = draft(), others = unitsOf(d.goods) - (d.goods[itemId] || 0);
  const n = Math.floor(Math.min(Number(qty) || 0, sendable(d.from, itemId), door().hold - others));
  if (n > 0) d.goods[itemId] = n; else delete d.goods[itemId];
  emit('state-changed');
}
export function clearDraft() { realms().draft = null; emit('state-changed'); }

export const feeFor = units => buyPrice(CARGO.BASE_FEE + units * CARGO.FEE_PER_UNIT);

/** Everything about sending these goods, including why not. Changes nothing. */
export function quote({ from, to, goods } = draft()) {
  const d = door(), units = unitsOf(goods), fee = feeFor(units), far = to === HOME ? from : to;
  const entries = Object.entries(goods || {});
  const why = !d.slots ? 'The door will not take cargo yet.'
    : from === to || (from !== HOME && to !== HOME) || !getRealm(far) || !OUTPOSTS[far] ? 'There is no route there.'
    : !realms().seen[far] ? 'Go there yourself first.'
    : !entries.length ? 'Nothing is packed.'
    : entries.some(([id, n]) => !count(n) || !storable(id)) ? 'Some of that cannot travel as cargo.'
    : units > d.hold ? `The hold takes ${d.hold}. This is ${units}.`
    : shipments().length >= d.slots ? `${d.slots === 1 ? 'The one cargo slot is' : `All ${d.slots} cargo slots are`} in use.`
    : entries.some(([id, n]) => sendable(from, id) < n) ? 'You no longer have everything that was packed.'
    : to !== HOME && shedUse(to).room < units ? `The shed in ${getRealm(to).name} has room for ${shedUse(to).room} more.`
    : state.gold < fee ? `The carters want ${fee.toLocaleString('en-US')} gold.`
    : null;
  return { units, fee, hold: d.hold, slots: d.slots, busy: shipments().length, transitMs: d.transitMs, why };
}

// ---------------- Reserve, cancel ----------------

/** @returns the shipment, or null with nothing touched */
export function reserve({ from, to, goods } = draft()) {
  const q = quote({ from, to, goods });
  if (q.why) return null;
  const p = realms(), cargo = { ...goods }, fromShelves = {};
  spendGold(q.fee);
  for (const [id, n] of Object.entries(cargo)) {
    if (from !== HOME) { takeFrom(depot(from).stock, id, n); continue; }
    const bags = Math.min(n, itemCount(id));
    if (bags) removeItem(id, bags);
    if (n > bags) { takeFromShelves(id, n - bags); fromShelves[id] = n - bags; }
  }
  const id = `s${p.nextShipment++}`;
  const s = p.shipments[id] = { id, from, to, goods: cargo, fee: q.fee, state: 'reserved', left: CARGO.LOADING_MS, transitMs: q.transitMs, reservedAt: Date.now() };
  p.since ||= Date.now();
  if (p.draft && p.draft.goods === goods) p.draft = null;
  emit('notify', { type: 'sys', text: `📦 ${q.units} goods packed for ${getRealm(to).name}. They leave in a minute.` });
  emit('cargo-changed', { id });
  emit('state-changed');
  return s;
}
function takeFrom(stock, id, n) { stock[id] -= n; if (stock[id] <= 0) delete stock[id]; }
function putBack(place, goods) {
  for (const [id, n] of Object.entries(goods)) {
    if (place === HOME) addItem(id, n);
    else depot(place).stock[id] = (depot(place).stock[id] || 0) + n;
  }
}

/** Only while it is still being loaded: the goods and the exact fee come back. */
export function cancel(id) {
  const s = realms().shipments[id];
  if (!s || s.state !== 'reserved') return false;
  delete realms().shipments[id];
  putBack(s.from, s.goods);
  state.gold += s.fee;
  remember(s, 'cancelled');
  emit('notify', { type: 'sys', text: '📦 Unpacked. Everything is back where it was, and so is the fee.' });
  emit('cargo-changed', { id });
  emit('state-changed');
  return true;
}

/**
 * Before an Ascension: every shipment is called back, once, as if it had
 * never been sent. Goods return to where they came from and the exact fee to
 * the purse, so the reset that follows treats them like everything else that
 * was there. Nothing is delivered, so nothing is earned by it, and the number
 * is written down, so no copy of the shipment can arrive afterwards.
 */
export function recallAll(at = Date.now()) {
  const p = realms(); let recalled = 0;
  for (const s of shipments()) {
    delete p.shipments[s.id];
    if (p.applied.includes(s.id)) continue;
    settled(s.id);
    putBack(s.from, s.goods);
    state.gold += s.fee;
    remember(s, 'recalled', at);
    recalled++;
  }
  return recalled;
}

// ---------------- The road ----------------

/** Play `ms` of road. `at` is the moment being played out. */
export function moveCargo(ms, at = Date.now()) {
  for (const s of shipments()) {
    s.left -= ms;
    if (s.state === 'reserved' && s.left <= 0) {
      s.state = 'transit'; s.left += s.transitMs; s.departedAt = at;
      emit('cargo-changed', { id: s.id });
    }
    if (s.state === 'transit' && s.left <= 0) deliver(s, at);
  }
}

function settled(id) {
  const p = realms();
  p.applied.push(id);
  if (p.applied.length > CARGO.REMEMBER) p.applied.splice(0, p.applied.length - CARGO.REMEMBER);
}
function deliver(s, at) {
  const p = realms();
  delete p.shipments[s.id];
  if (p.applied.includes(s.id)) return;              // already paid out; this is an echo
  settled(s.id);
  if (s.to === HOME) for (const [id, n] of Object.entries(s.goods)) receive(id, n, at);
  else putBack(s.to, s.goods);
  remember(s, 'delivered', at);
  const units = unitsOf(s.goods);
  note('cargo.delivered');
  if (s.to === HOME) for (const [id, n] of Object.entries(s.goods)) if (id.startsWith('pr_')) note(`ship.${id}`, n);
  if (units >= 20 && !p.tally['ship.first'] && s.to !== HOME) note('ship.first');
  emit('notify', { type: 'gold', text: `📦 ${units} goods arrived in ${getRealm(s.to)?.name || 'port'}.` });
  emit('cargo-delivered', { id: s.id, to: s.to, units, goods: s.goods });
  emit('state-changed');
}

function remember(s, outcome, at = Date.now()) {
  const h = realms().history;
  h.unshift({ id: s.id, from: s.from, to: s.to, goods: s.goods, fee: s.fee, outcome, at });
  if (h.length > CARGO.KEEP_HISTORY) h.length = CARGO.KEEP_HISTORY;
}

/** For the Town Hall: what a good on its way home adds up to. */
export const inbound = itemId => shipments().filter(s => s.to === HOME).reduce((n, s) => n + (s.goods[itemId] || 0), 0);
export const cargoOpen = () => questDone('pr_q001') && !!realms().seen.emberforge;
