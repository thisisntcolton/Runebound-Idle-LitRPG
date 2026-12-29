# RB-ART-003 review and artwork integration plan

Pack: *The Original Bestiary*, `art/idle-realms-assets` at `fadad1e`. **Status:** all four steps are built on `feature/runebound-beyond-the-gate` and waiting for review, except Aurelion, who is a side-by-side candidate only. The rest of this page is the plan as it was agreed. This work stays on its own branch, started from `main` after Milestone 1 is live, so it can be reviewed and undone separately.

## Verdict

**Ready to integrate, after one visual approval.** Together with RB-ART-002, all 18 zone enemies and the world boss would be animated.

| Checked | Result |
|---|---|
| 16 fighters, 25 different poses each | 400 poses, none blank, repeated or cut off at a frame edge |
| Feet | On the ground line for every fighter; the bat hovers as intended |
| The game's own art check | No problems |
| Played in the real battle stage at 1440, 390 and 320 px | All 16 draw in the right arena, no page errors, no sideways scrolling |
| The player's own portrait, weapon and pet | Unchanged in every fight |
| Seven arenas, 35 portraits | Match the established style. The four existing goblin, ent, skeleton and spider portraits are kept |

The trial fed the pack to a test browser only. Pictures: [the Vigil](screenshots/trial-only-RB-ART-003-vigil-desktop.jpg), [Aurelion at 320 px](screenshots/trial-only-RB-ART-003-aurelion-320.jpg).

## Design decisions

Both are shown on one sheet: [the Understudy and Aurelion](screenshots/trial-only-understudy-and-aurelion.jpg).

1. **Aurelion stays bronze-gold, pending the owner's visual review.** He ships in step 2 only once that is given; until then his fight keeps today's portrait.
2. **The Understudy is the player's own saved look, made spectral.** Decided. The pack's fixed face is not used. The portrait is the one the game already draws, mirrored, paler and cold-lit, with a faint second outline and fading below the shoulders. Face, hair, beard and marks stay recognisable. It needs no new picture and no saved field, is drawn at the moment of the fight so it follows any change of look, and holds still when reduced motion is on. It changes the picture only, never the fight.

Minor, and fine to accept: a few leaf tips on the Ent and one leg tip on the Broodmother touched the edge of the source painting. The Golem, Wyvern, Bailiff and Skeleton are slightly smaller than first planned.

## Rule: the player's appearance wins

- The hero in battle stays the portrait built from the player's saved look, with their equipped weapon beside it.
- `battleHeroes` stays empty. RB-ART-002's drawn hero is a fixed man in a blue tunic; using it would replace every customised character.
- A drawn hero may be used only when it reproduces hair, skin, features, class outfit and weapon from the saved look. Any choice it cannot draw falls back to the portrait. That needs new layered art, RB-ART-004.
- No saved field is added or changed. A test will fail if a default hero is ever registered.

## Steps

| Step | Work | Download |
|---|---|---|
| 1 | RB-ART-002's three enemies and two arenas, plus the loading rule below | See its own manifest |
| 2 | Fifteen zone enemies, their arenas and 11 missing portraits | About 13 MB |
| 3 | The Vigil, its arena and portrait; the Descent and street arenas | About 4 MB |
| 4 | The Understudy's spectral treatment, and 22 special portraits for dungeon bosses, Descent creatures and rift creatures (not the Understudy) | 2 MB |

Each step is separate and can be undone by removing its entries. Fights without art keep today's portraits.

**Loading.** Only the current fight's fighter and arena are fetched. The portrait stays up until the sheet has fully loaded, so a slow connection never shows an empty fighter, and a failed download simply keeps the portrait. The whole pack is 19 MB and must never load at once. The Vigil alone is 2.6 MB to download and about 19 MB in memory.

**Phones.** On narrow screens the Vigil's frame is larger than the stage and its back is slightly cropped. Draw the 256 and 384 px fighters at about 80% below 600 px.

**Special portraits.** These enemies are generated and have no fixed ID. Each picture must be chosen by the encounter's own name or species, never guessed from an ID. They are still pictures, not animations.

**Files.** Copy only approved files from `runtime/` and record each in [asset-manifest.json](asset-manifest.json). Never merge the art branch.

**Combat is untouched.** Animation follows hits the engine has already decided. The existing test that plays the same fight with and without the stage must stay identical.

## Tests for each step

Every entry passes the art check; every file is in the manifest; every fight type is drawn at 1440, 390 and 320 px; portrait fallback on a failed download; reduced motion and simple view; customised heroes unchanged across all classes; same-seed fights identical; a long fast fight does not grow memory.

## Still without animation

Dungeon waves, ordinary guards, Descent creatures and rift creatures. Portal World enemies are separate packs for later milestones.

## Already used in Milestone 1

Nine files from PR-ART-001 and PR-ART-002: the Merchant Quarter, civic and business buildings, and four resource icons.
