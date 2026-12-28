# PR-ART-001 validation and review

## Source and runtime checks

- 15 source masters generated; 4 district scenes + 1 atlas + 10 alpha sheets.
- 18 illustrated build pads visibly inspected (9 + 3 + 3 + 3); 18 proposed anchors/indices and pad bounds included. All existing plot indices remain 0–8.
- 6 atlas realm motifs visually verified; 6 exact thumbnail crops.
- 10 source sprite sheets have alpha transparency. Alpha analysis uses threshold 24/255 to locate significant art. Optimized row and column divisions have zero core overlap for all ten sheets. All 86 identified cells populated.
- Normalized every cell with unchanged aspect ratio up to pixel rounding (transparent padded square); ground-pivot assets bottom-centered, VFX/icons center-anchored. Preserved common source scale for the home/realm gates. Every exported cell has a fully transparent one-pixel perimeter, no empty cells, uniform dimensions and unique ID/rect.
- Visually inspected source art composited over neutral olive backdrop; now inspected runtime atlas contact sheet. Full-color original art retained. Preview composites show all 18 plots filled with example sprites, roads and bottom exits remain unobstructed. Illustrative scenes only, not claimed as live UI.
- VFX two short clips of four distinct frames each; idle GIF assembled at 180ms/frame for illustrative review. Runtime timing proposed in manifest.
- WebP background and thumbnail exports optimize size; original PNG artwork remains under source. Inventory icons 128×128 with transparent padding; small icon legibility should be verified in actual UI.
- Runtime QA performed using ImageMagick and Node asset analysis; validation is **asset-only**. No game builds, browser playthrough, real phone or frame-rate benchmarks were run. No actual save, balance, gameplay, main, deployment or schema changes.

## Acceptance gate

Owner reviews original visuals and populated previews. Codex must import the exact selected live-compatible assets during M1/M2 and test responsive view, old saves, accessibility, navigation, reduced motion, tile/anchor alignment, exact authoritative operations. Never use a source collage as a flattened player-state map. Never claim later world packs or living NPC animation are already finished.
