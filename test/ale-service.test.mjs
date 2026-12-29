// Two workers, one line, a handful of mugs: nobody may lock up, and nothing may be made, used or paid for twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, inventoryValue, mugCapacity, transact } from '../src/ale/business.ts';
import { Service } from '../src/ale/service.ts';
import { Traffic } from '../src/ale/traffic.ts';
import { reconcile, seeded } from './ale-player.mjs';

const ale = n => ({ ale: n });
/** A line of customers already in place, with the given orders. */
function line(orders, extra = {}) {
  const save = { ...fresh(), intro: true, tutorial: 6, ...extra };
  save.stock.rolls = { units: 10, value: 500 }; save.stock.pretzel = { units: 10, value: 800 };
  const traffic = new Traffic(0, seeded(1)), box = { save, served: [] };
  orders.forEach((lines, i) => {
    const guest = { key: i + 1, role: 'customer', kind: 1, mode: 'queue', direction: -1, lane: 300, pace: 80, build: 0, point: { x: 415 + i * 56, y: 266 }, velocity: { x: 0, y: 0 },
      facing: 'north', moving: false, stride: 0, orderId: i + 1, lines, waited: 0, limit: 1e6, clock: 0, ready: 0 };
    traffic.guests.push(guest); traffic.line.push(guest);
  });
  const service = new Service(traffic, () => box.save, command => { const next = transact(box.save, command); if (next === box.save) return false; box.save = next; if (command.type === 'serve') box.served.push(command.order.id); return true; });
  const start = { gold: save.gold, stock: inventoryValue(save) };
  /** Runs both workers in the given order until the line is gone. Returns the seconds it took. */
  const finish = (sequence, slower = {}) => {
    for (let t = 0; t < 120; t += .05) {
      if (!traffic.waiting) return t;
      traffic.guests.forEach((g, i) => { if (g.mode === 'serving') return; const at = traffic.line.indexOf(g); if (at >= 0) g.point.x = 415 + at * 56; });
      for (const worker of sequence) {
        if (!service.work.has(worker)) service.take(worker);
        service.update(worker, .05, slower[worker]);
        check(box.save, service);
      }
    }
    assert.fail('still waiting: ' + JSON.stringify([...service.work]) + ' mugs ' + box.save.mugs.length);
  };
  return { box, traffic, service, start, finish };
}
function check(save, service) {
  const orders = [...service.work.values()].map(w => w.order).filter(Boolean);
  assert.equal(new Set(orders).size, orders.length, 'one worker per order');
  assert.ok([...service.work.values()].reduce((sum, w) => sum + w.mugs, 0) <= save.mugs.length, 'no mug is promised twice');
  assert.ok(save.mugs.length <= mugCapacity(save));
}
const both = [['merchant', 'bartender'], ['bartender', 'merchant']];
/** Fills the counter first, exactly as pressing "Fill the mugs ahead" does. */
function fill({ service }) { assert.ok(service.pourAhead('merchant')); while (service.work.size) service.update('merchant', .05); }

test('the reported lock-up: two orders of two, two full mugs, and the later order reaches them first', () => {
  for (const sequence of both) for (const early of ['merchant', 'bartender']) {
    const shop = line([ale(2), ale(2)]), late = early === 'merchant' ? 'bartender' : 'merchant';
    fill(shop);
    shop.service.take(early); shop.service.take(late);
    for (let i = 0; i < 40; i++) shop.service.update(late, .05);          // the early worker is still walking over
    assert.equal(shop.service.work.get(late).mugs, 0, 'the earlier order keeps the mugs');
    shop.finish(sequence);
    assert.deepEqual(shop.box.served, [1, 2]);
    assert.deepEqual(reconcile(shop.box.save, shop.start), { cash: 0, stock: 0 });
  }
});

test('every mix of orders, mugs, stock and worker sequence is served in line order, once each', () => {
  const orders = [ale(1), ale(2), { rolls: 1 }, { ale: 2, pretzel: 2 }, { ale: 1, rolls: 2, pretzel: 1 }];
  let cases = 0;
  for (const a of orders) for (const b of orders) for (const c of orders) for (const sequence of both) for (const poured of [0, 1, 2]) for (const upgrades of [[], ['mugs']]) {
    const shop = line([a, b, c], { upgrades });
    for (let i = 0; i < poured; i++) shop.box.save = transact(shop.box.save, { type: 'pour' });
    shop.finish(sequence, { bartender: 1.3 });
    assert.deepEqual(shop.box.served, [1, 2, 3]);
    const used = [a, b, c].reduce((sum, o) => ({ ale: sum.ale + (o.ale ?? 0), rolls: sum.rolls + (o.rolls ?? 0), pretzel: sum.pretzel + (o.pretzel ?? 0) }), { ale: 0, rolls: 0, pretzel: 0 });
    const s = shop.box.save;
    assert.deepEqual([20 - s.stock.ale.units - s.mugs.length, 10 - s.stock.rolls.units, 10 - s.stock.pretzel.units], [used.ale, used.rolls, used.pretzel]);
    assert.deepEqual(reconcile(s, shop.start), { cash: 0, stock: 0 });
    cases++;
  }
  assert.equal(cases, 1500);
});

test('a full counter: whatever is interrupted, the mugs go to whoever is first and the line still moves', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const random = seeded(seed * 977), shop = line([ale(2), { ale: 2, rolls: 1 }, ale(2), ale(1)], { upgrades: seed % 2 ? ['mugs'] : [] });
    fill(shop);
    const sequence = both[seed % 2];
    for (let i = 0; i < 600 && shop.traffic.waiting; i++) {
      for (const worker of sequence) {
        if (random() < .04) shop.service.drop(worker);
        if (random() < .3 && !shop.service.work.has(worker)) shop.service.take(worker);
        if (random() < .7) shop.service.update(worker, .05);
        check(shop.box.save, shop.service);
      }
      // Somebody in line gives up now and then, unless their order is being made.
      const last = shop.traffic.line.at(-1);
      if (last && shop.traffic.line.length > 1 && random() < .004 && !shop.traffic.claimed.has(last.orderId)) shop.traffic.line.pop();
    }
    shop.finish(sequence);
    assert.deepEqual(shop.box.served, [...new Set(shop.box.served)].sort((a, b) => a - b));
    assert.equal(shop.box.save.lifetime.served, shop.box.served.length);
    assert.deepEqual(reconcile(shop.box.save, shop.start), { cash: 0, stock: 0 });
  }
});

test('dropping an order gives its mugs back at once', () => {
  const shop = line([{ ale: 2, rolls: 1 }, ale(2)]); fill(shop);
  shop.service.take('merchant'); shop.service.update('merchant', .05);
  assert.equal(shop.service.work.get('merchant').mugs, 2);
  shop.service.drop('merchant');
  assert.equal(shop.traffic.claimed.size, 0);
  shop.service.take('bartender');
  assert.equal(shop.service.work.get('bartender').order, 1);
  shop.finish(both[1]);
  assert.deepEqual(shop.box.served, [1, 2]);
});
