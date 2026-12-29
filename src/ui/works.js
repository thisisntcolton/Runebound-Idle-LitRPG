// ============================================================
// WORKSHOPS, COMMERCIAL ORDERS AND THE GREAT WORKS
// ============================================================
import { state, projectDone } from '../core/state.js';
import { BATCH_SIZES, GREAT_WORKS, ORDER_KINDS, getRecipe } from '../data/dominion.js';
import { getProject } from '../data/districts.js';
import { getBuilding } from '../data/town.js';
import { getItem } from '../data/items.js';
import { hasBuilding, projectView, workStage } from '../systems/projects.js';
import { batchAt, orderEvery, orderPays, orderSlots, ordersOpen, quote, recipesFor } from '../systems/works.js';
import { canPay, onHand } from '../systems/stores.js';
import { fmt, fmtInt } from '../core/format.js';
import { art, itemIcon } from './realm-art.js';
import { projectCard } from './civic.js';
import { PROP, bar, button, buildingCell, cell, goods, header, needsBuilding, price, questsFor, until, wait } from './dominion-parts.js';

export const worksUI = { shop: 'pr_artificers_workshop', count: 1, work: null };
const SHOPS = ['pr_weapons_foundry', 'pr_artificers_workshop', 'pr_arcane_academy'];

// ---------------- Workshops ----------------
function recipeCard(r) {
  const q = quote(r.id, worksUI.count), [made] = Object.keys(r.output), item = getItem(made);
  return `<article class="card dom-recipe"><div class="card-title"><span class="rb-line-icon">${itemIcon(item)}</span> ${r.name}</div>
    <div class="card-sub">${item.use || ''}</div>${item.stats ? `<div class="card-sub">${Object.entries(item.stats).map(([k, v]) => `+${v} ${k.toUpperCase()}`).join(' · ')}</div>` : ''}
    <div class="dom-price">${price(q.price)}</div><div class="card-yield"><span>${goods(q.makes)}</span><span>${wait(q.ms)}</span></div>
    ${button('batch-start', q.why || 'Start', { recipe: r.id, count: worksUI.count }, { off: !!q.why, main: !q.why, cls: 'btn-block' })}</article>`;
}
export function workshop(building) {
  const b = batchAt(building), r = b && getRecipe(b.recipe);
  return `<section class="card dom-shopfront">${buildingCell(building, 'large')}<div><div class="card-title">${getBuilding(building).name}</div><div class="card-sub">${getBuilding(building).desc}</div>
    ${r ? `<div class="dom-status working">${r.name}${b.count > 1 ? ` ×${b.count}` : ''} · <span data-batch-left="${building}">${wait(b.left)}</span> left</div>${bar(1 - b.left / b.ms, r.name, `data-batch="${building}"`)}` : '<div class="dom-status paused">Nothing on the bench</div>'}</div></section>`;
}
export function workshopsPanel() {
  const shop = SHOPS.includes(worksUI.shop) ? worksUI.shop : SHOPS[0], open = hasBuilding(shop);
  return `${header('The Workshops', 'Where raw goods become the parts that large things are made of.', art('rewards', 'master-craftsman'))}${questsFor('works')}
    <div class="dom-tabs" role="group" aria-label="Workshops">${SHOPS.map(id => button('works-shop', `${getBuilding(id).name}${batchAt(id) ? ' · busy' : hasBuilding(id) ? '' : ' · not built'}`, { building: id }, { main: id === shop, pressed: id === shop })).join('')}</div>
    ${open ? `${workshop(shop)}<div class="dom-tabs" role="group" aria-label="Batch size"><span>Batch size</span>${BATCH_SIZES.map(n => button('works-count', `×${n}`, { count: n }, { main: n === worksUI.count, pressed: n === worksUI.count })).join('')}</div>
      <div class="panel-desc">Paid for as it starts. One batch at a time in each building, and it goes on while you are away.</div><div class="dom-recipes">${recipesFor(shop).map(recipeCard).join('')}</div>`
      : needsBuilding(shop, getBuilding(shop).desc)}`;
}

// ---------------- Orders ----------------
export function ordersPanel() {
  const o = state.dominion.orders;
  return `${header('Commercial Orders', 'Other towns want what Hearthwick makes, and pay a little over the stall for it.', art('gear', 'quest-scroll'))}${questsFor('orders')}
    ${!ordersOpen() ? needsBuilding('pr_town_hall', 'Orders are pinned up in the Town Hall. Build it in the Merchant Quarter and the first two arrive.') : `
    <div class="panel-desc">${orderSlots()} at a time. New ones in ${until(o.nextAt)}, and every ${orderEvery() / 3_600_000} hours after that. An order can be filled once. Charter Seals come from nowhere else but quests and caravans.</div>
    <div class="dom-orders">${o.list.map(order => { const kind = ORDER_KINDS.find(k => k.id === order.kind); return `<article class="card dom-order ${order.done ? 'done' : ''}">
      <div class="card-title">${kind.name} ${order.large ? '<span class="pill">Large</span>' : ''}</div><div class="card-sub">${kind.who}</div>
      ${Object.entries(order.items).map(([id, n]) => `<div class="dom-order-line"><span class="rb-line-icon">${itemIcon(getItem(id))}</span><span><b>${fmtInt(n)} ${getItem(id).name}</b><small>${order.done ? 'Delivered' : `you have ${fmtInt(onHand(id))}`}</small></span></div>${order.done ? '' : bar(Math.min(1, onHand(id) / n), getItem(id).name)}`).join('')}
      <div class="card-yield"><span>🪙 ${fmt(orderPays(order))}</span><span>${goods({ pr_bridge_charter_seal: order.seals })}</span></div>
      ${order.done ? '<span class="pill">Delivered</span>' : button('order-deliver', 'Deliver', { id: order.id }, { off: !canPay({ items: order.items }), main: true, cls: 'btn-block' })}</article>`; }).join('')}</div>
    ${hasBuilding('pr_trade_guild') ? '' : '<div class="muted">A Merchant Guild in the Arcane District brings two more at a time, and larger ones.</div>'}`}`;
}

// ---------------- Great Works ----------------
const started = w => w.stages.some(s => Object.keys(state.town.projects?.[s.id]?.given || {}).length);
/** A work as it stands today: bare ground, scaffolding, or the thing itself. */
export function workPicture(w, cls = '') {
  const n = workStage(w.id), wall = w.art[1] === 'wall', at = wall ? PROP.wall : w.art;
  if (!n) return started(w) ? cell(PROP.timber, cls) : cell(PROP.timber, cls + ' ghost');
  const body = wall ? `<span class="dom-wall n${n} ${cls}">${cell(at).repeat(3)}</span>` : cell(at, `${cls} grown-${n}`);
  return n < 3 ? `<span class="dom-building ${cls}">${body}${cell(PROP.scaffold, 'scaffold')}</span>` : body;
}
/** Everything finished or under way, standing together. Nothing until there is something to see. */
export function skyline({ always = false } = {}) {
  const shown = GREAT_WORKS.filter(w => always || workStage(w.id) || started(w));
  if (!shown.length || (state.era || 1) < 2) return '';
  return `<section class="dom-skyline" aria-label="The Great Works of Hearthwick">${shown.map(w => { const n = workStage(w.id); return `<button data-act="work-open" data-work="${w.id}" class="${n === 3 ? 'done' : ''}">${workPicture(w)}<b>${w.name}</b><small>${n === 3 ? 'Complete' : n ? `Stage ${n} of 3` : started(w) ? 'Begun' : 'Not begun'}</small></button>`; }).join('')}</section>`;
}
export function greatWorksPanel() {
  const w = GREAT_WORKS.find(x => x.id === worksUI.work) || GREAT_WORKS.find(x => workStage(x.id) < 3) || GREAT_WORKS[0], n = workStage(w.id), next = w.stages[n];
  const all = GREAT_WORKS.reduce((t, x) => t + workStage(x.id), 0);
  return `${header('The Great Works', `${all} of ${GREAT_WORKS.length * 3} stages finished. What stands here outlasts every cycle.`, art('rewards', 'realm-explorer'))}${questsFor('greatworks')}
    ${skyline({ always: true })}
    <section class="dom-work"><div class="card dom-work-story">${workPicture(w, 'large')}<div class="card-title">${w.name}</div><div class="card-sub">${w.blurb}</div>
      <ol class="dom-stages">${w.stages.map((s, i) => `<li class="${projectDone(s.id) ? 'done' : i === n ? 'now' : ''}"><b>${s.title}</b> ${projectDone(s.id) ? `<small>Finished ${new Date(state.town.projects[s.id].doneAt).toLocaleDateString()}</small>` : ''}<span>${s.reward}</span></li>`).join('')}</ol></div>
      ${next ? (hasBuilding('pr_town_hall') ? projectCard(projectView(getProject(next.id))) : needsBuilding('pr_town_hall', 'The Great Works are planned and paid for at the Town Hall.')) : '<div class="card"><div class="card-title">Finished</div><div class="card-sub">There is nothing left to give it. Go and look at it.</div></div>'}</section>`;
}
