# Milestone 1: release readiness

**Approved for release by the owner on 29 December 2026.** No fault is open that would lose or damage a save. Real phones, Safari and Firefox have not been tested.

Branch `feature/runebound-m0-foundation`, brought up to date with production (`aa159b7`). No production database or player save was read or changed.

## What changed since the last review

- **Two of the three Merchant Quarter parcels are kept**, one for the Town Hall and one for the Warehouse. No business can stand on them, and demolishing the building does not free the parcel. This closes the route to +62% income.
- The rule is one line of data per district. Later districts can keep parcels for their own buildings or leave them all open to businesses.
- **Fixed:** parcels in the Quarter that the player already owned said "Town level 9 required". They now say "Select to manage".

## Income: the ceiling is about 26%, not 23%

The approved +23% assumed a Smithy on the open parcel. The player chooses, so this is the full range, for a town with one of each business at the same level:

| Open parcel | Level 1 | Level 3 | Level 5 | Level 5, 1,000 shards |
|---|---:|---:|---:|---:|
| Inn | +27% | +26% | +25% | +24% |
| Smithy | +20% | +23% | +24% | +26% |
| Gilded Bean | +11% | +13% | +15% | +15% |
| Any other | +2 to 12% | +2 to 10% | +2 to 9% | +2 to 8% |

While that Smithy makes Caravan Frames, income is about the same as today (−1%).

## Checks

| Asked for | How it was tested | Result |
|---|---|---|
| Era I unchanged | Production and this build played the same life with the same dice: skills, a full town, hirelings, absences of up to 30 hours, combat, Ascension | Identical at every step |
| Era II before the Charter | The same test | Identical, with one rounding effect described below |
| Existing content | Every existing action, item, business, enemy, upgrade and talent, and the shard bonus, compared with production | Unchanged |
| Old saves | Saves from production loaded here, and back again | Nothing lost |
| Rollback | A half-finished Milestone 1 save run on production for nine hours, then loaded here again | Projects, buildings, shelves and new goods all intact |
| Old tab, shared account | A production page and a new page in Chrome, real server code, throwaway database | 8 of 8 |
| Emberforge chain | Six hours of mining, smelting and frame-making, with every item counted | Exact for ore, flux, steel, Elderwood and frames |
| Online against away | The same six hours watched and unwatched | Same steel and frames; gold within 2% (random takings) |
| Town Hall projects and Warehouse | Paying in stages, 1,000 random goods moves, raids, absences | Pass |
| Whole feature by clicking | Chrome at 1440, 768, 390 and 320 px | 312 checks, no page errors |
| Existing screens | Six sizes | 292 checks, 0 failures |
| Battle stage | Chrome | 9 of 9 |
| Full reset on two devices | Chrome | 10 of 10 |
| Runebound unit tests | Includes the comparison with production | 137 of 137 |
| Cloud save API | Throwaway database | 27 of 27 |
| Other games | Type checks; hub and Godspit tests; no file of theirs changed | Pass; 41 of 41 |
| Speed | Town step with 12 plots; 60 hours away | 0.02 ms; 54 ms |
| Download | Compressed game script | About 7 KB larger |

## Things to know

1. **"Two Timelines" can still cost a player the Quarter.** If two devices have both moved on, the game asks which save to keep. It compares gold, XP and shards, but does not mention that one side has a bigger town. Choosing "Keep this device" on the older one replaces the newer town. That is how every conflict works today, but there is now more to lose. Adding a line about the town is a small follow-up.
2. **Old tabs from the current release are safe.** They can load a twelve-plot town, show every screen, keep playing and sync back without losing anything. They cannot manage the new buildings. Tabs from before Milestone 0 are told to reload.
3. **Rounding.** Businesses now take turns during an absence. If an Era II debt is paid off while away, a different shift pays its last coin. The difference was 50 gold in 2.8 million.
4. **Demolish still has no confirmation**, and that now includes a 400,000 gold Town Hall. Finished projects survive it.
5. Fourteen older browser suites failed at the last review, on this branch and on the live game alike. They describe earlier versions and were not run again.

## Not tested

Real phones or tablets, Safari, Firefox, sign-in through GitHub or Google, the production database, or a real player's save. Clicks were sent by script.

## Deployment plan

The game page and the server ship together in one deployment. There is no database change, new setting or new package.

1. Owner approves the income range and the release.
2. Commit, push the branch, and wait for its preview build. Click through the Charter, both civic buildings and a project on the preview, on a real phone if possible.
3. Merge to `main`. Production deploys by itself.
4. Within ten minutes, check the live page, sign-in screen, leaderboard and other games load, and that an Era II save shows four district tabs. Use a test account, never a player's.
5. For the first day, watch the server log for save errors and "update required" replies.

## Rollback plan

**Go back to `aa159b7` and never further.** Anything older than `9aad700` erases towns with more than nine plots.

- **How:** restore the `aa159b7` deployment in Vercel, or revert the merge on `main`.
- **What players see meanwhile:** the Quarter's land and buildings stay but cannot be managed. The third parcel's business keeps working. Automatic restocking stops. A Smithy making frames goes back to trade goods and will use any bars in its storeroom. Emberforge mining and smelting pause.
- **What is kept:** projects, part payments, shelves, settings, frames, steel and ore. All of it works again when the release returns.
- **When to do it:** any report of a lost building or goods, save errors above normal, or the page failing to load.

## Pictures

[Kept parcels, desktop](screenshots/m1-kept-parcels-desktop.jpg) · [Kept parcels, phone](screenshots/m1-kept-parcels-phone.jpg) · [Merchant Quarter](screenshots/m1-quarter-desktop.jpg) · [Town Hall](screenshots/m1-town-hall-desktop.jpg) · [Smithy order](screenshots/m1-work-order-desktop.jpg) · [Charter, phone](screenshots/m1-charter-phone.jpg) · [Warehouse, phone](screenshots/m1-warehouse-phone.jpg) · [Stock, 320 px](screenshots/m1-stock-tab-small.jpg) · [An old tab asked to choose](screenshots/m1-old-tab-choice-phone.jpg)

## Run it again

`RB_ROLLBACK_ROOT=<checkout of aa159b7> npm run test:release`, then `npm run test:reset`, `npm run test:districts` and `npm run sim:era2`. The browser tests explain their setup at the top of each file.
