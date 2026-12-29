// ============================================================
// DISTRICTS, CIVIC PROJECTS, THE TOWN HALL AND THE WAREHOUSE
//
// Drawing only. Everything a button here does is a data-act handled in
// render.js and carried out in systems/projects.js or systems/warehouse.js.
// ============================================================
import { state, projectDone } from '../core/state.js';
import { getBuilding, INPUT_CATEGORIES, MAX_BUILDING_LEVEL } from '../data/town.js';
import { getProject } from '../data/districts.js';
import { getItem } from '../data/items.js';
import { plotStatus, plotReport, orderFor, plotsAvailable } from '../systems/town.js';
import { visibleDistricts, districtStatus, projectView, projectViews } from '../systems/projects.js';
import { warehouse, shelved, keptBack, storable, routeOf, automatic, hasWarehouse, warehouseShut, SHIFT_CHOICES } from '../systems/warehouse.js';
import { haltedMinutesLeft } from '../systems/unstable.js';
import { fmt, fmtInt } from '../core/format.js';
import { ART_ROOT, itemIcon } from './realm-art.js';
import { inboundBlock } from './cargo.js';
import { inbound } from '../systems/cargo.js';
import { buildingCell, cellStyle } from './dominion-parts.js';

export const needLabel = need => INPUT_CATEGORIES[need]?.label || getItem(need)?.name || need;

// ---------------- What each business is doing ----------------

export function statusText(index) {
  const plot = state.town.plots[index];
  switch (plotStatus(index)) {
    case 'raided': return `Raided · reopens in ${haltedMinutesLeft(plot)} min`;
    case 'unstaffed': return 'Idle · no staff';
    case 'starved': return 'Stopped · out of stock';
    case 'unpaid': return 'Stopped · cannot cover wages';
    case 'working': return 'Working';
    case 'open': return 'Open';
    case 'unknown': return 'From a newer version';
    default: return 'Empty';
  }
}
const troubled = index => ['raided', 'unstaffed', 'starved', 'unpaid'].includes(plotStatus(index));

// ---------------- Districts ----------------

/** One tab per district, once there is more than one to see. */
export function districtTabs(selected) {
  const shown = visibleDistricts();
  if (shown.length < 2) return '';
  return `<div class="rb-district-tabs" role="group" aria-label="Districts">${shown.map(d => {
    const status = districtStatus(d);
    const note = status === 'later' ? 'Not yet' : status === 'available' ? 'Charter needed'
      : `${state.town.plots.slice(d.first, d.first + d.plots).filter(p => p.building).length}/${d.plots} built`;
    return `<button class="btn ${d.id === selected ? 'btn-primary' : ''}" data-act="district-tab" data-district="${d.id}" aria-pressed="${d.id === selected}">${d.name}<small>${note}</small></button>`;
  }).join('')}</div>`;
}

const LEGACY = ['lumber_yard', 'market_stall', 'cafe', 'apothecary', 'smithy', 'inn', 'hatchery', 'herb_garden', 'quarry'];
/** Where each parcel's building stands on its district's painting: across, down and wide, in percent. */
const DISTRICT_ART = {
  old_hearthwick: { image: 'old-hearthwick', width: 16.6, ratio: '1280/827',
    pads: [[22.1, 31.9], [49.9, 31.9], [78.4, 31.9], [21.6, 54.8], [50.1, 54.8], [78.3, 54.8], [20.6, 78.7], [50.1, 78.7], [78.9, 78.7]] },
  craftsmens_ward: { image: 'craftsmens-ward', width: 16.9, ratio: '16/9', pads: [[20.04, 58.45], [50, 58.45], [79.25, 58.45]] },
  arcane_district: { image: 'arcane-district', width: 17.2, ratio: '16/9', pads: [[19.74, 66.95], [49.94, 66.95], [80.38, 66.95]] },
  merchant_quarter: { image: 'merchant-quarter', width: 17.2, ratio: '16/9', pads: [[19.2, 62.7], [49.76, 62.7], [80.74, 62.7]] },
};
/** File for a civic building, as it stands today. */
export const civicArt = id => `${ART_ROOT}buildings/${id === 'pr_warehouse' && projectDone('great_warehouse') ? 'pr_warehouse_advanced' : id}.png`;

/** The same, as a picture for a card. The newer ones are cells of a shared sheet. */
export const civicPicture = id => buildingCell(id, 'large') || `<img class="rb-civic-art" src="${civicArt(id)}" alt="">`;

/** Whatever is really on a parcel: a building at its real size, a site waiting for one, or a sign. */
function standing(index, [x, y], width) {
  const plot = state.town.plots[index], building = plot?.building;
  const spot = (w, cls, image) => `<button class="rb-standing ${cls}" tabindex="-1" aria-hidden="true" data-act="select-plot" data-plot="${index}" style="left:${x}%;top:${y}%;width:${w}%;${image}"></button>`;
  const prop = n => `background-image:url(${ART_ROOT}realms/modular-props.png);background-size:400% 300%;background-position:${(n % 4) * 33.333}% ${Math.floor(n / 4) * 50}%`;
  if (!building) return plot?.owned ? spot(width * .5, 'prop', prop(11)) : index < plotsAvailable() ? spot(width * .42, 'prop', prop(4)) : '';
  const cell = LEGACY.indexOf(building), known = getBuilding(building);
  if (!known) return '';
  const image = known.art ? cellStyle(known.art) : cell < 0 ? `background-image:url(${civicArt(building)})`
    : `background-image:url(${ART_ROOT}buildings/buildings-legacy.png);background-size:300% 300%;background-position:${(cell % 3) * 50}% ${Math.floor(cell / 3) * 50}%`;
  const grown = known.civic ? 1 : .8 + .2 * (Math.min(plot.level, MAX_BUILDING_LEVEL) - 1) / Math.max(1, MAX_BUILDING_LEVEL - 1);
  return spot(width * grown, !known.civic && troubled(index) ? 'still' : '', image);
}

/** The district's own picture. Decoration: the parcel cards below it are the controls. */
export function districtScene(d) {
  const look = DISTRICT_ART[d.id];
  if (!look) return '';
  const open = districtStatus(d) === 'open';
  return `<div class="rb-district-scene ${open ? '' : 'waiting'}" style="aspect-ratio:${look.ratio}" role="group" aria-label="${d.name}, as it stands">
    <img src="${ART_ROOT}locations/${look.image}.webp" alt="" decoding="async">
    ${open ? look.pads.map((at, i) => standing(d.first + i, at, look.width)).join('') : ''}</div>`;
}

/** What stands in for parcels while a district is not yours. Null once it is. */
export function districtGate(d) {
  const status = districtStatus(d);
  if (status === 'later') return `<div class="card locked"><div class="card-title">${d.name}</div><div class="card-sub">${d.later}</div></div>`;
  if (status === 'available') return projectCard(projectView(getProject(d.project)));
  return null;
}

// ---------------- Civic projects ----------------

export function projectCard(view) {
  const { p, lines, done, blocked, pct } = view;
  if (done) return `<div class="card rb-project done"><div class="card-title"><span class="card-icon">${p.icon}</span> ${p.name} <span class="pill">Finished</span></div><div class="card-sub">${p.reward}</div></div>`;
  const ready = !blocked && lines.some(l => l.left > 0 && l.have > 0);
  return `<div class="card rb-project">
    <div class="card-title"><span class="card-icon">${p.icon}</span> ${p.name}</div>
    <div class="card-sub">${p.text}</div>
    <div class="card-sub"><b>${p.reward}</b></div>
    <div class="xp-bar-outer" role="progressbar" aria-label="${p.name}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.floor(pct * 100)}"><div class="xp-bar-inner" style="width:${pct * 100}%"></div></div>
    <div class="rb-project-lines">${lines.map(l => {
      const name = l.item ? l.item.name : 'Gold', icon = l.item ? itemIcon(l.item) : '🪙';
      return `<div class="rb-project-line ${l.left ? '' : 'met'}"><span class="rb-line-icon">${icon}</span>
        <span><b>${name}</b><small>${fmt(l.given)} of ${fmt(l.need)} given${l.left ? ` · you have ${fmt(l.have)}` : ''}${l.left && l.item && inbound(l.item.id) ? ` · ${fmt(inbound(l.item.id))} on the road` : ''}</small></span>
        ${l.left ? `<button class="btn btn-sm" data-act="project-give" data-project="${p.id}" data-key="${l.key}" ${!blocked && l.have > 0 ? '' : 'disabled'} aria-label="Give ${name}">Give ${fmt(Math.min(l.left, Math.max(0, l.have)))}</button>` : '<span class="pill">Done</span>'}</div>`;
    }).join('')}</div>
    ${blocked ? `<div class="lock-req">${blocked}</div>`
      : `<button class="btn btn-primary btn-block" data-act="project-give-all" data-project="${p.id}" ${ready ? '' : 'disabled'}>Give everything it needs that you have</button>
         <div class="muted">Goods given to a project are spent. What you have given is kept, even through Ascension.</div>`}
  </div>`;
}

// ---------------- Town Hall ----------------

export function hallPanel() {
  const rows = state.town.plots.map((plot, i) => ({ plot, i, def: getBuilding(plot.building) })).filter(r => r.def && !r.def.civic);
  const stopped = rows.filter(r => troubled(r.i)).length;
  const net = rows.filter(r => plotStatus(r.i) === 'working').reduce((n, r) => n + plotReport(r.i).profitPerMin, 0);
  const views = projectViews().sort((a, b) => a.done - b.done);
  return `
    <nav class="dom-tabs" aria-label="Town Hall"><button class="btn btn-sm btn-primary" data-act="nav" data-view="greatworks">The Great Works</button><button class="btn btn-sm" data-act="nav" data-view="orders">Commercial orders</button><button class="btn btn-sm" data-act="nav" data-view="finance">The town's books</button></nav>
    <div class="section-title">🏛️ Every business at a glance</div>
    <div class="panel-desc">${rows.length ? `${rows.length - stopped} of ${rows.length} working · 🪙 ${fmt(Math.round(net * 60))} an hour after wages, at the current stock.` : 'No businesses yet.'}</div>
    <div class="rb-hall-list">${rows.map(({ plot, i, def }) => `
      <button class="rb-hall-row ${troubled(i) ? 'trouble' : ''}" data-act="select-plot" data-plot="${i}">
        <span class="card-icon">${def.icon}</span><span><b>${def.name}</b><small>Parcel ${i + 1} · level ${plot.level}</small></span><span>${statusText(i)}</span></button>`).join('')}</div>
    ${inboundBlock()}
    <div class="section-title">📜 Civic projects</div>
    <div class="rb-project-grid">${views.map(projectCard).join('')}</div>`;
}

// ---------------- Warehouse ----------------

const goods = (id, body, buttons) => { const it = getItem(id); return `<div class="shop-row">
  <span class="rb-line-icon">${itemIcon(it)}</span>
  <div class="shop-row-info"><div class="shop-row-title rarity-${it.rarity}">${it.name}</div><div class="shop-row-desc">${body}</div></div>${buttons}</div>`; };

export function warehousePanel() {
  const w = warehouse(), auto = projectDone('great_warehouse');
  const known = id => !!getItem(id), worth = (a, b) => (getItem(b).sell || 0) - (getItem(a).sell || 0);
  const shelves = [...new Set([...Object.keys(w.stock), ...Object.keys(w.keep)])].filter(known).sort(worth);
  const bags = Object.keys(state.inventory).filter(id => known(id) && storable(id)).sort(worth);
  return `
    ${warehouseShut() ? '<div class="stat-points-banner" style="border-color:var(--danger);color:var(--danger)">Raided. Goods are safe, but nothing is sent by itself until it reopens.</div>' : ''}
    <div class="panel-desc">${auto
      ? 'When a business is about to run short, the Warehouse tops it up as the next shift begins, whether or not you are here. Set how much each one gets on its Stock tab.'
      : 'Put goods in here, then send them to a business from its Stock tab. The Great Warehouse project makes that happen by itself.'}
      The Warehouse makes nothing and sells nothing.</div>
    ${auto ? `<div class="shop-row"><div class="shop-row-info"><div class="shop-row-title">Take in raw goods from the town</div>
      <div class="shop-row-desc">Logs, fish, herbs and ore your businesses produce go ${w.collect ? 'onto these shelves' : 'to your bags'}.</div></div>
      <button class="btn btn-sm ${w.collect ? 'btn-primary' : ''}" data-act="wh-collect" data-on="${w.collect ? '' : '1'}" aria-pressed="${!!w.collect}">${w.collect ? 'On' : 'Off'}</button></div>` : ''}
    ${inboundBlock()}
    <div class="section-title">📦 On the shelves</div>
    ${shelves.length ? shelves.map(id => goods(id, `${fmtInt(shelved(id))} here · ${keptBack(id) ? `businesses must leave ${fmtInt(keptBack(id))}` : 'businesses may use all of it'}`,
      `<span class="rb-row-buttons">${[[0, 'Keep 0'], [100, 'Keep 100'], [1000, 'Keep 1,000']].map(([n, t]) => `<button class="btn btn-sm ${keptBack(id) === n ? 'btn-primary' : ''}" data-act="wh-keep" data-item="${id}" data-qty="${n}" aria-pressed="${keptBack(id) === n}" aria-label="${t} ${getItem(id).name}">${t}</button>`).join('')}
       <button class="btn btn-sm" data-act="wh-withdraw" data-item="${id}" ${shelved(id) ? '' : 'disabled'}>Take back</button></span>`)).join('')
      : '<div class="muted">The shelves are empty.</div>'}
    <div class="section-title">🎒 In your bags</div>
    ${bags.length ? bags.map(id => goods(id, `${fmtInt(state.inventory[id])} in your bags`,
      `<span class="rb-row-buttons"><button class="btn btn-sm" data-act="wh-deposit" data-item="${id}" data-qty="100" aria-label="Put in 100 ${getItem(id).name}">+100</button>
       <button class="btn btn-sm btn-primary" data-act="wh-deposit" data-item="${id}" data-qty="all" aria-label="Put in all ${getItem(id).name}">All</button></span>`)).join('')
      : '<div class="muted">Nothing in your bags belongs here. It takes raw goods, food and finished parts.</div>'}`;
}

/** On a business's Stock tab: what the Warehouse does for it. */
export function routePanel(index, report) {
  if (!hasWarehouse() || !Object.keys(report.needs).length) return '';
  const r = routeOf(index), auto = projectDone('great_warehouse');
  return `<div class="section-title">🏚️ From the Warehouse</div>
    <div class="shop-row" style="flex-wrap:wrap"><div class="shop-row-info"><div class="shop-row-title">Fill to ${r.shifts} shifts</div>
      <div class="shop-row-desc">${auto ? (r.on ? (automatic() ? 'Topped up by itself when it runs short.' : 'Paused while the Warehouse is shut.') : 'Not topped up by itself.') : 'Sent when you press Send now.'} Cheapest goods first.</div></div>
      <span class="rb-row-buttons">${SHIFT_CHOICES.map(n => `<button class="btn btn-sm ${r.shifts === n ? 'btn-primary' : ''}" data-act="wh-route" data-plot="${index}" data-shifts="${n}" aria-pressed="${r.shifts === n}" aria-label="Fill to ${n} shifts">${n}</button>`).join('')}
      ${auto ? `<button class="btn btn-sm" data-act="wh-route" data-plot="${index}" data-on="${r.on ? '' : '1'}">${r.on ? 'Pause' : 'Resume'}</button>` : ''}
      <button class="btn btn-sm btn-primary" data-act="wh-send" data-plot="${index}">Send now</button></span></div>`;
}

// ---------------- Work orders ----------------

export function orderPanel(index, report) {
  const order = orderFor(report.plot);
  if (!order) return '';
  const on = report.plot.order === order.id, made = getItem(order.makes);
  return `<div class="card"><div class="card-title">🛠️ What this forge is making</div>
    <div class="card-sub"><b>Trade goods</b> are sold to customers for gold. <b>${order.name}</b> are made for the town: each one takes
      ${Object.entries(order.inputs).map(([id, n]) => `${n} ${getItem(id).name}`).join(' and ')}, earns nothing, and still costs wages.
      You have ${fmtInt(state.inventory[order.makes] || 0)}.</div>
    <div class="rb-row-buttons"><button class="btn btn-sm ${on ? '' : 'btn-primary'}" data-act="smithy-order" data-plot="${index}" data-order="" aria-pressed="${!on}">Trade goods</button>
      <button class="btn btn-sm ${on ? 'btn-primary' : ''}" data-act="smithy-order" data-plot="${index}" data-order="${order.id}" aria-pressed="${on}">${itemIcon(made)} ${order.name}</button></div></div>`;
}
