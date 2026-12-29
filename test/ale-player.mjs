// A simulated owner for tests and pacing measurements. It plays through the same Shop the page uses,
// one deliberate press at a time, with a person's reaction time and real walking time to the supplier.
import { brewing, collectable, fresh, employee, eligibility, finished, hiring, onHand, onShift, owns, price, provisioning, restock, inventoryValue, skillLevel } from '../src/ale/business.ts';
import { Shop } from '../src/ale/shop.ts';
import { recipes } from '../src/ale/catalog.ts';
import { counter, supplier } from '../src/ale/layout.ts';

export const seeded = seed => () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32;
export function play({ seed = 1, save = fresh(), seconds = 1800, until, hire = false, food = true, build = ['counter', 'mugs'], reaction = 1.1, trip = 5, stage = true, brew = [], visit = 4,
  attend = () => true, observe } = {}) {
  const log = { presses: 0, serves: 0, collects: 0, fills: 0, trips: 0, arrivals: [], queue: 0, waits: [], served: {}, sold: {}, batches: 0, at: {}, events: [], gold: [] };
  const seen = new Set(), dt = 1 / 20;
  let now = 0, idle = 0, away = 0, brewhouse = 0, first;
  /** What to brew next: amber while it is short, otherwise pale ale before the barrels run low. */
  const plan = s => ['amber', 'pale'].find(id => brew.includes(id) && skillLevel(s, 'Brewing') >= recipes[id].level && onHand(s, recipes[id].product) <= (id === 'amber' ? 24 : 40));
  const shop = new Shop(save, () => true, event => {
    log.events.push({ ...event, now });
    if (event.type === 'served') { log.served[event.by] = (log.served[event.by] ?? 0) + 1; log.at.sale ??= now;
      for (const [id, n] of Object.entries(event.lines)) log.sold[id] = (log.sold[id] ?? 0) + n;
      if (first && !log.at.batchPaid && ((log.sold[first.product] ?? 0) - first.sold) * price(shop.save, first.product) * 100 >= first.value) log.at.batchPaid = now; }
  }, seeded(seed));
  const place = () => brewhouse > 0 ? { point: counter, atCounter: false, atSupplier: false, nearStand: true, atStation: true } : away > 0 ? { point: supplier, atCounter: false, atSupplier: away < trip / 2, nearStand: false } : { point: counter, atCounter: true, atSupplier: false, nearStand: true };
  for (; now < seconds && !(until && until(shop)); now += dt) {
    shop.tick(dt, place());
    for (const guest of shop.traffic.guests) if (guest.role === 'customer' && !seen.has(guest.key)) { seen.add(guest.key); log.arrivals.push(now); }
    log.queue = Math.max(log.queue, shop.traffic.waiting);
    observe?.(shop, now);
    idle += dt;
    if (brewhouse > 0) {
      const before = brewhouse;
      brewhouse -= dt;
      if (before >= visit / 2 && brewhouse < visit / 2) {
        const done = finished(shop.save), next = plan(shop.save);
        if (done && collectable(shop.save)) { first ??= { product: recipes[done.recipe].product, value: done.value, sold: log.sold[recipes[done.recipe].product] ?? 0 }; shop.apply({ type: 'tap' }); log.presses++; log.batches++; log.at.batch ??= now; }
        if (next && !brewing(shop.save, next)) { shop.apply({ type: 'brew', recipe: next }); log.presses += 2; }
      }
      continue;
    }
    if (away > 0) {
      const before = away;
      away -= dt;
      if (before >= trip / 2 && away < trip / 2) {
        log.trips++;
        log.at.restock ??= now;
        // Ale first, then whichever food is out, always keeping a wage in hand.
        for (const id of food ? ['ale', 'pretzel', 'rolls'] : ['ale'])
          if (onHand(shop.save, id) <= (id === 'ale' ? 12 : 3) && !restock(shop.save, id) && shop.save.gold - (id === 'ale' ? 0 : 5) >= 8) shop.apply({ type: 'buy', product: id });
        const next = plan(shop.save);
        if (next && !provisioning(shop.save, next) && shop.save.gold >= 10) { shop.apply({ type: 'provision', recipe: next }); log.presses++; }
        if (shop.save.stock.ale.units === 0) shop.apply({ type: 'aid' });
      }
      continue;
    }
    if (!attend(now) || idle < reaction) continue;
    const s = shop.save, prompt = shop.prompt(place());
    // With someone on shift, the owner only steps in when a line forms.
    const leave = prompt.action === 'serve' && onShift(s, 'bartender') && shop.traffic.waiting < 2;
    if (prompt.available && prompt.action !== 'fill' && !leave) {
      if (shop.press(prompt.action)) { log.presses++; log[prompt.action + 's']++; idle = 0; }
      continue;
    }
    for (const id of build) if (!eligibility(s, id) && s.gold >= 15 && shop.apply({ type: 'upgrade', id })) log.at.upgrade ??= now;
    if (hire && !employee(shop.save, 'bartender')) { log.at.canHire ??= hiring(shop.save, 'bartender') ? undefined : now; if (shop.apply({ type: 'hire', job: 'bartender' })) log.at.hired = now; }
    if (stage && shop.save.stage !== 'tiki' && shop.apply({ type: 'expand' })) log.at.tiki = now;
    if (brew.length && !eligibility(shop.save, 'brewery') && shop.save.gold >= 50 && shop.apply({ type: 'upgrade', id: 'brewery' })) log.at.brewery = now;
    const next = brew.length && owns(shop.save, 'brewery') && !onlyWaiting(shop.save) ? plan(shop.save) : undefined;
    if (!shop.traffic.waiting && (collectable(shop.save) || next && !brewing(shop.save, next))) { brewhouse = visit; continue; }
    const low = onHand(shop.save, 'ale') <= 6 && !restock(shop.save, 'ale');
    const snack = food && shop.save.gold >= 20 && ['pretzel', 'rolls'].some(id => onHand(shop.save, id) === 0 && !restock(shop.save, id));
    const dry = ['ale', 'rolls', 'pretzel'].every(id => onHand(shop.save, id) === 0);
    if (!shop.traffic.waiting && (low || snack || dry || next && !provisioning(shop.save, next) && shop.save.gold >= 20)) away = trip;
  }
  return { shop, save: shop.save, log, seconds: now };
}

const onlyWaiting = s => s.batches.length > 0;

/** Stops as the books of the given number of days close: the next day has begun but nobody has been paid for it. */
export const days = count => shop => shop.save.day > count;

/** Cash, stock and till must explain each other exactly, in hundredths of gold. */
export function reconcile(s, start = { gold: 25, stock: 1500 }) {
  const l = s.lifetime;
  return {
    cash: s.gold * 100 - (start.gold * 100 + l.revenue - s.till * 100 - l.purchases - l.wages - l.capital),
    stock: inventoryValue(s) - (start.stock + l.purchases - l.goods),
  };
}
