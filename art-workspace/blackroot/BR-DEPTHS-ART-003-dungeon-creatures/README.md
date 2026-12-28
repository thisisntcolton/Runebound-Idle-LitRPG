# BR-DEPTHS-ART-003 — Rootbound Warrens dungeon creatures

**Blackroot | The Depths, chapter 1 | Art-only release 1.0.0**

Original four-direction dungeon creatures matching the warm, earth-toned, overhead pixel art of [BR-DEPTHS-ART-001](../BR-DEPTHS-ART-001-rootbound-warrens/README.md) and [BR-DEPTHS-ART-002](../BR-DEPTHS-ART-002-dungeon-interactables/README.md). This is an original proposed ordinary-creature roster, not a replacement for existing wilderness enemies or registered game content. The first ten layer requirements in `docs/blackroot/BLACKROOT_DEPTHS_ROADMAP.md` do not specify an implemented dungeon roster.

![Creature sprites on the Warrens terrain](previews/roster-in-warrens.webp)

## Roster

| Species | Proposed habitat | Proposed role | Visual attack | Motion preview |
| --- | --- | --- | --- | --- |
| Warren Rat | Threshold and sidetunnels | Skirmisher | Fast little fang lunge | [GIF](previews/warren-rat-motion.gif) |
| Thornroot Crawler | Tangled Passage and deep roots | Grunt | Root-limb thrust | [GIF](previews/thornroot-crawler-motion.gif) |
| Warren Weaver | Webbed Hollow | Skirmisher | Fangs and front legs | [GIF](previews/warren-weaver-motion.gif) |
| Copper Shell Beetle | Abandoned Excavation, near ore | Guardian | Mandible thrust | [GIF](previews/copper-shell-beetle-motion.gif) |
| Brokentooth Archer | Goblin den and watch posts | Archer | Bow draw/release | [GIF](previews/brokentooth-archer-motion.gif) |
| Floodscale Salamander | Flooded Passage | Grunt | Jaw lunge | [GIF](previews/floodscale-salamander-motion.gif) |
| Bonebound Warrior | Bone Chambers and Forgotten Watch | Grunt | Sword strike | [GIF](previews/bonebound-warrior-motion.gif) |
| Watchbound Guardian | Forgotten Watch and Sealed Gate | Brute | Heavy fist strike | [GIF](previews/watchbound-guardian-motion.gif) |

The proposals in [roster.json](design/roster.json) cover ordinary enemies for the first chapter and potential boss-room adds. Actual presence, roles, difficulty, stats, drop tables, faction behavior and boss rules require game-design approval and implementation. The layer 5 mini-boss and layer 10 major boss remain BR-DEPTHS-ART-004. No separate support/chant creature is included in this initial roster.

## Deliverables

- **8** species, all cardinal directions independently authored (no mirrored poses).
- **18** preserved source-art masters: two 6×4 source sheets for each species, plus a 4×3 defeat-polish atlas for Weaver, Beetle and Salamander and a 4×2 north/south archer shot polish.
- **404** authored source pose cells, of which **386** distinct source positions are selected in the runtime sheets. Superseded original source poses are preserved; selected native frames are all distinct before intentional repeats.
- **8** full native 18×4 atlases, each with 72 slots: **576** combined atlas slots.
- **40** split action atlases, exactly pixel-equivalent to the full atlas frames: **576** duplicate compatibility cells, not extra newly drawn poses.
- **160** directional action clips (8 species × 5 action groups × 4 directions), 8 GIF demos and 8 full sheet contacts.
- Rat native 32×32 cells, 7 other species use 64×64 cells to fit varied weapon/limb extents. Proposed native draw sizes vary by creature; all share a per-species bottom-center pivot, not one uniform visual height.

## Runtime structure

```
runtime/<species>/<species>-full.png  # 18 columns × 4 rows
runtime/<species>/idle.png           # 4 × 4
runtime/<species>/walk.png           # 4 × 4
runtime/<species>/attack.png         # 4 × 4
runtime/<species>/hurt.png           # 2 × 4
runtime/<species>/death.png          # 4 × 4
```

The 18-column compatibility arrangement follows the art workspace's `TECHNICAL-STANDARDS.md`. The current main also uses separate `LivingSheet` records in `src/orcvillage/data-living-motion.ts` with direction rows, dimensions, origin, pivot, rest column, fps, loop, durations and contact. Split clips and explicit metadata match that style of handoff; no loader was changed.

| Action | Full columns (zero-based) | Pose breakdown | Loop |
| --- | --- | --- | --- |
| Idle | 0–3 | Neutral, breath, repeat neutral, repeat breath | Yes |
| Walk | 4–7 | Four individually drawn alternating gait poses | Yes |
| Attack | 8–11 | Windup, hold windup, contact, recovery | No |
| Hurt | 12–13 | Recoil, return to idle | No |
| Defeat | 14–17 | Recoil, collapse, final defeated pose, hold | No |

Archer front/back attack stages are raise, draw, release and recovery; contact is split column 2/full column 10 in **all** directions for every creature. For the three low-profile creatures, final defeat uses the dedicated polish art rather than the less distinct original pose. This is 12 source poses per direction in the usual sequence, with deliberate held/reused idle, windup and defeat cells; the Archer has two extra selected poses. Frame indices, source rects, native rects, pivots, calibrated source scale and exact file SHA-256 are in `manifest.json`.

## Codex handoff and safety gates

- Verify a fresh gameplay checkout against the real loader and `data-actor-motion.ts` before registering these proposed creature keys. The current legacy full-atlas loader assumes 32px unless large-creature keys are allowlisted, and the newer Living Tribe mappings have explicit sizes. **Use the manifest cell sizes rather than guessing or defaulting all slugs to 32.**
- Preserve existing surface creature IDs, assets, behavior and saves. Register distinct Depths content only with owner-approved implementation. Do not silently rename or replace existing variants. Retain fallback art until tested.
- Choose full or split representation, not both at runtime. Load by chapter/encounter as needed; copy only runtime files rather than source masters or preview files.
- Use nearest-neighbor sampling and exact per-species ground pivot `(cell/2, cell-4)`. All rendered feet align to an approximate ground proxy. Attack extension, tails, equipment and corpses do not set hitboxes. Confirm intended scale beside current Gruk in the actual renderer.
- Connect pose changes to CombatDirector/Battlefield events, with a latched facing during attack and damage/contact aligned to the true host event. Timing is cosmetic. Movement remains engine-driven, with gait phase paced to actual movement; idle/walk only loop. Draw final defeat pose until the approved corpse fade/removal and avoid paying rewards twice.
- Existing enemy roles include grunt, skirmisher, guardian, brute, archer and support; proposed assignments here are visual concepts only. Guard, chant/cast, specialized support and separate projectiles/FX are not part of the five standard clips. Reuse approved existing projectile art or request new assets. Never infer attack scope or damage from the sprite.
- Test native-scale readability on all dungeon floors, wall/collision clearances, real movement and facing switches, combat-contact parity, hit reactions, corpse draw order, old saves, multiple enemies and mobile performance. No gameplay, save, economy or production changes in this pack.

## Review and reproducibility

- [Runtime and source manifest](manifest.json) · [Validation result](validation.json) · [Validation notes](VALIDATION.md)
- [Roster on Rootbound Warrens terrain](previews/roster-in-warrens.webp) is an art mockup displayed at proposed native scale, not a screenshot of a running game.
- Node.js ≥20 and ImageMagick 7: `node scripts/export.mjs` then `node scripts/validate.mjs`. The exporter expects BR-DEPTHS-ART-001 as a sibling directory, or pass `--environment /path/to/BR-DEPTHS-ART-001-rootbound-warrens`.

**Known limitations:** First-pass authored keyframe animation, not high-frame-count hand animation. Idle uses two alternating poses and some low-profile creatures have subtle strike/hurt movement; the held frames are intentional. The generated masters have small perspective/anatomy variations, so actual animation and foot placement should be reviewed in game. No diagonal turning transitions, cast/guard/utility animation families or independent projectile art. No combat engine or live integration/test.
