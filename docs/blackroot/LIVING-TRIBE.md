# Living Tribe: art and animation

Gruk, the tribe, townsfolk, creatures and bosses are drawn by one animation system that reads sheets and
metadata. This is presentation only: saves, production, assignments, combat numbers, costs and quests are unchanged.

## How it fits together

| Layer | File | Job |
|---|---|---|
| Import | `tools/blackroot-import-motion.mjs` | Checks each sheet's hash and size, copies it, writes the registry |
| Registry | `src/orcvillage/data-living-motion.ts` | Generated. Frame size, rows, mirrored rows, pivot, speed, standing frame |
| Definitions | `src/orcvillage/data-actor-motion.ts` | Which clips each actor has, gait, scale, strike events, fallbacks |
| State | `src/orcvillage/systems/Motion.ts` | Facing, clip choice, priority, interruption, frame events. No Phaser |
| Drawing | `src/orcvillage/assets/AnimatedActor.ts` | Applies the state to a sprite after each scene update |
| Creatures | `src/orcvillage/systems/LivingCreature.ts` | Maps encounters to actors and reactions |
| People | `assets/ResidentActors.ts`, `assets/AmbientActor.ts`, `assets/VillageLife.ts` | Residents, townsfolk, Urga |
| Strolling | `src/orcvillage/systems/AmbientRoutine.ts` | Small visual walks around a spot the simulation chose |

Rules to keep:

- The drawing layer never writes position, depth or collision. Leans and lunges use the sprite origin.
- Walk cadence follows ground speed (`stride`), so feet do not slide.
- A state with no art falls back: the actor's older clip, then a standing frame of its walk.
- Action length comes from gameplay. The animation is fitted to it, never the reverse.

## Adding art

1. Put the sheet and its manifest entry in the art workspace, then run
   `node tools/blackroot-import-motion.mjs <art-workspace/blackroot>`. Add `--check` to verify without writing.
2. Add the clip in `data-actor-motion.ts`. For a creature this is a line in `extraClips`; for a specialist, a line in
   `specialists`. A new species also needs a gait in `species`.
3. Run `node --test test/orc-living-motion.test.cjs`, then the rendered suite described in its file header:
   `test/orc-living-tribe.browser.mjs`.

Open `orcvillage.html?orc-motion` and call `orcMotion()` in the console to see every actor's state, frame and position.

## Integrated art

81 sheets (4.0 MB) for 74 actors, from `art/idle-realms-assets` at `fe3e0e8f`, in `public/assets/blackroot/living/`.

| Group | Sheets | Directions drawn |
|---|---|---|
| Gruk | idle, walk, chop, axe attack | south, west, east, north |
| Named residents (11) | walk for all | Talla and Rusk in four; the others west, mirrored east |
| Specialist work | Talla gathering, Rusk woodcutting, Brok stonework, Brena beekeeping | west, mirrored east |
| Worker roles (3) | guard, fisher, cook: walk | west, mirrored east |
| Townsfolk (25) | walk | Walter in four; the others one side, mirrored |
| Creatures (27) | walk | goblin scout and forest wolf in four; the others west, mirrored east |
| Bosses (7) | walk | west, mirrored east |

## Not drawn yet

These are **not** finished animations. The table says what the game shows instead.

| Missing | Shown instead |
|---|---|
| Creature and boss attack, hurt and death (all but the forest wolf) | The walk art winds up, lunges, recoils or collapses as a moving body pose |
| Creature and boss idle | Standing walk frame with slight breathing; slimes, snakes and fliers keep a slow cycle |
| Forest wolf combat | Bite, hurt and death from an earlier one-sided sheet; its look differs slightly from the new walk |
| North and south rows for most creatures and people | Side art facing the last side walked |
| Resident idle, carry and sit | Standing walk frame; a cargo icon marks a delivery |
| Work art for the other seven residents, Urga and the three roles | They stand or stroll at their workplace |
| Gruk pickaxe, gather, harvest, bucket, fishing and club | The original strips, in the older drawing style |
| Gruk hurt and death | No separate art; the existing health bar and defeat screen |
| Bodies for 75 of 100 townsfolk | Their portrait, standing still |
| Ordinary recruits | Tinted, smaller Gruk. At the barracks or watchtower they use the guard art |

## Known limitations

- The new Gruk is bulkier than the old one, so the older tool strips change his build while he mines, forages or fishes.
- Mirrored characters swap hands when they turn.
- A resident's stroll is visual. The simulated position stays put.
- The page downloads about 2.3 MB more on first load of a developed village.
- Tested in headless Chrome with an emulated phone. No physical phone, Safari or Firefox run has been made.

## Next art round, in order of effect

1. Gruk pickaxe, gather, harvest and fishing in the new style, to remove the change of build.
2. Attack, hurt and death for the seven bosses, then the goblins, bandits and wolves.
3. One generic orc recruit with walk, idle, carry and work, to replace the tinted Gruk.
4. North and south walk rows for the named residents, then a carry pose.
5. Work art for Vasha, Morga, Nara, Thorn, Drega, Korr, and the guard, fisher and cook.
6. Bodies for the townsfolk who are still portraits.

Screenshots: [living-tribe-screenshots](living-tribe-screenshots/).
