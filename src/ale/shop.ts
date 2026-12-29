import { customers, drinkIds, jobs, market, productIds, products, recipes, type ProductId } from './catalog.ts';
import { advance, collectable, describe, employee, finished, mugCapacity, onHand, openNow, transact, type Command, type Lines, type Point, type Save } from './business.ts';
import { Service, type WorkerId } from './service.ts';
import { Bartender } from './staff.ts';
import { Traffic } from './traffic.ts';

export type ShopEvent =
  | { type: 'served'; by: WorkerId; payment: number; lines: Lines }
  | { type: 'missed'; reason: 'soldout' | 'impatient' | 'full'; who: string }
  | { type: 'short'; who: string; product: ProductId }
  | { type: 'brewed'; product: ProductId; units: number }
  | { type: 'canceled' | 'shift' | 'unpaid' | 'day' };
export type Prompt = { action: 'serve' | 'collect' | 'fill' | 'supplier' | 'tap' | 'brew' | 'wait'; text: string; available: boolean };
export type Whereabouts = { point: Point; atCounter: boolean; atSupplier: boolean; nearStand: boolean; atStation?: boolean };

/** The running business: everything that happens while time passes, with no knowledge of the page or the canvas. */
export class Shop {
  save: Save;
  readonly traffic: Traffic;
  readonly service: Service;
  readonly bartender: Bartender;
  private persist: (next: Save) => boolean;
  private report: (event: ShopEvent) => void;
  private refusedDay = 0;

  constructor(save: Save, persist: (next: Save) => boolean, report: (event: ShopEvent) => void, random: () => number = Math.random) {
    this.save = save;
    this.persist = persist;
    this.report = report;
    this.traffic = new Traffic(save.lastOrder, random);
    this.service = new Service(this.traffic, () => this.save, command => this.apply(command));
    this.bartender = new Bartender(this.service, save);
  }

  apply(command: Command): boolean {
    const next = transact(this.save, command);
    if (next === this.save || !this.persist(next)) return false;
    this.save = next;
    return true;
  }

  prompt({ atCounter, atSupplier, nearStand, atStation }: Whereabouts): Prompt {
    const { save: s, service } = this;
    if (atCounter) {
      const work = service.work.get('merchant'), next = service.next();
      if (work?.order !== undefined) return { action: 'wait', available: false, text: work.need.length
        ? (work.task ? 'Preparing ' : 'Waiting for mugs: ') + describe(work.lines) : 'Ready for the next in line' };
      if (next) return { action: 'serve', available: true, text: 'Serve ' + describe(next.lines) };
      if (work) return { action: 'wait', available: false, text: 'Filling mugs' };
      if (s.till) return { action: 'collect', available: true, text: 'Collect ' + s.till + ' gold' };
      if (drinkIds.some(id => s.stock[id].units) && s.mugs.length < mugCapacity(s)) return { action: 'fill', available: true, text: 'Fill the mugs ahead' };
      const empty = productIds.every(id => !onHand(s, id));
      return { action: 'wait', available: false, text: this.traffic.claimed.size ? 'The bartender has this order'
        : empty ? 'Restock at the supplier' : openNow(s) ? 'Waiting for customers' : 'Closed' };
    }
    if (atSupplier) return { action: 'supplier', available: true, text: 'Trade with supplier' };
    if (atStation) {
      const done = finished(s), count = collectable(s);
      return done && count ? { action: 'tap', available: true, text: 'Collect ' + count + ' ' + products[recipes[done.recipe].product].many } : { action: 'brew', available: true, text: 'Open the brewing station' };
    }
    return { action: 'wait', available: false, text: nearStand ? 'Step behind the counter' : 'Approach the stand or cart' };
  }

  /** One deliberate press. Preparing, pouring and handing over then run by themselves. */
  press(action: Prompt['action']): boolean {
    if (action === 'serve') {
      if (this.service.work.get('merchant')?.order === undefined) this.service.drop('merchant');
      return this.service.take('merchant');
    }
    if (action === 'fill') return this.service.pourAhead('merchant');
    if (action === 'collect') return this.apply({ type: 'collect' });
    if (action === 'tap') return this.apply({ type: 'tap' });
    return false;
  }

  tick(seconds: number, where: Whereabouts) {
    const ready = Boolean(finished(this.save)), night = advance(this.save, seconds), done = finished(this.save);
    if (done && !ready) this.report({ type: 'brewed', product: recipes[done.recipe].product, units: done.units });
    if (night) {
      this.persist(this.save);
      this.report({ type: 'day' });
      // The owner reads the report before anyone is paid for the new day.
      return;
    }
    this.clockIn();
    this.traffic.update(seconds, this.save, where.point);
    for (const event of this.traffic.events.splice(0)) {
      const who = customers[event.kind]!.name;
      if (event.type === 'short') {
        if (this.apply({ type: 'missed', short: event.units })) this.report({ type: 'short', who, product: event.product });
      } else if (this.apply({ type: 'missed' })) this.report({ type: 'missed', reason: event.type, who });
    }
    if (this.service.work.has('merchant')) {
      if (!where.atCounter) { this.service.drop('merchant'); this.report({ type: 'canceled' }); }
      else {
        const till = this.save.till, lines = this.traffic.order()?.lines ?? {};
        if (this.service.update('merchant', seconds) === 'served') this.report({ type: 'served', by: 'merchant', payment: this.save.till - till, lines });
      }
    }
    const till = this.save.till, lines = this.traffic.order()?.lines ?? {};
    if (this.bartender.update(seconds, this.save, where.point)) this.report({ type: 'served', by: 'bartender', payment: this.save.till - till, lines });
  }

  /** Starts a paid shift when there is enough of the day left to be worth a wage. */
  private clockIn() {
    const s = this.save, person = employee(s, 'bartender');
    if (!person?.rota || person.paidDay === s.day || !openNow(s) || market.closing - s.time < jobs.bartender.minimumShift) return;
    if (this.apply({ type: 'shift', job: 'bartender' })) this.report({ type: 'shift' });
    else if (this.refusedDay !== s.day && s.gold < jobs.bartender.wage) { this.refusedDay = s.day; this.report({ type: 'unpaid' }); }
  }
}
