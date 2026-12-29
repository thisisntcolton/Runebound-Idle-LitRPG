import test from 'node:test';
import assert from 'node:assert/strict';
import { Arrivals } from '../src/ale/arrivals.ts';
import { advance, capacity, fresh, inventoryValue, mugCapacity, onHand, onShift, operatingProfit, transact } from '../src/ale/business.ts';
import { demand, jobs, market, productIds, SAVE_KEY, trade, upgrades } from '../src/ale/catalog.ts';
import { anchor } from '../src/ale/establishment.ts';
import { counter } from '../src/ale/layout.ts';
import { ends } from '../src/ale/road.ts';
import { backups, BusinessStore, decode } from '../src/ale/save.ts';
import { Shop } from '../src/ale/shop.ts';
import { Traffic } from '../src/ale/traffic.ts';
import { days, play, reconcile, seeded } from './ale-player.mjs';

const at = { point: counter, atCounter: true, atSupplier: false, nearStand: true };
const gone = { point: { x: 100, y: 440 }, atCounter: false, atSupplier: false, nearStand: false };
const stocked = extra => { const s = { ...fresh(), intro: true, tutorial: 6, gold: 60, ...extra }; s.stock.rolls = { units: 10, value: 500 }; s.stock.pretzel = { units: 10, value: 800 }; s.lifetime.served = 1; return s; };
const run = (shop, seconds, where = at, each) => { for (let t = 0; t < seconds; t += .05) { shop.tick(.05, where); each?.(t); } };
const make = (save, seed = 5) => { const events = []; return { shop: new Shop(save, () => true, e => events.push(e), seeded(seed)), events }; };

test('people walk both ways at their own pace, never jump, get stuck or pile up', () => {
  const traffic = new Traffic(0, seeded(7)), s = { ...stocked(), stage: 'tiki', reputation: 40, upgrades: ['seating', 'signs'] };
  s.stock.ale.units = 1e6;
  const last = new Map(), ways = new Set(), paces = new Set(), rows = new Set(), builds = new Set();
  let overlap = 0, frames = 0;
  for (let i = 0; i < 60 * 1200; i++) {
    s.time = i / 60 % 160;
    traffic.update(1 / 60, s, counter);
    frames++;
    for (const g of traffic.guests) {
      const before = last.get(g.key);
      if (before) {
        assert.ok(Math.hypot(g.point.x - before.x, g.point.y - before.y) < 2.2, 'jumped while ' + g.mode);
        const still = Math.hypot(g.point.x - before.ax, g.point.y - before.ay) < 4;
        if (!still) Object.assign(before, { ax: g.point.x, ay: g.point.y, since: i });
        else if (['road', 'leaving', 'stepping', 'visiting', 'joining'].includes(g.mode)) assert.ok(i - before.since < 60 * 12, 'stuck while ' + g.mode);
        else before.since = i;
        before.x = g.point.x; before.y = g.point.y;
      } else {
        last.set(g.key, { x: g.point.x, y: g.point.y, ax: g.point.x, ay: g.point.y, since: i });
        ways.add(g.direction); paces.add(Math.round(g.pace / 5)); rows.add(Math.round(g.lane)); builds.add(g.build);
        if (i > 60) assert.ok(Math.abs(g.point.x - (g.direction < 0 ? ends.east : ends.west)) < 3, 'nobody appears in view');
      }
    }
    for (const a of traffic.guests) for (const b of traffic.guests) if (a.key < b.key && Math.hypot(a.point.x - b.point.x, (a.point.y - b.point.y) * 1.4) < 9) overlap++;
    const order = traffic.order();
    if (order && traffic.head.ready > 3) traffic.complete(order.id);
  }
  assert.equal(ways.size, 2);
  assert.ok(paces.size >= 6 && rows.size >= 14 && builds.size >= 5);
  assert.ok(overlap / frames < .012, 'people share a spot ' + (overlap / frames * 100).toFixed(2) + '% of the time');
});

test('the road stays busy while the stand is closed, and passers-by never order', () => {
  const traffic = new Traffic(0, seeded(3)), s = { ...stocked(), open: false };
  let seen = 0;
  for (let i = 0; i < 20 * 160; i++) { traffic.update(.05, s); seen += traffic.passersby; }
  assert.ok(seen / (20 * 160) > 1.5);
  assert.equal(traffic.guests.filter(g => g.role === 'customer').length, 0);
  assert.equal(traffic.waiting, 0);
});

test('interested customers come 12 to 30 seconds apart, with small rushes and quiet spells', () => {
  for (const stage of ['stand', 'tiki']) {
    const arrivals = new Arrivals(seeded(11), 0), s = { ...stocked(), stage, time: 90 }, pace = trade[stage].demand;
    const gaps = Array.from({ length: 4000 }, () => arrivals.interval(s));
    const regular = gaps.filter(g => g >= pace.shortest && g <= pace.longest).length / gaps.length, quick = gaps.filter(g => g < pace.shortest).length / gaps.length;
    assert.ok(regular > .65, stage + ' ' + regular);
    assert.ok(quick > .05 && quick < .3 && Math.min(...gaps) >= demand.rushGap[0]);
    assert.ok(gaps.some(g => g > pace.longest));
    let streak = 0;
    for (const gap of gaps) { streak = gap < pace.shortest ? streak + 1 : 0; assert.ok(streak <= 2, 'a rush is at most three people'); }
  }
});

test('time spent paused never becomes a crowd', () => {
  const arrivals = new Arrivals(seeded(2), 5), s = stocked();
  assert.equal([arrivals.update(3600, s), arrivals.update(.05, s), arrivals.update(.05, s)].filter(Boolean).length, 1);
  const { shop } = make(s);
  run(shop, 30);
  const before = shop.traffic.guests.length;
  shop.tick(5000, at); // One enormous frame, as after a suspended tab.
  assert.ok(shop.traffic.guests.length <= before + 2);
});

test('one press prepares, pours, serves and is paid once, however often it is repeated', () => {
  const { shop, events } = make(stocked());
  while (!shop.service.next()) shop.tick(.05, at);
  const { lines } = shop.service.next(), before = structuredClone(shop.save), worth = inventoryValue(before);
  for (let i = 0; i < 50; i++) { shop.press('serve'); shop.press('fill'); }
  assert.equal(shop.service.work.size, 1);
  run(shop, 12, at, () => { shop.press('serve'); });
  const sales = events.filter(e => e.type === 'served');
  assert.equal(sales[0].payment >= 1, true);
  assert.equal(shop.save.lifetime.served - before.lifetime.served, sales.length);
  assert.equal(shop.save.till, sales.reduce((sum, e) => sum + e.payment, 0));
  assert.equal(worth - inventoryValue(shop.save), shop.save.lifetime.goods);
  for (const id of ['rolls', 'pretzel']) assert.equal(before.stock[id].units - shop.save.stock[id].units, sales.reduce((sum, e) => sum + (e.lines[id] ?? 0), 0));
  assert.ok(Object.keys(lines).length);
});

test('walking away puts the order back; poured ale stays and the customer is not charged', () => {
  // Ale only: a plate of food could be served before the owner leaves.
  const { shop, events } = make(stocked({ menu: { ale: true, rolls: false, pretzel: false } }));
  while (!shop.service.next()) shop.tick(.05, at);
  // How much was asked for is the customer's business; what matters is that all of it goes back.
  const before = shop.save.lifetime.served;
  shop.press('serve');
  while (!shop.save.mugs.length) shop.tick(.05, at);
  shop.tick(.05, gone);
  assert.ok(events.some(e => e.type === 'canceled'));
  assert.equal(shop.traffic.claimed.size, 0);
  assert.equal(shop.save.till, 0);
  assert.equal(onHand(shop.save, 'ale'), 20);
  shop.press('serve');
  run(shop, 8);
  assert.equal(shop.save.lifetime.served, 2);
});

test('the day report comes before the next wage, so a day off can still be given', () => {
  const s = stocked();
  s.staff.push({ job: 'bartender', rota: true, paidDay: s.day });
  const { shop, events } = make(s);
  while (!events.some(e => e.type === 'day')) shop.tick(.05, gone);
  assert.equal(shop.save.lifetime.wages, 0, 'nothing is paid while the report is up');
  shop.apply({ type: 'rota', job: 'bartender' });
  run(shop, 5, gone);
  assert.equal(shop.save.lifetime.wages, 0);
  shop.apply({ type: 'rota', job: 'bartender' });
  run(shop, 1, gone);
  assert.equal(shop.save.lifetime.wages, 500);
});

test('closing turns new customers away but finishes the line', () => {
  const { shop, events } = make(stocked());
  while (!shop.traffic.waiting) shop.tick(.05, at);
  shop.apply({ type: 'toggle' });
  const line = shop.traffic.waiting;
  run(shop, 40, at, () => { shop.press('serve'); });
  assert.equal(shop.traffic.waiting, 0);
  assert.equal(events.filter(e => e.type === 'served').length, line);
  assert.equal(shop.save.lifetime.missed, 0);
  run(shop, 60);
  assert.equal(shop.traffic.guests.filter(g => g.role === 'customer' && g.mode !== 'leaving').length, 0);
});

test('orders mix products, only ever ask for what is there, and running dry costs customers, not coins', () => {
  const s = stocked(), kinds = new Set();
  s.stock.ale.units = 9;
  s.stock.ale.value = 675;
  const { shop, events } = make(s, 21);
  run(shop, 1500, at, () => {
    shop.press('serve');
    const promised = shop.traffic.orders();
    for (const id of productIds) assert.ok(promised.reduce((sum, o) => sum + (o.lines[id] ?? 0), 0) <= onHand(shop.save, id), id);
    for (const o of promised) kinds.add(Object.keys(o.lines).sort().join('+'));
    if (shop.save.time > 160) shop.save.time = 1;
  });
  assert.ok([...kinds].some(k => k.includes('+')), 'mixed orders: ' + [...kinds]);
  assert.deepEqual(productIds.map(id => onHand(shop.save, id)), [0, 0, 0, 0]);
  assert.ok(events.some(e => e.type === 'missed' && e.reason === 'soldout') && shop.save.lifetime.short > 0);
  assert.equal(shop.save.lifetime.missed, events.filter(e => e.type === 'missed').length);
  const paid = events.filter(e => e.type === 'served').reduce((sum, e) => sum + e.payment, 0);
  assert.equal(shop.save.till, paid);
});

test('a product taken off the menu is not ordered', () => {
  const s = stocked();
  s.menu.ale = s.menu.rolls = false;
  const { shop } = make(s);
  run(shop, 300, at, () => { for (const o of shop.traffic.orders()) assert.deepEqual(Object.keys(o.lines), ['pretzel']); shop.press('serve'); });
  assert.ok(shop.save.lifetime.served > 1);
  assert.equal(shop.save.stock.ale.units, 20);
});

test('hiring is gated, charged once, and a wage is taken once per worked day', () => {
  let s = stocked();
  assert.equal(transact(s, { type: 'hire', job: 'bartender' }), s, 'locked before ten customers');
  s.lifetime.served = jobs.bartender.served;
  s = transact(s, { type: 'hire', job: 'bartender' });
  assert.equal(s.gold, 40);
  assert.equal(s.lifetime.capital, 2000);
  assert.equal(operatingProfit(s.lifetime), 0, 'the fee is an investment, not an operating cost');
  assert.equal(transact(s, { type: 'hire', job: 'bartender' }), s);
  s = transact(s, { type: 'shift', job: 'bartender' });
  assert.equal(s.gold, 35);
  assert.equal(s.today.wages, 500);
  assert.equal(transact(s, { type: 'shift', job: 'bartender' }), s);
  // Sending someone home and calling them back does not charge again.
  s = transact(transact(s, { type: 'rota', job: 'bartender' }), { type: 'rota', job: 'bartender' });
  assert.equal(transact(s, { type: 'shift', job: 'bartender' }), s);
  s.time = market.dayLength - .01;
  advance(s, 1);
  assert.equal(onShift(s, 'bartender'), false);
  for (const refused of [{ ...s, open: false }, { ...s, gold: 4 }, { ...s, time: market.closing }]) assert.equal(transact(refused, { type: 'shift', job: 'bartender' }), refused);
  assert.equal(transact(s, { type: 'shift', job: 'bartender' }).lifetime.wages, 1000);
});

test('no wage at night, for a late start, when closed or without gold, and it is said when nobody comes', () => {
  const hired = extra => ({ ...stocked(), staff: [{ job: 'bartender', rota: true, paidDay: 0 }], ...extra });
  for (const extra of [{ time: market.closing - jobs.bartender.minimumShift + 5 }, { time: market.closing + 1 }, { open: false }]) {
    const { shop } = make(hired(extra));
    run(shop, 10);
    assert.equal(shop.save.lifetime.wages, 0, JSON.stringify(extra));
    assert.equal(shop.bartender.duty, 'home');
  }
  const { shop, events } = make(hired({ gold: 3 }));
  run(shop, 10);
  assert.equal(shop.save.gold, 3);
  assert.equal(events.filter(e => e.type === 'unpaid').length, 1);
});

test('the bartender walks in, prepares, serves, waits, and goes home without jumping or blocking anyone', () => {
  const s = stocked({ staff: [{ job: 'bartender', rota: true, paidDay: 0 }] });
  s.stock.ale = { units: 5, value: 375 };
  s.stock.rolls = s.stock.pretzel = { units: 0, value: 0 };
  const { shop, events } = make(s), duties = new Set();
  let before;
  const watch = () => {
    const b = shop.bartender;
    duties.add(b.duty);
    if (before && before.duty !== 'home') assert.ok(Math.hypot(b.point.x - before.x, b.point.y - before.y) < 5, 'jumped while ' + b.duty);
    before = { ...b.point, duty: b.duty };
    if (['preparing', 'serving'].includes(b.duty)) assert.ok(Math.abs(b.point.x - anchor.x) < 60 && b.point.y < anchor.y - 14, 'works behind the counter');
  };
  run(shop, 185, gone, watch);
  for (const duty of ['arriving', 'idle', 'walking', 'preparing', 'serving', 'waiting', 'leaving', 'home']) assert.ok(duties.has(duty), duty + ' never happened: ' + [...duties]);
  assert.ok(events.filter(e => e.type === 'served' && e.by === 'bartender').length >= 3);
  assert.equal(shop.save.gold, 60 - 5 * (events.filter(e => e.type === 'shift').length), 'only the wage leaves the purse; sales wait at the till');
  assert.ok(shop.save.till > 0);
});

test('owner and bartender share the line without taking, using or selling anything twice', () => {
  for (let seed = 1; seed <= 12; seed++) {
    const s = stocked({ stage: seed % 2 ? 'stand' : 'tiki', staff: [{ job: 'bartender', rota: true, paidDay: 0 }], reputation: 30, upgrades: ['counter'] });
    s.stock.ale = { units: 40, value: 3000 };
    const start = { gold: s.gold, stock: inventoryValue(s) }, { shop, events } = make(s, seed * 31), ids = [], random = seeded(seed);
    let there = true, stuck = 0, front;
    run(shop, 600, at, () => {
      const work = [...shop.service.work.values()].filter(w => w.order !== undefined);
      assert.equal(new Set(work.map(w => w.order)).size, work.length, 'one worker per order');
      assert.ok(work.reduce((sum, w) => sum + w.mugs, 0) <= shop.save.mugs.length && shop.save.mugs.length <= mugCapacity(shop.save));
      if (shop.save.lastOrder && ids.at(-1) !== shop.save.lastOrder) ids.push(shop.save.lastOrder);
      const order = shop.traffic.order();
      stuck = order && order.id === front && shop.bartender.duty !== 'home' ? stuck + 1 : 0;
      front = order?.id;
      assert.ok(stuck < 20 * 25, 'an order hangs at the counter');
      // The owner comes and goes at random, sometimes dropping an order halfway.
      if (random() < .01) there = !there;
      if (there) { if (random() < .1) shop.press('serve'); } else { shop.service.drop('merchant'); }
    });
    const sales = events.filter(e => e.type === 'served');
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(shop.save.lifetime.served - 1, sales.length);
    assert.deepEqual(reconcile(shop.save, start), { cash: 0, stock: 0 });
  }
});

test('a full game from an empty roadside reaches the Tiki Bar with books that explain every coin', () => {
  for (const options of [{ food: false }, {}, { hire: true }]) for (const seed of [11, 12, 13]) {
    const { save, log, seconds } = play({ seed, seconds: 2400, until: shop => shop.save.stage === 'tiki', ...options });
    assert.equal(save.stage, 'tiki', JSON.stringify(options));
    assert.ok(seconds > 300 && seconds < 1800, seconds + ' seconds');
    assert.deepEqual(reconcile(save), { cash: 0, stock: 0 });
    assert.ok(log.presses / save.lifetime.served <= 2.2, 'presses per order ' + log.presses / save.lifetime.served);
    assert.ok(log.queue <= 3);
    assert.ok(decode(JSON.stringify(save)), 'the save stays valid');
    if (options.hire) assert.ok(log.at.hired < 480 && log.served.bartender > 0);
  }
});

test('ten business days are measured as ten: ten closed books and ten wages, whatever the frame length', () => {
  for (const seed of [1, 2, 3]) {
    const s = { ...fresh(), gold: 60, tutorial: 6, reputation: 30, staff: [{ job: 'bartender', rota: true, paidDay: 0 }] };
    s.lifetime.served = 20;
    const { save } = play({ seed, save: s, build: [], stage: false, seconds: Infinity, until: days(10) });
    assert.deepEqual([save.day, save.history.length, save.lifetime.wages, save.today.wages], [11, 10, 10 * jobs.bartender.wage * 100, 0]);
    assert.equal(save.history.reduce((sum, day) => sum + operatingProfit(day), 0), operatingProfit(save.lifetime));
  }
});

test('average cost never drifts above the purchase price, whatever is mixed', () => {
  const random = seeded(9);
  let s = { ...stocked(), stage: 'tiki', upgrades: ['storage'] };
  s.stock.ale = { units: 1, value: 0 };
  for (let i = 1; i < 3000; i++) {
    s.gold = 100;
    if (random() < .06) s = transact(s, { type: 'buy', product: productIds[i % 3] });
    s = transact(s, { type: 'pour' });
    s = transact(s, { type: 'serve', order: { id: i, lines: { [productIds[i % 3]]: 1 + i % 2 }, satisfaction: 1, tips: false } });
    s.till = 0;
    s.reputation = 0;
    assert.ok(decode(JSON.stringify(s)), 'invalid after ' + i + ' ' + JSON.stringify(s.stock));
  }
});

// Shape written by the released v0.1 and v0.2 builds.
const old = { version: 1, position: { x: 385, y: 249 }, stage: 'tiki', day: 2, time: 40, open: true, gold: 31, beer: 12, beerValue: 900,
  mugs: [75, 75], till: 6, reputation: 57, xp: { Hospitality: 116, Commerce: 87, Brewing: 70, Management: 44 }, upgrades: ['counter'],
  lifetime: { revenue: 9100, goods: 3000, expenses: 9900, served: 29 }, today: { revenue: 0, goods: 0, expenses: 0, served: 0 },
  history: [{ day: 1, revenue: 9100, goods: 3000, expenses: 9900, served: 29 }], lastOrder: 41, tutorial: 6, intro: true,
  reducedMotion: false, lastSeen: 1766300000000 };
const memory = entries => { const bag = new Map(entries); return { bag, getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v), removeItem: k => bag.delete(k) }; };

test('earlier saves migrate with every economic value intact', () => {
  const s = decode(JSON.stringify(old));
  assert.equal(s.version, 3);
  assert.deepEqual(s.mugs, old.mugs.map(cost => ({ product: 'ale', cost })));
  for (const key of ['position', 'stage', 'day', 'time', 'open', 'gold', 'till', 'reputation', 'xp', 'upgrades', 'lastOrder', 'tutorial', 'intro', 'reducedMotion', 'lastSeen'])
    assert.deepEqual(s[key], old[key], key);
  assert.deepEqual(s.stock, { ale: { units: 12, value: 900 }, amber: { units: 0, value: 0 }, rolls: { units: 0, value: 0 }, pretzel: { units: 0, value: 0 } });
  assert.deepEqual([s.lifetime.revenue, s.lifetime.goods, s.lifetime.capital, s.lifetime.served], [9100, 3000, 9900, 29]);
  assert.equal(s.lifetime.purchases, 3000 + 1050 - 1500);
  assert.equal(s.history[0].capital, 9900);
  assert.equal(s.history[0].closing, undefined, 'nothing is invented for days that were not recorded');
  assert.deepEqual(s.staff, []);
  assert.deepEqual(Object.keys(s).sort(), Object.keys(fresh()).sort());
  assert.deepEqual(decode(JSON.stringify(s)), s, 'and the result is itself a valid save');
  const played = play({ save: s, seconds: 200 }).save;
  assert.ok(decode(JSON.stringify(played)));
});

test('the original is kept until a new game; damaged and newer saves are never overwritten', () => {
  const raw = JSON.stringify(old), storage = memory([[SAVE_KEY, raw], ['orc-village-v1', 'other game']]), store = new BusinessStore(storage), s = store.load();
  assert.equal(storage.getItem(SAVE_KEY), raw, 'loading alone writes nothing');
  assert.ok(store.write(s) && store.write(s));
  assert.equal(storage.getItem(backups[1]), raw);
  assert.equal(JSON.parse(storage.getItem(SAVE_KEY)).version, 3);
  assert.ok(store.reset());
  assert.deepEqual([...storage.bag], [['orc-village-v1', 'other game']]);
  for (const [text, status] of [[JSON.stringify({ ...fresh(), version: 4 }), 'newer'], ['{', 'corrupt'], [JSON.stringify({ ...old, beer: -1 }), 'corrupt'], [JSON.stringify({ ...old, beer: 999 }), 'corrupt'],
    [JSON.stringify({ ...fresh(), stock: undefined }), 'corrupt'], [JSON.stringify({ ...fresh(), staff: [{ job: 'wizard', rota: true, paidDay: 0 }] }), 'newer'],
    [JSON.stringify({ ...fresh(), menu: { ale: 'yes' } }), 'corrupt'], [JSON.stringify({ ...fresh(), history: [null] }), 'corrupt']]) {
    const kept = memory([[SAVE_KEY, text]]), broken = new BusinessStore(kept);
    assert.equal(broken.load(), null, text.slice(0, 60));
    assert.equal(broken.status, status);
    assert.equal(broken.write(fresh()), false);
    assert.equal(kept.getItem(SAVE_KEY), text);
  }
});

test('capacity upgrades reach every product', () => {
  const plain = fresh(), more = { ...fresh(), upgrades: ['storage'] };
  assert.deepEqual(productIds.map(id => capacity(more, id) - capacity(plain, id)), [20, 20, 10, 10]);
  assert.ok(Object.keys(upgrades).length === 8);
});
