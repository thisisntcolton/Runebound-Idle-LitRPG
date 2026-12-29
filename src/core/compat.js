// ============================================================
// WHICH GAME CAN HOLD WHICH SAVE
//
// Shared by the client and the server.
//
// Until protocol 2, loading a town whose plot list was not exactly nine
// long threw the list away and started again. A page from before that,
// left open in a tab, must therefore never be handed a longer town — and
// must never be allowed to save over one. It cannot say what it is, so a
// client that says nothing is taken to be one of those.
// ============================================================

/** What this build is. Raise it when an older build would damage a save. */
export const CLIENT_PROTOCOL = 2;

/** The nine parcels every Hearthwick starts with. Indexes 0-8, forever. */
export const FIRST_PLOTS = 9;
/** Districts bring the town to eighteen. Nothing past that is a real save. */
export const MAX_TOWN_PLOTS = 18;

/** The oldest client that can load a town of this many plots unharmed. */
export function protocolForPlots(count) {
  return Number(count) > FIRST_PLOTS ? 2 : 0;
}

export function plotCountOf(save) {
  const plots = save?.town?.plots;
  return Array.isArray(plots) ? plots.length : 0;
}

/** Shown as is by clients too old to know the code that comes with it. */
export const UPDATE_MESSAGE = 'Runebound has been updated. Reload this page to keep syncing. Your progress here is safe.';
