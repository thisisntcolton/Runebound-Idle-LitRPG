# RB-ART-003 — The Original Bestiary
**Runebound · Beyond the Last Flame · art-only production pack**  
Source reference: `main` at `7cd81fecc799218c5e8d68c1d1541f6a2deda41c`. Contract: `docs/runebound-last-flame/ART-REQUEST.md`.

This pack extends [RB-ART-002 — The First Fights](../RB-ART-002-first-fights/) with original side-view combat art, aligned to Runebound's existing painted-fantasy art direction. It is for owner review and integration on a **separate feature branch**. No code, save, balance, class, enemy or reward changes.

## Intended scope and asset map

- Remaining registered zone enemy IDs: `rat`, `goblin`, `ent`, `bat`, `skeleton`, `spider`, `orc`, `golem`, `wyvern`, `drake`, `knight`, `aurelion`, `repo_clerk`, `repo_bailiff`, `repo_auditor`.
- World boss: `the_vigil` (separate from the 18 normal zone roster).
- Stages: `caves`, `peaks`, `dragonspire`, `repo_camp`, `deep`, `vigil`, `street`. Keep RB-ART-002 Meadow/Forest and established Road/Rift scenes. 
- Special static portraits: existing named dungeon bosses (4), Descent wardens (5), Descent denizens (8) and unstable creatures (6). Use context and correct flavor selector, never a generated encounter ID guessed from a filename.

See `manifest.json` for actual exported counts, file hashes, frames, pivots, native art scale and original source masters. `registry-candidate.json` provides candidate mappings for Codex, **not** runtime registration. `special-portrait-map.json` contains static selectors. Source names are intentionally identical to current encounter IDs.

## Art & animation language

The hero fights toward the right; enemies face left. Small beasts have low grounded silhouettes; flying beasts carry explicit hover or leap offsets; large bosses have their own scale. Idle and anticipation are calmer; attacks have a clear species-appropriate strike; hurt recoils; defeat collapses and holds. No combat damage is encoded into the art. The Vigil is a constructed, rune-lit infrastructure boss, not an organic dragon. Its gantry movement is decorative; keep existing aura mechanics. Aurelion's bronze/gold dragon treatment is a proposed design for owner review, not a new identity or event.

Existing approved goblin, treant, skeleton, and spider portraits remain untouched. Their action sheets follow those references; missing canonical portraits use the new actor's first drawn idle pose. The Understudy's fixed concept must not misrepresent the actual hero/class when integration renders a player-derived encounter.

## Runtime contract

| Row | Clip | Drawn frames | Timing in ms | Behavior |
|---|---|---:|---|---|
| 0 | idle | 6 | 120 each | loop |
| 1 | attack | 8 | 90,100,110,70,80,90,100,110 | contact index 3 (zero-based) |
| 2 | hurt | 4 | 60,80,90,100 | one shot |
| 3 | defeat | 7 | 80,90,100,120,140,160,400 | one shot; hold final until transition |

All sheets use 8 columns × 4 rows, transparent RGBA PNG. Each actor's square cell is 128, 192, 256, or 384 pixels as declared; pivot is the horizontal midpoint and ground line at 116/128 of cell height. Unused cells must be transparent. Source atlases are the authored 5×5 chronological pose sequence; the normalizer extracts and repacks, keeps a uniform scale for all 25 poses of each actor, and anchors them to the ground with documented frame offsets. No frame interpolation. Preview GIF timings are demonstration only. Runtime animation must align contact to real simulation event, compress/skip visual frames at high combat speed, and avoid delaying respawn. Keep reduced motion and simple mode.

Stages have 1536×512 PNG runtime exports with a clean fighting lane. Foreground/background are flattened illustrations in this pack, not parallax layers. Anchor intent: hero (0.26,0.82), enemy (0.74,0.82), responsive safe fight lane. Actual rendering may use existing responsive stage policy and adapt for boss size. Keep both bodies and HUD visible.

## Review & integration

- `source/`: high-resolution image generation originals, not public runtime payload.
- `runtime/battle/`: runtime actor sheets and arenas.
- `runtime/bestiary/`: matching fallback-replacement portraits and special stills.
- `preview/`: combat loops and contact sheets; stage compositions are art mockups, not game screenshots.
- `scripts/`: reproducible extraction, export, build and strict validation. Dependencies are Node.js, sharp and ImageMagick; see prior pack for install notes. `source-grid-overrides.json` records manually reviewed source-grid exceptions.
- `validation.json`: actual automated image geometry, transparency, distinct-frames, metadata and source-ID checks. The validation program can import the current game's art validator and data modules. Browser/gameplay tests are outside this art-only brief.

Install only approved runtime files; lazy-load current encounter/arena instead of eagerly downloading the entire bestiary. Preserve existing art mappings, hero customization, saves and RNG. Fix material discrepancies with art review before moving to game code. Normal dungeon waves, ordinary guard variants, and full animation for dynamically generated Descent, dungeon and rift species remain backlog; the stills are not an animation claim. A later pass may add alternate attacks, cast/guard and independent opposite-facing poses where supported.

## Delivery status — complete art-only export, owner review pending

15 remaining registered zone actors plus 1 world boss with 400 distinct drawn poses, 12 matching ID portraits and 23 special static portraits, 7 arena exports, 27 original masters and 24 review previews. Together with RB-ART-002, the full original 18 registered zone roster has animated art. Both pending lists in the manifest are empty. No gameplay integration, browser/device testing, save mutation or deployment. The 23 special portraits are stills, not full combat animation kits for generated encounters.

### Source review flags

The Ent has a few foliage tips touching the outer source canvas in one idle pose; the Broodmother has a minor outer leg-tip edge on one lunge pose. Both are retained for owner review. Detailed grid overrides separate sword, axe, wing and gantry silhouettes along transparent gaps or isolated alpha components. The Golem, Wyvern, Bailiff and Skeleton were uniformly scaled below initial target height to fit their widest attacks. Aurelion’s new bronze-gold design and the fixed Understudy concept require owner art review; the Vigil’s gantry motion is visual only. Arena artwork is flattened, not layered parallax. Individual dungeon waves, ordinary guards, alternate attacks and full animation of dynamic encounter variants remain separate backlog. Load current stage/actors on demand after integration, rather than all runtime exports up front.
