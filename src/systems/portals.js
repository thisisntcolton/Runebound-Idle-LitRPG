// ============================================================
// THE DOOR — travel, discovery and what the realms remember
//
// Travel is free, instant, and always allowed towards home. It stops what
// you were doing the ordinary way and moves you; nothing is copied, reset
// or paused. Everything a realm remembers is in state.portalRealms, and
// anything there this version does not understand is left alone.
//
// `tally` is a set of lifetime counts, only ever added to. Quests,
// achievements and gates read it, so work done before anyone asked for it
// still counts, and nothing is counted by two systems.
// ============================================================
import { state, questDone, projectDone, realmOpen } from '../core/state.js';
import { HOME, REALMS, getRealm, PORTAL_TIERS, ROAD } from '../data/realms.js';
import { REALM_QUESTS, EMBERFORGE_CREATURES, EMBERFORGE_PEOPLE, CONTRACTS, TRADES, WARDEN } from '../data/emberforge.js';
import { INPUT_CATEGORIES } from '../data/town.js';
import { getItem } from '../data/items.js';
import { addItem, removeItem, itemCount, hasInputs, consumeInputs, addGold } from './inventory.js';
import { stopActivity } from './skills.js';
import { stopCombat } from './combat.js';
import { failRun } from './unstable.js';
import { here, goTo, placeOfActivity } from './whereabouts.js';
import { on, emit } from '../core/events.js';

export { here } from './whereabouts.js';
export const realms = () => state.portalRealms;
export const tally = key => realms().tally[key] || 0;

/** Add to a lifetime count and let the quests look. */
export function note(key, n = 1) {
  if (!(n > 0)) return;
  realms().tally[key] = tally(key) + n;
  emit('realm-tally', { key, n });
}
const once = key => { if (!tally(key)) note(key); };

// ---------------- The door ----------------

export function portalTier() {
  if ((state.era || 1) < 2) return 0;
  return questDone('pr_q001') ? questDone('pr_q005') ? questDone('pr_q017') ? 3 : 2 : 1 : 0;
}
/** What the door can do now. The Foundry Road adds to whichever tier it is at. */
export function door() {
  const t = PORTAL_TIERS[portalTier()];
  if (!t.tier) return t;
  const built = projectDone(ROAD.project) ? { ...t, look: ROAD.look, name: ROAD.name, hold: t.hold + ROAD.hold, transitMs: Math.min(t.transitMs, ROAD.transitMs) } : t;
  // The Interrealm Caravan Network adds to whatever the door can already carry.
  if (!built.slots || !projectDone('gw_caravans_1')) return built;
  return { ...built, hold: built.hold + 120, slots: built.slots + (projectDone('gw_caravans_3') ? 1 : 0) };
}

/** 'home', 'open', 'sealed' (has a way in) or 'later'. */
export function realmStatus(r) {
  if (r.id === HOME) return 'home';
  if (r.later) return 'later';
  return realmOpen(r.id) ? 'open' : 'sealed';
}

export function travel(realmId) {
  const r = getRealm(realmId);
  if (!r || realmId === here() || !realmOpen(realmId)) return false;
  // Leaving a rift half-sealed is fleeing it, the same as from its own button.
  if (state.unstable?.run) failRun('You left the tear behind you.');
  stopCombat({ silent: true });
  stopActivity({ silent: true });
  goTo(realmId);
  emit('state-changed');
  return true;
}
/** The way home. There is nothing it can be refused for. */
export const goHome = () => travel(HOME);

function arrived({ from, to }) {
  const p = realms(), r = getRealm(to);
  if (to !== HOME) {
    p.since ||= Date.now();
    const first = !p.seen[to];
    p.seen[to] ||= Date.now();
    once(`site.${r.arrival}`);
    if (first) emit('realm-discovered', { id: to, name: r.name });
  }
  emit('notify', { type: 'sys', text: to === HOME ? '⛩️ You step back through the door. Hearthwick, exactly as you left it.' : `⛩️ You step through to ${r.name}.` });
}

// ---------------- Places and people ----------------

export function siteOpen(site) { return !site.quest || questDone(site.quest); }

export function visitSite(siteId) {
  const site = getRealm(here())?.sites?.find(s => s.id === siteId);
  if (!site || !siteOpen(site)) return false;
  once(`site.${siteId}`);
  return true;
}

export function meet(personId) {
  const who = EMBERFORGE_PEOPLE[personId];
  if (!who || here() === HOME) return null;
  once(`met.${personId}`);
  return who.lines.find(([quest]) => !quest || questDone(quest))[1];
}

export function lookAtDoor() { if ((state.era || 1) >= 2) once('door.look'); }
export function askAboutDoor() { if (tally('door.look')) once('door.ask'); }

// ---------------- Handing things over ----------------

/** What a quest still wants handed to it, and whether you have it. */
export function handover(questId) {
  const q = REALM_QUESTS.find(x => x.id === questId);
  if (!q?.give || tally(q.give.key)) return null;
  const lines = [
    ...Object.entries(q.give.items || {}).map(([id, need]) => ({ id, name: getItem(id).name, need, have: itemCount(id) })),
    ...Object.entries(q.give.any || {}).map(([cat, need]) => ({ cat, name: INPUT_CATEGORIES[cat].label, need, have: matching(cat).reduce((n, m) => n + m.qty, 0) })),
  ];
  return { q, lines, ready: lines.every(l => l.have >= l.need) };
}
/** Cheapest first, and never the food you are fighting on. */
const matching = cat => Object.entries(state.inventory).map(([id, qty]) => ({ item: getItem(id), qty }))
  .filter(m => m.item && m.qty > 0 && m.item.id !== state.combat.foodItem && INPUT_CATEGORIES[cat].match(m.item))
  .sort((a, b) => a.item.sell - b.item.sell);

export function handOver(questId) {
  const h = handover(questId);
  if (!h?.ready || (h.q.when.requires && !questDone(h.q.when.requires))) return false;
  for (const l of h.lines) {
    if (l.id) { removeItem(l.id, l.need); continue; }
    let left = l.need;
    for (const m of matching(l.cat)) { const n = Math.min(left, m.qty); if (n > 0) { removeItem(m.item.id, n); left -= n; } }
  }
  note(h.q.give.key);
  emit('state-changed');
  return true;
}

/** Work already done for the town that a quest would otherwise ask for again. */
function waive() {
  for (const q of REALM_QUESTS) if (q.give?.waive && projectDone(q.give.waive)) once(q.give.key);
}

// ---------------- Contracts and trade ----------------

export const contractsOpen = () => questDone('pr_q016');
export const contractDone = id => !!realms().paid[id];
export function fulfil(id) {
  const c = CONTRACTS.find(x => x.id === id);
  if (!c || !contractsOpen() || here() === HOME || contractDone(id) || !hasInputs(c.items)) return false;
  consumeInputs(c.items);
  realms().paid[id] = Date.now();
  const gold = addGold(c.gold, { silent: true });
  addItem('pr_emberforge_cinderwake_insignia', c.insignia);
  emit('notify', { type: 'gold', text: `📋 ${c.name} delivered: +${gold.toLocaleString()} gold and ${c.insignia} Cinderwake Insignia.` });
  emit('state-changed');
  return true;
}
export function trade(id) {
  const t = TRADES.find(x => x.id === id);
  if (!t || here() === HOME || (t.quest && !questDone(t.quest)) || !hasInputs(t.price)) return false;
  consumeInputs(t.price);
  for (const [item, n] of Object.entries(t.gives)) addItem(item, n);
  const [got, n] = Object.entries(t.gives)[0];
  emit('notify', { type: 'loot', text: `🤝 Pim hands over ${getItem(got).name}${n > 1 ? ` ×${n}` : ''}.` });
  emit('state-changed');
  return true;
}

// ---------------- First clears ----------------

export const firstClear = id => realms().firstClears[id] || null;
export const trophyShown = () => !!firstClear(WARDEN) && realms().trophyHidden !== true;
export function toggleTrophy() { if (firstClear(WARDEN)) { realms().trophyHidden = trophyShown(); emit('state-changed'); } }

function creditKill({ monsterId, zoneId }) {
  if (zoneId !== 'emberforge' || !EMBERFORGE_CREATURES.includes(monsterId)) return;
  if (monsterId === WARDEN && !firstClear(WARDEN)) {
    realms().firstClears[WARDEN] = Date.now();
    emit('realm-first-clear', { id: WARDEN, realm: 'emberforge' });
    emit('notify', { type: 'gold', text: '👑 The Crucible Warden goes out. A trophy is on its way to Hearthwick.' });
  }
  note(`slew.${monsterId}`);
}

// ---------------- Ascension ----------------

/**
 * What the realms keep when a cycle ends. Discoveries, counts, first clears
 * and paid contracts are the town's memory and stay. The outpost stands but
 * takes the same strain as Hearthwick: a level, its crew and its shed.
 * Shipments have been called back by now (recallAll in cargo.js). The
 * numbering carries on, so no old crate can share a name with a new one.
 */
export function strainRealms(old) {
  const p = JSON.parse(JSON.stringify(old));
  p.at = HOME;
  p.shipments = {}; p.draft = null;
  for (const d of Object.values(p.depots || {})) d.stock = {};
  for (const o of Object.values(p.outposts || {})) { o.level = Math.max(1, (o.level || 1) - 1); o.crew = []; o.applicants = []; o.progress = 0; }
  return p;
}

// ---------------- Init ----------------

/** Put a loaded save somewhere real. Repairs shape; never deletes. */
export function settleRealms() {
  const p = realms();
  for (const key of ['tally', 'seen', 'firstClears', 'paid', 'outposts', 'depots', 'shipments']) if (!p[key] || typeof p[key] !== 'object' || Array.isArray(p[key])) p[key] = {};
  for (const key of ['applied', 'history']) if (!Array.isArray(p[key])) p[key] = [];
  if (!Number.isSafeInteger(p.nextShipment) || p.nextShipment < 1) p.nextShipment = 1;
  const known = getRealm(p.at);
  if (!known || known.later || !realmOpen(p.at)) { if (p.at !== HOME) p.wasAt = p.at; p.at = HOME; }
  // The hero is where the work is. If a save says otherwise, believe the work.
  const working = placeOfActivity();
  if (working && working !== p.at) { if (realmOpen(working)) p.at = working; else state.activity = null; }
  waive();
}

let wired = false;
export function initPortals() {
  settleRealms();
  if (wired) return;
  wired = true;
  on('realm-changed', arrived);
  on('kill', creditKill);
  on('project-done', waive);
  on('loot', ({ itemId, qty, source }) => {
    if (!itemId.startsWith('pr_emberforge_')) return;
    note(`got.${itemId}`, qty);
    if (source === 'skill') note(`made.${itemId}`, qty);
  });
}
export { REALMS };
