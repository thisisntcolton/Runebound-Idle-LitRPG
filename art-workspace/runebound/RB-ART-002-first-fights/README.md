# RB-ART-002 — The First Fights

**Runebound · Beyond the Last Flame · art release 1.0.0 · 2026-12-28**

**Status:** Original battle artwork exported, technically validated, and prepared for integration review. Art-only, not integrated or live. This is the P0 four-actor pilot in the existing [auto-battler art plan](../AUTO-BATTLER-ART.md) and the current engineering handoff `docs/runebound-last-flame/ART-REQUEST.md`. It is **not** another Blackroot art pack or part of the Portal Realms creature count.

![Sunlit Meadow art-only battle mockup](preview/meadow-showcase.png)

![Gloomroot Forest art-only battle mockup](preview/forest-showcase.png)

## Contents

| Existing actor ID | Actor | Source poses used | Native sheet | Motion review |
| --- | --- | ---: | --- | --- |
| `default` (appearance pilot) | Neutral player adventurer | 42 | 1024×896 RGBA | [Sword pilot](preview/hero-sword-pilot.gif) |
| `slime` | Gloopy Slime | 25 | 1024×512 RGBA | [Combat GIF](preview/slime-combat.gif) |
| `boar` | Tusked Boar | 25 | 1024×512 RGBA | [Combat GIF](preview/boar-combat.gif) |
| `wolf` | Duskfang Wolf | 25 | 1024×512 RGBA | [Combat GIF](preview/wolf-combat.gif) |

- **117** distinct drawn actor poses, plus 3 unused ready-pose alternatives retained in the hero source.
- **2** original 3:1 battle arenas, 2172×724 original masters and 1536×512 runtime PNGs: Sunlit Meadow (`meadow`) and Gloomroot Forest (`forest`). Clear floor in the lower third, no baked UI, no actors or effects.
- **9** new six-frame alpha effects (54 total poses): slash, ability-slash, critical, ward, heal, burn, fire-bolt, miss and loot. See [contact sheet](preview/effect-contact-sheet.jpg).
- **4** co-registered hero visual layers (body, hair, outfit, weapon-hand); **2** experimental tint masks; 42 manually annotated grip coordinates and rotations.
- **2** existing, approved sword icons exported as the first physical weapon overlay kit, mapped to `bronze_weapon` and `iron_weapon`. These are the unchanged existing Runebound assets, not newly drawn swords or new inventory items.
- **9** preserved original generated PNGs, exact source-cell mappings, manifest, registry candidates, build and validation scripts, and 10 review files. [Meadow motion](preview/meadow-motion.gif) and [Forest motion](preview/forest-motion.gif) are art mockups, not gameplay screenshots.

## Art direction

The bestiary identities are preserved from the actual main-branch images: lime green transparent Gloopy Slime (no face), rugged brown tusked feral boar, and grey silver shaggy Duskfang Wolf. All foes canonically face **left**, the hero faces **right**, in Runebound's side-view auto-battle camera. They have distinct moves: jelly squash/stretch, head-lowered tusk charge, and crouch/leap/bite. The final defeat pose remains visible without baked fading. No mirrored cardinal Blackroot sprites are supplied.

The neutral hero uses the existing default appearance's cropped dark hair, light warm complexion, muted blue tunic and average build as the direction for a more detailed painted-pixel full-body sprite. The detailed pose atlas is intentionally an appearance **pilot**, not a claim that all avatar-editor combinations are covered.

## Animation contract

One fixed 128×128 cell per frame, eight columns, common ground pivot **(64,116)**. Hero idle height roughly 96px; the slime roughly 39px, boar 70px, wolf 66px. The wolf strike pose raises its paws 7px above ground. Keep the authored relative creature scale; do not rescale every monster to hero height. Empty cells are not animation frames.

| Row | Clip | Frame count | Suggested per-frame timing in ms |
| ---: | --- | ---: | --- |
| 0 | idle | 6 | 120×6, loop |
| 1 | attack | 8 | 90, 100, 110, **70 contact**, 80, 90, 100, 110 |
| 2 | hurt | 4 | 60, 80, 90, 100 |
| 3 | defeat | 7 | 80, 90, 100, 120, 140, 160, 400; hold final |
| 4 | guard (hero) | 4 | 70, 90, 120, 120 |
| 5 | victory (hero) | 6 | 120×6; hold final |
| 6 | cast (hero) | 7 | 90×7; contact 3; optional future support |

All indexes are zero-based. The actual engine hit triggers attack frame **3**; fit frames 0–2 to the real attack timer, shorten/skip decorative frames at high speeds. Hurt, misses, guard, healing, defeat and loot must follow actual events. Do not invent weapon damage, animation-derived hit checks, delay the game engine, or replay offline kills. Renderer owns fading of defeated actors; the sprite poses do not.

## Player customization and sword pilot

![Visible-pixel layers, from left: flat, body, outfit, hair, foreground hand, skin mask, tunic mask](preview/appearance-layers.png)

The four visible-pixel layers have identical 1024×896 grids; their nontransparent pixels partition the exact flat image, so the original hero composites without duplication or missing pixels:

1. Body (visible face, skin and some neutral edge/shadow pixels).
2. Outfit (visible clothing, including trousers, boots and belt).
3. Hair (cropped silhouette).
4. Equipped sword overlay (external image, only if actual equipped item is supported).
5. Weapon-hand foreground cutout (grip/foreground fingers).

See `manifest.json` → `hero.frames` for each grip coordinate, source frame, screen angle and proposed weapon visibility. Rotate the sword relative to its own base angle and place its image grip on the hero grip. Weapon angles are degrees clockwise from +x to the tip; do not rotate around the centre of the sword image. Allow external weapon extent outside the body cell; the body itself must not clip. Cast, victory and defeat have no posed sword in this pilot and must not unequip anything. Unarmed art can use the unarmed layer composition.

The skin and cloth tint masks are included for experimenting with the existing palette choices in `src/data/appearance.js`. They are approximate manually constrained colour masks. The cutouts are **visible pixels only**, not interchangeable body parts or a hidden-anatomy rig. Palette recolouring, head/face features, hair styles beyond cropped, facial hair, clothing silhouettes, build variants and other weapons/gear require visual review or later art. Preserve all saved avatar settings, portraits and gear truth; use original `heroBust(state.look)` and existing weapon presentation for unsupported combinations. **Do not register the flat default atlas as an unconditional `battleHeroes.default`.** The registry candidate explicitly identifies it as review-only. Nothing in this pack changes player customization.

## Integration

1. Read the manifest and current game docs. Copy only approved `runtime/battle/` art into `public/assets/runebound/runtime/battle/` in an isolated gameplay worktree. Never merge the art-only branch to gameplay.
2. Use the `battleActors` and `battleStages` entries from [registry-candidate.json](registry-candidate.json). The current `checkBattleArt` accepts the four atlas entries; the actual stage consumes `.png` backgrounds without extensions in its scene lookup. Unknown actors/places continue to use the existing fallback. Never map wolf to a different creature because the name is similar.
3. Keep the hero layer renderer and appearance/weapon selection gated to truthful supported combinations. Preserve existing reduced-motion and simple view settings. Effects are centered 128×128 cells, 50ms×6, event-driven only.
4. Load only the current scene and actor, plus selected hero layers and needed effects. Do not prefetch all original masters or GIFs. Art source and preview folders stay out of public runtime.
5. Test seeded combat parity, all encounter modes, actual hero customization and held-weapon alignment, rapid attacks, target changes, actual mobile/desktop, reduced motion, route teardown and a longer play session. Only integrate after approval. New art alone is not a deployment.

## Next work

RB-ART-003 covers the remaining existing zone creatures and other encounter art, including Whisker Bandit, Goblin Skirmisher, Rotbark Ent, the later zones and Aurelion. RB-ART-004 covers later hero/class appearance and weapon-family variants. Portal Realms PR-ART-004 (Mirrorfen) remains a separate workstream.

See [validation](VALIDATION.md), [manifest](manifest.json), and [machine validation output](validation.json). No new game IDs, stats, progression, balances, save fields, branches other than art or deployment were changed.
