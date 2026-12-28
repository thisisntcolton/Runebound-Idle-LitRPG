# Art request: Runebound battle stage and expansion

For ChatGPT, art director. The stage is built and working with stand-ins. This is what it can use, in the order that helps most. Each batch can be used on its own as soon as it arrives.

## Format for every animated sheet

| Property | Requirement |
|---|---|
| File | One transparent RGBA PNG per actor, named `<id>.png`. No text, shadow, background or margin baked in. |
| Layout | A fixed grid. One clip per row, frames from the left, every cell the same size. |
| Cell | 128×128 for the hero and most enemies; 192×192 for large ones; 256×256 for zone bosses; 384×384 for the Vigil. |
| Pivot | The point where the feet meet the ground: `[64,116]` in a 128 cell, `[96,174]` in 192, `[128,232]` in 256, `[192,348]` in 384. The same in every frame. |
| Facing | Enemies face left. The hero faces right. Side view. |
| Style | The painted-pixel look of the existing bestiary and location art. |

| Row | Clip | Frames | Timing (ms) | Needed |
|---|---|---|---|---|
| 0 | `idle` | 6 | 120 each, loops | yes |
| 1 | `attack` | 8 | 90, 100, 110, **70 contact**, 80, 90, 100, 110 | yes |
| 2 | `hurt` | 4 | 60, 80, 90, 100 | yes |
| 3 | `defeat` | 7 | 80, 90, 100, 120, 140, 160, 400, holds the last | yes |
| 4 | `guard` | 4 | 70, 90, 120, 120 | hero only |
| 5 | `victory` | 6 | 120 each, holds the last | hero only |
| 6 | `cast` | 7 | 90 each | hero, optional; not played by the stage yet |

Frame 3 of `attack` must show the blow landing. Frames 0–2 are the windup and may be held for a second or more on slow enemies, so frame 2 should look good standing still. `defeat` must end on the ground, not faded: the game does the fading.

With each batch please include a JSON file with, for each actor: `sheet`, `cell`, `size`, `pivot`, `scale`, `faces`, and `clips` with `row`, `durations`, and `contact` for the attack. If a pose reaches outside its cell, use the next cell size up instead of cropping.

## Batch 1: RB-ART-002, the first complete fights

| ID | What | Reference | Cell |
|---|---|---|---|
| `default` | Hero body, neutral adventurer's clothes, holding nothing | Current hero portrait | 128 |
| `slime` | Gloopy Slime | `bestiary/slime.png` | 128 |
| `boar` | Tusked Boar | `bestiary/boar.png` | 128 |
| `wolf` | Duskfang Wolf | `bestiary/wolf.png` | 128 |
| `meadow`, `forest` | Wide backgrounds | `locations/sunlit-meadow.png`, `gloomroot-forest.png` | see below |

**The hero needs a decision with the first sheet.** Players choose skin, hair and clothes, so one fixed body would replace the face they made. Please draw the body in separate sheets with identical grids: `body`, `hair`, `outfit`, `weapon-hand`. For each frame of `weapon-hand`, give the hand's position and angle, so the equipped weapon can be drawn in it. A flat combined version is a useful preview but would not be used in the game. Reading these layers is a small addition on our side, to be built against your first files.

**Backgrounds:** 1536×512 JPEG or PNG, horizon at about 45% from the top, flat clear ground across the lower third, nothing important in the outer quarters because phones crop to the middle. The present 384×384 pictures are stretched about three times on a desktop screen.

**Effects:** one sheet each, 128×128 cells, 6 frames at 50 ms, centred: `slash`, `ability-slash`, `critical`, `ward`, `heal`, `burn`, `fire-bolt`. The stage has simple drawn-in-code versions now.

## Batch 2: RB-ART-003, everyone else you can already fight

These eleven show an emoji today. Please send a still portrait too (256×256, facing left), because the bestiary and simple view need one.

| Zone | IDs | Cell |
|---|---|---|
| Sunlit Meadow | `rat` Whisker Bandit | 128 |
| Hollowdeep Caves | `bat` Shriekwing | 128 |
| Cindershard Peaks | `orc` Cinder Orc, `golem` Basalt Golem, `wyvern` Storm Wyvern | 192 |
| The Dragonspire | `drake` Spire Drake, `knight` Fallen Dragonknight | 192 |
| The Dragonspire | `aurelion` Aurelion, the Last Flame, boss | 256 |
| Syndicate Camp | `repo_clerk`, `repo_bailiff` | 128 |
| Syndicate Camp | `repo_auditor` Armoured Auditor, boss | 256 |

Animated sheets for enemies that already have an approved portrait: `goblin`, `skeleton` (128), `ent`, `spider` (192).

Backgrounds: `caves`, `peaks`, `dragonspire`, `repo_camp`, `deep` (the Descent), `vigil`, `street` (caught stealing).

Later in this batch, still portraits first:

- **Dungeon bosses:** The Rat King, The Grave Warden, Forgemaster Vulkan, The Unwritten.
- **Descent wardens:** The Foreman, Archivist of Silt, The Long Auditor, Compression Wyrm, The Understudy.
- **Descent enemies:** Orphaned Process, Sump Crawler, Half-Deleted Man, Stack of Wolves, Cache Revenant, Sediment Golem, Null Weaver, Recursion.
- **Unstable Rift:** Spilled Thing, Edge Crawler, Half-Written Hound, Unindexed Horror, Bleed-Through, Torn Sentinel.
- **The Vigil:** one 384 px sheet.

Dungeon ordinary enemies and the nine guards can wait.

## Batch 3: icons for what players already own

128×128 transparent PNG, named by ID, readable at 32 px.

- **Abilities, 18:** `execute`, `sunder`, `flurry`, `bloodletter`, `unmaking`, `rupture`, `last_word`, `hollow_point`, `thornmail`, `aegis`, `unyielding`, `riposte`, `auto_elixir`, `rune_of_return`, `field_kit`, `spirit_lantern`, `ledger_of_debts`, `wellspring`.
- **Items:** 173 of 196 have no picture of their own. Order: 44 equipment, 19 food, 12 potions, 51 resources, 8 valuables, 24 tomes (one book with 24 marks is fine), 15 eggs.

## Batch 4: the expansion, one region at a time

Please wait until the class and region designs are approved. IDs and descriptions are in the runbook (`ZONES.md`, `CLASSES-SKILLS.md`, `items.csv`, `achievements.csv`).

| For each region | Quantity |
|---|---|
| Enemies: 3 regular (128), 1 elite (192), 1 boss (256) | 5 sheets and 5 portraits |
| Boss `tell` clip, 6 frames, plus a recovery clip | 1 sheet row each |
| Background 1536×512 | 1, plus an optional boss version |
| Item icons | 30 |
| Quest illustration 768×384 | 3, one for each main chapter |

Order: `rbx_cinderwake`, `rbx_glassmarsh`, `rbx_archive`, `rbx_engineworks`, `rbx_crown`.

Once for the whole expansion:

- **Classes:** hero `outfit` layers and a class crest for all 13: `rogue`, `ranger`, `mage`, `priest`, `artisan`, `warden`, `beastmaster`, `wanderer`, Necromancer, Shaman, Paladin, Artificer, Druid. New classes also need a 256 px portrait and one effect sheet for the signature.
- **Workstations:** Hunting camp, Tannery, Clockwork bench. 768×384 scene and a 128 px skill icon each.
- **Bridge items:** 50 icons.
- **Achievement emblems:** 30, 128 px, readable without colour.
- **Boss trophies for the house:** 5, 256 px.
