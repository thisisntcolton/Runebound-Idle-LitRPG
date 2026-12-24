# Gruk — axe attack pilot

Four independent directions, ready/windup/strike/recovery. The 64×72 extended action canvas preserves weapon reach. Strike frame includes drawn swing trail; decide whether to separate effect in next pass. Non-looping; no hitbox/timing gameplay changes. Other weapon types, hurt and death remain open.

**State:** generated production candidates, geometric checks passed; no owner sign-off, in-game animation QA, gameplay edits, balance changes or deployment.

- [Manifest](manifest.json) — frame rectangles, source/portrait association, direction rows, FPS, pivots, hashes and known gaps.
- [Validation](validation.json) — dimension, alpha, nonempty and distinct-frame checks.
- [Motion preview](previews/motion-gallery.gif) — review animation at enlarged pixel scale (common preview timing, not runtime pacing).

## Animation clips

| Actor | Action | Direction coverage | Native cell | Atlas |
|---|---|---|---|---|
| Gruk | axe-attack | S/W/E/N | 64×72 | [gruk-axe-attack.png](runtime/gruk-axe-attack.png) |

## Source sheets and native contact views

- [gruk-combat](source-art/gruk-combat.png) — [native contact preview](previews/gruk-combat-contact.png)

Source sheets are review-resolution copies of the generated art (up to 768px; originals retained in generation history). Runtime PNGs are transparent, nearest-neighbor normalized and use declared foot pivots; all rows are not necessarily final directional art. For left/right mirrors, review handedness before use. Contact/action alignment and natural loop closure still require owner/in-engine review. No code or live assets were altered.
