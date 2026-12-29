// ============================================================
// THE TOWN'S BOOKS, on one page
// ============================================================
import { books } from '../systems/finance.js';
import { fmt } from '../core/format.js';
import { getItem } from '../data/items.js';
import { art, itemIcon } from './realm-art.js';
import { needLabel, statusText } from './civic.js';
import { button, goods, header, tile, wait } from './dominion-parts.js';

const gold = n => `${n < 0 ? '−' : ''}🪙 ${fmt(Math.abs(Math.round(n)))}`;
const tone = n => n < 0 ? 'bad' : 'good';
const row = (label, n, sign = '') => `<tr><th scope="row">${label}</th><td>${sign}${gold(n)}</td></tr>`;

function shopCard(s) {
  const { r } = s, net = s.gross - s.payroll, stocked = Object.keys(r.needs).length;
  return `<article class="card dom-shop ${s.working ? '' : 'stopped'}"><div class="card-title"><span class="card-icon">${r.def.icon}</span> ${r.def.name} <span class="pill">Lv.${r.plot.level}</span></div>
    <div class="dom-status ${s.working ? 'working' : 'materials'}">${statusText(s.index)}</div>
    <dl class="dom-lines"><div><dt>Shift</dt><dd>${(r.cycleMs / 1000).toFixed(0)}s · ${r.mods.count} staff</dd></div>
      <div><dt>Takings an hour</dt><dd>${gold(s.gross)}</dd></div>
      <div><dt>Wages an hour</dt><dd>${gold(s.payroll)} <small>(${fmt(Math.round(r.wagePerCycle))} a shift${s.commission >= 1 ? `, ${fmt(Math.round(r.commissionPerCycle))} of it commission` : ''})</small></dd></div>
      <div><dt>Net an hour</dt><dd class="${tone(net)}">${gold(net)}</dd></div>
      ${s.materials >= 1 ? `<div><dt>After materials</dt><dd class="${tone(net - s.materials)}">${gold(net - s.materials)}</dd></div>` : ''}
      ${stocked ? `<div><dt>Needs a shift</dt><dd>${Object.entries(r.needs).map(([need, n]) => `${fmt(n)} ${needLabel(need)}`).join(', ')}</dd></div>
      <div><dt>Stock lasts</dt><dd class="${s.depletesMs < 3_600_000 ? 'bad' : ''}">${s.depletesMs < 1 ? 'Out of stock' : `about ${wait(s.depletesMs)}`}${s.helped ? ' <small>with the Warehouse</small>' : ''}</dd></div>` : ''}
      ${Object.keys(s.output).length ? `<div><dt>Makes an hour</dt><dd>${goods(s.output) || 'Nothing just now'}</dd></div>` : ''}</dl>
    ${button('dom-plot', 'Manage', { plot: s.index })}</article>`;
}

export function financePanel() {
  const b = books(), stopped = b.shops.filter(s => !s.working);
  return `${header('The Town\'s Books', 'What Hearthwick earns and spends, at the pace it is working now.', art('resources', 'gold-coins'))}
    ${b.shops.length ? '' : '<div class="card"><div class="card-title">No businesses yet</div><div class="card-sub">Build one on a parcel in town and its accounts appear here.</div></div>'}
    <dl class="dom-tiles">${tile('Your gold', gold(b.gold))}${tile('In, a minute', gold(b.perMinIn), 'good')}${tile('Out, a minute', gold(b.perMinOut), 'bad')}${tile('Net gold an hour', gold(b.cash), tone(b.cash))}</dl>
    ${stopped.length ? `<div class="stat-points-banner" style="border-color:var(--danger)">${stopped.length} of ${b.shops.length} businesses not working: ${stopped.map(s => `${s.r.def.name} (${statusText(s.index).toLowerCase()})`).join(', ')}.</div>` : ''}
    <div class="dom-ledgers"><section class="card" aria-label="Cash"><div class="card-title">Gold in and out, an hour</div><table class="dom-table"><tbody>
      ${row('Gross takings', b.gross)}${row('Staff wages', b.staffWages, '− ')}${row('Staff commission', b.commission, '− ')}${row('Specialist wages', b.workforce, '− ')}
      <tr class="sum"><th scope="row">Cash profit</th><td class="${tone(b.cash)}">${gold(b.cash)}</td></tr></tbody></table>
      <p class="card-sub">Gold that reaches your purse, less gold that leaves it.</p></section>
    <section class="card" aria-label="After materials"><div class="card-title">Counting the goods, an hour</div><table class="dom-table"><tbody>
      ${row('Cash profit', b.cash)}${row('Stock used by businesses', b.materials, '− ')}${row('Materials used by specialists', b.workforceUses, '− ')}${row('Goods made by specialists', b.workforceMakes, '+ ')}
      <tr class="sum"><th scope="row">Adjusted profit</th><td class="${tone(b.adjusted)}">${gold(b.adjusted)}</td></tr></tbody></table>
      <p class="card-sub">An estimate. Goods are counted at what the stall would pay for them today, though nobody hands you that gold until you sell.</p></section>
    <section class="card" aria-label="Spending this cycle"><div class="card-title">Paid out this cycle</div><table class="dom-table"><tbody>
      ${row('Specialists: fees and wages', b.spent.wages)}${row('The Guild: people and missions', b.spent.parties)}${row('Workshop batches', b.spent.works)}${row('Earned from commercial orders', b.spent.orders, '+ ')}</tbody></table>
      <p class="card-sub">Parties are paid for in full as they leave, so they are not in the hourly figures. The ones out now cost ${gold(b.parties)} for each hour they are away.</p></section></div>
    <div class="section-title">Each business</div><div class="dom-shops">${b.shops.map(shopCard).join('')}</div>`;
}
export { getItem, itemIcon };
