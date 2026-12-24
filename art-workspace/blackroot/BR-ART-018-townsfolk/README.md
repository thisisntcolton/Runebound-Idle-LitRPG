# Portrait-to-world townsfolk

Living full-body proposals derived from the exact first 25 registered townsfolk portrait frames. Four-pose walk cycles for each, most with mirrored opposite side; Walter has an independently generated four-direction sheet. Do not replace dialogue portraits: these are separate world actor assets. Other roster categories, additional directions and activity/idle states remain open.

**State:** generated production candidates, geometric checks passed; no owner sign-off, in-game animation QA, gameplay edits, balance changes or deployment.

- [Manifest](manifest.json) — frame rectangles, source/portrait association, direction rows, FPS, pivots, hashes and known gaps.
- [Validation](validation.json) — dimension, alpha, nonempty and distinct-frame checks.
- [Motion preview](previews/motion-gallery.gif) — review animation at enlarged pixel scale (common preview timing, not runtime pacing).

## Animation clips

| Actor | Action | Direction coverage | Native cell | Atlas |
|---|---|---|---|---|
| Barnaby Crumbs | walk | W + mirrored E | 64×80 | [npc-001-barnaby-crumbs-walk.png](runtime/npc-001-barnaby-crumbs-walk.png) |
| Mabel Thistlewick | walk | W + mirrored E | 64×80 | [npc-002-mabel-thistlewick-walk.png](runtime/npc-002-mabel-thistlewick-walk.png) |
| Garrick Iron-Thumb | walk | W + mirrored E | 64×80 | [npc-003-garrick-iron-thumb-walk.png](runtime/npc-003-garrick-iron-thumb-walk.png) |
| Pippa Copperkettle | walk | W + mirrored E | 64×80 | [npc-004-pippa-copperkettle-walk.png](runtime/npc-004-pippa-copperkettle-walk.png) |
| Old Man Fenwick | walk | W + mirrored E | 64×80 | [npc-005-old-man-fenwick-walk.png](runtime/npc-005-old-man-fenwick-walk.png) |
| Tilly Loomwright | walk | W + mirrored E | 64×80 | [npc-006-tilly-loomwright-walk.png](runtime/npc-006-tilly-loomwright-walk.png) |
| Humphrey Gilded-Tooth | walk | W + mirrored E | 64×80 | [npc-007-humphrey-gilded-tooth-walk.png](runtime/npc-007-humphrey-gilded-tooth-walk.png) |
| Greta Turnip-Chucker | walk | W + mirrored E | 64×80 | [npc-008-greta-turnip-chucker-walk.png](runtime/npc-008-greta-turnip-chucker-walk.png) |
| Cedric Ink-Stain | walk | W + mirrored E | 64×80 | [npc-009-cedric-ink-stain-walk.png](runtime/npc-009-cedric-ink-stain-walk.png) |
| Bramwell Hogg | walk | W + mirrored E | 64×80 | [npc-010-bramwell-hogg-walk.png](runtime/npc-010-bramwell-hogg-walk.png) |
| Wanda Wick-Dipper | walk | W + mirrored E | 64×80 | [npc-011-wanda-wick-dipper-walk.png](runtime/npc-011-wanda-wick-dipper-walk.png) |
| Oswin Pebble-Kicker | walk | W + mirrored E | 64×80 | [npc-012-oswin-pebble-kicker-walk.png](runtime/npc-012-oswin-pebble-kicker-walk.png) |
| Mirella Fizz-Pot | walk | W + mirrored E | 64×80 | [npc-013-mirella-fizz-pot-walk.png](runtime/npc-013-mirella-fizz-pot-walk.png) |
| Doran Plank-Splitter | walk | W + mirrored E | 64×80 | [npc-014-doran-plank-splitter-walk.png](runtime/npc-014-doran-plank-splitter-walk.png) |
| Beatrice Spoon-Bender | walk | W + mirrored E | 64×80 | [npc-015-beatrice-spoon-bender-walk.png](runtime/npc-015-beatrice-spoon-bender-walk.png) |
| Neddy Mud-Hopper | walk | W + mirrored E | 64×80 | [npc-016-neddy-mud-hopper-walk.png](runtime/npc-016-neddy-mud-hopper-walk.png) |
| Silas Feather-Plucker | walk | W + mirrored E | 64×80 | [npc-017-silas-feather-plucker-walk.png](runtime/npc-017-silas-feather-plucker-walk.png) |
| Agatha Salt-Pinch | walk | W + mirrored E | 64×80 | [npc-018-agatha-salt-pinch-walk.png](runtime/npc-018-agatha-salt-pinch-walk.png) |
| Jasper Cork-Popper | walk | W + mirrored E | 64×80 | [npc-019-jasper-cork-popper-walk.png](runtime/npc-019-jasper-cork-popper-walk.png) |
| Nora Bell-Ringer | walk | W + mirrored E | 64×80 | [npc-020-nora-bell-ringer-walk.png](runtime/npc-020-nora-bell-ringer-walk.png) |
| Toby Barrel-Stave | walk | W + mirrored E | 64×80 | [npc-021-toby-barrel-stave-walk.png](runtime/npc-021-toby-barrel-stave-walk.png) |
| Clarissa Puddle-Jumper | walk | E + mirrored W | 64×80 | [npc-022-clarissa-puddle-jumper-walk.png](runtime/npc-022-clarissa-puddle-jumper-walk.png) |
| Rupert Cheese-Wheel | walk | E + mirrored W | 64×80 | [npc-023-rupert-cheese-wheel-walk.png](runtime/npc-023-rupert-cheese-wheel-walk.png) |
| Evelyn Quill-Snapper | walk | E + mirrored W | 64×80 | [npc-024-evelyn-quill-snapper-walk.png](runtime/npc-024-evelyn-quill-snapper-walk.png) |
| Walter Chimney-Sweep | walk | S/W/E/N | 64×80 | [npc-025-walter-chimney-sweep-walk.png](runtime/npc-025-walter-chimney-sweep-walk.png) |

## Source sheets and native contact views

- [townsfolk-1](source-art/townsfolk-1.png) — [native contact preview](previews/townsfolk-1-contact.png)
- [townsfolk-2](source-art/townsfolk-2.png) — [native contact preview](previews/townsfolk-2-contact.png)
- [townsfolk-3](source-art/townsfolk-3.png) — [native contact preview](previews/townsfolk-3-contact.png)
- [townsfolk-4](source-art/townsfolk-4.png) — [native contact preview](previews/townsfolk-4-contact.png)
- [townsfolk-5](source-art/townsfolk-5.png) — [native contact preview](previews/townsfolk-5-contact.png)
- [townsfolk-6](source-art/townsfolk-6.png) — [native contact preview](previews/townsfolk-6-contact.png)
- [townsfolk-7](source-art/townsfolk-7.png) — [native contact preview](previews/townsfolk-7-contact.png)

Source sheets are review-resolution copies of the generated art (up to 768px; originals retained in generation history). Runtime PNGs are transparent, nearest-neighbor normalized and use declared foot pivots; all rows are not necessarily final directional art. For left/right mirrors, review handedness before use. Contact/action alignment and natural loop closure still require owner/in-engine review. No code or live assets were altered.
