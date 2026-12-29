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
// A clip may give `first`, the number of its first frame counted along the
// rows, instead of `row`. Frames then run on over the end of a row.
//
// Beyond the four every sheet needs, an enemy may also have:
//   approach    walking on                 special   a heavier blow, with its own contact
//   telegraph   the windup before one      guard     shut, held on its last frame
//   cooldown    spent, held on its last frame
// Without them the ordinary attack and the idle stand in.
//
// `contact` is the frame that shows the blow landing. Frames before it are
// fitted to the wait the engine is already running; it appears when the
// engine reports the hit.
// ============================================================

/** RB-ART-002 and RB-ART-003: eight frames across, one clip to a row, facing left. */
const beast = (id, cell = 128, scale = 1) => ({ sheet: `battle/${id}.png`, cell: [cell, cell], size: [cell * 8, cell * 4], pivot: [cell / 2, Math.round(cell * .90625)], scale, faces: 'left', clips: {
  idle: { row: 0, durations: [120, 120, 120, 120, 120, 120], loop: true },
  attack: { row: 1, durations: [90, 100, 110, 70, 80, 90, 100, 110], contact: 3 },
  hurt: { row: 2, durations: [60, 80, 90, 100] },
  defeat: { row: 3, durations: [80, 90, 100, 120, 140, 160, 400] },
} });
/** PR-ART-002's four ordinary creatures: five frames across, clips running on over rows. */
const forged = (file, scale) => ({ sheet: `battle/${file}.webp`, cell: [256, 256], size: [1280, 1280], pivot: [128, 236], scale, faces: 'left', clips: {
  idle: { first: 0, durations: [180, 160, 200, 160, 180], loop: true },
  approach: { first: 5, durations: [125, 125, 125, 125, 125] },
  attack: { first: 10, durations: [115, 140, 170, 100, 180], contact: 3 },
  guard: { first: 15, durations: [140, 240] },
  hurt: { first: 17, durations: [100, 130, 170] },
  defeat: { first: 20, durations: [140, 160, 180, 200, 550] },
} });

/** Enemy id -> sheet. Aurelion keeps the look it has until the new one is approved. */
export const battleActors = {
  slime: beast('slime'), boar: beast('boar'), rat: beast('rat'),
  goblin: beast('goblin'), wolf: beast('wolf'), ent: beast('ent', 192),
  bat: beast('bat'), skeleton: beast('skeleton'), spider: beast('spider', 192),
  orc: beast('orc', 192), golem: beast('golem', 192), wyvern: beast('wyvern', 192),
  drake: beast('drake', 192), knight: beast('knight', 192),
  repo_clerk: beast('repo_clerk'), repo_bailiff: beast('repo_bailiff'), repo_auditor: beast('repo_auditor', 256),
  the_vigil: beast('the_vigil', 384, .88),
  pr_emberforge_cinder_mite: forged('cinder-mite', .78), pr_emberforge_basalt_shell: forged('basalt-shell', .92),
  pr_emberforge_forge_wraith: forged('forge-wraith', .92), pr_emberforge_brass_jackal: forged('brass-jackal', .88),
  pr_emberforge_crucible_warden: { sheet: 'battle/crucible-warden.webp', cell: [320, 320], size: [1600, 1920], pivot: [160, 296], scale: .92, faces: 'left', clips: {
    idle: { first: 0, durations: [180, 160, 200, 160, 180], loop: true },
    approach: { first: 5, durations: [125, 125, 125, 125, 125] },
    attack: { first: 10, durations: [115, 140, 170, 100, 180], contact: 3 },
    telegraph: { first: 15, durations: [200, 220, 230] },
    special: { first: 15, durations: [170, 190, 190, 140, 200], contact: 3 },
    cooldown: { first: 20, durations: [200, 240, 240] },
    hurt: { first: 23, durations: [110, 150] },
    defeat: { first: 25, durations: [150, 180, 200, 230, 600] },
  } },
};
/** Drawn hero bodies by class id, or 'default'. Empty until RB-ART-004: the player's own look is the one that is drawn. */
export const battleHeroes = {};

/** Painted arenas. Only the one being fought in is ever fetched. */
export const battleStages = {
  ...Object.fromEntries(['meadow', 'forest', 'caves', 'peaks', 'dragonspire', 'repo_camp', 'deep', 'vigil', 'street'].map(id => [id, `battle/${id}.png`])),
  rift: 'locations/mystic-rift.png',
  emberforge: 'realms/crucible-depths.webp', sanctum: 'realms/warden-sanctum.webp',
};

export const REQUIRED_CLIPS = ['idle', 'attack', 'hurt', 'defeat'];

/** Where a clip's nth frame is on its sheet. */
export function framePlace(art, clip, n) {
  if (clip.first === undefined) return { row: clip.row, column: n };
  const across = Math.floor(art.size[0] / art.cell[0]), at = clip.first + n;
  return { row: Math.floor(at / across), column: at % across };
}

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
    const last = framePlace(art, clip, frames - 1);
    if (!(last.row >= 0) || (last.column + 1) * art.cell[0] > art.size[0] || (last.row + 1) * art.cell[1] > art.size[1]) bad(`${name} runs off the sheet`);
    if (['attack', 'special'].includes(name) && !(clip.contact > 0 && clip.contact < frames)) bad(name + ' needs a contact frame after its first');
  }
  return problems;
}
