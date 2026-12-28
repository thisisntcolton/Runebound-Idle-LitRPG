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

104 sheets for 74 actors, from `art/idle-realms-assets` at `f52f1d01`, in `public/assets/blackroot/living/`.

| Group | Sheets | Directions drawn |
|---|---|---|
| Gruk | idle, walk, chop, axe attack, and the eleven BR-ART-025 actions below | south, west, east, north |
| Named residents (11) | walk for all | Talla and Rusk in four; the others west, mirrored east |
| Specialist work | Talla gathering, Rusk woodcutting, Brok stonework, Brena beekeeping | west, mirrored east |
| Worker roles (3) | guard, fisher, cook: walk | west, mirrored east |
| Townsfolk (25) | walk | Walter in four; the others one side, mirrored |
| Creatures (27) | walk | goblin scout and forest wolf in four; the others west, mirrored east |
| Bosses (7) | walk | west, mirrored east |
| Bristleback, Broodmother, Copperback Guardian, Forgotten Sentinel | attack, hurt, death (BR-ART-026) | south, west, east, north |

## Gruk's actions (BR-ART-025)

All sheets share one scale (.85) and a ground pivot, so wider cells hold tools without resizing him.

| State | Plays when | Notes |
|---|---|---|
| `pickaxe`, `gather`, `harvest` | Gathering stone or iron, plants, crops | Contact pose starts at half the action, with the reward |
| `bucket` | Collecting at the river or village well | Shown for 850 ms; the game's 500 ms busy time is unchanged |
| `fish`, `work-fishing`, `work-hooked`, `reel` | Cast, wait, bite, catch | One sheet in four orders (`sequence`). `anchors` tie the game's line to the drawn float |
| `club` | Attacking with a warhammer or crude club | Short windup, because damage resolves on the button press |
| `bow` | Attacking with a bow | Not drawn. Gruk faces the target and rocks back; he no longer swings the fishing rod |
| `carry`, `carry-rest` | Walking or standing in the village with 5+ wood not yet stored | Rule is `haulingWood()` in MainScene; other loads have no art |
| `hurt` | Taking an unblocked hit, or venom | Never delays input; a swing lands first |
| `rest`, `sleep`, `death` | Resting, sleeping in a hut, defeat | `hold`: play once and keep the last pose. `release()` plays them backwards |

Harvesting a farm plot and drawing from the well happen in menus; `Player.mime()` shows the work without making him busy.
Defeat moves Gruk home at once and covers the world, so the defeat card repeats his drawn frames (`copyTo`).

Priority, high to low: death, attacks, rest and sleep, hurt, work, movement, idle. Attacks yield to a hit after the blow lands.
Movement ends work after its first fifth and a held pose after a short rise. Tools with a `reach` lean the drawing up to 8 px
towards a distant target; position, depth and collision do not change.

## Boss combat (BR-ART-026)

Cells are wider than the walk sheets but the drawn size matches, so all four keep the walk's .76 scale and ground line.
Collision, reach and movement come from the encounter and did not change.

The importer copies each frame's authored time and the contact frame into the registry. `combatClips()` in
`data-actor-motion.ts` builds every state from those values, so another creature with a full set needs no code.

| State | Frames | Timing |
|---|---|---|
| `attack` | ready, windup | Fills the encounter's own windup, then waits. A hit does not hide the warning |
| `contact` | strike, recover | Starts in the frame the encounter resolves the blow. Movement may cut it after the strike |
| `hurt` | all four | Only on damage, outside a windup. Movement may cut it halfway |
| `death` | all four | Once, holds, then fades after about 1.5 s. Loot, XP and respawn are already settled |

While a blow or flinch is shown the boss keeps its direction. When the fight moves it, the pose gives way to the walk.

## Not drawn yet

These are **not** finished animations. The table says what the game shows instead.

| Missing | Shown instead |
|---|---|
| Attack, hurt and death for the Goblin King, Rabbit King, Fenrir and every regular creature but the forest wolf | The walk art winds up, lunges, recoils or collapses as a moving body pose |
| Creature and boss idle | Standing walk frame with slight breathing; slimes, snakes and fliers keep a slow cycle |
| Forest wolf combat | Bite, hurt and death from an earlier one-sided sheet; its look differs slightly from the new walk |
| North and south rows for most creatures and people | Side art facing the last side walked |
| Resident idle, carry and sit | Standing walk frame; a cargo icon marks a delivery |
| Work art for the other seven residents, Urga and the three roles | They stand or stroll at their workplace |
| Gruk drawing a bow (BR-ART-025A, not delivered) | He faces the target and rocks back; the arrow is the game's own |
| Gruk carrying anything but logs | The ordinary walk |
| Bodies for 75 of 100 townsfolk | Their portrait, standing still |
| Ordinary recruits | Tinted, smaller Gruk. At the barracks or watchtower they use the guard art |

## Known limitations

- Gruk's `gather` sheet has a pale fringe one pixel wide, visible against dark ground.
- Gruk lies beside the hut bed, not in it.
- The four drawn bosses walk side-on only, so one that strikes north or south turns back to a side view to walk.
- The Bristleback's hurt pose is a little bulkier than its walk, and the Broodmother's northern hurt pose a little smaller.
- The online scene still uses the original Gruk sheet. See below.
- Mirrored characters swap hands when they turn.
- A resident's stroll is visual. The simulated position stays put.
- The page downloads about 5.3 MB more on first load of a developed village. 2.4 MB of that is the boss combat art, which
  could wait until a boss region is entered.
- Tested in headless Chrome with an emulated phone. No physical phone, Safari or Firefox run has been made.

## Online scene

`online/OnlineScene.ts` loads the original `gruk.png` (48×56, .85 scale) and plays its own four walk loops. It shares no
code with the Living Tribe. It can move to the shared art once these hold:

1. `preloadLivingMotion` can load one actor. Today it loads all 104 sheets, which the online page does not need.
2. The room sends an action name with a start time. Clients only know position and facing now, so other players could only walk.
3. Its interpolated positions feed `AnimatedActor.move()` as a speed, and nothing in the drawing layer writes back.
4. The original sheet stays as the fallback, and two real clients are tested together.

## Next art round, in order of effect

1. Gruk, on the BR-ART-025 cell and pivot: a four-direction bow shot (ready, draw, release, recover), and `gather` re-exported
   without its pale edge pixels. Optional: a two-frame breathing loop for the seated and sleeping poses.
2. North and south walk rows and a short idle for the four drawn bosses (96×96, pivot 48,94).
   Attack, hurt and death for the Goblin King, Rabbit King and Fenrir on the BR-ART-026 layout, then goblins, bandits and wolves.
3. One generic orc recruit with walk, idle, carry and work, to replace the tinted Gruk.
4. North and south walk rows for the named residents, then a carry pose.
5. Work art for Vasha, Morga, Nara, Thorn, Drega, Korr, and the guard, fisher and cook.
6. Bodies for the townsfolk who are still portraits.

Screenshots: [living-tribe-screenshots](living-tribe-screenshots/), [boss-combat-screenshots](boss-combat-screenshots/) and, for Gruk before and after, [gruk-actions-screenshots](gruk-actions-screenshots/).
