export type Facing = 'south' | 'west' | 'east' | 'north';

/** Dominant axis of a vector; keeps the previous facing for a zero vector. */
export function facingFor(dx: number, dy: number, previous: Facing): Facing {
  if (!dx && !dy) return previous;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'west' : 'east') : dy < 0 ? 'north' : 'south';
}

/** Like facingFor, but a walker on a curve only turns once the new axis clearly leads. */
export function turn(dx: number, dy: number, previous: Facing): Facing {
  const sideways = previous === 'west' || previous === 'east';
  const across = Math.abs(dx), along = Math.abs(dy);
  if (sideways ? along > across * 1.35 : along > across / 1.35) return dy < 0 ? 'north' : 'south';
  return dx < 0 ? 'west' : dx > 0 ? 'east' : previous;
}
