# Release readiness: Beyond the Gate

**Ready for a preview build and a phone playthrough. Not yet ready for production,** because nobody has played it on a real phone, and because rolling it back would cost some players progress (below).

| | State |
|---|---|
| Code | Committed locally on `feature/runebound-beyond-the-gate`, from production `ae46798` |
| Automated and browser tests | All current suites pass. See [M3-REPORT.md](M3-REPORT.md) |
| Old Playwright suites | Same result as production in all fourteen |
| Database, settings, packages | No change |
| Fate Shard bonuses, town income, Ascension requirement | Unchanged |
| Aurelion | Unchanged, waiting for approval |
| The player's look, and the Understudy | The player's own saved look. No fixed hero |
| Real phone, Safari, Firefox, real sign-in | **Not tested** |

## Rolling back

**Fix forward if at all possible.** Production does not know about the realms, and that cannot be changed after the fact.

| If production `ae46798` is restored, a player who has been through the door | |
|---|---|
| Plays on, saves, reloads, goes offline | Keeps everything. Realm progress is out of reach and stands still |
| **Ascends** | **Loses realm progress for good:** first clears, trophy, outpost, contracts and goods on the road. Finished quests stay finished |
| Has a cloud save | Can still use it. The restored server no longer refuses older pages |
| Later gets this release back | Finds everything as it was, unless they Ascended. If they did, the door and finished quests are open but the outpost must be licensed again and contracts already paid can be paid once more |

Never go further back than `9aad700`. Before that, towns with more than nine plots are erased.

## Fixing forward instead

| Problem | Do this | What players lose |
|---|---|---|
| Something in Emberforge is wrong | **Shut the realm.** In `src/data/realms.js`, give `emberforge` a line such as `later: 'Shut while something is mended.'` and release that | Nothing. Heroes wake in Hearthwick, the outpost stands still and charges nothing, shipments already sent still arrive, and Ascension still keeps realm progress. Remove the line to reopen. Tested |
| One animation or arena is wrong | Remove its entry from `src/data/battle-art.js` | Nothing. That fight shows its portrait |
| All the combat art is wrong | Revert the combat artwork commit | Nothing. It holds no saved data |
| A price, drop or creature is wrong | Correct it in `src/data/emberforge.js` | Nothing |
| Cloud saves are refused in error | Correct `protocolFor` in `src/core/compat.js` | Nothing. The game goes on saving on the device |

Do not revert the portal infrastructure commit once players have used it. It is what protects their realm progress at Ascension and from old pages.

## Commits

Each one was exported on its own, built, and passed the tests it contains. The second was also played through by its own buttons without the artwork, and a revert of the third was tried and applies cleanly. They are stacked: undo them from the last to the first.

1. `467dd79` **Portal infrastructure:** realm routing, travel, shipments, the shared clock, outpost rules, save and server protection. Nothing is visible to players yet.
2. `b82cb68` **Emberforge:** the door, Atlas, five places, quests, items, creatures, outpost screens, and the Hearthwick paintings.
3. `70da8c5` **Combat artwork:** animated fighters, arenas, portraits and the Understudy. It can be reverted without touching the other two.
4. The commit that holds this page: **reports, screenshots and the runner for the old test suites.**

The realm's definitions file is in the first commit, because the portal's rules read it. Emberforge's screens are in the second, because they share the main screen code with the Atlas.

## Steps to release, when approved

1. Push the branch and open its preview build.
2. Play it on a real phone from an exported Era II save, using the instructions in [M3-REPORT.md](M3-REPORT.md).
3. Merge to `main`. Game and server ship together.
4. Within ten minutes, check that the page, sign-in screen, leaderboard and other games load. Use a test account to go through the door and send a shipment.
5. For the first day, watch the server log for save errors and "update required" replies. Some of those are expected from tabs left open.

## The second brief, checked

| Section | Met | Evidence or note |
|---|---|---|
| 1, 2 Preparation | Yes | Isolated branch. Only Runebound files changed |
| 3 World Atlas | Yes, with one note | Six worlds with emblem, status and character. The four future worlds show no requirements, activities or resources, because none exist yet |
| 4 Travel | Yes | One hero, one job; free return; The Door That Stayed. Tested across reloads |
| 5 Five locations | Yes | Each has something to do. Played through by its own buttons |
| 6 Five creatures and the Warden | Yes | Each has its own habit. All eight classes win. First clear pays once |
| 7 Quests, achievements, items | Yes | 8 regional and 2 introductory quests, 5 achievements, 30 items, each with a source and a use |
| 8 Resources | Yes | Iron to steel to parts to frames to a Hearthwick project; heat, fuel and preparation |
| 9 Outpost | Yes | Three stages; stops without charge when anything runs out |
| 10 Shipments | Yes | 1,500 random runs lose and duplicate nothing. Shown in the Town Hall and Warehouse |
| 11 Hearthwick | Yes | 12 plots and civic parcels only |
| 12 Combat art | Yes | 18 listed fighters and 5 from Emberforge. Dungeon, Descent and rift portraits do not move and are not described as animated |
| 13 Balance | Yes | Simulated at 0, 60, 100, 300 and 1,000 shards, eight classes, four sets of gear. The four gear sets were measured at 60 shards; shard levels were compared on gold |
| 14 Saves | Yes | Every listed case is tested, on test data only. Ascension with goods on the road is now settled |
| 15 Testing | Yes, with one note | Everything available was run. Chrome only, and phone sizes are emulated |
| 16, 17 Report and acceptance | Yes | All nineteen points are in [M3-REPORT.md](M3-REPORT.md) and here |

Not started, as asked: Milestone 4, Verdantia, new classes and new skills.
