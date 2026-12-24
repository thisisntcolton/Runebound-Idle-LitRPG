import Phaser from 'phaser';
import { SAVE_KEY, customers, market, skills, stages, upgrades, type Upgrade } from './catalog.ts';
import { advance, beerCapacity, eligibility, emergency, fresh, gold, inventoryValue, level,
  mugCapacity, net, openNow, period, pourTime, price, transact, type Save } from './business.ts';
import { characterId, itemIcon, modules, portrait, sprite, type ItemId, type ModuleId } from './art/registry.ts';
import { behindCounter, near, supplier } from './layout.ts';
import { BusinessStore } from './save.ts';
import { Traffic } from './traffic.ts';
import { anchor } from './establishment.ts';
import { stockSlots } from './stock.ts';
import { VillageScene } from './world.ts';

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const store = new BusinessStore({
  getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: key => localStorage.removeItem(key)
});
let save = store.load() ?? fresh();
const traffic = new Traffic(save.lastOrder);
const intro = el<HTMLDialogElement>('intro');
const panel = el<HTMLDialogElement>('panel');
const held = new Set<string>();
const touch = new Map<number, string>();
const keyboard: Record<string, string> = { KeyW:'north', ArrowUp:'north', KeyS:'south', ArrowDown:'south',
  KeyA:'west', ArrowLeft:'west', KeyD:'east', ArrowRight:'east' };
const ceremony = [
  'Step behind the counter of your beer stand.', 'Pour your first beer at the counter.', 'Serve the first traveler at the counter.',
  'Collect the payment from the till.', 'Visit the supplier cart for replacement beer.', 'Buy your first upgrade at the stand.',
  'Grow the business: reach 85 gold and 20 reputation for the Tiki Bar.'
];
const labels = ['Beer Stand', 'Tiki Bar'] as const;
type Page = 'stock' | 'supply' | 'build' | 'books' | 'settings' | 'reset' | 'summary';
type Action = 'pour' | 'serve' | 'collect' | 'supplier' | 'wait';
let page: Page = 'books';
let ready = false, loadError = false, resetting = false, pendingPour = 0, pourLength = 0, loadedTime = 0, uiTime = 0;
let eventText = '';
let daySummary = false;
let displayKey = '';

const storageMessage = () => store.status === 'corrupt' ? 'Save damaged. Reset in Settings to start again; the original was not overwritten.' :
  store.status === 'conflict' ? 'Your save changed in another tab. Reload to continue.' :
  store.status === 'unavailable' ? 'Saving unavailable. Progress is only in this tab.' : '';
const paused = () => resetting || !ready || intro.open || panel.open || document.hidden || store.status === 'corrupt' || store.status === 'conflict';
const atCounter = () => behindCounter(save.position);
const atSupplier = () => near(save.position, supplier, 42);

function message(text: string) {
  eventText = text;
  el('message').textContent = storageMessage() || text;
}
function persisted(next: Save) {
  if (!store.write(next)) { message(storageMessage()); return false; }
  save = next;
  return true;
}
function apply(command: Parameters<typeof transact>[1]) {
  const next = transact(save, command);
  return next !== save && persisted(next);
}

function prompt(): { action: Action; text: string; available: boolean } {
  if (atCounter()) {
    if (pendingPour > 0) return { action:'wait', text:'Pouring beer...', available:false };
    if (save.till) return { action:'collect', text:'Collect ' + save.till + ' gold', available:true };
    const order = traffic.order();
    if (order && save.mugs.length >= order.quantity) return { action:'serve', text:'Serve ' + order.quantity + (order.quantity === 1 ? ' beer' : ' beers'), available:true };
    if (save.beer && save.mugs.length < mugCapacity(save)) return { action:'pour', text:'Pour beer', available:true };
    return { action:'wait', text:save.mugs.length ? 'Waiting for an order' : 'Restock at the supplier', available:false };
  }
  if (atSupplier()) return { action:'supplier', text:'Trade with supplier', available:true };
  return { action:'wait', text:near(save.position, anchor, 90) ? 'Step behind the counter' : 'Approach the stand or cart', available:false };
}

function render() {
  const stage = labels[Number(save.stage === 'tiki')]!;
  const order = traffic.order(), head = traffic.head, command = prompt();
  const patience = order ? Math.ceil(order.satisfaction * 100) : 0;
  const key = JSON.stringify([stage, save.day, period(save), save.gold, save.beer, save.mugs.length, mugCapacity(save),
    save.till, save.reputation, save.tutorial, traffic.waiting, head?.kind, order?.id, patience,
    command.text, command.available, openNow(save), paused(), storageMessage()]);
  if (key === displayKey) return;
  displayKey = key;
  el('gold').textContent = String(save.gold);
  el('beer').textContent = String(save.beer);
  el('reputation').textContent = String(save.reputation);
  el('mugs').textContent = save.mugs.length + ' / ' + mugCapacity(save);
  el('till').textContent = String(save.till);
  el('location').textContent = stage;
  el('day').textContent = 'Day ' + save.day + ' / ' + period(save);
  el('hours').textContent = openNow(save) ? 'Open' : 'Closed';
  el('order').textContent = order && head ? customers[head.kind]!.name + ': ' + order.quantity + (order.quantity === 1 ? ' beer' : ' beers')
    : openNow(save) ? 'Waiting for travelers' : period(save) === 'Night' ? 'Closed for the night' : 'Closed by owner';
  el('queue').textContent = traffic.waiting ? traffic.waiting + ' in line' : price(save) + ' gold per beer';
  el('guest-portrait').innerHTML = head && order ? sprite(portrait(characterId(customers[head.kind]!.art))) : itemIcon('items.served_drinks.pale_ale');
  el<HTMLProgressElement>('patience').hidden = !order;
  el<HTMLProgressElement>('patience').value = patience;
  el('guide').textContent = save.stage === 'tiki' && save.tutorial >= 6 ? 'Your Tiki Bar is open for business. Keep serving and growing.' : ceremony[save.tutorial]!;
  el<HTMLButtonElement>('interact').disabled = paused() || !command.available;
  el('interact').textContent = command.text;
  el('message').textContent = storageMessage() || eventText;
}

function interact() {
  if (paused()) return;
  const { action, available } = prompt();
  if (!available) return;
  switch (action) {
    case 'pour':
      pendingPour = pourLength = pourTime(save);
      break;
    case 'serve': {
      const order = traffic.order();
      if (order && apply({ type:'serve', order })) {
        traffic.complete(order.id);
        world.serve();
        message('Order served. Your payment is at the till.');
      }
      break;
    }
    case 'collect': {
      const amount = save.till;
      if (apply({ type:'collect' })) message('Collected ' + amount + ' gold.');
      break;
    }
    case 'supplier': show('supply'); break;
  }
  render();
}

function tick(seconds: number) {
  if (paused()) return;
  if (advance(save, seconds)) {
    daySummary = true;
    persisted(save);
  }
  traffic.update(seconds, save);
  if (save.tutorial === 0 && atCounter()) apply({ type:'approach' });
  if (pendingPour > 0) {
    pendingPour -= seconds;
    if (!atCounter()) { pendingPour = 0; message('Pour canceled. Return to the counter.'); }
    else if (pendingPour <= 0 && apply({ type:'pour' })) message('Beer poured.');
  }
  if (daySummary) { daySummary = false; show('summary'); }
  uiTime += seconds;
  loadedTime += seconds;
  if (uiTime >= .12) { uiTime = 0; render(); }
  if (loadedTime >= 3) { loadedTime = 0; persisted(save); }
}

const journalRows = (row: Save['today']) => `
  <dt>Gross revenue</dt><dd>${gold(row.revenue)}</dd>
  <dt>Cost of goods sold</dt><dd>${gold(row.goods)}</dd>
  <dt>Operating and upgrade expenses</dt><dd>${gold(row.expenses)}</dd>
  <dt>Net profit</dt><dd>${gold(net(row))}</dd>
  <dt>Customers served</dt><dd>${row.served}</dd>`;
function thumbnail(art: string) {
  const region = modules[art as ModuleId];
  return sprite(region, region.width > 64 || region.height > 56 ? 'half' : '');
}
function stockPage() {
  const slots = stockSlots(save).map(slot => `<li class="slot"><span class="slot-art">${itemIcon(slot.item)}</span>
    <span>${slot.name}</span><strong>${slot.count}${slot.capacity === undefined ? '' : ' / ' + slot.capacity}</strong></li>`).join('');
  const built = save.upgrades.map(id => `<li class="slot built"><span class="slot-art">${thumbnail(upgrades[id].art)}</span>
    <span>${upgrades[id].name}</span><small>${upgrades[id].benefit}</small></li>`).join('');
  return `<h3>On hand</h3><ul class="slots">${slots}</ul><h3>Fixtures</h3>` +
    (built ? `<ul class="slots">${built}</ul>` : '<p>Nothing added to the stand yet. See Upgrades.</p>');
}
function shopRows() {
  const stage = stages[1], stageReason = eligibility(save, 'tiki');
  const row = (name: string, text: string, art: string, action: string, label: string, disabled: boolean) =>
    `<article class="shop-row"><span class="thumb">${thumbnail(art)}</span><div><strong>${name}</strong><small>${text}</small></div><button type="button" data-command="${action}" ${disabled ? 'disabled' : ''}>${label}</button></article>`;
  return (!atCounter() ? '<p>Return to the beer stand to purchase upgrades.</p>' : '') +
    row(stage.name, '+20 storage, +2 mugs, larger queue, 3 gold per serving. ' + (stageReason ?? 'Ready to build.'),
      stage.art, 'tiki', stage.price + ' gold', Boolean(stageReason || !atCounter())) +
    Object.entries(upgrades).map(([id, item]) => {
      const reason = eligibility(save, id as Upgrade);
      return row(item.name, item.benefit + '. ' + (reason ?? 'Ready to build.'), item.art,
        'upgrade:' + id, item.price + ' gold', Boolean(reason || !atCounter()));
    }).join('') + '<p><small>Later stages: ' + stages.slice(2).map(item => item.name).join(', ') + ' (not open yet).</small></p>';
}

function paintPanel() {
  const titles: Record<Page, string> = {
    stock:'Stock', supply:'Supplier', build:'Business upgrades', books:'Business ledger', settings:'Settings',
    reset:'Start a new game?', summary:'End of day'
  };
  el('panel-title').textContent = titles[page];
  el('panel-message').textContent = storageMessage();
  const options: Record<Page, () => string> = {
    stock: stockPage,
    supply: () => {
      const aid = emergency(save), disabled = !atSupplier() || (!aid && (save.gold < market.barrelPrice ||
        save.beer + market.barrelSize > beerCapacity(save)));
      return `<p>${save.beer} / ${beerCapacity(save)} servings in storage. ${save.gold} gold on hand.</p>
        <div class="offer">${itemIcon('items.containers_supply.sealed_ale_cask')}<p>${aid ? 'The merchant offers three complimentary servings to help you reopen.' :
          'A barrel contains 20 servings and costs 15 gold. Stock value is charged to cost of goods when beer sells.'}</p></div>
        ${!atSupplier() ? '<p>Walk south to the supplier cart to trade.</p>' : ''}
        <button class="primary" type="button" data-command="buy" ${disabled ? 'disabled' : ''}>${aid ? 'Take recovery stock' : 'Buy barrel · 15 gold'}</button>`;
    },
    build: shopRows,
    books: () => `<h3>Today · Day ${save.day}</h3><dl class="book-list">${journalRows(save.today)}</dl>
      <h3>Lifetime</h3><dl class="book-list">${journalRows(save.lifetime)}
        <dt>Inventory carrying value</dt><dd>${gold(inventoryValue(save))}</dd><dt>Uncollected payments</dt><dd>${save.till} gold</dd></dl>
      <details><summary>Skills and experience</summary><dl class="book-list">${skills.map(skill =>
        '<dt>' + skill + '</dt><dd>Lv ' + level(save.xp[skill]) + ' · ' + save.xp[skill] + ' XP</dd>').join('')}</dl>
        <p><small>Hospitality adds patience, Commerce improves tips, Brewing speeds pouring, and Management can expand the queue.</small></p></details>
      <details><summary>End-of-day history</summary>${save.history.length ? `<table class="history"><thead><tr><th>Day</th><th>Revenue</th><th>Profit</th><th>Served</th></tr></thead>
        <tbody>${save.history.slice().reverse().map(d => '<tr><td>' + d.day + '</td><td>' + gold(d.revenue) + '</td><td>' + gold(net(d)) + '</td><td>' + d.served + '</td></tr>').join('')}</tbody></table>` : '<p>No completed days yet.</p>'}</details>`,
    settings: () => `<p>The business clock pauses in menus and inactive tabs. There are no offline sales.</p>
      <button type="button" data-command="toggle">${save.open ? 'Close for trading' : 'Open for trading'}</button>
      <button type="button" data-command="motion" aria-pressed="${save.reducedMotion}">Reduced effects: ${save.reducedMotion ? 'On' : 'Off'}</button>
      <button type="button" data-command="reset">Start a new game</button>`,
    reset: () => '<p>This deletes only your From Ale to Empire save, including gold, upgrades, and financial history.</p>' +
      '<div class="actions"><button type="button" data-command="keep">Keep my save</button><button type="button" data-command="confirm-reset">Delete Game 6 save</button></div>',
    summary: () => {
      const day = save.history[save.history.length - 1];
      return day ? `<p>Day ${day.day} closed. It is now morning of Day ${save.day}.</p><dl class="book-list">${journalRows(day)}</dl>` : '<p>No completed days yet.</p>';
    }
  };
  el('panel-content').innerHTML = options[page]();
}

function show(next: Page) {
  page = next;
  pendingPour = 0;
  held.clear();
  touch.clear();
  paintPanel();
  if (!panel.open) panel.showModal();
  render();
}

el('panel-content').addEventListener('click', event => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-command]');
  const action = button?.dataset.command;
  if (!action || !panel.open || button.disabled) return;
  if (action === 'reset' || action === 'keep') { show(action === 'reset' ? 'reset' : 'settings'); return; }
  if (action === 'confirm-reset') {
    if (store.reset()) { resetting = true; location.reload(); }
    else el('panel-message').textContent = storageMessage() || 'Reset failed. Your existing save was kept.';
    return;
  }
  let notice = '';
  if (action === 'buy' && atSupplier() && apply({ type:'buy' })) notice = 'Stock delivered to the stand.';
  if (action === 'tiki' && atCounter() && apply({ type:'tiki' })) {
    notice = 'You opened the Tiki Bar!';
    world.reposition();
  }
  if (action.startsWith('upgrade:') && atCounter()) {
    const id = action.slice(8) as Upgrade;
    if (Object.prototype.hasOwnProperty.call(upgrades, id) && apply({ type:'upgrade', id })) {
      notice = upgrades[id].name + ' built.';
      world.reposition();
    }
  }
  if (action === 'toggle' || action === 'motion') apply({ type:action });
  paintPanel();
  if (notice) { message(notice); el('panel-message').textContent = notice; }
  render();
});

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-panel]'))
  button.addEventListener('click', () => { if (ready && !intro.open) show(button.dataset.panel as Page); });
el('close').onclick = () => panel.close();
panel.addEventListener('close', render);

function start() { if (apply({ type:'intro' })) intro.close(); render(); }
el('start').onclick = start;
el('skip').onclick = start;
intro.addEventListener('cancel', event => { event.preventDefault(); start(); });
el('interact').onclick = interact;

window.addEventListener('keydown', event => {
  if (paused()) return;
  const direction = keyboard[event.code];
  if (direction) { held.add(direction); event.preventDefault(); }
  if (event.code === 'KeyE' && !event.repeat) { event.preventDefault(); interact(); }
});
window.addEventListener('keyup', event => { const key = keyboard[event.code]; if (key) held.delete(key); });
window.addEventListener('blur', () => { held.clear(); touch.clear(); });
document.addEventListener('visibilitychange', () => { held.clear(); touch.clear(); });
window.addEventListener('pagehide', () => { if (save.intro && !resetting) persisted(save); });
window.addEventListener('storage', event => {
  if (event.key === SAVE_KEY) { store.status = 'conflict'; pendingPour = 0; render(); }
});

for (const button of document.querySelectorAll<HTMLButtonElement>('[data-move]')) {
  button.addEventListener('pointerdown', event => {
    if (paused()) return;
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    touch.set(event.pointerId, button.dataset.move ?? '');
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    button.addEventListener(name, event => { touch.delete(event.pointerId); });
}

for (const slot of document.querySelectorAll<HTMLElement>('[data-item]')) slot.innerHTML = itemIcon(slot.dataset.item as ItemId);

const world = new VillageScene({
  pour: () => pendingPour > 0 ? { elapsed:pourLength - pendingPour, duration:pourLength } : undefined,
  save: () => save, traffic: () => traffic, isPaused: paused, tick,
  direction: () => {
    const keys = new Set([...held, ...touch.values()]);
    return { x:Number(keys.has('east')) - Number(keys.has('west')), y:Number(keys.has('south')) - Number(keys.has('north')) };
  },
  assetError: () => { loadError = true; el('loading').textContent = 'Artwork could not load. Reload to try again.'; },
  ready: () => {
    ready = !loadError;
    el('loading').hidden = ready;
    if (ready && !save.intro && store.status !== 'corrupt') intro.showModal();
    render();
  }
});
const parent = el('world');
// The canvas is sized in device pixels so that every art pixel covers a whole number of them.
const density = () => Math.min(3, Math.max(1, window.devicePixelRatio || 1));
const game = new Phaser.Game({
  type: Phaser.CANVAS, parent, pixelArt: true, backgroundColor:'#6d7a43',
  scale: { mode:Phaser.Scale.NONE, width:Math.round(parent.clientWidth * density()),
    height:Math.round(parent.clientHeight * density()), zoom:1 / density() }, scene:[world]
});
const fit = () => {
  if (!parent.clientWidth || !parent.clientHeight) return;
  game.scale.setZoom(1 / density());
  game.scale.resize(Math.round(parent.clientWidth * density()), Math.round(parent.clientHeight * density()));
};
new ResizeObserver(fit).observe(parent);
window.addEventListener('resize', fit);
// Read-only snapshot for rendered tests and bug reports: open the page with ?ale-debug.
if (new URLSearchParams(location.search).has('ale-debug')) Object.assign(window, { aleDebug: () => world.inspect() });
