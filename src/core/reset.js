// ============================================================
// RESET — the rules both sides of the wire agree on
//
// A reset is only a reset if nothing can bring the old character back.
// Revisions alone cannot promise that: a device that was asleep fetches
// the current revision, sees a blank save, and helpfully uploads the one
// it still has. So every save carries the moment of the last reset it
// belongs to. A save from before that moment is refused, whoever sends
// it and however old their copy of the game is, because a client that
// has never heard of the field sends none, and none is older than any.
//
// Pure, and shared with the server.
// ============================================================
export const RESET_PHRASE = 'RESET RUNEBOUND';

/** The reset a save belongs to; 0 for a character that has never been reset. */
export function resetEpochOf(save) {
  const n = Number(save?.resetEpoch);
  return Number.isSafeInteger(n) && n > 0 ? n : 0;
}

/** Always later than the last one, even when a device's clock is not. */
export function nextResetEpoch(previous, now = Date.now()) {
  return Math.max(now, previous + 1);
}

/** Typed exactly, give or take case and stray spaces. */
export function phraseMatches(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ').toUpperCase() === RESET_PHRASE;
}
