# IH-ART-001 — Realmfolk avatars (movement and social pilot)

Release: 0.1.0-pilot. Two starter avatar presets for the shared Idle Hub. These are original designs derived from IH-ART-000.

| Actor ID | Look | Movement preview | Social preview |
| --- | --- | --- | --- |
| ih.avatar.traveler | Deep brown hair, teal tunic, ochre scarf | [Walk](previews/traveler-walk.gif) | [Wave](previews/traveler-wave.gif) |
| ih.avatar.explorer | Auburn swept hair, plum outfit, leather belt | [Walk](previews/explorer-walk.gif) | [Wave](previews/explorer-wave.gif) |

## Runtime contract

Use the four transparent PNG atlases under runtime/. Each atlas contains 20 cells in a fixed 5 by 4 grid (720 x 640 pixels). Cell size 144 x 160; ground anchor (72,148) measured from each cell's upper left. Rows in order: south (front), west (left), east (right), north (back). Columns are zero-indexed. Directions are drawn rather than flipped.

| State | Sheet | Columns | Playback |
| --- | --- | --- | --- |
| Idle | movement | 0 | Hold |
| Walk | movement | 1,2,3,4 | 8 fps, loop |
| Wave | social | 0,1,0 | 4 fps, play once and return to idle |
| Sit | social | 2 | Hold |
| Celebrate | social | 3 | Hold |
| Interact | social | 4 | Hold |

Use the same actor origin for every clip; draw image alpha with linear filtering (not pixel-art nearest sampling). Render a separate shadow below each feet anchor. For movement, match clip cadence to actual speed and stop in idle when the actor stops; do not use the artwork as authority for movement, collisions, interaction radius or advancement. Use the actual facing row. For seated avatars use furniture alignment authored later. Do not mirror asymmetric clothing. Avoid replaying a wave on every update; trigger once and return to idle. Reduced-motion mode should use static poses while preserving input and gameplay.

## Contents and reproducibility

- source/: four high-quality alpha-preserving WebP review masters, with original generations retained separately in ChatGPT Library.
- runtime/: four normalized fixed-cell alpha PNG atlases.
- previews/: four contact sheets and four movement/wave GIFs for checking silhouettes, cadence and directions.
- manifest.json: stable IDs, frame rectangles, source crops, ground anchors, head-anchor hints, clip contract and SHA-256 hashes.
- validation.json: source component counts, bounds and alignment results.
- scripts/export.mjs: regenerate normalized atlases, previews, manifest and geometry report from the committed review masters. Run `node scripts/export.mjs` from this directory with Node.js and ImageMagick 7 (magick on PATH).

All four source sheets contain 20 substantive separated silhouettes. All 80 normalized cells fit the grid and have thresholded opaque ground anchors within 2 px of y=148; distinct exported-frame hashes number 80. These are geometry checks, not an anatomical motion or game integration test.

## Known limits and next pass

- Two fixed starter costumes only; not an interchangeable wardrobe. No independent hair, complexion, accessory, clothing or body rig layers.
- Walk is a four-pose pilot. Some side stride poses are similar; front and back may repeat the leading leg. Adjust gait and additional transition frames before calling it a finished fluid locomotion set.
- Wave uses two authored poses. Idle, sit, interact and celebrate are holds; no drawn breathing, sprint, seated entry/exit or full social gestures yet.
- Head/ground positions are geometric hints, not a tested attachment system; sitting positions need furniture-specific verification.
- No browser integration, actual networked avatar, physical device testing or deployment has occurred. The next pass should standardize more body shapes, then produce matching wardrobe layers and shared pose/attachment contracts.
