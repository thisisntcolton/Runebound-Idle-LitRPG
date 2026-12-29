// ============================================================
// WHICH GAME CAN HOLD WHICH SAVE
//
// Shared by the client and the server.
//
// Until protocol 2, loading a town whose plot list was not exactly nine
// long threw the list away and started again. A page from before that,
// left open in a tab, must therefore never be handed a longer town — and
// must never be allowed to save over one. It cannot say what it is, so a
// client that says nothing is taken to be one of those. Protocol 3 knows
// about the portal realms, and protocol 4 about the Age of Dominion.
// Each of those keeps a field that an older client would drop on Ascension.
// ============================================================

/** What this build is. Raise it when an older build would damage a save. */
export const CLIENT_PROTOCOL = 4;

/** The nine parcels every Hearthwick starts with. Indexes 0-8, forever. */
export const FIRST_PLOTS = 9;
/** Districts bring the town to eighteen. Nothing past that is a real save. */
export const MAX_TOWN_PLOTS = 18;

/** The oldest client that can load a town of this many plots unharmed. */
export function protocolForPlots(count) {
  return Number(count) > FIRST_PLOTS ? 2 : 0;
}

/**
 * A client from before the portal realms keeps their field while it plays
 * but drops it on Ascension: outpost, cargo and first clears with it. So
 * once somebody has been through the door, only a client that knows about
 * the door may hold or write the save.
 */
export const portalSince = save => { const n = Number(save?.portalRealms?.since); return Number.isFinite(n) && n > 0 ? n : 0; };

const stamp = v => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : 0; };
/** The same, for specialists, the Guild and the workshops. */
export const dominionSince = save => stamp(save?.dominion?.since);

/** The oldest client that can hold a save with these in it. */
export function protocolFor({ plots = 0, since = 0, dominion = 0 }) {
  if (Number(dominion) > 0) return 4;
  return Number(since) > 0 ? 3 : protocolForPlots(plots);
}

export function plotCountOf(save) {
  const plots = save?.town?.plots;
  return Array.isArray(plots) ? plots.length : 0;
}

/** Shown as is by clients too old to know the code that comes with it. */
export const UPDATE_MESSAGE = 'Runebound has been updated. Reload this page to keep syncing. Your progress here is safe.';
