# Distinct frontier bosses — locomotion pilot

Four frontier bosses reference their existing sprite artwork. Side/three-quarter motion plus mirrored east. Additional legacy boss motions are in BR-ART-005-creatures. Boss attack windups, encounter telegraphs, hurt/death and other directions remain open.

**State:** generated production candidates, geometric checks passed; no owner sign-off, in-game animation QA, gameplay edits, balance changes or deployment.

- [Manifest](manifest.json) — frame rectangles, source/portrait association, direction rows, FPS, pivots, hashes and known gaps.
- [Validation](validation.json) — dimension, alpha, nonempty and distinct-frame checks.
- [Motion preview](previews/motion-gallery.gif) — review animation at enlarged pixel scale (common preview timing, not runtime pacing).

## Animation clips

| Actor | Action | Direction coverage | Native cell | Atlas |
|---|---|---|---|---|
| Bristleback | walk | W + mirrored E | 96×96 | [bristleback-walk.png](runtime/bristleback-walk.png) |
| The Broodmother | walk | W + mirrored E | 96×96 | [broodmother-walk.png](runtime/broodmother-walk.png) |
| Copperback Guardian | walk | W + mirrored E | 96×96 | [copperback-guardian-walk.png](runtime/copperback-guardian-walk.png) |
| The Forgotten Sentinel | walk | W + mirrored E | 96×96 | [forgotten-sentinel-walk.png](runtime/forgotten-sentinel-walk.png) |

## Source sheets and native contact views

- [bosses-a](source-art/bosses-a.png) — [native contact preview](previews/bosses-a-contact.png)

Source sheets are review-resolution copies of the generated art (up to 768px; originals retained in generation history). Runtime PNGs are transparent, nearest-neighbor normalized and use declared foot pivots; all rows are not necessarily final directional art. For left/right mirrors, review handedness before use. Contact/action alignment and natural loop closure still require owner/in-engine review. No code or live assets were altered.
