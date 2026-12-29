# Milestone 1: implementation and test report

Status: built and committed on `feature/runebound-m0-foundation` and approved for release. Release checks, and changes made after this report, are in [M1-RELEASE.md](M1-RELEASE.md). The Fate Shard bonus is unchanged; see [SHARD-CEILINGS.md](SHARD-CEILINGS.md).

## Fixed first

| Problem | Now |
|---|---|
| A building shut by a raid still worked while the player was away | The shutdown comes off the start of the absence, then the building resumes. This lowers offline earnings for players who are raided |
| Loading a town whose plot list was not exactly nine long erased it | Plots are only ever added to the end. Every building, level, storeroom and worker stays. Unknown buildings are kept and left idle |
| An old browser tab could load a longer town and save over it | The game states its version when it syncs. The server tells pages that are too old to reload, and their local save is untouched |
| A failed save import raised an error instead of its message | The message appears. This bug is in the live game too |

**Release order matters.** The live game still erases longer towns. These fixes must be live before any player can have a twelfth plot, and a rollback must never go further back than them. They were kept apart from the district work and can ship on their own.

## What a player gets

Everything needs Era II. In order:

1. **A Charter Beyond the Cycle.** 1.5M gold, 200 Yew, 120 Elderwood, 80 Steel, 25 Runite. Give goods at any pace. It opens the **Merchant Quarter**: three more parcels, already owned. One is kept for the Town Hall and one for the Warehouse.
2. **Town Hall.** Shows every business and whether it is working, raided, unstaffed, out of stock or unable to pay. It also runs the civic projects.
3. **The Cinderworks Gate.** Opens Emberforge freight: mine Cinder Iron, refine Smelter Flux, smelt Ember Steel. The Town Smithy can then take an order for **Caravan Frames**, which cost goods and wages and earn no gold.
4. **Warehouse.** One shared store. Send goods to a business by hand and mark an amount businesses must leave alone.
5. **The Great Warehouse.** 20 Caravan Frames, 20 Ember Steel, 150 Elderwood, 2M gold. The Warehouse then restocks businesses by itself, online and away, and can take in the raw goods the town produces.

The Craftsmen's Ward and Arcane District appear as "Not yet" and sell nothing. There is no travel, combat, quest, currency or skill in this milestone.

**Ascension** keeps land, civic buildings, projects (including part payments) and Warehouse settings. It empties the shelves, as it already empties storerooms. **A full reset** clears all of it.

## Balance to approve

| Question | Measured |
|---|---|
| Cost of everything, new to Era II (60 shards) | About 4.1 hours of town income, plus 2.7 hours of gathering and smelting by hand |
| The first step, the Charter | 1.2 hours of town income plus 0.8 hours of making |
| Cost for an established player (300 shards) | 0.2 hours of town income plus 2.2 hours of making |
| Town income with Hall, Warehouse and one more business | +23% at level 3 with a Smithy; up to +27% with an Inn |
| The same, with that smithy making frames | About the same as today (−1%) |
| Town income if all three parcels became businesses | +62% at level 3. **No longer possible** |
| Sharing goods through the Warehouse instead of splitting them evenly | +4% over eight hours with limited goods |
| Cinder Iron against Runite, levels 99–104 | +35% XP and +57% vendor value an hour, before Adamant opens at 105 |
| Ember Steel against Runite Bars, XP an hour | +31% |

Two rules hold the income down. Town-wide bonuses in the Quarter do not add to Old Hearthwick's: only the better of the two counts. A finished frame sells for no more than the goods in it.

The owner chose to keep two of the three parcels for civic buildings, so +62% cannot be reached, even by demolishing them after the projects are done.

These figures use one of each business with ordinary stock. Rune Shards, 10 of which the gate needs, are not counted because they are found, not made.

## Tests

| Check | Result |
|---|---|
| Runebound unit tests, including 23 new for this milestone and 14 for the fixes | 127 of 127 |
| Cloud save API against a throwaway database | 27 of 27 |
| The whole chain by clicking, in Chrome at 1440, 768, 390 and 320 px | 260 checks, no page errors |
| Reset across two devices, in the browser | 10 of 10 |
| Battle stage, in the browser | 9 of 9 scenes |
| Existing screens at six sizes | 292 checks, 0 failures |
| Content, skills and reachability | 0 problems |
| Other games' type checks; hub and Godspit tests | Pass; 41 of 41 |
| Six older balance simulations | Same output as the live game |
| 14 older browser suites | **All still fail**, with the same failed checks as the live game. They describe earlier versions |

The new tests cover reset, Ascension, export and import, cloud sync between two devices, old saves, more than nine plots, raids while away, and 1,000 random Warehouse moves that must neither create nor destroy a single item.

**Not tested:** real phones, Safari, Firefox, the production database, or a real player's save. Clicks were sent by script, not by hand.

## Limits

- Demolish has no confirmation, as today. That now includes a 400,000 gold Town Hall; projects are kept if it is demolished.
- A building's raid timer uses the device clock, as today.
- The Quarter's art is one flat picture. Its parcel cards are the controls.

Pictures: [Merchant Quarter](screenshots/m1-quarter-desktop.jpg) · [Town Hall](screenshots/m1-town-hall-desktop.jpg) · [Smithy order](screenshots/m1-work-order-desktop.jpg) · [Charter, phone](screenshots/m1-charter-phone.jpg) · [Warehouse, phone](screenshots/m1-warehouse-phone.jpg) · [Stock, 320 px](screenshots/m1-stock-tab-small.jpg)

Run them: `npm run test:reset`, `npm run test:districts`, `npm run sim:era2`, and `node test/runebound-m1-districts.cdp.mjs` with Vite and Chrome running.
