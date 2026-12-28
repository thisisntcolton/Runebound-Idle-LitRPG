# PR-ART-002 validation and integration gate

**Date:** 2026-12-28  
**Status:** art exported, geometry and file integrity checked; runtime integration not performed.

## Assets and machine checks

Run `node scripts/validate.mjs` from this folder (Node.js and ImageMagick 7 required). The check reopens decoded files, verifies each recorded SHA-256/byte count/dimension, checks exact catalog enemy IDs, achievement IDs and 30 item names, validates sprite cell rects and contact-frame indices, and checks that each normalized cell has nonempty alpha and a fully transparent border. No repeat alpha masks among actor frames; this does not certify motion quality.

- 19 source masters, 69 runtime files, 19 review samples: 107 hashed image/GIF files.
- 207 checked atlas / standalone cells: 130 distinct creature/boss frames, 61 static prop/outpost/NPC/item/emblem/trophy cells and 16 effect frames.
- Five enemies, 30 inventory icons and five achievement emblems reconciled with CATALOG.md; all 3 proposed NPC kits, 3 outpost stages, 16 props, 4 FX clips represented.
- All source files remain full-resolution unchanged; separate normalized lossless WebP atlases and individual PNGs. Atlas cells have a common transparent border. Render original transparent art on a background using alpha compositing (hidden RGB outside alpha may appear odd in an uncomposited viewer).
- Five ordinary/ boss stage and work/hub scenes exported to 1280×720; scene anchors in manifest are normalized and proposed.
- Warden trophy was checked on neutral background and had a disconnected fragment from adjacent source badge. The reproducible export clears just that small alpha region, leaving source intact. Corrected Forged in Fire emblem replaces the draft silhouettes.

## Visual review

Look in `previews/`: environment overview, creature roster, five full-motion GIFs, four FX GIFs, NPC pairs, three outpost sizes, inventory at 48px and 128px, props, trophy/emblems, and two isolated actor placement samples. All five actor sheets were rendered on a neutral matte and visually inspected. Visual emphasis: species identity, distinct anticipation/contact/settle, consistent apparent scale, readable icon silhouettes, clean transparency. Scene compositions are offline art mocks; not screenshots of actual Runebound.

## Budget

Runtime bundle roughly 8.6 MiB if everything is downloaded. A single ordinary actor atlas costs approximately 0.55–0.75 MiB; the arena is ~0.13 MiB. Boss atlas ~1.6 MiB plus its ~0.17 MiB background. Source and previews are deliberately not runtime downloads. Lazy load the current realm and encounter instead of preloading every atlas, and measure first entry on actual devices.

## Limits / review required

- General animations have five frames for idle, approach, attack and defeat rather than the longer aspirational targets in ART-PRODUCTION. Guard is two poses, hurt three. Warden has five-frame special, three-frame preview telegraph/cooldown/stagger clips, five-frame defeat. They are drawn poses, not movement of a static portrait; timing/event mapping is still a suggested contract. More in-betweens or bespoke secondary attacks can be added after integration review. No separate independent right-facing frames: this is a left-facing enemy pack, not a four-direction map actor pack.
- Minor foot-position jitter or body detail variation is possible because these are generated poses, despite shared actor scale and baseline. Wraith has five core pixels touching the source split in the cast/windup region; runtime padding is clear, cast still readable, but review soft glow trim in motion. Some original item/achievement art extends near source boundaries; icon exports verified clear at edges. NPC bodies/busts are static; no work or walk cycles commissioned in this ticket.
- Source art and props are flattened, not independent lighting/parallax layers. Outposts contain baked furnace light and static smoke; do not interpret them as active work. The hub splash/journal derivatives reuse the hub; the existing world-atlas crop in PR-ART-001 remains canonical.
- Neither actual hero scale nor event sync is verified in the game. Per-actor height ratios, stage positions, role IDs and item slugs are proposed art contracts. Do not treat them as game registry changes.
- Runtime WebP decode, mobile stage crop, accessibility, reduced motion, live hit timing and FPS must be tested on the actual feature branch. No game was launched; no gameplay tests run, and no code/saves/main/deployment modified. Do not mark integrated until Codex verifies the import.
