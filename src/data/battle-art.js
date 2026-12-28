// ============================================================
// BATTLE ART — what the arena may draw, and where it comes from
//
// Presentation only. Nothing here is a stat, and a missing entry is never
// an error: the arena falls back to the portrait or icon the game already
// shows for that enemy, moved as a stand-in.
//
// To add an approved sheet, copy it under public/assets/runebound/runtime/
// battle/ and add an entry. checkBattleArt() (run by the tests) refuses an
// entry that could not be drawn.
//
//   slime: {
//     sheet: 'battle/slime.png',      // under ART_ROOT
//     cell: [128, 128],               // one frame, in pixels
//     size: [768, 640],               // whole sheet, in pixels
//     pivot: [64, 116],               // where the feet touch the ground
//     scale: 1,                       // size on the stage at 1x
//     faces: 'left',                  // the way it is drawn
//     clips: {
//       idle:   { row: 0, durations: [120, 120, …], loop: true },
//       attack: { row: 1, durations: [90, 110, 70, …], contact: 3 },
//       hurt:   { row: 2, durations: [60, 90, 90] },
//       defeat: { row: 3, durations: [90, 120, 160, 400] },   // holds its last frame
//     },
//   }
//
// `contact` is the frame that shows the blow landing. Frames before it are
// fitted to the wait the engine is already running; it appears when the
// engine reports the hit.
// ============================================================

/** Enemy id -> sheet. Empty until RB-ART-002 is delivered. */
export const battleActors = {};
/** Drawn hero bodies by class id, or 'default'. Empty until RB-ART-002. */
export const battleHeroes = {};

/** Existing approved scenes. Places without one use a plain painted ground. */
export const battleStages = {
  meadow: 'locations/sunlit-meadow',
  forest: 'locations/gloomroot-forest',
  rift: 'locations/mystic-rift',
};

export const REQUIRED_CLIPS = ['idle', 'attack', 'hurt', 'defeat'];

/** Problems with one manifest entry, as sentences. Empty means it can be drawn. */
export function checkBattleArt(id, art) {
  const problems = [], bad = text => problems.push(`${id}: ${text}`);
  const pair = v => Array.isArray(v) && v.length === 2 && v.every(n => Number.isFinite(n) && n >= 0);
  if (typeof art?.sheet !== 'string' || !/^[\w/-]+\.(png|webp)$/.test(art.sheet)) bad('needs a sheet path');
  for (const key of ['cell', 'size', 'pivot']) if (!pair(art?.[key])) bad(`needs ${key} as [x, y]`);
  if (!(art?.scale > 0)) bad('needs a scale');
  if (!['left', 'right'].includes(art?.faces)) bad('needs faces: left or right');
  if (problems.length) return problems;
  if (art.pivot[0] > art.cell[0] || art.pivot[1] > art.cell[1]) bad('pivot is outside its cell');
  for (const name of REQUIRED_CLIPS) if (!art.clips?.[name]) bad(`has no ${name} clip`);
  for (const [name, clip] of Object.entries(art.clips || {})) {
    if (!clip) continue;
    const frames = clip.durations?.length || 0;
    if (!frames || clip.durations.some(ms => !(ms > 0))) { bad(`${name} needs a duration for each frame`); continue; }
    if (frames * art.cell[0] > art.size[0] || !(clip.row >= 0) || (clip.row + 1) * art.cell[1] > art.size[1]) bad(`${name} runs off the sheet`);
    if (name === 'attack' && !(clip.contact > 0 && clip.contact < frames)) bad('attack needs a contact frame after its first');
  }
  return problems;
}
