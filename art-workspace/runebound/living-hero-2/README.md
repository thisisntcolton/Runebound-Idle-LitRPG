# Living Hero 2.0 — RB-ART-004R / RB-UI-002

**Runebound · approved painted armory direction · first production art milestone**

The earlier RB-ART-004 articulated paper doll was visually inconsistent at Hero Sheet scale. This pack establishes a cohesive high-detail hero, matching the owner's approved Colt concept. It is intentionally not an automatic drop-in replacement for every saved character or equipment combination. No gameplay systems, save formats, stats or live game files are changed.

## Contents

- `source/approved-concept.webp`: the owner's approved visual target.
- `runtime/armory.webp`: separately painted empty stone armory scene, 1400 × 933.
- Five full-body transparent painted idle views of Colt: the exact demonstrated kit (bronze helmet, iron chest, empty legs, steel boots, bronze blade; no jewelry), helmet hidden, steel chest equipped, steel chest with helmet hidden, and no equipment (tunic, trousers and shoes). All share a common 1280 × 960 canvas and floor pivot (610, 910).
- Six individually drawn sword attack poses for the original iron-chest/bronze-helmet sample only. Presentational timing 860 ms total. No inferred combat result. The normalized source sheet includes all poses.
- Twelve painted three-quarter head studies. These are style and proportional references, not interchangeable modular face art; no exact mapping to the old appearance indices yet.
- `icons/`: thirteen reused exact item icons from the existing art workspace; no new item definitions. `preview/items.json` uses the existing item IDs and registry gear bonuses captured for the previous hero preview.
- `preview/`: standalone seven-slot equipment UI, responsive armory, in-memory item inventory, try-on and explicit equip/unequip, item comparison, helmet toggle on supported kits, appearance art review, unarmored sample, restore sample, attack playback, reduced motion handling, keyboard Escape to close/cancel. No game API or storage access. Unpainted combinations display an explicit missing-art message rather than pretend to wear different gear.
- `geometry.json`, `manifest.json`, export and build scripts, pose review, integration guide. Original generated PNGs are in the owner's saved images; the repo includes compressed masters and runtime WebP.

## Review

From the pack root:

```sh
python3 -m http.server 8765
```

Open `http://localhost:8765/preview/`. Alternatively, `node build-preview.cjs <destination.html>` builds a single self-contained HTML for review without a server. No package or game installation is required for the preview; the optional export uses Node + sharp. `preview/check.cjs` is a targeted browser check and needs Playwright plus a working Chromium installation; use `CHROMIUM_PATH` if necessary.

This preview shows real item bonus arithmetic, **not** the user's total damage/HP/accuracy/defense calculations. The name, title, level and initial gear deliberately mirror the user's reference screenshot; there is no access to a real player's data.

## Limits / release gate

These are coherent full-body raster paintings. They are not a universal rig, layered armor set, finished customizable face system or complete combat sprite pack. Steel no-helmet has slightly different silver hair styling; use it as a review candidate, and lock the exact head silhouette for future modular layers. Fine edge differences between generated frames are expected; the poses are not runtime skeletal interpolation. Attack art is a six-pose hand-painted-style preview, not final smooth combat choreography. Do not replace other players' appearances with Colt, use a wrong outfit, auto-unlock a class from art, or ship the sample preview as the real character editor.

See [INTEGRATION.md](docs/INTEGRATION.md) for the next concrete production stages and Codex handoff.
