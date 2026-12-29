// ============================================================
// THE LOADING DOCK — packing, sending and following shipments
// ============================================================
import { HOME, CARGO, getRealm } from '../data/realms.js';
import { getItem } from '../data/items.js';
import { INPUT_CATEGORIES } from '../data/town.js';
import { door } from '../systems/portals.js';
import { depot, draft, quote, sendable, sendableItems, shedUse, shipments, unitsOf, inbound, cargoOpen } from '../systems/cargo.js';
import { shiftPlan } from '../systems/outpost.js';
import { projectViews } from '../systems/projects.js';
import { realms } from '../systems/portals.js';
import { fmt, fmtInt } from '../core/format.js';
import { itemIcon } from './realm-art.js';
import { emblem, goodsLine, minutes, questsAt, realmQuestCard, realmUI } from './realm-parts.js';

/** What Hearthwick's unfinished projects still want, less what is already on its way. */
function projectWants() {
  const wants = {};
  for (const v of projectViews()) if (!v.done && !v.blocked) for (const l of v.lines) if (l.item && l.left > 0) wants[l.item.id] = (wants[l.item.id] || 0) + Math.max(0, l.left - l.have);
  for (const id of Object.keys(wants)) { wants[id] -= inbound(id); if (wants[id] <= 0) delete wants[id]; }
  return wants;
}

/** A sensible load for this direction: supplies going out, whatever the town is short of coming home. */
export function suggestedLoad(from) {
  const room = from === HOME ? Math.min(door().hold, shedUse('emberforge').room) : door().hold, goods = {};
  let left = room;
  const add = (id, n) => { const q = Math.min(Math.floor(n), left, sendable(from, id)); if (q > 0) { goods[id] = q; left -= q; } };
  if (from === HOME) {
    const plan = shiftPlan('emberforge'), stock = depot('emberforge').stock;
    if (!plan) return goods;
    const each = Object.entries(plan.inputs), per = 1 + each.reduce((n, [, q]) => n + q, 0), shifts = Math.floor(room / per);
    const food = sendableItems(HOME).filter(x => INPUT_CATEGORIES.any_food.match(x.item)).sort((a, b) => a.item.sell - b.item.sell)[0];
    if (food) add(food.item.id, Math.max(0, Math.max(shifts, 12) - (stock[food.item.id] || 0)));
    for (const [id, q] of each) add(id, Math.max(0, q * Math.max(1, shifts) - (stock[id] || 0)));
  } else {
    const plan = shiftPlan('emberforge'), keep = id => plan?.inputs[id] ? plan.inputs[id] * 6 : 0;
    const wants = projectWants();
    for (const [id, n] of Object.entries(wants)) add(id, Math.min(n, sendable(from, id)));
    for (const { item, have } of sendableItems(from).sort((a, b) => b.item.sell - a.item.sell)) {
      if (goods[item.id] || item.type === 'food') continue;
      add(item.id, have - keep(item.id));
    }
  }
  return goods;
}

function shipmentRow(s) {
  const loading = s.state === 'reserved', total = loading ? CARGO.LOADING_MS : s.transitMs, pct = Math.max(0, Math.min(100, (1 - s.left / total) * 100));
  return `<article class="card rb-shipment ${s.state}">
    <div class="card-title">${emblem(loading ? 6 : 7)} ${getRealm(s.from)?.name || '?'} → ${getRealm(s.to)?.name || '?'} <span class="pill">${loading ? 'Loading' : 'On the road'}</span></div>
    <div class="card-sub">${goodsLine(s.goods)}</div>
    <div class="xp-bar-outer" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(pct)}" aria-label="${loading ? 'Loading' : 'Journey'}"><div class="xp-bar-inner" style="width:${pct}%"></div></div>
    <div class="card-yield"><span>${loading ? `Leaves in ${minutes(s.left)}` : `Arrives in ${minutes(s.left)}`}</span><span>${unitsOf(s.goods)} goods · 🪙 ${fmt(s.fee)} paid</span></div>
    ${loading ? `<button class="btn btn-sm" data-act="cargo-cancel" data-id="${s.id}">Cancel and get everything back</button>` : ''}</article>`;
}

function goodRow({ item, have }, d, wants) {
  const n = d.goods[item.id] || 0, step = (q, t) => `<button class="btn btn-sm" data-act="cargo-pack" data-item="${item.id}" data-qty="${q}" aria-label="${t} ${item.name}">${t}</button>`;
  return `<div class="shop-row ${n ? 'packed' : ''}"><span class="rb-line-icon">${itemIcon(item)}</span>
    <div class="shop-row-info"><div class="shop-row-title rarity-${item.rarity}">${item.name}</div><div class="shop-row-desc">${fmtInt(have)} to send${n ? ` · <b>${fmtInt(n)} packed</b>` : ''}${wants[item.id] ? ` · a project still needs ${fmtInt(wants[item.id])}` : ''}</div></div>
    <span class="rb-row-buttons">${n ? step(0, 'None') : ''}${step(n + 10, '+10')}${step(n + 50, '+50')}${step(have, 'All')}</span></div>`;
}

export function cargoPanel() {
  if (!cargoOpen()) return `<div class="panel-header"><div class="panel-title">Loading dock</div></div><div class="panel-desc">Nobody has carried so much as a crate through the door yet. Go through it yourself first.</div>
    <button class="btn btn-primary" data-act="nav" data-view="atlas">World Atlas</button>`;
  const d = draft(), q = quote(d), use = shedUse('emberforge'), out = d.from === HOME, wants = out ? {} : projectWants();
  const plan = shiftPlan('emberforge'), needed = new Set(out ? Object.keys(plan?.inputs || {}) : Object.keys(wants));
  const list = sendableItems(d.from).sort((a, b) => (!!d.goods[b.item.id] - !!d.goods[a.item.id]) || (needed.has(b.item.id) - needed.has(a.item.id))
    || (out ? (b.item.type === 'food') - (a.item.type === 'food') : 0) || b.have - a.have);
  const first = realmUI.more ? list : list.slice(0, 10), moving = shipments().sort((a, b) => a.left - b.left), history = realms().history;
  return `<div class="panel-header"><div class="panel-title">${emblem(6)} Loading dock</div><div class="panel-subtitle">${q.busy} of ${q.slots} slots in use</div></div>
    <div class="panel-desc">You go through the door free. Crates do not: they are loaded, they take the road, and they arrive whether or not you are watching.</div>
    ${questsAt('cargo').map(x => realmQuestCard(x, { link: false })).join('')}
    ${moving.length ? `<div class="section-title">On the move</div><div class="rb-ship-grid">${moving.map(shipmentRow).join('')}</div>` : ''}
    <div class="section-title">Pack a shipment</div>
    <div class="rb-district-tabs rb-two" role="group" aria-label="Direction">
      <button class="btn ${out ? 'btn-primary' : ''}" data-act="cargo-route" data-from="${HOME}" aria-pressed="${out}">Hearthwick → Emberforge<small>From your bags and the Warehouse</small></button>
      <button class="btn ${out ? '' : 'btn-primary'}" data-act="cargo-route" data-from="emberforge" aria-pressed="${!out}">Emberforge → Hearthwick<small>From the shed at Cinderwake</small></button></div>
    <section class="card rb-manifest" aria-label="This shipment"><div class="card-title">This shipment <span class="pill">${q.units} / ${q.hold}</span></div>
      <div class="xp-bar-outer"><div class="xp-bar-inner" style="width:${Math.min(100, q.units / Math.max(1, q.hold) * 100)}%"></div></div>
      <div class="card-sub">${q.units ? goodsLine(d.goods) : 'Nothing packed yet.'}</div>
      <div class="card-yield"><span>${minutes(CARGO.LOADING_MS)} to load, ${minutes(q.transitMs)} on the road</span><span>🪙 ${fmt(q.fee)}</span></div>
      ${q.why && q.units ? `<div class="lock-req" role="status">${q.why}</div>` : ''}
      <div class="rb-row-buttons"><button class="btn btn-primary" data-act="cargo-send" ${q.why ? 'disabled' : ''}>Send it</button>
        <button class="btn" data-act="cargo-suggest">${out ? 'Pack what the outpost needs' : 'Pack for home'}</button>
        ${q.units ? '<button class="btn" data-act="cargo-clear">Unpack</button>' : ''}</div></section>
    <p class="muted">The shed at Cinderwake holds ${fmtInt(use.size)}: ${fmtInt(use.stored)} in it${use.coming ? `, ${fmtInt(use.coming)} on the way` : ''}${use.loading ? `, ${fmtInt(use.loading)} being loaded out` : ''}, room for ${fmtInt(use.room)}.</p>
    ${first.map(x => goodRow(x, d, wants)).join('') || `<div class="muted">${out ? 'You have nothing that travels as cargo. It takes raw goods, food and parts.' : 'The shed is empty. The outpost fills it, or you can send something from Hearthwick.'}</div>`}
    ${list.length > 10 ? `<button class="btn btn-block" data-act="cargo-more" aria-expanded="${realmUI.more}">${realmUI.more ? 'Show less' : `Show ${list.length - 10} more`}</button>` : ''}
    ${history.length ? `<details class="rb-completed-quests"><summary>Past shipments · ${history.length}</summary>${history.map(h => `<div class="rb-completed-quest"><strong>${h.outcome === 'delivered' ? '✓ Delivered' : h.outcome === 'recalled' ? '↩ Called back' : '✕ Cancelled'}</strong> ${getRealm(h.from)?.name || '?'} → ${getRealm(h.to)?.name || '?'} · ${goodsLine(h.goods)}</div>`).join('')}</details>` : ''}`;
}

/** For the Town Hall and the Warehouse: what is on its way home. */
export function inboundBlock() {
  if (!cargoOpen()) return '';
  const coming = shipments().filter(s => s.to === HOME).sort((a, b) => a.left - b.left);
  return `<div class="section-title">${emblem(6)} From Emberforge</div>
    ${coming.length ? coming.map(s => `<div class="shop-row"><div class="shop-row-info"><div class="shop-row-title">${s.state === 'reserved' ? 'Being loaded' : `Arrives in ${minutes(s.left)}`}</div><div class="shop-row-desc">${goodsLine(s.goods)}</div></div></div>`).join('') : '<div class="muted">Nothing is on the road to Hearthwick.</div>'}
    <button class="btn btn-sm" data-act="nav" data-view="cargo">Loading dock</button>`;
}
