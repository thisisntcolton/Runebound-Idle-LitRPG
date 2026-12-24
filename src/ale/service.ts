import { foodIds, productIds, type JobId, type ProductId } from './catalog.ts';
import { mugCapacity, plateTime, pourTime, type Command, type Lines, type Save } from './business.ts';
import type { Traffic } from './traffic.ts';

export type WorkerId = 'merchant' | JobId;
/** Work in hand. Without an order it is pouring ahead. Never saved: finished pours are already in the books. */
export type Work = {
  order?: number; lines: Lines;
  /** Units still to get ready, and drinks set aside for this order. */
  need: ProductId[]; mugs: number;
  task?: { product: ProductId; elapsed: number; length: number };
};
export type Place = 'tap' | 'shelf' | 'counter';
export type Progress = 'working' | 'waiting' | 'served' | 'lost' | 'done' | 'none';
const list = (lines: Lines) => productIds.flatMap(id => Array.from({ length: lines[id] ?? 0 }, () => id));

/**
 * The one path from an accepted order to a sale. An order belongs to at most one worker, a filled mug is set aside
 * for at most one order, and the sale itself is a single command that the books accept once per order.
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
    this.work.set(worker, { order: order.id, lines: order.lines, need: list(order.lines), mugs: 0 });
    return true;
  }

  /** Fills the empty mugs before anyone asks. */
  pourAhead(worker: WorkerId): boolean {
    const s = this.save(), count = Math.min(mugCapacity(s) - s.mugs.length, s.stock.ale.units);
    if (this.work.has(worker) || count <= 0) return false;
    this.work.set(worker, { lines: {}, need: Array.from({ length: count }, () => 'ale' as const), mugs: 0 });
    return true;
  }

  /** Puts work down. Poured mugs stay on the counter for whoever comes next. */
  drop(worker: WorkerId) {
    const work = this.work.get(worker);
    if (work?.order !== undefined) this.traffic.claimed.delete(work.order);
    this.work.delete(worker);
  }

  /** Where the next step happens. */
  place(worker: WorkerId): Place {
    const product = this.work.get(worker)?.need[0];
    return !product ? 'counter' : foodIds.includes(product) ? 'shelf' : this.spareMugs() > 0 ? 'counter' : 'tap';
  }

  private spareMugs() { return this.save().mugs.length - [...this.work.values()].reduce((sum, work) => sum + work.mugs, 0); }

  /** Earlier orders get the mugs first, so two workers can never each hold half of what both need. */
  private mugsAllow(work: Work) {
    if (work.order === undefined) return true;
    const earlier = [...this.work.values()].filter(other => other.order !== undefined && other.order <= work.order!);
    return earlier.reduce((sum, other) => sum + (other.lines.ale ?? 0), 0) <= mugCapacity(this.save());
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
    // Filled mugs that nobody has set aside are used at once.
    while (work.order !== undefined && work.need[0] === 'ale' && !work.task && this.spareMugs() > 0) { work.mugs++; work.need.shift(); }
    const product = work.need[0];
    if (!product) {
      if (work.order === undefined) { this.drop(worker); return 'done'; }
      const order = this.traffic.order();
      if (order?.id !== work.order || !this.commit({ type: 'serve', order })) return 'waiting';
      this.drop(worker);
      this.traffic.complete(order.id);
      return 'served';
    }
    const s = this.save(), drink = product === 'ale';
    if (drink && (!s.stock.ale.units || s.mugs.length >= mugCapacity(s) || !this.mugsAllow(work))) {
      work.task = undefined;
      if (work.order === undefined) { this.drop(worker); return 'done'; }
      return 'waiting';
    }
    work.task ??= { product, elapsed: 0, length: (drink ? pourTime(s) : plateTime) * slower };
    work.task.elapsed += seconds;
    if (work.task.elapsed < work.task.length) return 'working';
    work.task = undefined;
    if (drink) {
      if (!this.commit({ type: 'pour' })) return 'waiting';
      if (work.order !== undefined) work.mugs++;
    }
    work.need.shift();
    return 'working';
  }
}
