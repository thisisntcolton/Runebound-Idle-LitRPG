export type Facing = 'south' | 'west' | 'east' | 'north';

/** Dominant axis of a vector; keeps the previous facing for a zero vector. */
export function facingFor(dx: number, dy: number, previous: Facing): Facing {
  if (!dx && !dy) return previous;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'west' : 'east') : dy < 0 ? 'north' : 'south';
}
