# Beyond the Gate: Milestones 2 and 3

The World Atlas, travel, shipments, the first other world, and moving artwork for every campaign creature except Aurelion. Built on production `ae46798`, on the local branch `feature/runebound-beyond-the-gate`. **Committed locally only. Not pushed, merged or deployed.** Whether it is ready is in [M3-RELEASE.md](M3-RELEASE.md).

## What a player gets

| Before | Now |
|---|---|
| The portal was a line of text and a project | A door on the town green that looks different at each stage, and a World Atlas of six worlds. Emberforge opens; the other four are silhouettes and cannot be pressed |
| Nothing on the other side | Five places, five creatures, ten quests, thirty items, three abilities and an outpost |
| Goods could not leave Hearthwick | Paid shipments both ways, one to three at a time |
| Most fights used a still portrait | 18 campaign, Syndicate and Vigil fighters and 5 Emberforge fighters are animated, each in its own arena |
| Town parcels were a list | The Hearthwick painting shows what is really built, its level, and whether it is idle |

### Places
Cinderwake Foundry (people and contracts), Basalt Survey (Mining), Smelting Halls (Smithing), Crucible Depths (four creatures), Warden Sanctum (boss).

### Quests
The Door That Stayed, The Forge Beyond the Gate, The First Cargo, Iron Under Ash, A Furnace Needs Fuel, Cooling the Crucible, The Brass Trail, Smoke and Stone, A Kiln of Our Own, The Crucible Warden. Together with the repeatable contracts these are listed in the Journal under "Beyond the Door".

### Achievements
First Heat, Steel in the Ash, A Furnace Never Sleeps, Forged in Fire, Furnacebreaker.

### Creatures

| | Level | Health | What it asks of you |
|---|---:|---:|---|
| Cinder Mite | 90 | 1,250 | Food |
| Basalt Shell | 94 | 1,900 | Strike while it is open |
| Forge Wraith | 98 | 1,550 | Heat protection |
| Brass Jackal | 102 | 1,700 | Better armour |
| Crucible Warden | 110 | 9,000 | Three phases with a heat pulse. Coolant, gloves and Heat Ward help |

The first Warden clear pays its unique reward once. Later clears pay ordinary rewards.

### Making things
Cinder Iron, Smelter Flux and coal become Ember Steel. Ember Steel, Basalt Plate, Brass Cogs and Furnace Glass become gear, outpost stages and the Foundry Road, a Town Hall project that widens the portal.

### What had shipped before

Of the thirty catalogue items, three were already live from Milestone 1: Cinder Iron, Smelter Flux and Ember Steel. They keep their IDs, prices and icons, and are not counted twice. **27 are new:** 12 equipment, 7 resources, 3 tomes, 2 valuables, 2 potions and 1 food. The Caravan Frame, also live before, is a Hearthwick part outside the thirty. The Warden trophy is a decoration, not an item.

### Where the older designs and the game differed

| Design | What was built, following the game |
|---|---|
| Gloves as their own slot | The game has no glove slot. Riveted Gloves use the ring slot, so they compete with the Ember Loop |
| The smelting specialist named Odile | Named Odell Venn, because the painted portrait shows a bearded man |
| Quests numbered from the catalogue | The IDs were free in the live game and are used unchanged |
| Lost goods at Ascension (first version of this work) | Called back, then reset. See Saves |

### Outpost

| Stage | Crew | Shed | Gold | Goods |
|---|---:|---:|---:|---|
| Camp | 1 | 240 | 350,000 | 40 Elder Log, 40 Steel Bar, 20 Basalt Plate |
| Staffed Workshop | 2 | 600 | 900,000 | 60 Ember Steel, 80 Basalt Plate, 25 Brass Cog |
| Improved Outpost | 3 | 1,200 | 2,500,000 | 200 Ember Steel, 100 Brass Cog, 60 Furnace Glass |

Four jobs in five-minute paid shifts. Work pauses, and charges nothing, when gold, inputs or shed space run out.

### Shipments

| Portal | Shipments at once | Goods in each | Travel |
|---|---:|---:|---|
| Charged | 1 | 60 | 5 min |
| Stabilised | 2 | 160 | 10 min |
| Licensed | 3 | 240 | 10 min |
| With the Foundry Road | same | +240 | 6 min |

The fee is 400 gold plus 12 per item. Goods and fee leave together, a shipment can be cancelled in full during its first minute, and it is delivered once.

## Artwork

124 files added to the 9 from Milestone 1; all 133 are in [asset-manifest.json](asset-manifest.json) with source pack, size and checksum. A test fails if a shipped file is unrecorded or never drawn.

| Pack | Files | Size |
|---|---:|---:|
| PR-ART-001 Hearthwick and portals | 15 | 3.8 MB |
| PR-ART-002 Emberforge | 58 | 7.1 MB |
| RB-ART-002 first fights | 5 | 1.7 MB |
| RB-ART-003 bestiary | 55 | 17.0 MB |

- **The player** stays the portrait built from their own saved look. `battleHeroes` is empty and a test keeps it so.
- **The Understudy** is the player's saved look made spectral.
- **Aurelion is unchanged in the game.** The proposed look is only in [aurelion-candidate](aurelion-candidate/compare.jpg). Open `compare.html` in that folder through the local dev server to play its animations.
- **Dungeon bosses, Descent and rift creatures** have new portraits that do not move.
- **Hearthwick** has 12 plots plus reserved civic parcels. No 15 or 18.

**Still missing:** drawn heroes that follow the appearance editor (RB-ART-004); animation for dungeon, Descent and rift creatures; Verdantia is painted but not built; Mirrorfen, Frostward and Astralis are not painted.

## Saves

One new field, `portalRealms`, plus new quest, item and ability IDs. No existing field changed and the save key is the same.

- **An old page left open** keeps the new field while it plays but would drop it on Ascension. So once somebody has been through the door, the server refuses that page (reply 426) and asks for a refresh. Before that, old pages work as today. The old page's own signed-out local save is outside the server's reach.
- **Ascension:** places, creatures, first clears, contracts and the outpost are kept. The outpost drops one stage, its crew leave and its shed empties, as Hearthwick does today.
- **Goods on the road at Ascension** are called back exactly once, before the reset: goods to where they came from, the full fee to the purse. The existing reset then clears them like everything else there. Nothing counts as delivered, no Fate Shards come from the refund, and a copy of the shipment from another tab can never arrive. A test shows the result is identical to never having sent them, so nothing can be carried through.
- **Full reset** clears everything, and older saves cannot bring it back.

## Balance

Measured with the real combat code, median of three simulated hours for each of eight classes, no talents or pets. **No existing number was changed.**

| Gear | Four ordinary creatures, kills an hour | Warden, kills an hour | Deaths |
|---|---|---|---:|
| Runite, level 90 | 43–133 | 11–19 | 0 |
| Runite, level 99 | 47–139 | 12–21 | 0 |
| Best Emberforge set with +5 enchant, level 90 | 165–367 | 46–73 | 0 |

- **Preparation matters through food, not walls.** At level 99 the Warden costs 79–315 steaks an hour unprepared, 53–225 with gloves and coolant and 17–120 in the forged set. Nobody died while food lasted.
- **Time:** about 4.3 hours of the hero's own time for the story, 0.3 for a forged set, 3.5 for the goods for a stage 3 outpost and 3.1 for the Foundry Road goods.
- **Purses pay less than Aurelion at every shard level**, so Emberforge does not replace him as a gold farm.
- **Outpost, fully supplied:** 83, 166 or 249 Cinder Iron an hour by stage, or 36, 83 or 119 Ember Steel. The hero makes about 97 Ember Steel an hour by hand. Wages are 10,800, 27,000 or 48,600 gold an hour.
- **Shipping:** 600, 1,745, 3,927 and 12,343 goods an hour through the four stages in the table above.

| Shards | Town income an hour (one of each business, level 3) |
|---:|---:|
| 0 | 518,000 |
| 60 | 1.45M |
| 100 | 2.07M |
| 300 | 5.16M |
| 1,000 | 16.0M |

At 60 shards the license is about 0.2 hours of town income, stage 2 is 0.6, stage 3 is 1.7 and the Foundry Road is 2.1.

## Downloads and speed

| Visit | Production | This build |
|---|---:|---:|
| First visit, new player | 3.1 MB | 3.9 MB |
| Era II save, town page | 3.1 MB | 5.3 MB |
| World Atlas, first time | | +0.8 MB |
| Emberforge, first time | | +0.3 MB |

A fight fetches only its own animation: 0.7 MB for a Cinder Mite, 0.6 MB for a Brass Jackal. The largest is the Vigil at 2.6 MB. The script grew from 750 to 836 KB before the browser unpacks it, as measured on the local server. With the processor slowed four times, 95% of frames in a long fight took 16.8 ms or less, and memory did not keep growing.

## Tests

| Passed | |
|---|---|
| Unit tests: Runebound 164, hub and other games 74 | 238 of 238 |
| This build beside production `ae46798`, same dice and clock, including both directions of a rollback | 9 of 9 |
| Server and throwaway Postgres | 28 of 28 |
| Content, skills, reachability | 0 problems |
| Random shipment, travel, reload and offline sequences | 1,500, nothing lost or doubled |
| Emberforge from an ordinary Era II save, by its own buttons, ending in an Ascension with goods on the road | 1,180 checks at 1440, 768, 390, 320 and 844×390 |
| Battle stage, including identical fights with and without it | 9 of 9 |
| Existing screens and click-through flows | 292 checks and 20 of 20 |
| Districts, reset on two devices, a Milestone 1-era tab left open | 312 checks, 10 of 10, 9 of 9 |
| Reduced motion, Simple View, keyboard reach on the new screens | Passed |
| Build, and type checks for Ale and Blackroot | Passed |
| The other games' built pages and scripts | Same as production's |

**Failed:** none outstanding. Found and fixed on the way: the Warden trophy covered a sign on phones, and one of the new tests failed now and then because it packed too little for a strong hire. The game was right.

**Changed test:** the production comparison ignores the second at which an achievement is noticed. New listeners make some appear up to four seconds sooner.

**Older Playwright suites (corrected).** An earlier version of this report said 25 suites could not run. Fourteen Runebound suites need Playwright, and they do run. The other eleven belong to other games and were not rerun, because those games' built files have not changed.

The fourteen now run with `test/old-browser.mjs`, using a Playwright installed outside this repository, so nothing is added to the project. On this build and on production they give **the same result in all fourteen: 162 checks pass and 113 fail on each**, and seven stop early. These failures existed before this work. Most look for screens and wording replaced in the redesign. They show that nothing changed, not that those screens are right; the newer suites above do that. Two suites needed one word changed, because a parcel can now be pressed in two places.

**Not tested:** real phones, Safari, Firefox, GitHub or Google sign-in, the production database, a real player's save. In the browser playthrough the clock was sped up with the game's own loop.

## Play it yourself

1. In this folder run `npm run dev` and open `/runebound.html`.
2. Use a copy of an Era II save (export it from the live game, import it here). An Era I save should show nothing new except one line at the gate after a first Ascension.
3. Town Map: press the door on the green. Look at it, ask Sable Quill, then give 200 coal and 10 rune shards. If the Cinderworks Gate is finished, that cost is waived.
4. Travel to Emberforge, meet the foreman and split 25 Basalt Plates.
5. Loading Dock: send 20 of anything useful. Try cancelling one within a minute.
6. License the outpost, hire a worker, pick a job, and close the game for a while.
7. Fight in the Crucible Depths, then switch between Battle view and Simple view.
8. Make coolant and gloves and beat the Warden. Put the trophy on the green. Reload.
9. Repeat a few steps on a real phone. That is the main thing I could not test.

## Release and rollback

See [M3-RELEASE.md](M3-RELEASE.md).

## Decisions for the owner

1. **Aurelion's bronze-gold look:** approve or keep today's.
2. **Duplicate businesses:** nine Smithies or Inns still earn about 5.2M an hour against 2.3M for a mixed town.
3. **Shard ceiling:** 1,000 shards is still a 21× bonus. See [SHARD-CEILINGS.md](SHARD-CEILINGS.md).
4. **Legacy Expeditions** as an alternative to repeated Ascension.

None of 2 to 4 was touched. My recommendation is still the model in [BALANCE-OPTIONS.md](BALANCE-OPTIONS.md): a second copy of a business counts for less, and shard bonuses level off. Emberforge does not depend on either.

## Next

Milestone 4 is Verdantia, whose art exists. First I would do a phone playthrough and settle decision 1.

## Pictures

Desktop: [door before](screenshots/m3-door-before-desktop.jpg) · [Atlas](screenshots/m3-atlas-open-desktop.jpg) · [town](screenshots/m3-town-after-desktop.jpg) · [Foundry](screenshots/m3-foundry-desktop.jpg) · [Cinder Mite](screenshots/m3-fight-cinder_mite-desktop.jpg) · [Warden](screenshots/m3-fight-warden-desktop.jpg) · [outpost](screenshots/m3-outpost-working-desktop.jpg) · [shipment](screenshots/m3-cargo-road-desktop.jpg) · [parcels](screenshots/m3-district-desktop.jpg) · [Ascension warning](screenshots/m3-ascend-warning-desktop.jpg)

Phone: [Atlas](screenshots/m3-atlas-open-phone.jpg) · [town](screenshots/m3-town-after-phone.jpg) · [Foundry](screenshots/m3-foundry-phone.jpg) · [Warden](screenshots/m3-fight-warden-phone.jpg) · [outpost](screenshots/m3-outpost-working-phone.jpg) · [packing](screenshots/m3-cargo-pack-phone.jpg) · [Ascension warning](screenshots/m3-ascend-warning-phone.jpg) · [Warden, sideways](screenshots/m3-fight-warden-landscape.jpg)
