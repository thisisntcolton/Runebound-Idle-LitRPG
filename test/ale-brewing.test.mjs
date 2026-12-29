// Brewing: ingredients in, time, beer out, and every coin accounted for on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, batchCost, brewing, capacity, collectable, eligibility, emergency, filled, finished, fresh, inventoryValue, offered, pantryRoom, price, provisioning, restock, shopping, skillLevel, supplying, terms, transact } from '../src/ale/business.ts';
import { batch, highest, ingredientIds, productIds, products, recipeIds, recipes, trade } from '../src/ale/catalog.ts';
import { decode } from '../src/ale/save.ts';
import { counter } from '../src/ale/layout.ts';
import { Service } from '../src/ale/service.ts';
import { Shop } from '../src/ale/shop.ts';
import { stockSlots } from '../src/ale/stock.ts';
import { Traffic } from '../src/ale/traffic.ts';
import { days, play, reconcile, seeded } from './ale-player.mjs';

const brewer = (level = 4, extra = {}) => { const s = { ...fresh(), stage: 'tiki', gold: 200, reputation: 40, intro: true, tutorial: 6, upgrades: ['brewery'], ...extra }; s.xp.Brewing = (level - 1) * 35; return s; };
const does = (s, command) => { const next = transact(s, command); assert.notEqual(next, s, JSON.stringify(command) + ' was refused'); return next; };
const pass = (s, seconds) => { for (let t = 0; t < seconds; t += .5) advance(s, .5); return s; };
const start = { gold: 200, stock: 1500 };
const sound = (s, from = start) => assert.deepEqual(reconcile(s, from), { cash: 0, stock: 0 });

test('one batch from the cart to the mug, with cash and stock balanced at every step', () => {
  let s = brewer();
  const list = shopping(s, 'pale');
  s = does(s, { type: 'provision', recipe: 'pale' }); sound(s);
  assert.equal(200 - s.gold, list.price);
  assert.ok(ingredientIds.every(id => s.pantry[id].units >= recipes.pale.uses[id]));
  const cost = batchCost(s, 'pale'), before = structuredClone(s.pantry);
  s = does(s, { type: 'brew', recipe: 'pale' }); sound(s);
  for (const id of ingredientIds) assert.equal(before[id].units - s.pantry[id].units, recipes.pale.uses[id]);
  assert.equal(s.batches[0].value, cost);
  assert.equal(transact(s, { type: 'tap' }), s, 'not ready yet');
  assert.equal(transact(s, { type: 'brew', recipe: 'pale' }), s, 'one barrel, one batch');
  pass(s, 119); assert.equal(finished(s), undefined);
  pass(s, 2); assert.ok(finished(s)); sound(s);
  const ale = s.stock.ale.units;
  s = does(s, { type: 'tap' }); sound(s);
  assert.equal(s.stock.ale.units, ale + 20);
  assert.equal(s.lifetime.brewed, 20);
  assert.equal(s.lifetime.goods, 0, 'a cost only when it is sold');
  assert.equal(transact(s, { type: 'tap' }), s, 'collected once');
  assert.deepEqual(s.batches, []);
});

test('brewing beats buying per glass, but a batch costs money before it earns any', () => {
  const s = brewer(), bought = products.ale.packPrice * 100 / products.ale.packSize;
  assert.equal(batchCost(s, 'pale'), 1100);
  assert.ok(batchCost(s, 'pale') / 20 < bought);
  assert.ok(price(s, 'ale') * 100 > bought, 'buying still earns');
  assert.ok(price(s, 'amber') * 100 - batchCost(s, 'amber') / 20 > price(s, 'ale') * 100 - batchCost(s, 'pale') / 20);
  assert.ok(shopping(s, 'pale').price > batchCost(s, 'pale') / 100, 'packs are bigger than one batch needs');
});

test('nothing starts without a station, the recipe, ingredients, room or gold', () => {
  const refuse = (s, command) => assert.equal(transact(s, command), s, JSON.stringify(command));
  assert.equal(eligibility({ ...fresh(), gold: 500, reputation: 99 }, 'brewery'), 'Requires the Tiki Bar');
  const none = brewer(4, { upgrades: [] });
  for (const command of [{ type: 'supply', ingredient: 'malt' }, { type: 'provision', recipe: 'pale' }, { type: 'brew', recipe: 'pale' }, { type: 'tap' }]) refuse(none, command);
  const novice = brewer(3);
  assert.equal(provisioning(novice, 'amber'), 'Requires Brewing level 4');
  refuse(novice, { type: 'provision', recipe: 'amber' }); refuse(novice, { type: 'brew', recipe: 'amber' });
  assert.equal(brewing(brewer(), 'pale'), 'Short of 10 malt, 4 hops, 10 water, 2 yeast');
  refuse(brewer(), { type: 'brew', recipe: 'pale' });
  const poor = brewer(4, { gold: 5 });
  refuse(poor, { type: 'provision', recipe: 'pale' }); assert.equal(supplying(poor, 'malt'), 'Requires 6 gold');
  let full = brewer();
  while (!supplying(full, 'malt')) full = does(full, { type: 'supply', ingredient: 'malt' });
  assert.equal(full.pantry.malt.units, pantryRoom(full)); sound(full);
  assert.equal(restock(brewer(), 'amber'), 'Only brewed here');
  refuse(brewer(), { type: 'buy', product: 'amber' });
});

test('a full store takes what fits; the rest waits in the barrel and nothing is lost', () => {
  let s = does(does(brewer(), { type: 'provision', recipe: 'pale' }), { type: 'brew', recipe: 'pale' });
  pass(s, 121);
  const room = capacity(s, 'ale');
  s.stock.ale = { units: room - 7, value: 1500 };
  const total = inventoryValue(s);
  s = does(s, { type: 'tap' });
  assert.deepEqual([s.stock.ale.units, s.batches[0].units, collectable(s)], [room, 13, 0]);
  assert.equal(inventoryValue(s), total);
  assert.equal(transact(s, { type: 'tap' }), s);
  assert.equal(brewing(s, 'pale'), 'The barrel is in use');
  s.stock.ale.units -= 13;
  const xp = s.xp.Brewing;
  s = does(s, { type: 'tap' });
  assert.deepEqual([s.batches.length, s.lifetime.brewed, s.xp.Brewing - xp], [0, 20, batch.xp]);
});

test('Brewing levels each add one bounded thing and never take earned points away', () => {
  const at = level => terms(brewer(level), 'amber');
  assert.deepEqual([at(4).units, at(4).seconds, at(4).uses.malt], [20, 165, 14]);
  assert.equal(at(5).seconds, 165 * .85);
  assert.deepEqual([at(6).units, at(6).uses.malt, at(6).uses.hops], [30, 21, 9]);
  assert.deepEqual(at(7).uses, { malt: 19, hops: 9, water: 14, yeast: 3 });
  assert.deepEqual(terms({ ...brewer(8), xp: { ...brewer(8).xp, Brewing: 99999 } }, 'amber'), at(8), 'no level beyond the last');
  for (const id of recipeIds) for (let level = 1; level <= 8; level++) for (const item of ingredientIds) assert.ok(terms(brewer(level), id).uses[item] <= trade.tiki.storage.ingredient);
  let s = { ...brewer(1), xp: { ...fresh().xp, Brewing: 175 }, stock: { ...fresh().stock, ale: { units: 10, value: 750 } } };
  assert.equal(does(s, { type: 'pour' }).xp.Brewing, 175, 'pouring stops teaching where it always did');
  s.xp.Brewing = 240;
  assert.equal(does(s, { type: 'pour' }).xp.Brewing, 240);
  assert.equal(skillLevel(s, 'Brewing'), 7);
  s.batches = [{ recipe: 'pale', units: 5, value: 100, left: 0, total: 9 }];
  s = does(s, { type: 'tap' });
  assert.equal(s.xp.Brewing, 245); assert.equal(skillLevel(s, 'Brewing'), highest.Brewing);
  // Mastery pays one coin per well-served amber order, and nothing for a slow one or for pale ale.
  const sell = (level, lines, satisfaction) => { const m = brewer(level); m.mugs = [{ product: 'amber', cost: 70 }, { product: 'ale', cost: 55 }]; return does(m, { type: 'serve', order: { id: 1, lines, satisfaction, tips: false } }).till; };
  assert.deepEqual([sell(7, { amber: 1 }, 1), sell(8, { amber: 1 }, 1), sell(8, { amber: 1 }, .3), sell(8, { ale: 1 }, 1)], [4, 5, 4, 3]);
});

test('beer brews only while time passes, survives a reload, and is announced once', () => {
  let s = does(does(brewer(), { type: 'provision', recipe: 'amber' }), { type: 'brew', recipe: 'amber' });
  pass(s, 60);
  const back = decode(JSON.stringify(s));
  assert.deepEqual(back, s);
  assert.equal(back.batches[0].left, 105);
  advance(back, 1e6);
  assert.equal(back.batches[0].left, 104, 'one huge frame, as after a sleeping tab, brews one second');
  const events = [], shop = new Shop(back, () => true, e => events.push(e), seeded(3)), at = { point: { x: 240, y: 200 }, atCounter: false, atSupplier: false, nearStand: false, atStation: true };
  assert.equal(shop.prompt(at).action, 'brew');
  for (let i = 0; i < 20 * 130; i++) shop.tick(.05, at);
  assert.equal(events.filter(e => e.type === 'brewed').length, 1);
  assert.equal(shop.prompt(at).text, 'Collect 20 amber ales');
  assert.ok(shop.press('tap')); assert.ok(!shop.press('tap'));
  assert.equal(shop.save.stock.amber.units, 20);
});

test('a batch that finishes as the day ends is still announced', () => {
  const s = brewer(); s.time = 179.98; s.batches = [{ recipe: 'pale', units: 20, value: 1100, left: .03, total: 120 }];
  const events = []; new Shop(s, () => true, e => events.push(e.type), seeded(3)).tick(.05, { point: counter, atCounter: true, atSupplier: false, nearStand: true });
  assert.deepEqual(events, ['brewed', 'day']);
});

test('amber stays out of sight until it can be brewed, and is then asked for instead of, not on top of, pale ale', () => {
  const orders = s => { const traffic = new Traffic(0, seeded(9)), seen = {}; let n = 0; s.lifetime.served = 5;
    for (const id of ['ale', 'rolls', 'pretzel']) s.stock[id].units = 1e6;
    for (let i = 0; i < 20 * 6000; i++) { s.time = i / 20 % 160; traffic.update(.05, s); const o = traffic.order(); if (o) { n++; for (const [id, c] of Object.entries(o.lines)) seen[id] = (seen[id] ?? 0) + c; traffic.complete(o.id); } }
    return { drinks: ((seen.ale ?? 0) + (seen.amber ?? 0)) / n, amber: (seen.amber ?? 0) / n, shorts: traffic.events.filter(e => e.type === 'short').length }; };
  for (const s of [fresh(), brewer(3), brewer(4, { upgrades: [] })]) {
    assert.ok(!offered(s, 'amber'));
    assert.ok(!stockSlots(s).some(slot => slot.name.includes('mber')));
    assert.equal(orders(s).amber, 0); assert.equal(orders(s).shorts, 0);
  }
  const plain = orders(brewer(3)), stocked = brewer(4); stocked.stock.amber = { units: 1e6, value: 1 };
  const mixed = orders(stocked);
  assert.ok(mixed.amber / mixed.drinks > .3 && mixed.amber / mixed.drinks < .6, 'share ' + mixed.amber / mixed.drinks);
  assert.ok(Math.abs(mixed.drinks - plain.drinks) < .12, plain.drinks + ' ' + mixed.drinks);
  const dry = orders(brewer(4));
  assert.equal(dry.amber, 0); assert.ok(dry.shorts > 0 && dry.drinks > .9 * plain.drinks, 'without amber they settle for pale ale');
});

test('two drinks: a counter full of the wrong one never blocks an order, and nothing is lost putting it back', () => {
  const lineUp = (orders, mugs, upgrades = []) => {
    const save = brewer(4, { upgrades: ['brewery', ...upgrades] });
    save.stock.amber = { units: 12, value: 876 }; save.stock.rolls = { units: 9, value: 450 };
    save.mugs = mugs.map(product => ({ product, cost: product === 'ale' ? 75 : 73 }));
    const traffic = new Traffic(0, seeded(1)), box = { save, served: [], unpours: 0 }, worth = inventoryValue(save);
    orders.forEach((lines, i) => { const guest = { key: i + 1, role: 'customer', kind: 1, mode: 'queue', direction: -1, lane: 300, pace: 80, build: 0, point: { x: 415 + i * 56, y: 266 }, velocity: { x: 0, y: 0 }, facing: 'north', moving: false, stride: 0, orderId: i + 1, lines, waited: 0, limit: 1e6, clock: 0, ready: 0 }; traffic.guests.push(guest); traffic.line.push(guest); });
    const service = new Service(traffic, () => box.save, command => { const next = transact(box.save, command); if (next === box.save) return false; box.save = next; if (command.type === 'unpour') box.unpours++; if (command.type === 'serve') box.served.push(command.order.id); return true; });
    return { box, traffic, service, worth };
  };
  const wants = [{ amber: 1 }, { amber: 2 }, { ale: 2 }, { ale: 1, amber: 1 }, { ale: 2, amber: 2 }, { amber: 2, rolls: 1 }];
  let emptied = 0;
  for (const a of wants) for (const b of wants) for (const c of wants) for (const pours of [['ale', 'ale', 'ale', 'ale'], ['amber', 'amber', 'amber', 'amber'], ['ale', 'ale', 'amber', 'amber'], []]) for (const sequence of [['merchant', 'bartender'], ['bartender', 'merchant']]) {
    const { box, traffic, service, worth } = lineUp([a, b, c], pours);
    let t = 0;
    for (; traffic.waiting && t < 90; t += .05) {
      traffic.guests.forEach(g => { const at = traffic.line.indexOf(g); if (g.mode !== 'serving' && at >= 0) g.point.x = 415 + at * 56; });
      for (const worker of sequence) { if (!service.work.has(worker)) service.take(worker); service.update(worker, .05, worker === 'bartender' ? 1.3 : 1); }
      assert.ok(box.save.mugs.length <= 4);
    }
    assert.deepEqual(box.served, [1, 2, 3], JSON.stringify([a, b, c, pours, sequence]));
    assert.ok(box.unpours <= 8, 'no pouring back and forth: ' + box.unpours);
    assert.equal(worth - inventoryValue(box.save), box.save.lifetime.goods);
    emptied += box.unpours;
  }
  assert.ok(emptied > 100);
});

test('mugs filled ahead are a mix of what is on the menu', () => {
  const s = brewer(4); s.stock.amber = { units: 20, value: 1400 };
  const shop = new Shop(s, () => true, () => {}, seeded(2));
  shop.press('fill');
  while (shop.service.work.size) shop.service.update('merchant', .1);
  assert.deepEqual([filled(shop.save, 'ale'), filled(shop.save, 'amber')], [2, 2]);
});

test('the free recovery ales are not on offer while a batch is brewing', () => {
  const s = brewer(4, { gold: 0 }); s.stock.ale = { units: 0, value: 0 };
  assert.ok(emergency(s));
  s.batches = [{ recipe: 'pale', units: 20, value: 1100, left: 50, total: 120 }];
  assert.ok(!emergency(s));
});

test('whole games that brew: books balance, stock stays within bounds and the beer is drunk', () => {
  for (const [seed, hire, beers] of [[3, false, ['pale']], [4, true, ['pale', 'amber']], [5, false, ['pale', 'amber']]]) {
    const { save, log } = play({ seed, hire, brew: beers, seconds: Infinity, until: days(14), observe: shop => {
      const s = shop.save;
      for (const id of productIds) assert.ok(s.stock[id].units >= 0 && s.stock[id].units <= capacity(s, id) + 6);
      for (const id of ingredientIds) assert.ok(s.pantry[id].units >= 0 && s.pantry[id].units <= pantryRoom(s));
      assert.ok(s.batches.length <= 1);
    } });
    sound(save, { gold: 25, stock: 1500 });
    assert.ok(log.batches >= 3, 'batches ' + log.batches);
    assert.ok(save.lifetime.brewed >= 60);
    assert.ok(decode(JSON.stringify(save)));
    if (beers.includes('amber')) assert.ok(log.sold.amber > 10);
  }
});
