import type { Point } from './business.ts';
import type { Facing } from './facing.ts';
import type { Walker } from './walk.ts';

/** The road runs both ways. Each direction has two lanes and keeps to its own side. */
export type Direction = -1 | 1;
export const lanes: Record<Direction, readonly number[]> = { [-1]: [303, 317], [1]: [335, 349] };
const edge = { top: 297, bottom: 357 };
/** Both ends lie beyond the drawn ground, so nobody appears or vanishes in view. */
export const ends = { west: -122, east: 954 };
export const entrance = (direction: Direction) => direction < 0 ? ends.east : ends.west;
export const gone = (x: number) => x < ends.west || x > ends.east;

/** Places a passer-by may stop for a moment, off the road. */
export const sights: readonly (Point & { facing: Facing })[] = [
  { x: 642, y: 262, facing: 'north' }, { x: 206, y: 284, facing: 'north' },
  { x: 600, y: 386, facing: 'south' }, { x: 118, y: 378, facing: 'south' },
];

export type Traveler = Walker & { direction: Direction; lane: number; pace: number };

/** Keeps a road walker in lane, behind slower people and clear of anyone crossing or standing in the way. */
export function follow(self: Traveler, others: readonly Walker[]): { y: number; speed: number } {
  let y = self.lane, speed = self.pace;
  for (const other of others) {
    if (other === self) continue;
    const ahead = (other.point.x - self.point.x) * self.direction, across = other.point.y - self.point.y;
    if (ahead < -6 || ahead > 58 || Math.abs(across) > 15) continue;
    const along = other.velocity.x * self.direction;
    if (along > 12 && Math.abs(other.velocity.y) < Math.abs(other.velocity.x)) {
      // Same way: overtake in the other lane if it is free, otherwise match pace.
      if (Math.abs(across) > 8 || ahead < 0) continue;
      const beside = lanes[self.direction].find(lane => Math.abs(lane - self.lane) > 8)!;
      const free = !others.some(o => o !== self && Math.abs(o.point.y - beside) < 9 && Math.abs(o.point.x - self.point.x) < 62);
      if (self.pace > along + 6 && free) self.lane = beside + (self.lane - nearest(self));
      else speed = Math.min(speed, ahead < 34 ? along * .8 : Math.max(along, 20));
    } else {
      // Crossing, oncoming or standing: lean around, and give way when close.
      y = self.lane + (across > 0 ? -1 : 1) * (17 - Math.abs(across));
      if (Math.abs(other.velocity.y) > 20 && ahead > 0 && ahead < 34) speed = Math.min(speed, self.pace * .35);
    }
  }
  return { y: Math.max(edge.top, Math.min(edge.bottom, y)), speed };
}
const nearest = (self: Traveler) => lanes[self.direction].reduce((a, b) => Math.abs(b - self.lane) < Math.abs(a - self.lane) ? b : a);
