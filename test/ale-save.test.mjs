// Saves must outlive the catalog: products, prices and establishments change, a player's business does not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { capacity, fresh, inventoryValue, mugCapacity, nextStage, price, queueCapacity, transact } from '../src/ale/business.ts';
import { jobs, productIds, products, SAVE_KEY, skills, stages, trade, upgrades } from '../src/ale/catalog.ts';
import { backups, BusinessStore, decode, VERSION } from '../src/ale/save.ts';
import { plan } from '../src/ale/establishment.ts';
import { play, reconcile } from './ale-player.mjs';

const memory = entries => { const bag = new Map(entries); return { bag, getItem: k => bag.get(k) ?? null, setItem: (k, v) => bag.set(k, v), removeItem: k => bag.delete(k) }; };
/** Written by the released v0.3 page after some days of play. */
const released = { version: 2, position: { x: 400, y: 198 }, stage: 'tiki', day: 4, time: 71.25, open: true, gold: 143, stock: { ale: { units: 34, value: 2550 }, rolls: { units: 7, value: 350 }, pretzel: { units: 0, value: 0 } },
  menu: { ale: true, rolls: true, pretzel: false }, mugs: [75, 75, 0], till: 12, reputation: 61, xp: { Hospitality: 152, Commerce: 90, Brewing: 118, Management: 86 }, upgrades: ['counter', 'mugs', 'storage'],
  staff: [{ job: 'bartender', rota: false, paidDay: 3 }], lifetime: { revenue: 24300, goods: 7100, wages: 1500, capital: 15300, purchases: 8600, served: 88, missed: 4, short: 3 },
  today: { revenue: 2100, goods: 600, wages: 0, capital: 0, purchases: 1500, served: 7, missed: 0, short: 1 },
  history: [{ day: 3, revenue: 6200, goods: 1500, wages: 500, capital: 2000, purchases: 1500, served: 21, missed: 1, short: 0, closing: { inventory: 2200, units: { ale: 24, rolls: 4, pretzel: 0 }, till: 6, gold: 120 } }],
  lastOrder: 92, tutorial: 6, intro: true, reducedMotion: false, lastSeen: 1766300000000 };

/** The parts of a converted value that the older save had; anything added since must be empty. */
function kept(now, before) {
  if (Array.isArray(before)) return now.map((item, i) => kept(item, before[i]));
  if (typeof before !== 'object') return now;
  for (const key of Object.keys(now)) if (!Object.hasOwn(before, key)) assert.ok(now[key] === 0 || now[key] === true || now[key].units === 0, key + ' starts empty');
  return Object.fromEntries(Object.keys(before).map(key => [key, kept(now[key], before[key])]));
}

/** Adds something to the catalog for one test, the way a new version would, and takes it away again. */
function during(changes, body) {
  const undo = changes.map(([target, key, value]) => { const had = Object.hasOwn(target, key), old = target[key]; target[key] = value; return () => { if (had) target[key] = old; else delete target[key]; }; });
  try { body(); } finally { undo.forEach(step => step()); }
}

test('a v0.3 save opens with every value, and its original is kept', () => {
  const raw = JSON.stringify(released), storage = memory([[SAVE_KEY, raw], ['runebound-save-v1', 'other game']]), store = new BusinessStore(storage), s = store.load();
  const { version, mugs, ...rest } = released;
  for (const key of Object.keys(rest)) assert.deepEqual(['stock', 'menu', 'lifetime', 'today', 'history'].includes(key) ? kept(s[key], rest[key]) : s[key], rest[key], key);
  assert.equal(s.version, VERSION);
  assert.deepEqual(s.mugs, mugs.map(cost => ({ product: 'ale', cost })));
  assert.equal(inventoryValue(s), 2550 + 350 + 150);
  assert.deepEqual(Object.keys(s).sort(), Object.keys(fresh()).sort());
  assert.equal(storage.getItem(SAVE_KEY), raw, 'loading alone writes nothing');
  assert.ok(store.write(s) && store.write(s));
  assert.equal(storage.getItem(backups[2]), raw);
  assert.deepEqual(new BusinessStore(storage).load(), { ...s, lastSeen: JSON.parse(storage.getItem(SAVE_KEY)).lastSeen });
  assert.ok(store.reset());
  assert.deepEqual([...storage.bag], [['runebound-save-v1', 'other game']]);
});

test('played on from the converted save, the books still explain every coin', () => {
  const s = decode(JSON.stringify(released)), start = structuredClone(s), end = play({ save: s, seconds: 400 }).save, gained = key => end.lifetime[key] - start.lifetime[key];
  assert.equal(end.gold * 100 + end.till * 100, start.gold * 100 + start.till * 100 + gained('revenue') - gained('purchases') - gained('wages') - gained('capital'));
  assert.equal(inventoryValue(end), inventoryValue(start) + gained('purchases') - gained('goods'));
});

test('a new product, upgrade or skill does not disturb any earlier save', () => {
  const stout = { ...products.ale, name: 'Stout' };
  // productIds is a list made at start-up, so it is extended as well.
  for (const save of [released, { ...fresh(), gold: 77 }]) { during([[products, 'stout', stout], [upgrades, 'kettle', upgrades.mugs], [productIds, 4, 'stout']], () => {
    const s = decode(JSON.stringify(save));
    assert.ok(s, 'version ' + save.version);
    assert.equal(s.gold, save.gold);
    assert.deepEqual(s.stock.ale, save.stock.ale);
    assert.deepEqual(s.stock.stout, { units: 0, value: 0 });
    assert.equal(s.menu.stout, true);
    assert.deepEqual(s.history.map(day => day.revenue), save.history.map(day => day.revenue));
  }); productIds.length = 4; }
  assert.deepEqual(productIds, Object.keys(products));
});

test('changing prices or making storage smaller never damages a save; the extra stock is simply kept', () => {
  const s = { ...fresh(), stock: { ...fresh().stock, ale: { units: 40, value: 3000 } }, mugs: Array.from({ length: 3 }, () => ({ product: 'ale', cost: 90 })) };
  during([[trade, 'stand', { ...trade.stand, mugs: 1, storage: { drink: 10, food: 5 } }], [products, 'ale', { ...products.ale, packPrice: 5 }]], () => {
    const kept = decode(JSON.stringify(s));
    assert.equal(kept.stock.ale.units, 40);
    assert.equal(kept.mugs.length, 3);
    assert.equal(transact({ ...kept, gold: 99 }, { type: 'buy', product: 'ale' }).stock.ale.units, 40, 'no room to buy more');
    assert.equal(transact(kept, { type: 'pour' }), kept);
  });
});

test('a save with something unknown came from a newer game: it is left alone, never repaired or replaced', () => {
  const s = fresh(), blank = { units: 1, value: 1 };
  for (const change of [{ version: VERSION + 1 }, { stage: 'shack' }, { stage: 'castle' }, { upgrades: ['kettle'] }, { staff: [{ job: 'brewer', rota: true, paidDay: 0 }] },
    { stock: { ...s.stock, stout: blank } }, { menu: { ...s.menu, stout: true } }, { mugs: [{ product: 'stout', cost: 5 }] }, { xp: { ...s.xp, Logistics: 4 } }, { pantry: { ...s.pantry, honey: blank } }, { batches: [{ recipe: 'stout', units: 20, value: 900, left: 5, total: 90 }] }]) {
    const raw = JSON.stringify({ ...s, ...change }), storage = memory([[SAVE_KEY, raw]]), store = new BusinessStore(storage);
    assert.equal(store.load(), null);
    assert.equal(store.status, 'newer', JSON.stringify(change));
    assert.equal(store.write(fresh()), false);
    assert.equal(storage.getItem(SAVE_KEY), raw);
  }
});

test('nonsense is refused, whatever it looks like, and never written over', () => {
  const s = fresh();
  for (const change of [{ gold: -1 }, { gold: 1.5 }, { gold: null }, { stock: null }, { stock: { ...s.stock, ale: { units: 0, value: 50 } } }, { stock: { ...s.stock, ale: null } }, { mugs: [75] }, { mugs: [{ product: 'rolls', cost: 5 }] }, { mugs: null }, { pantry: { ...s.pantry, malt: { units: -1, value: 0 } } }, { pantry: 3 }, { batches: null }, { batches: [{ recipe: 'pale', units: 20, value: 900, left: 95, total: 90 }] }, { batches: [{ recipe: 'pale', units: 0, value: 0, left: 0, total: 90 }] }, { batches: [7] },
    { history: [null] }, { history: [{ day: 1, revenue: -5 }] }, { lifetime: [] }, { today: 7 }, { staff: [{ job: 'bartender' }] }, { staff: ['bartender'] }, { upgrades: ['mugs', 'mugs'] }, { upgrades: [4] }, { stage: 3 }, { position: null }, { xp: null }, { time: 999 }, { day: 0 }, { open: 1 }, { version: 0 }, { version: 'x' }]) {
    const raw = JSON.stringify({ ...s, ...change }), storage = memory([[SAVE_KEY, raw]]), store = new BusinessStore(storage);
    assert.equal(store.load(), null, JSON.stringify(change));
    assert.equal(store.status, 'corrupt', JSON.stringify(change));
    assert.equal(store.write(fresh()), false);
    assert.equal(storage.getItem(SAVE_KEY), raw);
  }
  for (const raw of ['', '{', '[]', '7', '"x"']) assert.equal(decode(raw), null);
});

test('establishments are data: six in order, two playable, each with a trade and a building', () => {
  assert.deepEqual(stages.map(item => item.id), ['stand', 'tiki', 'shack', 'store', 'restaurant', 'corporation']);
  assert.deepEqual(stages.filter(item => item.playable).map(item => item.id).sort(), Object.keys(trade).sort());
  for (const stage of Object.keys(trade)) assert.ok(plan({ stage, upgrades: [] }).pieces.length > 8);
  assert.equal(nextStage({ stage: 'stand' }).id, 'tiki');
  assert.equal(nextStage({ stage: 'tiki' }), undefined, 'the Shack cannot be bought yet');
  const rich = { ...fresh(), stage: 'tiki', gold: 1e6, reputation: 999 };
  assert.equal(transact(rich, { type: 'expand' }), rich);
  // The released numbers, so moving them into data changed nothing.
  const at = (stage, owned = []) => { const s = { ...fresh(), stage, upgrades: owned }; return [mugCapacity(s), queueCapacity(s), ...first.map(id => capacity(s, id)), ...first.map(id => price(s, id))]; }, first = ['ale', 'rolls', 'pretzel'];
  assert.deepEqual(at('stand'), [2, 2, 40, 20, 20, 2, 1, 2]);
  assert.deepEqual(at('tiki'), [4, 3, 60, 40, 40, 3, 1, 2]);
  assert.deepEqual(at('tiki', ['mugs', 'counter', 'storage']), [6, 4, 80, 50, 50, 3, 1, 2]);
});

test('jobs and skills in the catalog are the ones saves use', () => {
  assert.deepEqual(Object.keys(fresh().xp), [...skills]);
  assert.ok(Object.keys(jobs).includes('bartender'));
});
