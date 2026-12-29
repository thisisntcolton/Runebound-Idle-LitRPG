import { access, readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import { assets, derive, digest, manifests, registryFile, render, textures as listTextures } from '../tools/ale-import-art.mjs';
import { characters, characterId, items, merchant, modules, portrait, sprite, textures } from '../src/ale/art/registry.ts';
import { carried, enjoying, frameAt, guestPose, MerchantAnimator } from '../src/ale/animation.ts';
import { fresh, mugCapacity, startPosition, transact } from '../src/ale/business.ts';
import { customers, upgrades } from '../src/ale/catalog.ts';
import { anchor, depthOf, plan, requiredTextures, stockProps, stockYard } from '../src/ale/establishment.ts';
import { behindCounter, blocked, collision, counter, near, supplier } from '../src/ale/layout.ts';
import { stockSlots } from '../src/ale/stock.ts';
import { drinkingSpots, service, Traffic } from '../src/ale/traffic.ts';

const all = Object.keys(upgrades);
const subsets = Array.from({ length: 2 ** all.length }, (_, mask) => all.filter((_, i) => mask >> i & 1));
const directions = ['south', 'west', 'east', 'north'];

test('registry matches the committed manifests and every texture matches its declared checksum', async () => {
  const m = await manifests(), sheets = await listTextures(m);
  assert.equal(await readFile(registryFile, 'utf8'), render(derive(m, sheets)), 'run node tools/ale-import-art.mjs');
  assert.equal(sheets.length, 31);
  for (const sheet of sheets) {
    const file = assets + '/' + sheet.file, png = await readFile(file);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [sheet.width, sheet.height], sheet.file);
    if (sheet.sha256) assert.equal(await digest(file), sheet.sha256, sheet.file);
  }
});

test('the whole library is registered and every rectangle and clip frame lies inside its sheet', () => {
  assert.equal(Object.keys(modules).length, 128);
  assert.equal(Object.keys(items).length, 128);
  assert.equal(Object.values(items).filter(item => item.world).length, 112);
  assert.equal(Object.keys(characters).length, 7);
  for (const r of [...Object.values(modules), ...Object.values(items).flatMap(i => i.world ? [i.icon, i.world] : [i.icon])]) {
    const sheet = textures[r.texture];
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.width <= sheet.width && r.y + r.height <= sheet.height, JSON.stringify(r));
  }
  for (const item of Object.values(items)) assert.deepEqual([item.icon.width, item.icon.height], [32, 32]);
  for (const actor of [merchant, ...Object.values(characters)]) {
    const sheet = textures[actor.texture], count = sheet.width / actor.width * sheet.height / actor.height;
    for (const [name, clip] of Object.entries(actor.clips)) {
      assert.equal(clip.frames.length, clip.durations.length, name);
      assert.ok(clip.frames.every(frame => Number.isInteger(frame) && frame >= 0 && frame < count), name);
    }
  }
  for (const action of ['idle', 'walk', 'pour', 'serve']) for (const d of directions) assert.ok(merchant.clips[action + '-' + d]);
  for (const customer of customers) for (const action of ['idle', 'walk', 'order', 'receive', 'drink', 'pay'])
    for (const d of directions) assert.ok(characters[characterId(customer.art)].clips[action + '-' + d]);
});

test('page icons and upgrade thumbnails resolve', async () => {
  const page = await readFile('ale-to-empire.html', 'utf8');
  const ids = [...page.matchAll(/data-item="([^"]+)"/g)].map(match => match[1]);
  assert.ok(ids.length >= 9);
  for (const id of ids) assert.ok(items[id], id);
  for (const upgrade of Object.values(upgrades)) assert.ok(modules[upgrade.art], upgrade.art);
  for (const [, file] of page.matchAll(/src="\.\/(assets\/[^"]+)"/g)) await access('public/' + file);
  for (const c of customers) assert.match(sprite(portrait(characterId(c.art))), /--w:40px/);
});

test('clips fit, clamp and loop on time', () => {
  const pour = merchant.clips['pour-north'], idle = merchant.clips['idle-south'];
  assert.equal(frameAt(pour, 0, 400), pour.frames[0]);
  assert.equal(frameAt(pour, 399, 400), pour.frames[3]);
  assert.equal(frameAt(pour, 9999, 400), pour.frames[3]);
  assert.equal(frameAt(idle, 1499), idle.frames[0]);
  assert.equal(frameAt(idle, 1500), idle.frames[1]);
  assert.equal(frameAt(idle, 2300), idle.frames[0]);
});

test('merchant animation follows play: walk, pour toward the tap, release, then face customers', () => {
  const a = new MerchantAnimator(), step = { seconds: .05, moved: { x: 0, y: 0 }, toTap: { x: -20, y: -40 }, greet: true, still: false };
  assert.equal(a.update({ ...step, moved: { x: -5, y: 0 } }).clip, 'walk-west');
  assert.equal(a.update(step).clip, 'idle-west', 'pushing against a wall must not walk in place');
  const pour = { elapsed: .3, duration: .6 };
  assert.equal(a.update({ ...step, pour }).clip, 'pour-north');
  a.serve();
  const seen = Array.from({ length: 8 }, () => a.update({ ...step, pour }));
  assert.equal(seen[0].clip, 'serve-south');
  assert.ok(seen.some(p => p.frame === merchant.clips['serve-south'].frames[merchant.releaseFrame]), 'mug is released before pouring resumes');
  assert.equal(seen.at(-1).clip, 'pour-north');
  a.serve();
  assert.equal(a.update({ ...step, moved: { x: 0, y: 5 } }).clip, 'walk-south', 'moving cancels the gesture');
  for (let i = 0; i < 10; i++) a.update(step);
  a.serve();
  const frames = Array.from({ length: 12 }, () => a.update(step));
  assert.deepEqual([...new Set(frames.map(p => p.clip))], ['serve-south', 'idle-south']);
});

function lifecycle(save, quantityRoll) {
  const traffic = new Traffic(0, () => quantityRoll), log = [];
  let id, key, sold = 0, before;
  for (let i = 0; i < 60 * 60; i++) {
    traffic.update(1 / 60, save);
    key ??= traffic.guests.find(g => g.role === 'customer')?.key;
    const guest = traffic.guests.find(g => g.key === key);
    if (!guest) { if (before) break; continue; }
    const pose = guestPose(guest);
    if (before) assert.ok(Math.hypot(guest.point.x - before.x, guest.point.y - before.y) < 2.2, 'teleported in ' + guest.mode);
    if (before && !guest.moving) assert.ok(Math.hypot(guest.point.x - before.x, guest.point.y - before.y) < 2, 'slid in ' + guest.mode);
    assert.equal(pose.clip.startsWith('walk'), guest.moving, 'walk frames exactly when moving');
    before = { ...guest.point };
    const entry = guest.mode + ':' + pose.clip;
    if (log.at(-1) !== entry) log.push(entry);
    const order = traffic.order();
    if (order && id === undefined && guest.ready > 1.2) { id = order.id; sold++; traffic.complete(id); traffic.complete(id); }
  }
  assert.ok(!log.some(entry => /^(road|joining|stepping):idle/.test(entry)), 'idle flicker in ' + log.join(' '));
  return { log, sold };
}

test('a customer walks in, orders, waits, pays, receives, steps aside, drinks and leaves without skipping', () => {
  for (const save of [fresh(), { ...fresh(), upgrades: ['seating'] }, { ...fresh(), stage: 'tiki', upgrades: all }]) {
    const { log, sold } = lifecycle({ ...save, lifetime: { ...save.lifetime } }, .5);
    assert.equal(sold, 1);
    const milestones = ['road:walk-west', 'joining:walk-', 'queue:order-north', 'queue:idle-north', 'serving:pay-north',
      'serving:receive-north', 'stepping:walk', 'drinking:drink-south', 'leaving:walk-'];
    let index = -1;
    for (const step of milestones) {
      const next = log.findIndex((entry, i) => i > index && entry.startsWith(step));
      assert.ok(next > index, step + ' missing or out of order in ' + log.join(' '));
      index = next;
    }
  }
});

test('customers never overlap at the counter and never share a drinking spot', () => {
  let x = 91;
  const traffic = new Traffic(0, () => ((x = Math.imul(x, 1664525) + 1013904223 >>> 0) / 2 ** 32));
  const save = { ...fresh(), stage: 'tiki', upgrades: all, reputation: 60 };
  save.stock.ale.units = 1e6;
  let drinks = 0;
  for (let i = 0; i < 60 * 1500; i++) {
    traffic.update(1 / 60, save);
    const order = traffic.order(), serving = traffic.guests.find(g => g.mode === 'serving'), head = traffic.head;
    if (serving && head) assert.ok(Math.hypot(head.point.x - serving.point.x, head.point.y - serving.point.y) >= 37);
    const spots = traffic.guests.flatMap(g => g.spot ? [g.spot] : []);
    assert.equal(new Set(spots).size, spots.length);
    drinks = Math.max(drinks, traffic.guests.filter(g => g.mode === 'drinking').length);
    for (const g of traffic.guests) if (carried(g)) assert.ok(['stepping', 'drinking'].includes(g.mode));
    if (order) traffic.complete(order.id);
  }
  assert.ok(drinks >= 1);
  assert.ok(service.pay + service.receive <= 1, 'the counter must clear quickly');
});

test('playback never changes the books: one sale, one payment', () => {
  let s = transact(transact(fresh(), { type: 'pour' }), { type: 'pour' });
  const traffic = new Traffic(s.lastOrder, () => .9);
  while (!traffic.order()) traffic.update(.05, s);
  const order = traffic.order();
  s = transact(s, { type: 'serve', order });
  traffic.complete(order.id);
  const books = JSON.stringify(s);
  for (let i = 0; i < 400; i++) { traffic.update(.05, s); traffic.guests.forEach(g => guestPose(g)); }
  assert.equal(JSON.stringify(s), books);
  assert.equal(transact(s, { type: 'serve', order }), s);
});

test('every upgrade combination on both stages keeps the working routes open and has valid modules', () => {
  const walkable = (walls, from, to) => {
    const step = 4, key = p => p.x + ',' + p.y, seen = new Set([key(from)]), queue = [from];
    for (const p of queue) {
      if (near(p, to, 6)) return true;
      for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const n = { x: p.x + dx, y: p.y + dy };
        if (!seen.has(key(n)) && !blocked(n, walls)) { seen.add(key(n)); queue.push(n); }
      }
    }
    return false;
  };
  for (const stage of ['stand', 'tiki']) for (const owned of subsets) {
    const state = { stage, upgrades: owned }, walls = collision(state), name = stage + ' ' + owned.join();
    for (const point of [startPosition, counter, supplier]) assert.ok(!blocked(point, walls), name);
    // The two-key route: along the working lane, then straight down to the supplier.
    for (let x = 275; x <= anchor.x + 40; x++) assert.ok(!blocked({ x, y: 196 }, walls), name + ' lane ' + x);
    for (let y = 196; y <= supplier.y; y++) assert.ok(!blocked({ x: 275, y }, walls), name + ' path ' + y);
    for (const piece of plan(state).pieces) assert.ok(modules[piece.id] && Number.isFinite(depthOf(piece)), piece.id);
  }
  for (const stage of ['stand', 'tiki']) for (const owned of [[], all]) {
    const walls = collision({ stage, upgrades: owned });
    assert.ok(walkable(walls, startPosition, { x: 400, y: 264 }), 'front of the counter stays reachable');
    assert.ok(walkable(walls, startPosition, supplier));
  }
  assert.ok(behindCounter(counter) && !behindCounter({ x: anchor.x, y: anchor.y + 10 }));
});

test('each upgrade visibly changes both establishments', () => {
  for (const stage of ['stand', 'tiki']) for (const id of all)
    assert.notDeepEqual(plan({ stage, upgrades: [id] }), plan({ stage, upgrades: [] }), stage + ' ' + id);
  assert.notDeepEqual(plan({ stage: 'stand', upgrades: [] }), plan({ stage: 'tiki', upgrades: [] }));
});

test('world stock and the Stock panel mirror the save', () => {
  for (const [units, kegs] of [[0, 0], [1, 1], [20, 1], [21, 2], [80, 4]])
    assert.equal(stockProps({ ...fresh(), stage: 'tiki', upgrades: all, stock: { ...fresh().stock, ale: { units, value: 0 } } }).filter(p => p.id.endsWith('upright_sealed_keg')).length, kegs);
  const s = { ...fresh(), upgrades: ['mugs', 'storage'], mugs: [{ product: 'ale', cost: 75 }], till: 7 };
  const props = stockProps(s);
  assert.equal(props.filter(p => p.id.endsWith('pale_ale')).length, 1);
  assert.equal(props.filter(p => p.id.endsWith('empty_pewter_mug')).length, mugCapacity(s) - 1);
  assert.deepEqual(stockSlots(s).map(slot => slot.count), [20, 0, 0, 1, 3, 7, 25]);
  for (const slot of stockSlots(s)) assert.ok(items[slot.item]);
  assert.ok(stockYard(s).x > stockYard(fresh()).x, 'the yard moves aside for the rack');
  for (const id of requiredTextures()) assert.ok(textures[id]);
});

test('food on the counter follows the shelf, and an empty plate marks a sold-out dish', () => {
  const s = fresh(), ids = () => stockProps(s).map(p => p.id);
  assert.equal(ids().filter(id => id.endsWith('empty_wooden_plate')).length, 2);
  s.menu.rolls = false;
  s.stock.pretzel = { units: 14, value: 1120 };
  assert.equal(ids().filter(id => id.endsWith('empty_wooden_plate')).length, 0);
  assert.equal(ids().filter(id => id.endsWith('pretzel')).length, 2);
});

test('eating uses one unit after another and never a mug pose for food alone', () => {
  const guest = { kind: 0, mode: 'drinking', facing: 'south', lines: { ale: 1, pretzel: 1 }, clock: .1, key: 1 };
  assert.equal(enjoying(guest).product, 'ale');
  assert.match(guestPose(guest).clip, /^drink/);
  assert.equal(carried(guest), undefined);
  guest.clock = service.sip + .1;
  assert.equal(carried(guest).product, 'pretzel');
  assert.doesNotMatch(guestPose(guest).clip, /drink|receive/);
  assert.doesNotMatch(guestPose({ ...guest, mode: 'stepping', lines: { rolls: 1 } }).clip, /receive/);
});
