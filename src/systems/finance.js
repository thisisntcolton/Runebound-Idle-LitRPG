// ============================================================
// THE TOWN'S BOOKS
//
// Reads what every business and worker is doing now and says what an hour
// of it is worth. The wage shown is the wage a shift charges: both come
// from plotReport. Cash profit is gold in less gold out. The adjusted
// figure also takes off what the goods used would have fetched if sold.
// ============================================================
import { state, goldMultiplier, sellPriceMultiplier } from '../core/state.js';
import { TRAINABLE_SKILLS } from '../data/skills.js';
import { plotReport, plotStatus } from './town.js';
import { hasWarehouse, routeOf, spare, automatic } from './warehouse.js';
import { getItem } from '../data/items.js';
import { fitsNeed } from '../data/town.js';
import { hourly, onStaff, statusOf } from './workforce.js';
import { missions, wageOf, guild } from './guild.js';

const HOUR = 3_600_000;
/** What goods would fetch today at the stall. */
export const fetches = value => value * sellPriceMultiplier() * goldMultiplier();

export function businesses() {
  return state.town.plots.map((plot, index) => {
    const r = plotReport(index);
    if (!r || r.def.civic) return null;
    const shifts = HOUR / r.cycleMs, status = plotStatus(index), working = status === 'working', made = { ...(r.def.generates || {}), ...(r.def.produces || {}) };
    const each = n => working ? n * shifts : 0;
    // Shifts until something runs out, counting what the Warehouse would send.
    const helped = automatic() && routeOf(index).on;
    const left = Object.entries(r.needs).map(([need, n]) => (r.stocked[need] + (helped ? Object.keys(state.town.warehouse?.stock || {}).filter(id => fitsNeed(need, getItem(id))).reduce((t, id) => t + spare(id), 0) : 0)) / n);
    return { index, r, status, working, gross: each(r.revenuePerCycle), wages: each(r.baseWagePerCycle), commission: each(r.commissionPerCycle), payroll: each(Math.round(r.wagePerCycle)),
      materials: each(fetches(r.order ? orderGoods(r) : r.goodsValue)), depletesMs: left.length ? Math.floor(Math.min(...left)) * r.cycleMs : Infinity, helped,
      output: Object.fromEntries(Object.entries(r.order ? { [r.order.makes]: r.makes } : made).map(([id, n]) => [id, each(r.order ? n : Math.max(1, Math.round(n * (r.def.generates?.[id] ? plot.level : 1) * r.mods.output)))])) };
  }).filter(Boolean);
}
const orderGoods = r => Object.entries(r.needs).reduce((n, [id, q]) => n + (getItem(id)?.sell || 0) * q, 0);

export function books() {
  const shops = businesses(), total = key => shops.reduce((n, s) => n + s[key], 0);
  const staff = TRAINABLE_SKILLS.filter(skill => onStaff(skill) && statusOf(skill) === 'working').map(skill => hourly(skill));
  const workforce = staff.reduce((n, h) => n + h.wages, 0), used = staff.reduce((n, h) => n + fetches(h.usedValue), 0), made = staff.reduce((n, h) => n + fetches(h.madeValue), 0);
  const parties = missions().reduce((n, m) => n + m.cost.gold / Math.max(1, (m.readyAt - m.startedAt) / HOUR), 0);
  const gross = total('gross'), wages = total('payroll'), materials = total('materials'), cash = gross - wages - workforce;
  return { shops, gross, wages, staffWages: total('wages'), commission: total('commission'), materials, workforce, workforceUses: used, workforceMakes: made, parties,
    cash, adjusted: cash - materials - used + made, perMinIn: gross / 60, perMinOut: (wages + workforce) / 60, gold: state.gold, spent: state.dominion.books, stored: hasWarehouse() };
}
export { guild, wageOf };
