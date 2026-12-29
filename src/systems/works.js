// ============================================================
// WORKSHOPS AND COMMERCIAL ORDERS
//
// A batch is paid for in full when it starts and hands everything over when
// it ends, on the same clock as the rest of the town. An order is filled in
// one go, once. Neither can be half done, so neither can be done twice.
// ============================================================
import { state, projectDone, skillLevel, goldMultiplier, sellPriceMultiplier } from '../core/state.js';
import { getItem } from '../data/items.js';
import { getBuilding } from '../data/town.js';
import { BATCH_SIZES, ORDERS, ORDER_KINDS, RECIPES, getRecipe } from '../data/dominion.js';
import { emit } from '../core/events.js';
import { addGold, addItem } from './inventory.js';
import { hasBuilding, workStage } from './projects.js';
import { canPay, pay } from './stores.js';
import { note } from './portals.js';
import { afterGarnish } from './ledger.js';

const SEAL = 'pr_bridge_charter_seal';

// ---------------- Batches ----------------
export const batchAt = building => state.dominion.batches[building] || null;
export const recipesFor = building => RECIPES.filter(r => r.building === building);

export function quote(recipeId, count = 1) {
  const r = getRecipe(recipeId), size = BATCH_SIZES.includes(count) ? count : 1;
  const thrift = r.building === 'pr_weapons_foundry' && projectDone('gw_foundry_2') ? .8 : 1;
  const price = { gold: r.fee * size, items: Object.fromEntries(Object.entries(r.input).map(([id, n]) => [id, Math.ceil(n * size * (id.endsWith('_bar') ? thrift : 1))])) };
  const ms = r.ms * size * (projectDone('gw_foundry_1') ? .75 : 1);
  const why = !hasBuilding(r.building) ? `Build the ${getBuilding(r.building).name} first.` : r.needs && !projectDone(r.needs) ? 'The Royal Foundry has to be finished first.'
    : batchAt(r.building) ? 'It is already busy.' : !canPay(price) ? 'You do not have everything it needs.' : null;
  return { r, size, price, ms, why, makes: Object.fromEntries(Object.entries(r.output).map(([id, n]) => [id, n * size])) };
}
export function startBatch(recipeId, count) {
  if (!getRecipe(recipeId)) return false;
  const q = quote(recipeId, count);
  if (q.why || !pay(q.price)) return false;
  state.dominion.since ||= Date.now();
  state.dominion.batches[q.r.building] = { recipe: recipeId, count: q.size, ms: q.ms, left: q.ms };
  state.dominion.books.works += q.price.gold;
  emit('town-changed', {}); emit('state-changed');
  return true;
}
export function runBatches(ms) {
  for (const [building, b] of Object.entries(state.dominion.batches)) {
    const r = getRecipe(b.recipe);
    if (!r || !hasBuilding(building)) continue;       // kept until there is somewhere to finish it
    b.left -= ms;
    if (b.left > 0) continue;
    delete state.dominion.batches[building];
    for (const [id, n] of Object.entries(r.output)) { addItem(id, n * b.count); emit('loot', { itemId: id, qty: n * b.count, source: 'workshop' }); }
    note('dom.batches'); note(`dom.made.${r.id}`, b.count);
    emit('notify', { type: 'gold', text: `${getBuilding(building).name}: ${r.name}${b.count > 1 ? ` ×${b.count}` : ''} finished.` });
    emit('town-changed', {}); emit('state-changed');
  }
}

// ---------------- Orders ----------------
export const ordersOpen = () => (state.era || 1) >= 2 && hasBuilding('pr_town_hall');
export const orderSlots = () => (hasBuilding('pr_town_hall') ? ORDERS.HALL : 0) + (hasBuilding('pr_trade_guild') ? ORDERS.MERCHANT_GUILD : 0) + (workStage('market') >= 1 ? 1 : 0) + (workStage('market') >= 3 ? 1 : 0);
export const orderEvery = () => workStage('market') >= 2 ? ORDERS.FASTER_MS : ORDERS.EVERY_MS;

function writeOrder(large) {
  // Only ask for what this hero's town could make.
  const open = ORDER_KINDS.map(kind => ({ kind, goods: Object.entries(kind.goods).filter(([, [, skill, level]]) => skillLevel(skill) >= level) }))
    .filter(k => k.goods.length && (!k.kind.component || hasBuilding('pr_weapons_foundry') || hasBuilding('pr_artificers_workshop')));
  const { kind, goods } = open[Math.floor(Math.random() * open.length)];
  const best = goods.slice(-3).sort(() => Math.random() - .5).slice(0, 1 + (Math.random() < .5 ? 1 : 0));
  const scale = (large ? ORDERS.MERCHANT_SIZE : 1) * (.8 + Math.random() * .4) / best.length;
  const items = Object.fromEntries(best.map(([id, [n]]) => [id, Math.max(1, Math.round(n * scale))]));
  const worth = Object.entries(items).reduce((n, [id, q]) => n + getItem(id).sell * q, 0);
  return { id: `o${++state.dominion.orders.seq}`, kind: kind.id, items, gold: Math.round(worth * ORDERS.PAYS), seals: kind.seals * (large ? 2 : 1) + (workStage('market') >= 3 ? 1 : 0), large, done: false };
}
/** Put up a fresh set when it is time. The set is saved, so looking again changes nothing. */
export function refreshOrders(now = Date.now()) {
  const o = state.dominion.orders;
  if (!ordersOpen()) return;
  if (now >= o.nextAt || !o.list.length) { o.list = []; o.nextAt = now + orderEvery(); }
  // A slot built since the last set is filled at once; a filled order leaves its place empty.
  while (o.list.length < orderSlots()) o.list.push(writeOrder(hasBuilding('pr_trade_guild') && o.list.length >= ORDERS.HALL));
}
/** What it pays today: always the same share over what the stall would give for the same goods. */
export const orderPays = order => Math.floor(afterGarnish(order.gold * sellPriceMultiplier() * goldMultiplier()));
export function deliver(id) {
  const order = state.dominion.orders.list.find(o => o.id === id && !o.done);
  if (!order || !ordersOpen() || !pay({ items: order.items })) return false;
  order.done = true;
  state.dominion.since ||= Date.now();
  const gained = addGold(order.gold * sellPriceMultiplier(), { silent: true });
  addItem(SEAL, order.seals);
  state.dominion.books.orders += gained;
  note('dom.orders');
  emit('notify', { type: 'gold', text: `Order delivered: 🪙 ${gained.toLocaleString()} and ${order.seals} Charter Seal${order.seals > 1 ? 's' : ''}.` });
  emit('state-changed');
  return true;
}
