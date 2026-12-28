# BR-DEPTHS-ART-003 — validation

See the reproducible `scripts/validate.mjs` and `validation.json`.

- 84 source, runtime, preview and design files match manifest sizes, dimensions and SHA-256 digests.
- 8 full atlases × 72 slots = 576 full-atlas cells validated in bounds; nonempty, disjoint, transparent border.
- All 576 corresponding action-split cells exactly match the RGBA bytes of their full-atlas cells.
- 4,276,224 runtime pixels checked for 0 or 255 alpha.
- 404 cell locations across 18 preserved source sheets. 386 selected source locations after two polish sheets; all selected normalized poses have distinct runtime frame hashes within their respective creatures. Remaining 190 full atlas slots deliberately reuse selected native poses; split banks are duplicates of the full representation.
- 160 cardinal action groups meet the minimum visually distinct frame counts (2 idle, at least 3 walk, at least 3 attack, 2 hurt, 3 defeat, including the reused recoil); see per-direction counts.
- Every creature has S/W/E/N rows with no mirrored directions; consistent pivots and source calibration; contact column 2 in attack split banks.
- Eight motion previews decode as 18-frame GIFs. They demonstrate the full sequence repeatedly, not an actual gameplay loop.
- No retained opaque source pixels crossed selected source grid cuts. Contact sheets, context gallery and source pose order visually inspected.

Not tested: runtime loading, frame pacing in engine, actual combat contact/damage/loot, collider alignment, grip and foot-plant quality with movement, multi-enemy performance, diagonal transitions, mobile device behavior, persistence, progression or deployment. Artistic and engineering integration reviews are separate. All new entity/role/layer IDs and assignments are proposed.
