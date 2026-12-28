# BR-DEPTHS-ART-001 — export and review checks

The machine-readable result is `validation.json`. Run `node scripts/validate.mjs` from this folder with Node and ImageMagick 7.

- 25 art, preview and design file SHA-256 digests and sizes match the manifest.
- All 134 atlas rectangles are in bounds and disjoint; pivots are in bounds. 64 opaque cells, 69 nonempty transparent cells, one intentionally empty shoreline mask.
- All 446,464 runtime atlas pixels have alpha 0 or 255. Sprite/FX cells have transparent cell boundaries.
- 384 ordered horizontal/vertical terrain variation edge pairs match exactly across 12 materials. This tests the outer pixels, not artistic absence of repetition or cross-material transition quality.
- Each of four FX clips has four distinct frames and positive frame durations; the GIF has four frames.
- All 563 proposed traversable layout tiles are reachable from the entrance; the descend tile is reachable. Bridge-deck labels are included; water and void are excluded.
- All ten chapter palettes reference existing art; the proposed checkpoint candidates are exactly 5 and 10.
- Assembled preview, sprite cuts and chapter swatches visually inspected. Raw source cuts are tracked; no opaque source boundaries intersect the detected cuts in the static sprite sheets.

**Not verified:** runtime map generator, collision with props or character radius, scene loading, dynamic lighting, exact engine sprite scale, animation feel in motion with Gruk, controllers, mobile devices, persistence, progression, combat or deployment. The assembly and palette are art previews, not screenshots of a running game. Source swatches produced the four variations per material; the 16 wall and bank edge masks were derived from those swatches. This is an environment pack, not a completed Depths build.
