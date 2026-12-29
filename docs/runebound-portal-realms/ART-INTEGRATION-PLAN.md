# RB-ART-003 review and artwork integration plan

Pack: *The Original Bestiary*, `art/idle-realms-assets` at `fadad1e`. Nothing from it is in the game yet. This is the plan for approval.

## Verdict

**Ready to integrate, after two design approvals.** Together with RB-ART-002, all 18 zone enemies and the world boss would be animated.

| Checked | Result |
|---|---|
| 16 fighters, 25 different poses each | 400 poses, none blank, repeated or cut off at a frame edge |
| Feet | On the ground line for every fighter; the bat hovers as intended |
| The game's own art check | No problems |
| Played in the real battle stage at 1440, 390 and 320 px | All 16 draw in the right arena, no page errors, no sideways scrolling |
| The player's own portrait, weapon and pet | Unchanged in every fight |
| Seven arenas, 35 portraits | Match the established style. The four existing goblin, ent, skeleton and spider portraits are kept |

The trial fed the pack to a test browser only. Pictures: [the Vigil](screenshots/trial-only-RB-ART-003-vigil-desktop.jpg), [Aurelion at 320 px](screenshots/trial-only-RB-ART-003-aurelion-320.jpg).

## Decisions for the owner

1. **Aurelion's bronze-gold design.** It is new, and he is the end of the first story.
2. **The Understudy.** The pack gives this Descent warden a fixed face, but the character is meant to be the player's double. Recommendation: do not use that picture; show the player's own saved portrait.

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
| 4 | 22 special portraits for dungeon bosses, Descent creatures and rift creatures (not the Understudy) | 2 MB |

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
