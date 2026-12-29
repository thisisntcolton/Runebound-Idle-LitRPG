// ============================================================
// TOWN SYSTEM — plots, buildings, staff, stock and the business tick
// ============================================================
import { state } from '../core/state.js';
import { getBuilding, BUILDING_UNLOCK_LEVEL,
         MAX_BUILDING_LEVEL, plotCost, upgradeCostFor,
         INPUT_CATEGORIES, STAFF_TRAITS, rollApplicant, APPLICANT_POOL_SIZE,
         REROLL_COST, plotsUnlockedAt, WAGES, WORK_ORDERS, fitsNeed } from '../data/town.js';
import { getItem } from '../data/items.js';
import { addGold, spendGold, addItem, removeItem, itemCount } from './inventory.js';
import { afterGarnish } from './ledger.js';
import { emit } from '../core/events.js';
import { plotHalted } from './unstable.js';
import { residentBonus } from './npcs.js';
import { classBonus, buyPrice, homeBonus, goldMultiplier, projectDone } from '../core/state.js';
import { FIRST_PLOTS } from '../core/compat.js';
import { reservedFor } from '../data/districts.js';
import { grantLand, hasBuilding } from './projects.js';
import { autoFill, emptyShelves, fill, receive, routeOf, hasWarehouse, willFill } from './warehouse.js';

// ---------------- Helpers ----------------

export function town() { return state.town; }

export function ownedPlots() {
  return state.town.plots.filter(p => p.owned);
}

export function totalBuildingLevels() {
  return state.town.plots.reduce((s, p) => s + (p.building ? p.level : 0), 0);
}

export function townLevel() {
  return totalBuildingLevels();
}

export function plotsAvailable() {
  return plotsUnlockedAt(townLevel());
}

export function buildingUnlocked(buildingId) {
  return townLevel() >= (BUILDING_UNLOCK_LEVEL[buildingId] ?? 0);
}

function staffOnPlot(plotIndex) {
  return Object.values(state.town.staff).filter(s => s.assigned === plotIndex);
}

export function plotStaff(plotIndex) { return staffOnPlot(plotIndex); }

/** Staff slots on a building, including the Artisan's extra. */
export function staffSlotsFor(def) {
  if (def?.civic) return 0;
  return (def?.staffSlots || 0) + classBonus('staff_slots');
}

export function unassignedStaff() {
  return Object.values(state.town.staff).filter(s => s.assigned === null || s.assigned === undefined);
}

// ---------------- Purchasing & building ----------------

export function buyPlot(index) {
  const plot = state.town.plots[index];
  if (!plot || plot.owned) return false;
  if (index >= plotsAvailable()) {
    emit('notify', { type: 'sys', text: `That parcel isn't for sale yet — grow the town first.` });
    return false;
  }
  const cost = discounted(plotCost(index));
  if (state.gold < cost.gold) return false;
  for (const [id, qty] of Object.entries(cost.items)) {
    if (itemCount(id) < qty) return false;
  }
  spendGold(cost.gold);
  for (const [id, qty] of Object.entries(cost.items)) removeItem(id, qty);
  plot.owned = true;
  if (!state.town.unlocked) {
    state.town.unlocked = true;
    emit('notify', { type: 'sys', text: `[ SYSTEM ] You own land. The System did not plan for this.` });
  }
  emit('notify', { type: 'gold', text: `🏞️ Parcel ${index + 1} purchased.` });
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

/**
 * Apply the Artisan's construction discount to any cost.
 * Everything that quotes OR charges a build price goes through this, so a
 * discount can never be shown and then not honoured.
 */
export function discounted(cost) {
  const off = classBonus('build_cost');   // negative for a discount
  const mult = Math.max(0.1, 1 + off);
  return {
    // buyPrice folds in Charisma. It has to happen here and nowhere else,
    // because this is the single function both the quote and the charge
    // read — that is the whole reason it exists.
    gold: buyPrice(Math.floor(cost.gold * mult)),
    items: Object.fromEntries(Object.entries(cost.items || {})
      .map(([id, q]) => [id, Math.max(1, Math.ceil(q * mult))])),
  };
}

export function canAfford(cost) {
  const c = discounted(cost);
  if (state.gold < c.gold) return false;
  return Object.entries(c.items || {}).every(([id, q]) => itemCount(id) >= q);
}

/** Why this building cannot go on this plot, or null. */
export function siteBlocked(plotIndex, def) {
  const kept = reservedFor(plotIndex);
  if (kept && kept !== def.id) return `This parcel is kept for the ${getBuilding(kept).name}.`;
  if (!def.civic) return null;
  if (!kept) return `The ${def.name} has a parcel of its own.`;
  return hasBuilding(def.id) ? 'Hearthwick already has one.' : null;
}

export function build(plotIndex, buildingId) {
  const plot = state.town.plots[plotIndex];
  const def = getBuilding(buildingId);
  if (!plot || !plot.owned || plot.building || !def) return false;
  if (siteBlocked(plotIndex, def) || (!def.civic && !buildingUnlocked(buildingId))) return false;
  if (!canAfford(def.cost)) return false;

  const price = discounted(def.cost);
  spendGold(price.gold);
  for (const [id, qty] of Object.entries(price.items)) removeItem(id, qty);
  plot.building = buildingId;
  plot.level = 1;
  plot.stock = {};
  plot.progress = 0;
  emit('notify', { type: 'gold', text: `${def.icon} ${def.name} built on parcel ${plotIndex + 1}.` });
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

export function upgradeBuilding(plotIndex) {
  const plot = state.town.plots[plotIndex];
  if (!plot?.building || plot.level >= MAX_BUILDING_LEVEL) return false;
  const def = getBuilding(plot.building);
  if (!def || def.civic) return false;
  const cost = discounted(upgradeCostFor(def, plot.level));
  if (!canAfford(upgradeCostFor(def, plot.level))) return false;
  spendGold(cost.gold);
  for (const [id, qty] of Object.entries(cost.items)) removeItem(id, qty);
  plot.level++;
  emit('notify', { type: 'gold', text: `${def.icon} ${def.name} upgraded to level ${plot.level}.` });
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

export function demolish(plotIndex) {
  const plot = state.town.plots[plotIndex];
  if (!plot?.building) return false;
  // return stock to your bags, free the staff
  for (const [id, qty] of Object.entries(plot.stock || {})) addItem(id, qty);
  if (plot.building === 'pr_warehouse') emptyShelves();
  for (const s of staffOnPlot(plotIndex)) s.assigned = null;
  const def = getBuilding(plot.building);
  plot.building = null; plot.level = 0; plot.stock = {}; plot.progress = 0;
  delete plot.order;
  emit('notify', { type: 'sys', text: `${def?.name || 'The building'} demolished. Materials were not recovered; the stock was.` });
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

// ---------------- Staff ----------------

export function refreshApplicants({ free = false } = {}) {
  if (!free) {
    if (!spendGold(buyPrice(REROLL_COST))) return false;
  }
  state.town.applicants = Array.from({ length: APPLICANT_POOL_SIZE },
    (_, i) => rollApplicant(Math.random, i));
  state.town.applicantsAt = Date.now();
  emit('state-changed');
  return true;
}

export function hire(applicantId) {
  const idx = state.town.applicants.findIndex(a => a.id === applicantId);
  if (idx === -1) return false;
  const applicant = state.town.applicants[idx];
  const signingFee = buyPrice(applicant.wage * 5);
  if (!spendGold(signingFee)) {
    emit('notify', { type: 'sys', text: `You can't cover ${applicant.name}'s signing fee (${signingFee} gold).` });
    return false;
  }
  state.town.staff[applicant.id] = { ...applicant, assigned: null };
  state.town.applicants.splice(idx, 1);
  emit('notify', { type: 'sys', text: `${applicant.icon} ${applicant.name} joins the payroll — ${applicant.wage}g per shift.` });
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

export function fire(staffId) {
  const s = state.town.staff[staffId];
  if (!s) return false;
  delete state.town.staff[staffId];
  emit('notify', { type: 'sys', text: `${s.name} has been let go. They take it about as well as you'd expect.` });
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

export function assignStaff(staffId, plotIndex) {
  const s = state.town.staff[staffId];
  if (!s) return false;
  if (plotIndex === null) { s.assigned = null; emit('state-changed'); return true; }
  const plot = state.town.plots[plotIndex];
  const def = getBuilding(plot?.building);
  if (!def) return false;
  if (staffOnPlot(plotIndex).length >= staffSlotsFor(def)) {
    emit('notify', { type: 'sys', text: `${def.name} has no free positions.` });
    return false;
  }
  s.assigned = plotIndex;
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

// ---------------- Work orders ----------------

/** The order this building could take, once the town has opened the way to it. */
export function orderFor(plot) {
  const order = WORK_ORDERS[plot?.building];
  return order && projectDone(order.project) ? order : null;
}
/** The one it is working on, if it is. */
export function activeOrder(plot) {
  const order = orderFor(plot);
  return order && plot.order === order.id ? order : null;
}
export function setOrder(plotIndex, orderId) {
  const plot = state.town.plots[plotIndex], order = orderFor(plot);
  if (!order || (orderId && orderId !== order.id)) return false;
  if (orderId) plot.order = orderId; else delete plot.order;
  plot.progress = 0; plot.stockWarned = false;
  emit('town-changed', {});
  emit('state-changed');
  return true;
}
const inputsOf = (plot, def) => activeOrder(plot)?.inputs ?? def.inputs ?? {};

// ---------------- Stocking ----------------

/** Items in your bags that satisfy what a plot is working with. */
export function eligibleStock(plotIndex) {
  const plot = state.town.plots[plotIndex], def = getBuilding(plot?.building);
  if (!def) return [];
  const cats = Object.keys(inputsOf(plot, def));
  if (!cats.length) return [];
  const out = [];
  for (const itemId of Object.keys(state.inventory)) {
    const item = getItem(itemId);
    if (!item) continue;
    if (cats.some(c => fitsNeed(c, item))) out.push(item);
  }
  return out;
}

export function stockBuilding(plotIndex, itemId, qty) {
  const plot = state.town.plots[plotIndex];
  if (!plot?.building) return false;
  const have = itemCount(itemId);
  const n = Math.min(have, qty === 'all' ? have : qty);
  if (n <= 0) return false;
  removeItem(itemId, n);
  plot.stock[itemId] = (plot.stock[itemId] || 0) + n;
  plot.stockWarned = false;      // fresh stock, fresh warning if it runs dry again
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

export function withdrawStock(plotIndex, itemId) {
  const plot = state.town.plots[plotIndex];
  const qty = plot?.stock?.[itemId] || 0;
  if (qty <= 0) return false;
  addItem(itemId, qty);
  delete plot.stock[itemId];
  emit('town-changed', {});
  emit('state-changed');
  return true;
}

/** Total units of stock a building holds that count toward a category. */
function stockForCategory(plot, category) {
  let total = 0;
  for (const [id, qty] of Object.entries(plot.stock || {})) {
    const item = getItem(id);
    if (item && fitsNeed(category, item)) total += qty;
  }
  return total;
}

/** Items in a plot's stock matching a category, cheapest first. */
function categoryEntries(plot, category) {
  return Object.entries(plot.stock || {})
    .map(([id, qty]) => ({ id, qty, item: getItem(id) }))
    .filter(e => e.item && fitsNeed(category, e.item))
    .sort((a, b) => (a.item.sell || 0) - (b.item.sell || 0));
}

/** Units of each category one shift uses, after thrifty staff. */
function shiftNeeds(plot, def, mods) {
  return Object.fromEntries(Object.entries(inputsOf(plot, def))
    .map(([cat, qty]) => [cat, Math.max(1, Math.ceil(qty * plot.level * (1 - mods.inputSave)))]));
}

/**
 * What the next shift will take out of the storeroom, decided WITHOUT
 * touching it: the stock left afterwards, the vendor value of the goods
 * moved, and the first category it could not fill.
 *
 * That value is the whole point: a shift's pay is mostly a markup on the
 * goods it moved, so ten mythril ore through a stall is worth vastly more
 * than ten logs. Cheapest-first is deliberate — it burns your junk before
 * it touches the good stuff.
 *
 * The panel's quote and the shift itself both read this, so they cannot
 * disagree, and a shift that turns out not to be affordable has nothing
 * to put back.
 */
function planShift(plot, needs) {
  const stock = { ...plot.stock };
  let goodsValue = 0, missing = null;
  for (const [cat, need] of Object.entries(needs)) {
    let taken = 0;
    for (const e of categoryEntries({ stock }, cat)) {
      if (taken >= need) break;
      const take = Math.min(e.qty, need - taken);
      stock[e.id] -= take;
      if (stock[e.id] <= 0) delete stock[e.id];
      goodsValue += take * (e.item.sell || 0);
      taken += take;
    }
    if (taken < need) missing ??= cat;
  }
  return { stock, goodsValue, missing };
}

/**
 * How hard a building marks up the goods it moves. Rises with level, so
 * upgrading a Market Stall is what makes high-tier ore worth routing
 * through it rather than dumping on a vendor.
 */
export function markupFor(def, level) {
  return (def.markup ?? 1.0) * (1 + (level - 1) * 0.22);
}

// ---------------- Business modifiers ----------------

function plotModifiers(plotIndex) {
  const mods = { output: 1, revenue: 1, inputSave: 0, speed: 1, wage: 0, skill: 0, count: 0 };
  for (const s of staffOnPlot(plotIndex)) {
    const t = STAFF_TRAITS[s.trait];
    mods.output   *= 1 + (t?.output ?? 0);
    mods.revenue  *= 1 + (t?.revenue ?? 0);
    mods.inputSave = Math.min(0.7, mods.inputSave + (t?.inputSave ?? 0));
    mods.speed    *= 1 - (t?.speed ?? 0);
    mods.wage     += s.wage;
    mods.skill    += s.skill;
    mods.count++;
  }
  return mods;
}

const partsPerShift = (plot, mods) => Math.max(1, Math.round(plot.level * mods.output));

/** What a building is doing right now, in one word the panels can translate. */
export function plotStatus(plotIndex) {
  const plot = state.town.plots[plotIndex], def = getBuilding(plot?.building);
  if (!def) return plot?.building ? 'unknown' : 'empty';
  if (plotHalted(plot)) return 'raided';
  if (def.civic) return 'open';
  const r = plotReport(plotIndex);
  if (!r.staffed) return 'unstaffed';
  if (r.starved && !willFill(plotIndex, plot, r.needs)) return 'starved';
  return state.gold < r.wagePerCycle ? 'unpaid' : 'working';
}

/** Send goods from the Warehouse now. Returns how much was moved. */
export function sendFromWarehouse(plotIndex) {
  const plot = state.town.plots[plotIndex], report = plotReport(plotIndex);
  if (!report || report.def.civic || !hasWarehouse()) return 0;
  const moved = fill(plot, report.needs, routeOf(plotIndex).shifts);
  if (moved) { plot.stockWarned = false; emit('town-changed', {}); emit('state-changed'); }
  return moved;
}

/** Everything the UI needs to describe a plot's economics. */
export function plotReport(plotIndex) {
  const plot = state.town.plots[plotIndex];
  if (!plot?.building) return null;
  const def = getBuilding(plot.building);
  if (!def) return null;                   // from a newer version of the game; kept, not run
  const mods = plotModifiers(plotIndex);
  const levelMult = 1 + (plot.level - 1) * 0.6;
  const skillMult = 1 + mods.skill * 0.08;

  const cycleMs = Math.max(4000, def.cycleMs * mods.speed);
  const needs = shiftNeeds(plot, def, mods);
  const stocked = Object.fromEntries(Object.keys(needs).map(c => [c, stockForCategory(plot, c)]));
  const cyclesLeft = Object.keys(needs).length
    ? Math.min(...Object.entries(needs).map(([c, n]) => Math.floor(stocked[c] / n)))
    : Infinity;

  // Pay = a flat wage for the labour, plus a markup on the value of the
  // goods this shift will actually move. Projected off the real stock, so
  // the panel tells you what the NEXT shift pays, not a generic average.
  const markup = markupFor(def, plot.level);
  const order = activeOrder(plot);           // made for the town: nobody buys it
  const goodsValue = order ? 0 : planShift(plot, needs).goodsValue;
  const labour = order ? 0 : ((def.revenue[0] + def.revenue[1]) / 2) * levelMult;
  // Quoted as what reaches your purse: every coin in the game passes through
  // the gold multiplier and, while it is open, the Ledger.
  const revMid = afterGarnish((labour + goodsValue * markup) * mods.revenue * skillMult
    * (1 + classBonus('town_revenue') + homeBonus('town_revenue')) * goldMultiplier());

  // Payroll: the hired rate, scaled by how big an operation they are
  // running, plus a commission on the goods they actually move. Without
  // the commission a mature building's wage bill is a rounding error
  // against its revenue and the entire staffing system stops mattering.
  const wageLevelMult = 1 + (plot.level - 1) * WAGES.PER_LEVEL;
  const commission = goodsValue * markup * WAGES.COMMISSION * mods.count;
  const payroll = mods.wage * wageLevelMult + commission;

  return {
    plot, def, mods, levelMult, cycleMs,
    staffed: mods.count > 0,
    fullyStaffed: mods.count >= staffSlotsFor(def),
    needs, stocked, cyclesLeft, order,
    makes: order ? partsPerShift(plot, mods) : 0,
    markup, goodsValue, labour,
    wagePerCycle: payroll,
    baseWagePerCycle: mods.wage * wageLevelMult,
    commissionPerCycle: commission,
    revenuePerCycle: revMid,
    profitPerCycle: revMid - payroll,
    profitPerMin: (revMid - payroll) / (cycleMs / 60000),
    starved: Object.keys(needs).length > 0 && cyclesLeft < 1,
  };
}

// ---------------- Shift problems, reported once ----------------
//
// A halted building used to just go quiet, which reads as "working" until
// you happen to open the town and notice the profit is zero. These fire a
// single loud warning per outage and re-arm only once the building runs
// again, so a permanently empty stall never becomes wallpaper.

const STOCKOUT_QUIET_MS = 5 * 60 * 1000;

function reportStockOut(plotIndex, plot, def, category) {
  const now = Date.now();
  if (plot.stockWarned && now - (plot.stockWarnedAt || 0) < STOCKOUT_QUIET_MS) return;
  plot.stockWarned = true;
  plot.stockWarnedAt = now;
  const label = INPUT_CATEGORIES[category]?.label || getItem(category)?.name || category;
  emit('notify', { type: 'combat',
    text: `⚠️ ${def.icon} ${def.name} (parcel ${plotIndex + 1}) is out of ${label} and has stopped working.` });
  emit('town-stockout', { plotIndex, building: def.id, name: def.name, icon: def.icon, category, label });
  emit('town-changed', {});
}

function reportUnpaid(plotIndex, plot, def, wage) {
  const now = Date.now();
  if (plot.wageWarned && now - (plot.wageWarnedAt || 0) < STOCKOUT_QUIET_MS) return;
  plot.wageWarned = true;
  plot.wageWarnedAt = now;
  emit('notify', { type: 'combat',
    text: `⚠️ ${def.icon} ${def.name} could not make payroll (${Math.ceil(wage).toLocaleString()} gold). The staff are standing around.` });
  emit('town-stockout', { plotIndex, building: def.id, name: def.name, icon: def.icon, category: 'wages', label: 'wages' });
  emit('town-changed', {});
}

// ---------------- The business tick ----------------

/** `at` is when this shift ends: now, or a moment in an absence being caught up on. */
function completeCycle(plotIndex, plot, def, mods, at = Date.now()) {
  const levelMult = 1 + (plot.level - 1) * 0.6;
  const skillMult = 1 + mods.skill * 0.08;

  // A building that can't fill its order downs tools. Nothing is taken from
  // the storeroom until the wages are known to be covered as well: a shift
  // either happens whole or does not happen.
  const order = activeOrder(plot);
  const needs = shiftNeeds(plot, def, mods);
  let shift = planShift(plot, needs);
  const refilled = shift.missing && autoFill(plotIndex, plot, needs, at) > 0;
  if (refilled) shift = planShift(plot, needs);
  if (shift.missing) {
    reportStockOut(plotIndex, plot, def, shift.missing);
    return false;
  }
  const goodsValue = order ? 0 : shift.goodsValue;

  // Wages first — no coin, no shift. This must use the SAME payroll the
  // panel quotes, commission included, or the town's projected profit is
  // a number the game never actually charges.
  const payroll = Math.round(
    mods.wage * (1 + (plot.level - 1) * WAGES.PER_LEVEL)
    + goodsValue * markupFor(def, plot.level) * WAGES.COMMISSION * mods.count);
  if (payroll > 0) {
    if (state.gold < payroll) {
      state.town.unpaid = (state.town.unpaid || 0) + 1;
      reportUnpaid(plotIndex, plot, def, payroll);
      return false;
    }
    spendGold(payroll);
  }
  plot.stock = shift.stock;
  // It's working again; re-arm the warnings. Not for a shift that needed the
  // Warehouse to happen: one living on a trickle would warn after every load.
  if (!refilled) plot.stockWarned = false;
  plot.wageWarned = false;

  // Revenue = flat labour + a markup on the value of the goods moved.
  // A work order is made for the town, so nobody pays for it.
  if (order) {
    addItem(order.makes, partsPerShift(plot, mods));
    state.town.cycles = (state.town.cycles || 0) + 1;
    emit('town-cycle', { plotIndex, gained: 0 });
    return true;
  }
  const labour = def.revenue[0] + Math.random() * (def.revenue[1] - def.revenue[0]);
  const rev = labour * levelMult + goodsValue * markupFor(def, plot.level);
  const gained = addGold(rev * mods.revenue * skillMult * (1 + classBonus('town_revenue') + homeBonus('town_revenue')), { silent: true });
  state.town.lifetimeRevenue = (state.town.lifetimeRevenue || 0) + gained;
  state.town.cycles = (state.town.cycles || 0) + 1;

  // passive resource generation
  for (const [itemId, qty] of Object.entries(def.generates || {})) {
    const n = Math.max(1, Math.round(qty * plot.level * mods.output));
    receive(itemId, n, at);
  }
  // exclusive goods
  for (const [itemId, qty] of Object.entries(def.produces || {})) {
    const n = Math.max(1, Math.round(qty * mods.output));
    addItem(itemId, n);
  }
  emit('town-cycle', { plotIndex, gained });
  return true;
}

export function tickTown(dt) {
  const t = state.town;
  if (!t?.unlocked) return;
  let any = false;

  for (let i = 0; i < t.plots.length; i++) {
    const plot = t.plots[i];
    if (!plot.building) continue;
    const def = getBuilding(plot.building);
    if (!def) continue;
    const mods = plotModifiers(i);
    if (mods.count === 0) continue;          // unstaffed buildings sit idle
    if (plotHalted(plot)) continue;          // shut down after a raid

    const cycleMs = Math.max(4000, def.cycleMs * mods.speed);
    plot.progress = (plot.progress || 0) + dt;
    let guard = 0;
    while (plot.progress >= cycleMs && guard++ < 40) {
      plot.progress -= cycleMs;
      if (!completeCycle(i, plot, def, mods)) { plot.progress = 0; break; }
      any = true;
    }
  }
  if (any) emit('town-earned', {});
}

// ---------------- Town-wide buffs ----------------

/** Aggregate buff value across all staffed buildings of every type. */
export function townBuff(key) {
  const t = state.town;
  if (!t?.unlocked) return 0;
  // Notable residents contribute their own permanent bonuses
  let total = residentBonus(key);
  // Old Hearthwick adds up as it always has. A district never piles more on
  // top: its best building of a kind counts only where it beats that total,
  // so new land is for making things rather than for a tenth Gilded Bean.
  let old = 0, added = 0;
  for (let i = 0; i < t.plots.length; i++) {
    const plot = t.plots[i];
    if (!plot.building) continue;
    const def = getBuilding(plot.building);
    if (def?.buff?.key !== key) continue;
    if (staffOnPlot(i).length === 0) continue;   // must be staffed to count
    const worth = def.buff.value * plot.level;
    if (i < FIRST_PLOTS) old += worth; else added = Math.max(added, worth);
  }
  return total + Math.max(old, added);
}

export function activeTownBuffs() {
  const out = [];
  const seen = new Set();
  for (let i = 0; i < state.town.plots.length; i++) {
    const plot = state.town.plots[i];
    if (!plot.building) continue;
    const def = getBuilding(plot.building);
    if (!def?.buff) continue;
    if (staffOnPlot(i).length === 0) continue;
    if (seen.has(def.buff.key)) continue;
    seen.add(def.buff.key);
    out.push({ key: def.buff.key, label: def.buff.label, total: townBuff(def.buff.key) });
  }
  return out;
}

// ---------------- Offline ----------------

/**
 * @param seconds  how much of the absence counts (after the offline cap)
 * @param alongside called with (ms, until) as each few minutes are played, for
 *                 whatever shares the town's clock: outposts and cargo
 * @param away     how long it really was; a raid's shutdown is measured from its start
 */
export function processTownOffline(seconds, away = seconds, alongside = () => {}) {
  const t = state.town;
  const now = Date.now(), leftAt = now - away * 1000;
  const gains = { gold: 0, cycles: 0 };

  const working = (t?.unlocked ? t.plots : []).map((plot, i) => {
    const def = getBuilding(plot.building), mods = plotModifiers(i);
    if (!def || mods.count === 0) return null;
    // A raided building is as shut while you are gone as while you watch:
    // the hours it was boarded up come off the front of the absence.
    const opens = Math.max(leftAt, Math.min(plot.haltedUntil || 0, now));
    return { i, plot, def, mods, cycleMs: Math.max(4000, def.cycleMs * mods.speed), next: opens };
  }).filter(Boolean);
  // Every business moves through the absence together, a few minutes at a
  // time, so what one puts in the Warehouse at noon another can use at one.
  const end = leftAt + seconds * 1000, STEP = 5 * 60 * 1000;
  for (let from = leftAt, to = Math.min(end, leftAt + STEP); ; from = to, to = Math.min(end, to + STEP)) {
    const before = state.gold;
    for (const w of working) {
      while (w.next + w.cycleMs <= to) {
        w.next += w.cycleMs;
        if (completeCycle(w.i, w.plot, w.def, w.mods, w.next)) gains.cycles++;
      }
    }
    gains.gold += state.gold - before;    // a net loss is reported as one
    alongside(to - from, to);
    if (to >= end) break;
  }
  return gains.cycles > 0 ? gains : null;
}

// ---------------- Init ----------------

/**
 * Lay the town out. Only ever adds to the end of the plot list: a plot is its
 * index (staff, liens and raids all point at it), and a list longer than
 * expected is somebody's town, not a mistake to correct.
 */
export function initTown() {
  const t = state.town;
  grantLand();
  if (!t.applicants || t.applicants.length === 0) refreshApplicants({ free: true });
}
