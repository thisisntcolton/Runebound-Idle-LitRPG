import Phaser from 'phaser';
import { SAVE_KEY, boughtIds, craft, customers, ingredientIds, ingredients, recipeIds, recipes, jobs, market, productIds, products, skills, stages, upgrades, type IngredientId, type ProductId, type RecipeId, type Upgrade } from './catalog.ts';
import { batchCost, brewing, collectable, finished, offered, onMenu, owns, pantryRoom, provisioning, shopping, skillLevel, supplying, terms, capacity, describe, eligibility, emergency, employee, fresh, gold, hiring, inventoryValue, mugCapacity, onHand, onShift,
  nextStage, openNow, operatingProfit, perProduct, period, price, restock, units, type Journal, type Ledger } from './business.ts';
import { characterId, itemIcon, modules, portrait, sprite, type ItemId, type ModuleId } from './art/registry.ts';
import { behindCounter, near, supplier } from './layout.ts';
import { BusinessStore } from './save.ts';
import { Shop, type ShopEvent, type Whereabouts } from './shop.ts';
import { anchor, station } from './establishment.ts';
import { stockSlots } from './stock.ts';
import { hasDrink } from './animation.ts';
import { VillageScene } from './world.ts';

const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const store = new BusinessStore({
  getItem: key => localStorage.getItem(key), setItem: (key, value) => localStorage.setItem(key, value),
  removeItem: key => localStorage.removeItem(key)
});
const shop = new Shop(store.load() ?? fresh(), next => { const kept = store.write(next); if (!kept) message(storageMessage()); return kept; }, announce);
const intro = el<HTMLDialogElement>('intro');
const panel = el('panel');
const confirmReset = el<HTMLDialogElement>('confirm');
const held = new Set<string>();
const touch = new Map<number, string>();
const keyboard: Record<string, string> = { KeyW:'north', ArrowUp:'north', KeyS:'south', ArrowDown:'south',
  KeyA:'west', ArrowLeft:'west', KeyD:'east', ArrowRight:'east' };
const ceremony = [
  'Step behind the counter of your beer stand.', 'Someone is stopping. Press once to take the order: pouring and serving follow by themselves.',
  'Press once to take the order at the counter.', 'Collect the payment from the till.',
  'Restock at the supplier cart south of the road. Bread rolls and pretzels sell there too.', 'Buy your first upgrade at the stand.',
];
const stageName = () => stages.find(item => item.id === shop.save.stage)!.name;
type Page = 'stock' | 'brew' | 'supply' | 'build' | 'staff' | 'books' | 'settings' | 'summary';
let page: Page = 'books', painted: Page | undefined;
let ready = false, loadError = false, resetting = false, loadedTime = 0, uiTime = 0;
let eventText = '';
let displayKey = '';

const storageMessage = () => store.status === 'newer' ? 'This save comes from a newer version of the game. Nothing was changed. Reload to update, or start again in Settings.' :
  store.status === 'corrupt' ? 'Save damaged. Reset in Settings to start again; the original was not overwritten.' :
  store.status === 'conflict' ? 'Your save changed in another tab. Reload to continue.' :
  store.status === 'unavailable' ? 'Saving unavailable. Progress is only in this tab.' : '';
const paused = () => resetting || !ready || intro.open || confirmReset.open || !panel.hidden || document.hidden || !['ready', 'unavailable'].includes(store.status);
const atCounter = () => behindCounter(shop.save.position);
const atSupplier = () => near(shop.save.position, supplier, 42);
const atStation = () => owns(shop.save, 'brewery') && near(shop.save.position, station, 46);
const where = (): Whereabouts => ({ atStation:atStation(), point:shop.save.position, atCounter:atCounter(), atSupplier:atSupplier(), nearStand:near(shop.save.position, anchor, 90) });

function message(text: string) {
  eventText = text;
  el('message').textContent = storageMessage() || text;
}
function announce(event: ShopEvent) {
  const them = 'who' in event ? 'The ' + event.who : '';
  if (event.type === 'served') {
    world.serve(event.by === 'merchant', hasDrink(event.lines));
    message((event.by === 'merchant' ? 'Served. ' : 'The bartender served an order. ') + event.payment + ' gold is at the till.');
  } else if (event.type === 'missed') message(them + (event.reason === 'soldout' ? ' found nothing to buy and left.' :
    event.reason === 'full' ? ' saw the line was full and walked on.' : ' got tired of waiting and left.'));
  else if (event.type === 'short') message(them + ' asked for ' + products[event.product].many + ', but there were not enough.');
  else if (event.type === 'brewed') message('Your ' + products[event.product].one + ' is ready: ' + event.units + ' to collect at the brewing station.');
  else if (event.type === 'canceled') message('You stepped away. Anything already poured stays on the counter.');
  else if (event.type === 'shift') message('The bartender started today\'s shift. Wage paid: ' + jobs.bartender.wage + ' gold.');
  else if (event.type === 'unpaid') message('Not enough gold in your purse for the bartender\'s ' + jobs.bartender.wage + ' gold wage, so nobody came in today.');
  else show('summary');
}

/** What to do next, from the tutorial at first and from the state of the business afterwards. */
function guide() {
  const s = shop.save, room = jobs.bartender;
  if (s.tutorial < ceremony.length) return ceremony[s.tutorial]!;
  if (collectable(s)) return 'A batch of ' + products[recipes[finished(s)!.recipe].product].one + ' is ready at the brewing station, west of the bar.';
  const out = boughtIds.filter(id => onMenu(s, id) && !onHand(s, id));
  if (out.length) return 'Out of stock: ' + out.map(id => products[id].name.toLowerCase()).join(', ') + '. Restock at the cart, or take it off the menu.';
  if (!employee(s, 'bartender')) return s.lifetime.served < room.served ? 'Serve ' + room.served + ' customers and you can hire a bartender (' + s.lifetime.served + ' so far).' : 'You can hire a bartender for ' + room.hire + ' gold. See Staff.';
  const next = nextStage(s), station = upgrades.brewery;
  if (!next && !owns(s, 'brewery')) return 'Build a brewing station and make your own ale: ' + station.price + ' gold and ' + station.reputation + ' reputation. See Upgrades.';
  if (owns(s, 'brewery') && !s.batches.length) return recipeIds.some(id => !brewing(s, id)) ? 'The brewing barrel is empty and you have ingredients. Start a batch at the station.'
    : 'The brewing barrel is empty. Buy ingredients at the cart, then start a batch at the station.';
  return next ? 'Grow the business: reach ' + next.price + ' gold and ' + next.reputation + ' reputation for the ' + next.name + '.'
    : 'Your ' + stageName() + ' is open for business. Watch the ledger and keep the shelves filled.';
}

function render() {
  const { save, traffic, service } = shop, stage = stageName(), command = shop.prompt(where());
  const mine = service.work.get('merchant')?.order, orders = traffic.orders();
  const order = orders.find(item => item.id === mine) ?? orders[0], front = traffic.order();
  const patience = front ? Math.ceil(front.satisfaction * 100) : 0;
  const key = JSON.stringify([stage, save.day, period(save), save.gold, save.stock, save.pantry, save.batches.map(item => item.left > 0), save.upgrades.length, save.xp.Brewing, save.menu, save.mugs.length, mugCapacity(save),
    save.till, save.reputation, save.tutorial, save.lifetime.served, save.staff, traffic.waiting, order?.id, patience,
    command.text, command.available, openNow(save), save.open, paused(), storageMessage()]);
  if (key === displayKey) return;
  displayKey = key;
  el('gold').textContent = String(save.gold);
  for (const id of productIds) {
    el(id).textContent = String(onHand(save, id));
    el(id).parentElement!.classList.toggle('out', !onHand(save, id));
  }
  el('amber').parentElement!.hidden = !offered(save, 'amber') && !onHand(save, 'amber');
  brewButton.hidden = !owns(save, 'brewery');
  el('reputation').textContent = String(save.reputation);
  el('mugs').textContent = save.mugs.length + ' / ' + mugCapacity(save);
  el('till').textContent = String(save.till);
  el('location').textContent = stage;
  el('day').textContent = 'Day ' + save.day + ' / ' + period(save);
  el('hours').textContent = openNow(save) ? 'Open' : 'Closed';
  el('hours').setAttribute('aria-pressed', String(save.open));
  el('hours').title = save.open ? 'Close to new customers. Anyone in line is still served.' : 'Open to customers';
  const text = order ? describe(order.lines) : '';
  el('order').textContent = order ? customers[order.kind]!.name + ': ' + text
    : openNow(save) ? 'Waiting for customers' : period(save) === 'Night' ? 'Closed for the night' : 'You closed the stand';
  el('queue').textContent = traffic.waiting ? traffic.waiting + ' in line' :
    productIds.filter(id => onMenu(save, id)).map(id => products[id].name + ' ' + price(save, id)).join(' · ') || 'Nothing on the menu';
  el('guest-portrait').innerHTML = order ? sprite(portrait(characterId(customers[order.kind]!.art))) : itemIcon('items.served_drinks.pale_ale');
  el<HTMLProgressElement>('patience').hidden = !front;
  el<HTMLProgressElement>('patience').value = patience;
  el('guide').textContent = guide();
  el<HTMLButtonElement>('interact').disabled = paused() || !command.available;
  el('interact').textContent = command.text;
  el('message').textContent = storageMessage() || eventText;
}

function interact() {
  if (paused()) return;
  const { action, available } = shop.prompt(where()), { till } = shop.save;
  if (!available) return;
  if (action === 'supplier') show('supply');
  else if (action === 'brew') show('brew');
  else if (action === 'tap') { if (shop.press('tap')) { message('Collected ' + collected() + '.'); show('brew'); } }
  else if (shop.press(action) && action === 'collect') message('Collected ' + till + ' gold.');
  render();
}

/** Reads the latest collection back from the books, so the message can only say what happened. */
let brewedBefore = shop.save.lifetime.brewed;
function collected() {
  const count = shop.save.lifetime.brewed - brewedBefore;
  brewedBefore = shop.save.lifetime.brewed;
  return count + ' fresh ' + (count === 1 ? 'ale' : 'ales') + (shop.save.batches.length ? '. Storage is full, so the rest waits in the barrel' : '');
}

function tick(seconds: number) {
  if (paused()) return;
  shop.tick(seconds, where());
  if (shop.save.tutorial === 0 && atCounter()) shop.apply({ type:'approach' });
  uiTime += seconds;
  loadedTime += seconds;
  if (uiTime >= .12) { uiTime = 0; render(); }
  if (loadedTime >= 3) { loadedTime = 0; store.write(shop.save); }
}

const row = (label: string, value: string | number, className = '') => `<dt class="${className}">${label}</dt><dd class="${className}">${value}</dd>`;
const spent = (cents: number) => cents ? '-' + gold(cents) : gold(0);
/** Profit from trading, and separately what was invested in the business. */
const report = (l: Ledger) => `<dl class="book-list">${row('Gross revenue', gold(l.revenue)) + row('Cost of goods sold', spent(l.goods)) +
  row('Employee wages', spent(l.wages)) + row('Operating profit', gold(operatingProfit(l)), 'total') +
  row('Invested in upgrades and hiring', gold(l.capital)) + row('Spent on new stock', gold(l.purchases))}</dl>
  <dl class="book-list">${row('Customers served', l.served) + row('Left without buying', l.missed) + row('Items asked for but sold out', l.short) + (l.brewed ? row('Drinks brewed', l.brewed) : '')}</dl>`;
const position = (c: NonNullable<Journal['closing']>) => `<dl class="book-list">${row('Gold in purse', c.gold) + row('Gold at the till', c.till) +
  row('Stock value at cost', gold(c.inventory)) + productIds.filter(id => offered(shop.save, id) || c.units[id]).map(id => row(products[id].name, c.units[id])).join('')}</dl>`;
const nowPosition = () => ({ gold:shop.save.gold, till:shop.save.till, inventory:inventoryValue(shop.save), units:perProduct(id => onHand(shop.save, id)) });
function thumbnail(art: string) {
  const region = modules[art as ModuleId];
  return sprite(region, region.width > 64 || region.height > 56 ? 'half' : '');
}
function stockPage() {
  const { save } = shop;
  const menu = productIds.filter(id => offered(save, id)).map(id => `<li class="slot"><span class="slot-art">${itemIcon(products[id].icon)}</span><span>${products[id].name} · ${price(save, id)} gold</span>
    <button type="button" data-command="menu:${id}" aria-pressed="${save.menu[id]}">${save.menu[id] ? 'On the menu' : 'Not sold'}</button></li>`).join('');
  const slots = stockSlots(save).map(slot => `<li class="slot"><span class="slot-art">${itemIcon(slot.item)}</span>
    <span>${slot.name}</span><strong>${slot.count}${slot.capacity === undefined ? '' : ' / ' + slot.capacity}</strong></li>`).join('');
  const built = save.upgrades.map(id => `<li class="slot built"><span class="slot-art">${thumbnail(upgrades[id].art)}</span>
    <span>${upgrades[id].name}</span><small>${upgrades[id].benefit}</small></li>`).join('');
  return `<h3>Menu</h3><ul class="slots menu">${menu}</ul><h3>On hand</h3><ul class="slots">${slots}</ul><h3>Fixtures</h3>` +
    (built ? `<ul class="slots">${built}</ul>` : '<p>Nothing added to the stand yet. See Upgrades.</p>');
}
function shopRow(name: string, text: string, art: string, action: string, label: string, disabled: boolean) {
  return `<article class="shop-row"><span class="thumb">${art}</span><div><strong>${name}</strong><small>${text}</small></div><button type="button" data-command="${action}" ${disabled ? 'disabled' : ''}>${label}</button></article>`;
}
function shopRows() {
  const { save } = shop;
  const next = nextStage(save), stageReason = eligibility(save, 'expand'), later = stages.slice(stages.findIndex(item => item.id === (next?.id ?? save.stage)) + 1);
  return (!atCounter() ? '<p>Return to the beer stand to purchase upgrades.</p>' : '') +
    (next ? shopRow(next.name, next.benefit + '. ' + (stageReason ?? 'Ready to build.'),
      thumbnail(next.art), 'expand', next.price + ' gold', Boolean(stageReason || !atCounter())) : '') +
    Object.entries(upgrades).map(([id, item]) => {
      const reason = eligibility(save, id as Upgrade);
      return shopRow(item.name, item.benefit + '. ' + (reason ?? 'Ready to build.'), thumbnail(item.art),
        'upgrade:' + id, item.price + ' gold', Boolean(reason || !atCounter()));
    }).join('') + '<p><small>Later stages: ' + later.map(item => item.name).join(', ') + ' (not open yet).</small></p>';
}

function supplyPage() {
  const { save } = shop, there = atSupplier();
  return `<p>${save.gold} gold in your purse. ${there ? 'Stock only becomes a cost when it is sold.' : 'Walk south to the supplier cart to buy.'}</p>` +
    (emergency(save) ? shopRow('Recovery stock', 'You have nothing left to sell. The supplier offers three free ales so you can reopen.',
      itemIcon('items.containers_supply.sealed_ale_cask'), 'aid', 'Take it', !there) : '') +
    boughtIds.map(id => {
      const item = products[id], reason = restock(save, id), margin = price(save, id) - item.packPrice / item.packSize;
      return shopRow(item.pack + ' of ' + item.packSize + ' ' + item.many, `${save.stock[id].units} / ${capacity(save, id)} in storage. Sells for ${price(save, id)} gold, ${margin.toFixed(2)} profit each. ${reason ?? ''}`,
        itemIcon(item.packIcon), 'buy:' + id, item.packPrice + ' gold', !there || Boolean(reason));
    }).join('') + (owns(save, 'brewery') ? '<h3>For brewing</h3>' + recipeIds.filter(id => offered(save, recipes[id].product)).map(id => {
      const list = shopping(save, id), reason = provisioning(save, id);
      return shopRow('Everything for ' + terms(save, id).units + ' ' + products[recipes[id].product].many, list.packs.length ? list.packs.map(line => line.packs + ' × ' + ingredients[line.item].short).join(', ') + '. ' + (reason ?? 'Only what you are missing.') : 'You have everything for this batch.',
        itemIcon(products[recipes[id].product].icon), 'provision:' + id, list.packs.length ? list.price + ' gold' : 'Ready', !there || Boolean(reason));
    }).join('') + '<details><summary>Single ingredients</summary><div class="rows">' + ingredientIds.map(id => {
      const item = ingredients[id], reason = supplying(save, id);
      return shopRow(item.pack + ' of ' + item.packSize + ' ' + item.short, save.pantry[id].units + ' / ' + pantryRoom(save) + ' in storage. ' + (reason ?? ''), itemIcon(item.icon), 'supply:' + id, item.packPrice + ' gold', !there || Boolean(reason));
    }).join('') + '</div></details>' : '');
}
const clock = (seconds: number) => Math.floor(Math.ceil(seconds) / 60) + ':' + String(Math.ceil(seconds) % 60).padStart(2, '0');
function brewPage() {
  const { save } = shop, there = atStation(), skill = skillLevel(save, 'Brewing'), current = save.batches[0], count = collectable(save);
  const barrel = !current ? '<strong>The barrel is empty</strong><small>Choose a recipe below. Beer brews while the game is running, also at night, but not in menus or while you are away.</small>'
    : `<strong>${products[recipes[current.recipe].product].name} · ${current.units} drinks · ${(current.value / current.units / 100).toFixed(2)} gold each</strong>
      <progress max="100" value="${Math.round(100 * (1 - current.left / current.total))}" aria-label="Brewing progress"></progress>
      <small>${current.left > 0 ? 'Ready in ' + clock(current.left) : count < current.units ? 'Ready. Storage has room for ' + count + ' now; the rest can wait here.' : 'Ready to collect'}</small>
      ${current.left > 0 ? '' : `<button class="primary" type="button" data-command="tap" ${there && count ? '' : 'disabled'}>Collect ${count || ''}</button>`}`;
  const book = recipeIds.map(id => {
    const recipe = recipes[id], product = products[recipe.product], terms_ = terms(save, id), reason = brewing(save, id), cost = batchCost(save, id), each = cost / terms_.units / 100;
    const needs = ingredientIds.filter(item => terms_.uses[item]).map(item => `<li class="${save.pantry[item].units < terms_.uses[item] ? 'lacking' : ''}">${ingredients[item].short} ${save.pantry[item].units} / ${terms_.uses[item]}</li>`).join('');
    return `<article class="shop-row"><span class="thumb">${itemIcon(product.icon)}</span><div><strong>${terms_.units} ${product.many}</strong>
      <small>About ${each.toFixed(2)} gold each, sells for ${price(save, recipe.product)}. ${'brewed' in product ? 'Cannot be bought.' : 'Bought ready: ' + (product.packPrice / product.packSize).toFixed(2) + ' each.'} Takes ${clock(terms_.seconds)}.</small>
      <ul class="needs" aria-label="Ingredients: in storage / needed">${needs}</ul>${reason && !current ? '<small>' + reason + '.</small>' : ''}</div>
      <button type="button" data-command="brew:${id}" ${reason || !there ? 'disabled' : ''}>Brew</button></article>`;
  }).join('');
  const lessons = [...recipeIds.filter(id => recipes[id].level > 1).map(id => ({ level: recipes[id].level as number, text: 'Recipe: ' + products[recipes[id].product].name.toLowerCase() })), ...Object.values(craft)]
    .map(item => `<li class="${skill >= item.level ? 'known' : ''}">Level ${item.level} · ${item.text}${skill >= item.level ? ' ✓' : ''}</li>`).join('');
  return (there ? '' : '<p>Walk to the brewing station, west of the bar, to start or collect a batch.</p>') + `<section class="vessel" aria-label="Brewing barrel">${barrel}</section><h3>Recipes</h3>${book}
    <h3>Brewing · Level ${skill}</h3><ul class="lessons">${lessons}</ul><p><small>Pouring teaches Brewing up to level 6. After that, only finished batches do.</small></p>`;
}
function staffPage() {
  const { save } = shop, role = jobs.bartender, person = employee(save, 'bartender'), reason = hiring(save, 'bartender');
  const face = '<span class="thumb face"><canvas id="bartender-face" width="40" height="44" aria-hidden="true"></canvas></span>';
  const terms = `<ul class="terms"><li>Takes orders, pours, plates and serves on their own, a little slower than you.</li>
    <li>Payments go to the till. Collecting and restocking stay your job.</li>
    <li>Costs ${role.wage} gold per working day, paid from your purse when the shift starts. Never at night, in menus or while you are away.</li>
    <li>Shifts start only with ${role.minimumShift} seconds or more of trading left. If your purse is short, nobody comes and nothing is owed.</li></ul>`;
  if (!person) return `<article class="shop-row">${face}<div><strong>${role.name}</strong><small>${role.hire} gold to hire. ${reason ?? 'Ready to start.'}</small></div>
    <button class="primary" type="button" data-command="hire" ${reason ? 'disabled' : ''}>Hire · ${role.hire} gold</button></article>${terms}`;
  const status = !person.rota ? person.paidDay === save.day ? 'Sent home for today. Today\'s wage is already paid.' : 'Off the rota. No wage is charged.' :
    onShift(save, 'bartender') ? 'On shift. Today\'s wage is paid.' : person.paidDay === save.day ? 'Finished for today.' :
    save.gold < role.wage ? 'Waiting: your purse is short of the ' + role.wage + ' gold wage.' : openNow(save) && market.closing - save.time >= role.minimumShift ? 'Starting now.' : 'Next shift starts when you open tomorrow.';
  return `<article class="shop-row">${face}<div><strong>${role.name}</strong><small>${status}</small></div>
    <button type="button" data-command="rota" aria-pressed="${person.rota}">${person.rota ? 'Take off the rota' : 'Put on the rota'}</button></article>${terms}
    <dl class="book-list">${row('Wages today', gold(save.today.wages)) + row('Wages so far', gold(save.lifetime.wages))}</dl>`;
}
/** The bartender's portrait comes from the recoloured sheet the scene already made. */
function drawFace() {
  const canvas = document.getElementById('bartender-face') as HTMLCanvasElement | null;
  if (canvas && ready) world.portrait(canvas);
}

function paintPanel() {
  const { save } = shop;
  const titles: Record<Page, string> = {
    brew:'Brewing station', stock:'Stock', supply:'Supplier', build:'Business upgrades', staff:'Staff', books:'Business ledger', settings:'Settings', summary:'End of day'
  };
  el('panel-title').textContent = titles[page];
  el('panel-message').textContent = storageMessage();
  const options: Record<Page, () => string> = {
    brew: brewPage,
    stock: stockPage,
    supply: supplyPage,
    staff: staffPage,
    build: shopRows,
    books: () => `<h3>Today · Day ${save.day}</h3>${report(save.today)}
      <h3>Right now</h3>${position(nowPosition())}
      <details><summary>Since you opened</summary>${report(save.lifetime)}</details>
      <details><summary>Skills and experience</summary><dl class="book-list">${skills.map(skill =>
        '<dt>' + skill + '</dt><dd>Lv ' + skillLevel(save, skill) + ' · ' + save.xp[skill] + ' XP</dd>').join('')}</dl>
        <p><small>Hospitality adds patience, Commerce improves tips, Brewing speeds pouring and teaches recipes, and Management can expand the queue.</small></p></details>
      <details><summary>End-of-day history</summary>${save.history.length ? `<table class="history"><thead><tr><th>Day</th><th>Revenue</th><th>Wages</th><th>Profit</th><th>Served</th><th>Missed</th></tr></thead>
        <tbody>${save.history.slice().reverse().map(d => '<tr><td>' + d.day + '</td><td>' + gold(d.revenue) + '</td><td>' + gold(d.wages) + '</td><td>' + gold(operatingProfit(d)) + '</td><td>' + d.served + '</td><td>' + d.missed + '</td></tr>').join('')}</tbody></table>` : '<p>No completed days yet.</p>'}</details>`,
    settings: () => `<p>The business clock pauses in menus and inactive tabs. There are no offline sales and no offline wages.</p>
      <button type="button" data-command="toggle">${save.open ? 'Close for trading' : 'Open for trading'}</button>
      <button type="button" data-command="motion" aria-pressed="${save.reducedMotion}">Reduced effects: ${save.reducedMotion ? 'On' : 'Off'}</button>
      <button type="button" data-command="reset">Start a new game</button>`,
    summary: () => {
      const day = save.history[save.history.length - 1];
      const person = employee(save, 'bartender');
      return day ? `<p>Day ${day.day} is over. It is now the morning of Day ${save.day}.</p>${report(day)}${day.closing ? '<h3>At closing time</h3>' + position(day.closing) : ''}` +
        (person ? `<p>${person.rota ? 'The bartender comes in when you close this report, for ' + jobs.bartender.wage + ' gold.' : 'The bartender is off the rota today.'}
          <button type="button" data-command="rota">${person.rota ? 'Give them the day off' : 'Call them in'}</button></p>` : '') : '<p>No completed days yet.</p>';
    }
  };
  // Buying from an opened section redraws the page; the section stays open.
  const open = [...el('panel-content').querySelectorAll('details')].map(item => item.open), same = painted === page;
  el('panel-content').innerHTML = options[page]();
  painted = page;
  if (same) el('panel-content').querySelectorAll('details').forEach((item, i) => { item.open = Boolean(open[i]); });
  drawFace();
}

let opener: HTMLElement | undefined, openedAt = 0;
const brewButton = document.querySelector<HTMLButtonElement>('[data-panel=brew]')!;
const menuButtons = [...document.querySelectorAll<HTMLButtonElement>('[data-panel]')];
function markMenus() {
  for (const button of menuButtons) button.setAttribute('aria-expanded', String(!panel.hidden && button.dataset.panel === page));
}
/** Opens a menu, or switches to it when another one is already open. */
function show(next: Page, from?: HTMLElement) {
  page = next;
  painted = undefined;
  opener = from ?? el('interact');
  openedAt = performance.now();
  held.clear();
  touch.clear();
  panel.hidden = false;
  paintPanel();
  el('panel-content').scrollTop = 0;
  panel.focus({ preventScroll:true });
  markMenus();
  render();
}
function hide(restoreFocus = false) {
  if (panel.hidden) return;
  panel.hidden = true;
  held.clear();
  touch.clear();
  markMenus();
  // The page keeps keyboard control either way; focus only goes back for people using the keyboard.
  if (restoreFocus) opener?.focus({ preventScroll:true }); else (document.activeElement as HTMLElement | null)?.blur();
  render();
}

el('panel-content').addEventListener('click', event => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-command]');
  const action = button?.dataset.command;
  if (!action || panel.hidden || button.disabled) return;
  if (action === 'reset') { el('confirm-message').textContent = ''; confirmReset.showModal(); return; }
  let notice = '';
  const [verb, id = ''] = action.split(':'), product = productIds.find(item => item === id);
  if (action === 'aid' && atSupplier() && shop.apply({ type:'aid' })) notice = 'Three ales delivered to the stand.';
  if (verb === 'buy' && product && atSupplier() && shop.apply({ type:'buy', product })) notice = products[product].packSize + ' ' + products[product].many + ' delivered to the stand.';
  if (verb === 'supply' && atSupplier() && ingredientIds.includes(id as IngredientId) && shop.apply({ type:'supply', ingredient:id as IngredientId })) notice = ingredients[id as IngredientId].pack + ' of ' + ingredients[id as IngredientId].short + ' delivered to the station.';
  if (verb === 'provision' && atSupplier() && recipeIds.includes(id as RecipeId) && shop.apply({ type:'provision', recipe:id as RecipeId })) notice = 'Ingredients delivered to the brewing station.';
  if (verb === 'brew' && atStation() && recipeIds.includes(id as RecipeId) && shop.apply({ type:'brew', recipe:id as RecipeId })) notice = 'A batch of ' + products[recipes[id as RecipeId].product].one + ' is brewing.';
  if (action === 'tap' && atStation() && shop.apply({ type:'tap' })) notice = 'Collected ' + collected() + '.';
  if (verb === 'menu' && product) shop.apply({ type:'menu', product });
  if (action === 'hire' && shop.apply({ type:'hire', job:'bartender' })) notice = 'You hired a bartender.';
  if (action === 'rota') shop.apply({ type:'rota', job:'bartender' });
  if (action === 'expand' && atCounter() && shop.apply({ type:'expand' })) {
    notice = 'You opened the ' + stageName() + '!';
    world.reposition();
  }
  if (verb === 'upgrade' && atCounter()) {
    const upgrade = id as Upgrade;
    if (Object.prototype.hasOwnProperty.call(upgrades, id) && shop.apply({ type:'upgrade', id:upgrade })) {
      notice = upgrades[upgrade].name + ' built.';
      world.reposition();
    }
  }
  if (action === 'toggle' || action === 'motion') shop.apply({ type:action });
  paintPanel();
  if (notice) { message(notice); el('panel-message').textContent = notice; }
  render();
});

for (const button of menuButtons) button.addEventListener('click', () => {
  if (!ready || intro.open) return;
  if (!panel.hidden && page === button.dataset.panel) hide(); else show(button.dataset.panel as Page, button);
});
el('close').onclick = () => hide(true);
// A press outside an open menu closes it and does nothing else: the press and its click stop here.
let swallow = false;
document.addEventListener('pointerdown', event => {
  swallow = false;
  const target = event.target as Element;
  if (panel.hidden || confirmReset.open || panel.contains(target) || target.closest('[data-panel]')) return;
  swallow = true;
  event.preventDefault();
  event.stopPropagation();
  // The end-of-day report opens by itself, so a press already on its way must not dismiss it unseen.
  if (performance.now() - openedAt > 350) hide();
}, true);
document.addEventListener('click', event => {
  if (!swallow) return;
  swallow = false;
  event.preventDefault();
  event.stopPropagation();
}, true);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !panel.hidden && !confirmReset.open) { event.preventDefault(); hide(true); }
});
el('keep').onclick = () => confirmReset.close();
el('confirm-reset').onclick = () => {
  if (store.reset()) { resetting = true; location.reload(); }
  else el('confirm-message').textContent = storageMessage() || 'Reset failed. Your existing save was kept.';
};
confirmReset.addEventListener('close', render);

function start() { if (shop.apply({ type:'intro' })) intro.close(); render(); }
el('start').onclick = start;
el('skip').onclick = start;
intro.addEventListener('cancel', event => { event.preventDefault(); start(); });
el('interact').onclick = interact;
el('hours').onclick = () => {
  if (paused() || !shop.apply({ type:'toggle' })) return;
  const waiting = shop.traffic.waiting;
  message(shop.save.open ? 'Open for customers.' : 'Closed to new customers.' + (waiting ? ' ' + waiting + (waiting === 1 ? ' person' : ' people') + ' in line can still be served.' : ''));
  render();
};

window.addEventListener('keydown', event => {
  if (paused()) return;
  const direction = keyboard[event.code];
  if (direction) { held.add(direction); event.preventDefault(); }
  if (event.code === 'KeyE' && !event.repeat) { event.preventDefault(); interact(); }
});
window.addEventListener('keyup', event => { const key = keyboard[event.code]; if (key) held.delete(key); });
window.addEventListener('blur', () => { held.clear(); touch.clear(); });
document.addEventListener('visibilitychange', () => { held.clear(); touch.clear(); });
window.addEventListener('pagehide', () => { if (shop.save.intro && !resetting) store.write(shop.save); });
window.addEventListener('storage', event => {
  if (event.key === SAVE_KEY) { store.status = 'conflict'; render(); }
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
  shop: () => shop, isPaused: paused, tick,
  direction: () => {
    const keys = new Set([...held, ...touch.values()]);
    return { x:Number(keys.has('east')) - Number(keys.has('west')), y:Number(keys.has('south')) - Number(keys.has('north')) };
  },
  assetError: () => { loadError = true; el('loading').textContent = 'Artwork could not load. Reload to try again.'; },
  ready: () => {
    ready = !loadError;
    el('loading').hidden = ready;
    if (ready && !shop.save.intro && store.status !== 'corrupt' && store.status !== 'newer') intro.showModal();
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
