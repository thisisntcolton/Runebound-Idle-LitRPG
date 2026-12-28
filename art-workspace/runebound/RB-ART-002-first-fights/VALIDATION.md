# RB-ART-002 — export verification

Date: 2026-12-28 · source code checked from main `7cd81fecc799218c5e8d68c1d1541f6a2deda41c`.

## Passed

- Visual review of nine generated master images, cell segmentation overlays, actor motion and stage mockups. Verified recognizable Slime, Boar, Wolf, neutral hero and left/right battle orientation; no baked shadows or labels. Source rows have separated alpha bounds.
- Exactly **117** distinct nonempty actor frames (42 hero and 25 each enemy); exactly **54** distinct, nonempty FX frames. Actor frames have unoccupied transparent border pixels and 35 unused atlas slots remain transparent.
- Seven hero rows share the required eight-column 128×128 grid. Six aligned layer/mask sheets have 252 active cells total and no border spill; exact exclusive pixel partition of 169,951 visible flat hero pixels across body, outfit, hair and weapon-hand, verified with original RGBA values. Grip/angle metadata exists for all 42 and the selected grip lands on visible hand-layer alpha. The latter is a geometry check, not proof of anatomical accuracy.
- All nine source masters, PNG runtime sheets and backgrounds, 10 previews, effects and weapon files have checked exact byte size, decoded dimensions and SHA-256 matching the manifest.
- Native 1536×512 scene exports preserve the 3:1 aspect ratio.
- Four actor registry candidates pass the exact `checkBattleArt` from the current main source. The neutral hero candidate is deliberately review-only.
- Two 64×64 weapon overlays are byte-identical to the approved bronze and iron sword item illustrations. They are reused, not new weapons.

## How to reproduce

Export from the masters with Node.js 20+, the `sharp` image package and ImageMagick 7 (`magick` available on PATH).

```sh
node scripts/build.mjs
node scripts/validate.mjs /absolute/path/to/current/src/data/battle-art.js
```

If running outside the game's module environment, supply a temporary .mjs copy of the exact existing module. The machine-readable results are in `validation.json`. Rebuilding with a different image codec version can produce different hashes; the committed manifest corresponds to the committed exports, not all future tool versions.

## Limits and handoff

- This is a game-art delivery, not a modified or tested game. We did not run a browser, combat simulation, performance benchmark, mobile device, accessibility or save test. Mockups use the artwork and authored animation timings only.
- Normalization aligns the bottom baseline with a common pivot, except intentionally elevated wolf contact frames. Minor hand-drawn silhouette drift or foot motion is possible. Motion quality and timing need user review in actual game.
- Hero masks and manually placed hand anchors are a pilot, not a complete modular avatar editor. Tint selections can include small edge/shadow pixels or omit shaded areas. Neither all palette choices nor alternate hair/face/body combinations are approved or tested; fallback to the existing customized portrait until a combination is verified. The face/pose has minor differences across the two generated master sheets.
- Weapon overlay hand alignment was inspected in the preview, not in a renderer. The current renderer has no layered hero or sprite-based effects support yet. The full-body flat sheet must **not** replace customized heroes globally. Other weapon families/gear, pets and class-specific poses belong to subsequent production.
- No separate advance/walk clip is needed for this stationary side-view pilot. Drawn strikes are fitted to actual events. No directional exploration sheets, other enemy species or new class art are claimed.
- Runtime PNGs include a 256-colour palette for optimized scenes; high-resolution source masters are preserved. Only current encounter art should load, not the full bundle. Initial load targets still need measurement on device.
