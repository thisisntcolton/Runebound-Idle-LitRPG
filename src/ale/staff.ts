import { jobs, market, productIds } from './catalog.ts';
import { onHand, onShift, openNow, type Point, type Save } from './business.ts';
import { anchor, tap } from './establishment.ts';
import { ends } from './road.ts';
import type { Service } from './service.ts';
import { halt, steer, type Walker } from './walk.ts';

export type Duty = 'home' | 'arriving' | 'idle' | 'walking' | 'preparing' | 'serving' | 'waiting' | 'leaving';
const floor = anchor.y - 33, post: Point = { x: anchor.x + 34, y: floor };
/** In along the road, up the open west side and behind the counter. Leaving is the same way back. */
const route: Point[] = [{ x: ends.west, y: 341 }, { x: 246, y: 338 }, { x: 275, y: 214 }, { x: 318, y: floor }];
/** Seconds the owner has to take an order before the bartender does. */
const courtesy = .9;
/** Seconds the hand-over is shown. */
const handover = .55;

/** The hired bartender. Moves and works through the same order service as the merchant, and never touches money. */
export class Bartender implements Walker {
  duty: Duty = 'home';
  point: Point = { ...route[0]! };
  velocity: Point = { x: 0, y: 0 };
  facing: Walker['facing'] = 'east';
  moving = false;
  stride = 0;
  /** Seconds in the current duty. */
  clock = 0;
  private leg = 0;
  private seen = 0;
  private service: Service;
  constructor(service: Service, s: Save) {
    this.service = service;
    // After a reload in the middle of a paid shift, the bartender is simply there.
    if (onShift(s, 'bartender')) { this.duty = 'idle'; this.point = { ...post }; this.facing = 'south'; }
  }

  get present() { return this.duty !== 'home'; }
  get task() { return this.service.work.get('bartender')?.task; }
  private begin(duty: Duty) { if (this.duty !== duty) { this.duty = duty; this.clock = 0; } }

  /** Keeps a step away from the merchant, who goes wherever the player likes. */
  private aside(target: Point, merchant: Point): Point {
    const gap = target.x - merchant.x;
    if (Math.abs(gap) >= 24 || Math.abs(target.y - merchant.y) > 24) return target;
    const right = merchant.x + 24;
    return { x: right <= anchor.x + 44 ? right : merchant.x - 24, y: target.y };
  }
  private go(target: Point, seconds: number, through = false) {
    const arrived = steer(this, target, 78, seconds, through);
    if (arrived && !through) halt(this);
    return arrived;
  }

  /** Returns true when an order was handed over. */
  update(seconds: number, s: Save, merchant: Point): boolean {
    this.clock += seconds;
    const work = this.service.work.get('bartender');
    // Whoever is already in line when the day or the shift ends still gets served.
    const lastOrders = s.time >= market.closing && Boolean(this.service.next());
    const wanted = onShift(s, 'bartender') || Boolean(work) || (lastOrders && this.duty !== 'leaving' && this.present);
    if (this.duty === 'home') {
      if (!wanted) return false;
      this.point = { ...route[0]! };
      this.leg = 1;
      this.begin('arriving');
    }
    if (!wanted && this.duty !== 'leaving') { this.leg = route.length - 1; this.begin('leaving'); }
    if (wanted && this.duty === 'leaving') { this.leg = Math.min(this.leg + 1, route.length - 1); this.begin('arriving'); }
    if (this.duty === 'arriving') {
      const next = route[this.leg];
      if (next) { if (this.go(next, seconds, true)) this.leg++; }
      else if (this.go(this.aside(post, merchant), seconds)) { this.facing = 'south'; this.begin('idle'); }
      return false;
    }
    if (this.duty === 'leaving') {
      if (this.go(route[this.leg]!, seconds, this.leg > 0) && this.leg-- === 0) { halt(this); this.begin('home'); }
      return false;
    }
    if (this.duty === 'serving') {
      halt(this);
      if (this.clock < handover) return false;
      this.begin('idle');
    }
    if (!work) {
      this.seen = this.service.next() ? this.seen + seconds : 0;
      if (this.seen >= courtesy && this.service.take('bartender')) { this.seen = 0; return false; }
      if (this.go(this.aside(post, merchant), seconds)) this.facing = 'south';
      this.begin(this.moving ? 'walking' : openNow(s) && !productIds.some(id => s.menu[id] && onHand(s, id)) ? 'waiting' : 'idle');
      return false;
    }
    const place = this.service.place('bartender'), source = tap(s);
    const spot = place === 'tap' ? { x: source.x + 14, y: floor } : place === 'shelf' ? { x: anchor.x + 34, y: floor } : { x: anchor.x + 12, y: floor };
    if (!this.go(this.aside(spot, merchant), seconds)) { this.begin('walking'); return false; }
    const progress = this.service.update('bartender', seconds, jobs.bartender.slower);
    if (progress === 'served') { this.facing = 'south'; this.begin('serving'); return true; }
    if (progress === 'working') { this.facing = place === 'tap' ? source.y < floor ? 'north' : 'west' : place === 'shelf' ? 'east' : 'south'; this.begin('preparing'); }
    else { this.facing = 'south'; this.begin('waiting'); }
    return false;
  }
}
