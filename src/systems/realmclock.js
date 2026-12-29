// ============================================================
// THE REALM CLOCK — one count of time for outposts and cargo
//
// Watched or away, the same function plays the time out in the same short
// slices: a shift first (food, materials and wages, then goods), then the
// road. Time away is handed to it by processTownOffline alongside the
// town's own shifts, so everything shares one offline budget and it is
// spent once.
// ============================================================
import { state } from '../core/state.js';
import { runOutposts } from './outpost.js';
import { moveCargo } from './cargo.js';

const SLICE = 60_000;

/** @param until the moment this stretch ends: now, or a point in an absence */
export function playRealms(ms, until = Date.now()) {
  if (!state.portalRealms?.since) return;
  for (let left = ms; left > 0; left -= SLICE) {
    const slice = Math.min(left, SLICE);
    runOutposts(slice);
    moveCargo(slice, until - (left - slice));
  }
}
