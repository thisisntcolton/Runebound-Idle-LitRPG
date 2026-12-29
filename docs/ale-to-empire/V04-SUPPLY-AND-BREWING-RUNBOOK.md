# From Ale to Empire v0.4: Supply & Brewing — runbook

Branch `feature/ale-to-empire-v004-supply-brewing`, started from `main` at `aa159b7`.

| Milestone | State |
| --- | --- |
| 0. Foundations | **Approved and committed** on this branch. Not pushed, merged or deployed |
| 1. Brewing | Not started |
| 2. Suppliers and logistics | Not started |
| 3. Business management | Not started |
| 4. Living establishment | Not started |
| 5. Shack (design only) | Not started |

---

# Milestone 0: Foundations

## 1. Summary

Nothing new to play yet, and no price or balance change. A lock-up at the counter is fixed, saves can grow without breaking, establishments are data instead of special cases, and pacing is measured in whole business days.

## 2. Files changed

| File | Change |
| --- | --- |
| [service.ts](../../src/ale/service.ts) | Mugs are shared out from the front of the line |
| [save.ts](../../src/ale/save.ts) | Save version 3, step-by-step upgrades, frozen rules for old versions |
| [business.ts](../../src/ale/business.ts) | A mug knows its drink; "build the next establishment" replaces "build the Tiki Bar" |
| [catalog.ts](../../src/ale/catalog.ts) | Every establishment's numbers in one `trade` table |
| [establishment.ts](../../src/ale/establishment.ts) | One building plan per establishment |
| [main.ts](../../src/ale/main.ts), [shop.ts](../../src/ale/shop.ts), [stock.ts](../../src/ale/stock.ts), [world.ts](../../src/ale/world.ts), [arrivals.ts](../../src/ale/arrivals.ts), [animation.ts](../../src/ale/animation.ts) | Read those tables; no more "is it the Tiki Bar?" |
| [ale-pacing.mjs](../../tools/ale-pacing.mjs), [ale-player.mjs](../../test/ale-player.mjs) | Measure completed days; more strategies; four runs side by side |
| [ale-service.test.mjs](../../test/ale-service.test.mjs), [ale-save.test.mjs](../../test/ale-save.test.mjs) | New tests |
| Existing Ale tests | New names, one payroll test, three new browser scenes |

No shared file and no other game was changed.

## 3. Gameplay improvements

- With a bartender, the line can no longer freeze.
- Once the Tiki Bar is built, its row leaves the upgrade list instead of staying there greyed out.

## 4. Bugs fixed

**Counter lock-up.** Two customers each order two ales and both mugs are full. If the second order's worker reached the mugs first, that worker held them while waiting for the first customer to be served, and the first order could never be poured. The new test reproduces this on the v0.3 code.

Now nobody owns a mug. Each time work moves on, filled mugs are set aside for the earliest order first. A later order may only pour if every earlier one still has room. Walking away or losing a customer frees the mugs at once.

**Wrong payroll in the measurements.** The tool stopped on the clock, a few steps into day 11, and counted 11 wages in 10 days. Only the measurements were wrong; the game always paid correctly.

## 5. Save compatibility

- **Same save key.** v0.1, v0.2 and v0.3 saves open with gold, reputation, stock, upgrades, staff, skills and ledger history intact.
- **A copy of the original is kept** before the first write: `…:before-v04` for v0.3 saves, `…:before-v03` for older ones. A confirmed reset removes them.
- **Additions need no conversion.** A save without a new product, ingredient, skill or ledger line gets an empty one. Whole new fields, such as batches or contracts, are added to one list with a starting value.
- **Price and storage changes cannot damage a save.** Stock above a smaller limit is kept.
- **Unknown content means a newer version.** Such a save, like a damaged one, is reported and never overwritten.
- **No way back without the copy.** v0.3 cannot open a converted save. A rollback after release would need the `:before-v04` copy, and progress made since would be lost.

The new systems themselves (batches, contracts and so on) are not in the save yet. Each arrives with the milestone that uses it.

## 6. Artwork used

Only what v0.3 already uses; the list of required images is identical. Reviewed on the `art/idle-realms-assets` branch for Milestone 1:

| Need | Available |
| --- | --- |
| Barley, pale, dark and roasted malt, hops, yeast, spring water | G6-ART-005, icon and world sprites |
| Amber ale | G6-ART-005, bottle |
| Brewing station | G6-ART-004, `brewing_workbench` |
| Storage and deliveries | G6-ART-004 and 005: casks, kegs, barrel racks, grain sacks, crates |

## 7. Missing artwork

- Brew kettle or fermenting vessel with stages (empty, brewing, ready). The workbench can stand in, with a progress bar.
- A mug of amber ale that differs from pale ale.
- Brewing poses for the merchant.
- Supplier characters and a delivery cart in motion (Milestone 2).
- Still open from v0.3: a bartender sheet, eating poses, carrying poses.

## 8. Baseline

40 random seeds per row, simulated owner with one second of reaction time unless stated.

### From the stand to the Tiki Bar

| Strategy | Minutes, median (range) | First sale | First upgrade | Hired | Presses a minute |
| --- | --- | --- | --- | --- | --- |
| Ale only | 13.5 (11.7–16.7) | 5 s | 6 s | – | 5.4 |
| With food | 13.4 (10.1–15.4) | 8 s | 9 s | – | 5.6 |
| Bartender first | 19.9 (17.1–22.9) | 8 s | 9 s | 3.7 min | 3.4 |
| No upgrades | 8.4 (7.4–12.2) | 8 s | – | – | 5.6 |
| Every upgrade | 27.9 (24.7–31.5) | 8 s | 9 s | – | 6.1 |
| Slow owner, 4 s | 13.3 (10.5–15.8) | 6 s | 12 s | – | 5.5 |

All 240 runs reached the Tiki Bar and every book balanced.

### Operating profit per day, over ten completed days

| Owner | Stand alone | Stand + bartender | Tiki Bar alone | Tiki Bar + bartender |
| --- | --- | --- | --- | --- |
| Always there | 20.5 | 15.7 | 46.4 | 40.9 |
| Half | 18.9 | 15.8 | 43.3 | 41.3 |
| Mostly away | 6.9 | 15.0 | 16.5 | 39.1 |

Wages are now exactly 5.0 a day (the old tool showed 5.5).

**Return on the 20-gold bartender:** for an owner who is mostly away, about 2.5 days at the stand and 1 day at the Tiki Bar. For an owner who is there half the time or more, never: the bartender saves presses, not money.

**Balance is unchanged.** The same tool on the v0.3 code gives the same figures, except for differences of at most 0.3 gold a day in some bartender rows, where orders are now shared differently.

**For Milestone 1:** skipping every upgrade is the fastest way to the Tiki Bar, because the upgrades do not pay for themselves on the way. Brewing equipment should not repeat that.

## 9. Test results

| Check | Result |
| --- | --- |
| Ale unit tests | 53 of 53 passed |
| – orders, mugs and both worker sequences | 1,500 combinations, plus 150 runs with random interruptions |
| Ale browser scenes, desktop and emulated phone | 18 of 18 passed |
| New game to Tiki Bar in the real page, then rollover, reset, tablet | Passed: 9.4 game minutes, 30 orders, 1.97 presses per order, books balanced |
| Menus: own button, cross, Escape, outside press; mouse and touch | Passed |
| Road: both directions, varied speeds, no jumps, no sliding | Passed |
| Busy Tiki Bar frame time | 17.7 ms median, 19.6 ms worst (6–7 people at once) |
| Missing artwork | Game stops with a "reload" message, save untouched, reload recovers |
| Type checks (Ale, God's Pit, Blackroot) and production build | Passed |
| God's Pit, hub and Blackroot unit tests | Passed |
| Runebound unit tests | 103 of 104. The remaining one needs a path to an old production checkout, and fails the same way on the released code |

Not tested: physical phones, Safari, Firefox. Browser tests for the other games were not rerun, because none of their files changed.

## 10. Screenshots

[Busy road](./screenshots/v04/busy-road-desktop.png) · [Converted v0.3 save](./screenshots/v04/v03-save-desktop.png) · [Bartender](./screenshots/v04/bartender-desktop.png) · [Upgrades](./screenshots/v04/upgrades-desktop.png) · [Phone](./screenshots/v04/tiki-mobile.png) · [Phone, landscape](./screenshots/v04/tiki-landscape.png) · [Phone, stock](./screenshots/v04/stock-mobile.png) · [Missing artwork](./screenshots/v04/missing-artwork-desktop.png)

## 11. Known limitations

- **Two drinks need one more rule.** If the counter is full of pale ale poured ahead and the first customer wants amber, nobody can pour. It cannot happen with one drink. Milestone 1 must solve it, for example by keeping one mug free or emptying one back into the barrel.
- The four later establishments are listed but have no numbers or buildings.
- The emergency barrel for a broke owner is always pale ale.
- One missing image stops the whole game.

## 12. Recommended next steps

1. Approve this milestone and commit it.
2. Milestone 1: amber ale, four ingredients, the brewing station and the Brewing skill, with the two-drink rule first.
3. Settle one question before then: should brewing open at the stand or at the Tiki Bar? I recommend the Tiki Bar, so the first 13 minutes stay simple.

## 13. Proposed commit message

```
Ale to Empire v0.4 M0: fix counter lock-up, extensible saves, data-driven establishments

- Share filled mugs from the front of the line so two workers cannot block each other
- Save version 3 with stepwise migrations and a kept copy of the v0.3 save
- Describe establishments in data; no price or balance change
- Measure pacing over completed business days and record the baseline
```

## Run the checks

```powershell
node --test test/ale.test.mjs test/ale-art.test.mjs test/ale-business.test.mjs test/ale-service.test.mjs test/ale-save.test.mjs
npm.cmd run typecheck:ale
node tools/ale-pacing.mjs 40
# With a page server and an isolated Chrome (see README):
node test/ale.browser.mjs
node test/ale-living.browser.mjs
```
