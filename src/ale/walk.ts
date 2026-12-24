import type { Point } from './business.ts';
import { turn, type Facing } from './facing.ts';

/** Something that walks. Position only ever changes through velocity, so nobody jumps or turns on the spot. */
export type Walker = { point: Point; velocity: Point; facing: Facing; moving: boolean; stride: number };
const acceleration = 270;

/**
 * Walks towards a target, easing off before it. With `through` the target is a point to pass, which rounds the corner.
 * Returns true once the walker is standing on the target, or within a few steps of a point to pass.
 */
export function steer(w: Walker, target: Point, speed: number, seconds: number, through = false): boolean {
  const { point, velocity } = w, dx = target.x - point.x, dy = target.y - point.y, distance = Math.hypot(dx, dy);
  const pace = through ? speed : Math.min(speed, Math.sqrt(acceleration * distance) + 6);
  const wanted = distance ? { x: dx / distance * pace, y: dy / distance * pace } : { x: 0, y: 0 };
  const change = { x: wanted.x - velocity.x, y: wanted.y - velocity.y };
  const limit = Math.min(1, acceleration * seconds / (Math.hypot(change.x, change.y) || 1));
  velocity.x += change.x * limit;
  velocity.y += change.y * limit;
  const step = { x: velocity.x * seconds, y: velocity.y * seconds };
  const arrived = !through && distance <= Math.max(.4, Math.hypot(step.x, step.y));
  if (arrived) { step.x = dx; step.y = dy; velocity.x = velocity.y = 0; }
  point.x += step.x;
  point.y += step.y;
  const moved = Math.hypot(step.x, step.y);
  // The arriving step is under two pixels; standing from here on avoids a stray walk frame.
  w.moving = moved > .01 && !arrived;
  w.stride = w.moving ? w.stride + moved : 0;
  if (w.moving && distance > 1) w.facing = turn(step.x, step.y, w.facing);
  return arrived || (through && distance < 16);
}

export function halt(w: Walker) { w.velocity.x = w.velocity.y = 0; w.moving = false; w.stride = 0; }
