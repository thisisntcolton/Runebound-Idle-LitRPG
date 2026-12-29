import { drinkIds, foodIds, productIds, type JobId, type ProductId } from './catalog.ts';
import { filled, mugCapacity, plateTime, pourTime, type Command, type Lines, type Save } from './business.ts';
import type { Traffic } from './traffic.ts';

export type WorkerId = 'merchant' | JobId;
/** Work in hand. Without an order it is pouring ahead. Never saved: finished pours are already in the books. */
export type Work = {
  order?: number; lines: Lines;
  /** Food still to plate; for an order, drinks come from the counter and are worked out each time. */
  food: ProductId[];
  /** Units still to get ready, drinks first, and filled mugs set aside for this order. */
  need: ProductId[]; mugs: number;
  task?: { product: ProductId; elapsed: number; length: number };
};
export type Place = 'tap' | 'shelf' | 'counter';
export type Progress = 'working' | 'waiting' | 'served' | 'lost' | 'done' | 'none';
const list = (lines: Lines, ids = productIds) => ids.flatMap(id => Array.from({ length: lines[id] ?? 0 }, () => id));
const drinks = (lines: Lines) => drinkIds.reduce((sum, id) => sum + (lines[id] ?? 0), 0);

/**
 * The one path from an accepted order to a sale. An order belongs to at most one worker, and the sale itself is a
 * single command that the books accept once per order.
 *
 * Nobody owns a mug. Each time work moves on, the mugs on the counter are shared out again from the front of the
 * line, so a later order can never sit on a mug that an earlier one needs, and dropped work leaves nothing reserved.
 */
export class Service {
  readonly work = new Map<WorkerId, Work>();
  private traffic: Traffic;
  private save: () => Save;
  private commit: (command: Command) => boolean;
  constructor(traffic: Traffic, save: () => Save, commit: (command: Command) => boolean) { this.traffic = traffic; this.save = save; this.commit = commit; }

  /** First order in line that nobody has taken. */
  next() { return this.traffic.orders().find(order => !this.traffic.claimed.has(order.id)); }

  take(worker: WorkerId): boolean {
    const order = this.next();
    if (!order || this.work.get(worker)?.order !== undefined) return false;
    this.traffic.claimed.add(order.id);
    this.work.set(worker, { order: order.id, lines: order.lines, food: list(order.lines, foodIds), need: [], mugs: 0 });
    this.share();
    return true;
  }

  /** Fills the empty mugs before anyone asks. */
  pourAhead(worker: WorkerId): boolean {
    const s = this.save(), need: ProductId[] = [], planned = (id: ProductId) => need.filter(item => item === id).length;
    if (this.work.has(worker)) return false;
    // An even mix of what is on the menu, so whoever comes next probably finds theirs ready.
    while (s.mugs.length + need.length < mugCapacity(s)) {
      const left = drinkIds.filter(id => s.stock[id].units > planned(id)), wanted = left.filter(id => s.menu[id]);
      const next = (wanted.length ? wanted : left).sort((a, b) => filled(s, a) + planned(a) - filled(s, b) - planned(b))[0];
      if (!next) break;
      need.push(next);
    }
    if (!need.length) return false;
    this.work.set(worker, { lines: {}, food: [], need, mugs: 0 });
    return true;
  }

  /** Puts work down. Poured mugs stay on the counter for whoever comes next. */
  drop(worker: WorkerId) {
    const work = this.work.get(worker);
    if (work?.order !== undefined) this.traffic.claimed.delete(work.order);
    this.work.delete(worker);
    this.share();
  }

  /** Where the next step happens. */
  place(worker: WorkerId): Place {
    const product = this.work.get(worker)?.need[0];
    return !product ? 'counter' : foodIds.includes(product) ? 'shelf' : 'tap';
  }

  private byOrder() { return [...this.work.values()].filter(work => work.order !== undefined).sort((a, b) => a.order! - b.order!); }

  /** Sets the filled mugs aside, first in line first, and works out what each order still lacks. */
  private share() {
    const s = this.save(), free = Object.fromEntries(drinkIds.map(id => [id, filled(s, id)])) as Record<ProductId, number>;
    for (const work of this.byOrder()) {
      const missing: ProductId[] = [];
      work.mugs = 0;
      for (const id of drinkIds) {
        const wanted = work.lines[id] ?? 0, got = Math.min(wanted, free[id]);
        free[id] -= got;
        work.mugs += got;
        for (let i = got; i < wanted; i++) missing.push(id);
      }
      work.need = [...missing, ...work.food];
      // Someone else filled the mug this pour was for. Nothing has left the barrel yet.
      if (work.task && work.task.product !== work.need[0]) work.task = undefined;
    }
  }

  /** A later order may only fill mugs that no earlier one will want. */
  private mugsAllow(work: Work) {
    return work.order === undefined || this.byOrder().filter(other => other.order! <= work.order!)
      .reduce((sum, other) => sum + drinks(other.lines), 0) <= mugCapacity(this.save());
  }

  /**
   * Empties one mug back into its barrel when the counter is full of drinks that nobody up to this order wants.
   * Without it, mugs of pale ale poured ahead would keep an amber drinker waiting for good.
   */
  private makeRoom(work: Work): boolean {
    const s = this.save();
    if (work.order === undefined || s.mugs.length < mugCapacity(s) || !this.mugsAllow(work)) return false;
    const spare = (id: ProductId, last: number) => filled(s, id) - this.byOrder().filter(other => other.order! <= last).reduce((sum, other) => sum + (other.lines[id] ?? 0), 0);
    const product = drinkIds.filter(id => spare(id, work.order!) > 0).sort((a, b) => spare(b, Infinity) - spare(a, Infinity))[0];
    return Boolean(product && this.commit({ type: 'unpour', product }));
  }

  update(worker: WorkerId, seconds: number, slower = 1): Progress {
    let work = this.work.get(worker);
    if (!work) return 'none';
    if (work.order !== undefined) {
      const orders = this.traffic.orders(), next = this.next();
      if (!orders.some(order => order.id === work!.order)) { this.drop(worker); return 'lost'; }
      // Somebody left an earlier order behind. Only the front of the line can be served, so take that one first.
      if (next && next.id < work.order) { this.drop(worker); this.take(worker); work = this.work.get(worker)!; }
    }
    this.share();
    const product = work.need[0];
    if (!product) {
      if (work.order === undefined) { this.drop(worker); return 'done'; }
      const order = this.traffic.order();
      if (order?.id !== work.order || !this.commit({ type: 'serve', order })) return 'waiting';
      this.drop(worker);
      this.traffic.complete(order.id);
      return 'served';
    }
    const drink = drinkIds.includes(product);
    if (drink && this.save().stock[product].units && this.makeRoom(work)) this.share();
    const s = this.save();
    if (drink && (!s.stock[product].units || s.mugs.length >= mugCapacity(s) || !this.mugsAllow(work))) {
      work.task = undefined;
      if (work.order === undefined) { this.drop(worker); return 'done'; }
      return 'waiting';
    }
    work.task ??= { product, elapsed: 0, length: (drink ? pourTime(s) : plateTime) * slower };
    work.task.elapsed += seconds;
    if (work.task.elapsed < work.task.length) return 'working';
    work.task = undefined;
    if (drink && !this.commit({ type: 'pour', product })) return 'waiting';
    if (work.order === undefined) work.need.shift();
    else {
      if (!drink) work.food.shift();
      this.share();
    }
    return 'working';
  }
}
