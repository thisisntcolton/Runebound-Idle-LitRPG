# Gruk — locomotion & idle

Four-direction walk and restrained idle. Separate 4×4 atlases at 48×56, (24,52) pivot. Walk 9 fps; idle 5 fps. Use the existing game base sheet until integration is separately approved.

**State:** generated production candidates, geometric checks passed; no owner sign-off, in-game animation QA, gameplay edits, balance changes or deployment.

- [Manifest](manifest.json) — frame rectangles, source/portrait association, direction rows, FPS, pivots, hashes and known gaps.
- [Validation](validation.json) — dimension, alpha, nonempty and distinct-frame checks.
- [Motion preview](previews/motion-gallery.gif) — review animation at enlarged pixel scale (common preview timing, not runtime pacing).

## Animation clips

| Actor | Action | Direction coverage | Native cell | Atlas |
|---|---|---|---|---|
| Gruk | idle | S/W/E/N | 48×56 | [gruk-idle.png](runtime/gruk-idle.png) |
| Gruk | walk | S/W/E/N | 48×56 | [gruk-walk.png](runtime/gruk-walk.png) |

## Source sheets and native contact views

- [gruk-idle](source-art/gruk-idle.png) — [native contact preview](previews/gruk-idle-contact.png)
- [gruk-walk](source-art/gruk-walk.png) — [native contact preview](previews/gruk-walk-contact.png)

Source sheets are review-resolution copies of the generated art (up to 768px; originals retained in generation history). Runtime PNGs are transparent, nearest-neighbor normalized and use declared foot pivots; all rows are not necessarily final directional art. For left/right mirrors, review handedness before use. Contact/action alignment and natural loop closure still require owner/in-engine review. No code or live assets were altered.
