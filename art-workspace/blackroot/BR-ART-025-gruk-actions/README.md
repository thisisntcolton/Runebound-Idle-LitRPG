# Gruk — Complete directional action pack (Living Tribe phase II)

**Stable ID: BR-ART-025.** The conversation called this BR-ART-011, but the existing art tracker already reserves that ID for frontier/regional environments. Preserve the tracker and those environment requirements. This pack extends BR-ART-001/002/003; it does not replace existing walk, idle, chop or axe attack files.

**Status:** generated art candidates; geometry and contact sheets inspected, owner review and game integration pending. **11/11 action sheets, 176 exported authored poses.** No gameplay or deployed assets changed.

## Contents

| Animation | Directions | Native cells | Frames | Runtime atlas | Contact preview |
|---|---|---|---:|---|---|
| Mining | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-pickaxe.png) | [preview](previews/gruk-pickaxe-contact.png) |
| Foraging | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-gather.png) | [preview](previews/gruk-gather-contact.png) |
| Harvesting | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-harvest.png) | [preview](previews/gruk-harvest-contact.png) |
| Collect water | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-bucket.png) | [preview](previews/gruk-bucket-contact.png) |
| Fishing | S/W/E/N | 96×72, pivot (48,64) | 4×4 | [PNG](runtime/gruk-fish.png) | [preview](previews/gruk-fish-contact.png) |
| Club attack | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-club.png) | [preview](previews/gruk-club-contact.png) |
| Carry logs | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-carry.png) | [preview](previews/gruk-carry-contact.png) |
| Hurt reaction | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-hurt.png) | [preview](previews/gruk-hurt-contact.png) |
| Defeat | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-death.png) | [preview](previews/gruk-death-contact.png) |
| Seated rest | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-rest.png) | [preview](previews/gruk-rest-contact.png) |
| Sleep transition | S/W/E/N | 64×72, pivot (32,64) | 4×4 | [PNG](runtime/gruk-sleep.png) | [preview](previews/gruk-sleep-contact.png) |

- [Machine-readable manifest](manifest.json) — actual rects, frame keys, timings, pivots and hashes.
- [Validation](validation.json) — file/geometry/alpha checks and limitations.
- [Ready-pose comparison](previews/reference-comparison.png) — original Living Tribe idle beside new action starting poses at the same native scale.
- [Motion gallery](previews/motion-gallery.gif) — common preview cadence, not the actual runtime timing.
- Source review sheets in [source-art/](source-art/). Original generations remain in generation history; source copies are cleaned and reduced to at most 768px.

## Integration notes

1. Keep existing Living Tribe art and gameplay untouched until owner approves integration in the isolated Blackroot worktree. Register new Gruk action keys in the existing data-driven animation system; do not introduce a competing animation system or rename legacy keys. Match aliases against real branch code.
2. All sheets specify four poses per direction in row-major S,W,E,N order; 16 frames per sheet. Legacy tool banks may use six frames; honor the new clip manifest while preserving simulation/action timing. All pivots are bottom-center ground anchors; use clip-specific native geometry (not assumed 48×56) and identical visual body scale with idle.
3. Use nearest texture filtering. No animation event may grant, consume, damage or advance XP. Contact frame hints are visual only. For rest/sleep/defeat, play entry animation once and hold final pose; do not replay stand-to-ground on a looping timer. Carry loops. Retain fallback when an unsupported action or asset is unavailable.
4. Inspect 4-direction transitions between Gruk idle and all tools at actual world scale. Inspect hand/tool placement and grounded foot positions, especially fish/carry (the thin fishing line may be intermittent at native size), plus wake/recover and defeat. Confirm no model-size pop, clipping, horizontal mirroring or hidden texture dependencies. Test old saves, resource/XP timing, movement, combat, desktop/mobile and actual physical devices. The existing Claude report's tests are not new tests for this pack.
5. Generated directional poses can vary in costume proportions or handedness; visually verify before replacing legacy sprites. Four pose clips are compact animation candidates; more in-betweens and separate breathing/wake loops can be authored if engine review calls for them.

No main merge, release, deployment, runtime imports or balance changes authorized.
