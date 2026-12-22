import { customers, market } from './catalog.ts';
import { openNow, patience, queueCapacity, type Order, type Point, type Save } from './business.ts';

const road = 322, exitLane = 350, right = 856, left = -32, lineY = 266;
const slots = [415, 471, 527, 583];
type Move = 'road' | 'joining' | 'queue' | 'exit-lane' | 'leaving';
export type Guest = {
  key: number; orderId: number; kind: number; point: Point; mode: Move;
  shopping: boolean; quantity: 1 | 2; waited: number; limit: number; reaction?: 'happy' | 'delighted' | 'angry';
};
function move(position: Point, target: Point, speed: number, seconds: number) {
  const distance = Math.hypot(target.x - position.x, target.y - position.y), step = speed * seconds;
  if (distance <= step) { Object.assign(position, target); return true; }
  position.x += (target.x - position.x) * step / distance;
  position.y += (target.y - position.y) * step / distance;
  return false;
}

export class Traffic {
  guests: Guest[] = [];
  private line: Guest[] = [];
  private nextGuest = 0;
  private nextOrder: number;
  private untilSpawn = .35;
  private first = true;
  constructor(lastOrder: number, random: () => number = Math.random) { this.nextOrder = lastOrder; this.random = random; }
  private random: () => number;

  get waiting() { return this.line.length; }
  get head() { return this.line[0]; }

  order(): Order | undefined {
    const guest = this.head;
    if (guest?.mode !== 'queue' || Math.hypot(guest.point.x - slots[0]!, guest.point.y - lineY) > 2) return;
    return { id: guest.orderId, quantity: guest.quantity, satisfaction: Math.max(0, 1 - guest.waited / guest.limit),
      tips: customers[guest.kind]!.tip };
  }

  complete(id: number) {
    const current = this.order(), guest = this.head;
    if (!guest || current?.id !== id) return;
    guest.reaction = current.satisfaction >= .72 ? 'delighted' : 'happy';
    this.line.shift();
    guest.mode = 'exit-lane';
  }

  private spawn(open: boolean, s: Save) {
    const first = this.first && open;
    const kind = first ? 0 : Math.min(customers.length - 1, Math.floor(this.random() * customers.length));
    const spec = customers[kind]!;
    const chance = Math.min(.97, .68 + Math.min(.16, s.reputation * .012) + (s.upgrades.includes('signs') ? .14 : 0) + (s.stage === 'tiki' ? .08 : 0));
    const shopping = open && (first || this.random() < chance);
    if (first) this.first = false;
    this.guests.push({ key: ++this.nextGuest, orderId: 0, kind, point: { x: first ? 541 : right, y: road },
      mode: 'road', shopping, quantity: first || this.random() >= spec.second ? 1 : 2,
      waited: 0, limit: spec.patience + patience(s) });
  }

  update(seconds: number, s: Save) {
    const dt = Math.min(.1, seconds), open = openNow(s);
    if (dt <= 0) return;
    this.untilSpawn -= dt;
    if (this.untilSpawn <= 0 && this.guests.length < 11) {
      this.spawn(open, s);
      const base = !open ? 5.3 : s.time < market.afternoon ? 2.65 : s.time < market.evening ? 1.85 : 2.35;
      this.untilSpawn = Math.max(1.45, base - Math.min(.45, s.reputation * .024)) + this.random() * .55;
    }
    for (const guest of this.guests) {
      switch (guest.mode) {
        case 'road': {
          const tail = slots[this.line.length];
          if (open && guest.shopping && tail !== undefined && this.line.length < queueCapacity(s) &&
            guest.point.x >= tail - 2 && guest.point.x - 91 * dt <= tail) {
            guest.orderId = ++this.nextOrder;
            guest.mode = 'joining';
            this.line.push(guest);
          } else guest.point.x -= 91 * dt;
          break;
        }
        case 'joining':
        case 'queue': {
          const slot = slots[this.line.indexOf(guest)];
          if (slot === undefined) break;
          if (guest.mode === 'queue') guest.waited += dt;
          if (!open || guest.waited >= guest.limit) {
            guest.reaction = open ? 'angry' : undefined;
            this.line.splice(this.line.indexOf(guest), 1);
            guest.mode = 'exit-lane';
          } else {
            const gap = Math.hypot(guest.point.x - slot, guest.point.y - lineY);
            // Advance vertically before closing gaps; a new order becomes actionable only at its station.
            const target = guest.mode === 'joining' && guest.point.y > lineY ? { x: guest.point.x, y: lineY } : { x: slot, y: lineY };
            if (move(guest.point, target, 102, dt) && gap <= 12) guest.mode = 'queue';
          }
          break;
        }
        case 'exit-lane':
          if (move(guest.point, { x: guest.point.x, y: exitLane }, 107, dt)) guest.mode = 'leaving';
          break;
        case 'leaving': guest.point.x -= 108 * dt; break;
      }
    }
    this.guests = this.guests.filter(guest => guest.point.x >= left);
  }
}
