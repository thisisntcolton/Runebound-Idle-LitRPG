import { boughtIds, customers, foodIds, market, orderLimit, productIds, type ProductId } from './catalog.ts';
import { onHand, onMenu, openNow, owns, patience, queueCapacity, units, type Lines, type Order, type Point, type Save } from './business.ts';
import { Arrivals } from './arrivals.ts';
import { entrance, follow, gone, lanes, sights, type Direction, type Traveler } from './road.ts';
import { halt, steer } from './walk.ts';

const lineY = 266;
const slots = [415, 471, 527, 583];
/** Closest a customer may stand to someone still being handed an order. */
const elbowRoom = 38;
/** How far along the road from a place in line a customer starts to cross over to it. */
const crossing = 46;
const maxPassersby = 8;
/** Seconds for each step after a sale. The sale itself is already committed when these begin. */
export const service = { pay: .5, receive: .5, sip: 1.6 } as const;
const standing: Point[] = [{ x: 352, y: 264 }, { x: 314, y: 268 }, { x: 370, y: 284 }, { x: 332, y: 284 }];
const seated: Point[] = [{ x: 462, y: 416 }, { x: 490, y: 416 }, { x: 526, y: 416 }, { x: 554, y: 416 }];
export const drinkingSpots = (s: Pick<Save, 'upgrades'>) => owns(s, 'seating') ? [...seated, ...standing] : standing;
type Move = 'road' | 'visiting' | 'looking' | 'joining' | 'queue' | 'serving' | 'stepping' | 'drinking' | 'leaving';
export type Guest = Traveler & {
  key: number; role: 'passerby' | 'customer'; kind: number; mode: Move;
  /** Difference from the drawn height in whole art pixels. */
  build: number;
  orderId: number; lines: Lines; waited: number; limit: number; reaction?: 'happy' | 'delighted' | 'angry';
  /** Seconds in the current mode, and seconds this customer's order has been open at the counter. */
  clock: number; ready: number; spot?: Point; sight?: typeof sights[number];
};
function enter(guest: Guest, mode: Move) { guest.mode = mode; guest.clock = 0; }

/** Something the business should know about. The books are kept elsewhere. */
export type TrafficEvent = { type: 'soldout' | 'impatient' | 'full'; kind: number } | { type: 'short'; kind: number; product: ProductId; units: number };

export class Traffic {
  guests: Guest[] = [];
  events: TrafficEvent[] = [];
  /** Orders somebody is already preparing. Those customers see it and stay. */
  readonly claimed = new Set<number>();
  private line: Guest[] = [];
  private nextGuest = 0;
  private nextOrder: number;
  private untilPasserby = 0;
  private arrivals: Arrivals | undefined;
  private random: () => number;
  constructor(lastOrder: number, random: () => number = Math.random) { this.nextOrder = lastOrder; this.random = random; }

  get passersby() { return this.guests.filter(guest => guest.role === 'passerby').length; }
  get waiting() { return this.line.length; }
  get head() { return this.line[0]; }

  order(): Order | undefined {
    const guest = this.head;
    if (guest?.mode !== 'queue' || Math.hypot(guest.point.x - slots[0]!, guest.point.y - lineY) > 2) return;
    return { id: guest.orderId, lines: guest.lines, satisfaction: Math.max(0, 1 - guest.waited / guest.limit), tips: customers[guest.kind]!.tip };
  }

  /** Accepted orders of everyone who has reached their place in line, first come first. */
  orders(): { id: number; lines: Lines; kind: number }[] {
    return this.line.filter(guest => guest.mode === 'queue').map(guest => ({ id: guest.orderId, lines: guest.lines, kind: guest.kind }));
  }

  /** Units promised to people in line. An accepted order can therefore always be filled. */
  private promised(id: ProductId) { return this.line.reduce((sum, guest) => sum + (guest.lines[id] ?? 0), 0); }

  /** What this visitor asks for, limited to what is on the menu and on hand. */
  private choose(guest: Guest, s: Save, first: boolean): Lines {
    const { likes, second, amber } = customers[guest.kind]!, lines: Lines = {};
    const free = (id: ProductId) => onMenu(s, id) ? Math.max(0, onHand(s, id) - this.promised(id)) : 0;
    const ask = (id: ProductId, count: number) => {
      const got = Math.min(count, orderLimit, free(id));
      if (got) lines[id] = got;
      if (onMenu(s, id) && got < count) this.events.push({ type: 'short', kind: guest.kind, product: id, units: count - got });
    };
    if (first) ask('ale', 1);
    else {
      const wanted = boughtIds.filter(id => this.random() < likes[id]);
      if (!wanted.length) wanted.push('ale');
      for (const id of wanted) {
        const count = 1 + Number(this.random() < (foodIds.includes(id) ? .15 : second));
        if (id !== 'ale' || !onMenu(s, 'amber') || (s.menu.ale && this.random() >= amber)) { ask(id, count); continue; }
        // A second beer changes what people drink, not how much. Without it, they settle for pale ale.
        ask('amber', count);
        if (!lines.amber) ask('ale', count);
      }
    }
    // Half of those who cannot have their first choice settle for something else.
    if (!units(lines) && this.random() < .5) {
      const fondness = (id: ProductId) => id === 'amber' ? likes.ale - .01 : likes[id];
      const other = productIds.filter(free).sort((a, b) => fondness(b) - fondness(a))[0];
      if (other) lines[other] = 1;
    }
    return lines;
  }

  complete(id: number) {
    const current = this.order(), guest = this.head;
    if (!guest || current?.id !== id) return;
    guest.reaction = current.satisfaction >= .72 ? 'delighted' : 'happy';
    this.line.shift();
    guest.ready = 0;
    halt(guest);
    guest.facing = 'north';
    enter(guest, 'serving');
  }

  /** Prefers someone who is not on the road already, so doubles rarely meet. */
  private face() {
    const all = customers.map((_, kind) => kind), absent = all.filter(kind => !this.guests.some(guest => guest.kind === kind));
    const pool = absent.length ? absent : all;
    return pool[Math.min(pool.length - 1, Math.floor(this.random() * pool.length))]!;
  }

  private person(role: Guest['role'], kind = this.face()): Guest {
    const direction: Direction = this.random() < .5 ? -1 : 1, lane = lanes[direction][Number(this.random() < .5)]!;
    return { key: ++this.nextGuest, role, kind, mode: 'road', direction, lane: lane + Math.round(this.random() * 6 - 3),
      pace: (role === 'customer' ? 74 : 58) + this.random() * (role === 'customer' ? 18 : 40), build: Math.round(this.random() * 6 - 3),
      point: { x: entrance(direction), y: lane }, velocity: { x: 0, y: 0 }, facing: direction < 0 ? 'west' : 'east', moving: false, stride: 0,
      orderId: 0, lines: {}, waited: 0, limit: 0, clock: 0, ready: 0 };
  }

  private passerby(x?: number) {
    const guest = this.person('passerby');
    if (x !== undefined) guest.point.x = x;
    guest.velocity.x = guest.pace * guest.direction;
    if (this.random() < .3) guest.sight = sights[Math.floor(this.random() * sights.length)];
    // Never step out on top of someone.
    if (this.guests.some(o => Math.abs(o.point.x - guest.point.x) < 44 && Math.abs(o.lane - guest.lane) < 9)) return;
    this.guests.push(guest);
  }

  private customer(s: Save, first: boolean) {
    const guest = this.person('customer', first ? 0 : undefined), spec = customers[guest.kind]!;
    if (first) { guest.direction = -1; guest.lane = lanes[-1][0]!; guest.point = { x: 690, y: guest.lane }; guest.facing = 'west'; }
    guest.velocity.x = guest.pace * guest.direction;
    guest.limit = spec.patience + patience(s);
    this.guests.push(guest);
  }

  update(seconds: number, s: Save, keeper?: Point) {
    const dt = Math.min(.1, seconds), open = openNow(s);
    if (dt <= 0) return;
    if (!this.arrivals) {
      // The road is already in use when the scene opens. A brand-new stand gets its first visitor at once.
      const first = s.lifetime.served === 0;
      this.arrivals = new Arrivals(this.random, 5 + this.random() * 7);
      for (const x of [60, 330, 560, 800]) this.passerby(x + this.random() * 60);
      if (first && open) this.customer(s, true);
    }
    this.untilPasserby -= dt;
    if (this.untilPasserby <= 0) {
      if (this.passersby < maxPassersby) this.passerby();
      this.untilPasserby = (s.time < market.closing ? 2.4 : 6) + this.random() * 4;
    }
    // The clock only runs while trading, and nobody sets out for a line that has no room.
    if (open && this.arrivals.update(dt, s)) {
      const bound = this.guests.filter(guest => guest.role === 'customer' && guest.mode === 'road').length;
      if (this.line.length + bound < queueCapacity(s)) this.customer(s, false);
    }
    const crowd = keeper ? [...this.guests, { point: keeper, velocity: { x: 0, y: 0 }, facing: 'south', moving: false, stride: 0 } as const] : this.guests;
    const atCounter = this.guests.find(guest => guest.mode === 'serving');
    const ordering = this.order()?.id;
    for (const guest of this.guests) {
      const mode = guest.mode;
      switch (guest.mode) {
        case 'road':
        case 'leaving': {
          const way = follow(guest, crowd as Guest[]), dir = guest.direction;
          const ahead = (x: number) => (x - guest.point.x) * dir;
          if (guest.mode === 'road' && guest.role === 'customer') {
            const tail = slots[this.line.length];
            if (!open || tail === undefined || this.line.length >= queueCapacity(s) || ahead(tail) < -crossing) {
              if (open) this.events.push({ type: 'full', kind: guest.kind });
              guest.role = 'passerby';
              break;
            }
            if (ahead(tail) <= crossing) {
              guest.lines = this.choose(guest, s, s.lifetime.served === 0 && this.nextOrder === s.lastOrder);
              if (!units(guest.lines)) {
                this.events.push({ type: 'soldout', kind: guest.kind });
                guest.reaction = 'angry';
                guest.role = 'passerby';
                enter(guest, 'road');
                break;
              }
              guest.orderId = ++this.nextOrder;
              this.line.push(guest);
              enter(guest, 'joining');
              steer(guest, { x: tail, y: lineY }, guest.pace, dt);
              break;
            }
          }
          const sight = guest.sight;
          if (sight && guest.mode === 'road' && ahead(sight.x) > 0 && ahead(sight.x) < 60) {
            guest.sight = undefined;
            if (!this.guests.some(other => other.spot === sight)) { guest.spot = sight; guest.sight = sight; enter(guest, 'visiting'); }
          }
          // Aiming well ahead turns a change of lane into a gentle drift.
          steer(guest, { x: guest.point.x + 46 * dir, y: way.y }, way.speed, dt, true);
          break;
        }
        case 'visiting':
          if (steer(guest, guest.spot!, guest.pace, dt)) { guest.facing = guest.sight!.facing; enter(guest, 'looking'); }
          break;
        case 'looking':
          halt(guest);
          if (guest.clock > 2 + guest.key % 4) { guest.spot = guest.sight = undefined; enter(guest, 'road'); }
          break;
        case 'joining':
        case 'queue': {
          const slot = slots[this.line.indexOf(guest)];
          if (slot === undefined) break;
          if (guest.mode === 'queue') guest.waited += dt;
          // Closing only stops new customers. Everyone already in line may still be served.
          if (guest.waited >= guest.limit && !this.claimed.has(guest.orderId)) {
            guest.reaction = 'angry';
            this.events.push({ type: 'impatient', kind: guest.kind });
            this.line.splice(this.line.indexOf(guest), 1);
            this.leave(guest);
            break;
          }
          const station = atCounter ? Math.max(slot, atCounter.point.x + elbowRoom) : slot;
          if (steer(guest, { x: station, y: lineY }, guest.pace + 8, dt)) {
            if (guest.mode === 'joining') enter(guest, 'queue');
            guest.facing = guest === this.head ? 'north' : 'west';
          }
          if (guest.orderId === ordering) guest.ready += dt;
          break;
        }
        case 'serving':
          halt(guest);
          if (guest.clock >= service.pay + service.receive) {
            guest.spot = drinkingSpots(s).find(spot => !this.guests.some(other => other !== guest && other.spot === spot));
            if (guest.spot) enter(guest, 'stepping'); else this.leave(guest);
          }
          break;
        case 'stepping':
          if (steer(guest, guest.spot!, guest.pace, dt)) { guest.facing = 'south'; enter(guest, 'drinking'); }
          break;
        case 'drinking':
          halt(guest);
          if (guest.clock >= service.sip * (units(guest.lines) + 1)) { guest.spot = undefined; this.leave(guest); }
          break;
      }
      if (guest.mode === mode) guest.clock += dt;
    }
    this.guests = this.guests.filter(guest => !gone(guest.point.x));
  }

  /** Heads off either way, whichever direction the visitor came from. */
  private leave(guest: Guest) {
    guest.direction = this.random() < .5 ? -1 : 1;
    guest.lane = lanes[guest.direction][Number(this.random() < .5)]!;
    guest.ready = 0;
    enter(guest, 'leaving');
  }
}
