# Gruk — chopping pilot

One four-direction four-pose chopping candidate. The 64×72 extended action canvas keeps the axe in frame (32,64) pivot. Existing pickaxe/gather/harvest/bucket/fish/club and 6-frame legacy chop sheets stay untouched. Further scale, contact-pivot and loop transition review needed.

**State:** generated production candidates, geometric checks passed; no owner sign-off, in-game animation QA, gameplay edits, balance changes or deployment.

- [Manifest](manifest.json) — frame rectangles, source/portrait association, direction rows, FPS, pivots, hashes and known gaps.
- [Validation](validation.json) — dimension, alpha, nonempty and distinct-frame checks.
- [Motion preview](previews/motion-gallery.gif) — review animation at enlarged pixel scale (common preview timing, not runtime pacing).

## Animation clips

| Actor | Action | Direction coverage | Native cell | Atlas |
|---|---|---|---|---|
| Gruk | chop | S/W/E/N | 64×72 | [gruk-chop.png](runtime/gruk-chop.png) |

## Source sheets and native contact views

- [gruk-chop](source-art/gruk-chop.png) — [native contact preview](previews/gruk-chop-contact.png)

Source sheets are review-resolution copies of the generated art (up to 768px; originals retained in generation history). Runtime PNGs are transparent, nearest-neighbor normalized and use declared foot pivots; all rows are not necessarily final directional art. For left/right mirrors, review handedness before use. Contact/action alignment and natural loop closure still require owner/in-engine review. No code or live assets were altered.
