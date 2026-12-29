# Baseline report

Base `7cd81fe`, 28 December 2026.

## What already existed

- Two eras: skills 1–99, then 99–199. Thirteen skills, eight classes, nine town plots, nine business types, house, pets, expeditions, The Wastes, world boss and casino.
- The Reimagined interface, cloud saves, leaderboard, and visits to other players' towns.
- A battle stage that draws what the combat engine reports and never decides an outcome. Its sprite registry is empty on main, so fights use portraits and icons.
- On the art branch, for review and not in the game: PR-ART-001 (Hearthwick districts and portals), 002 (Emberforge), 003 (Verdantia) and RB-ART-002 (first fights).
- Not merged: `feature/runebound-mobile-foundation`, a mobile shell. It also edits `src/ui/render.js`, so expect a small conflict.

## Bugs fixed

| Bug | Effect on players | Fix |
|---|---|---|
| Companion kills skipped combat XP | A Beastmaster's swing earned nothing whenever the companion landed the kill. At level 20 in the Meadow, that was every fight. | XP for the swing is always credited, then the kill settles once |
| Failed payday consumed stock | A shift that could not pay wages still used up its materials | The shift is planned on a copy; stock, gold and progress change together or not at all |
| Town profit was misquoted | The panel left out the player's gold bonus and the Ledger's cut | The quote and the shift use the same calculation |
| No land after an Era I Ascension | The town had no parcels to buy until the page was reloaded | Parcels are rebuilt when the Ascension happens |
| "Two Timelines" on reload | Signed-in players were asked to choose between two copies of the same save on every reload | The device remembers which cloud revision it last matched |
| Old "hard reset" was not a reset | It cleared the device only, and the cloud copy could bring the old character back | Replaced; see [RESET.md](RESET.md) |

Attack plus Hitpoints XP per hour for a Beastmaster, before and after:

| Place, level | Before | After |
|---|---:|---:|
| Meadow, 20 | 0 | 81,560 |
| Forest, 35 | 73,006 | 158,870 |
| Caves, 50 | 153,622 | 236,291 |
| Peaks, 70 | 257,585 | 323,919 |
| Dragonspire, 99 | 406,845 | 461,823 |

The XP formula is unchanged. XP lost before the fix is not paid back, because saves do not record it.

## Known problems, not changed

| Problem | Why it waits |
|---|---|
| Buildings halted by a raid still work while the player is away | **Fixed before Milestone 1**; see [M1-REPORT.md](M1-REPORT.md) |
| `initTown` replaces the whole plot list if its length is not nine | **Fixed before Milestone 1**; see [M1-REPORT.md](M1-REPORT.md) |
| Public town snapshot keeps at most 12 plots | **Fixed before Milestone 1**; see [M1-REPORT.md](M1-REPORT.md) |
| Out-of-stock buildings keep their town-wide bonus; identical bonuses stack without limit | Balance; decision A |
| Masteries stack without limit | Balance; decision B |
| The server's leaderboard level counts XP banked past 99 in Era I | Changes public rankings; do it with the M1 server work |
| `DELETE /api/save` still exists and would drop the reset marker | Nothing in the game calls it. Remove it in M1 |
| The reset endpoint has no rate limit of its own | It needs a signed-in session and the typed phrase |
| Meadow background is cropped and blurry on wide screens | RB-ART-002's stage images fix it |
| 14 older browser suites no longer match the interface | See below |

## Test results

Final code, this machine.

| Check | Result |
|---|---|
| Runebound unit suites (10, including production rollback) | pass |
| New reward and payroll tests; reset tests | 7 of 7; 14 of 14 |
| API tests on a throwaway in-memory Postgres | 26 of 26 |
| Two devices, one account, one reset, in Chrome | 10 of 10 |
| Battle stage in Chrome | 9 of 9 |
| Interface regression, 8 sizes from 320 to 1440 px | 292 checks, 0 failures |
| Content, skills, reachability | pass |
| Balance and the levels, cycle, prestige, road, deep and boss simulations | output identical to main |
| Casino simulation | pass; unseeded, so numbers vary from run to run |
| Ale to Empire, Blackroot ticket, Adventurers Guild, Lineage and hub tests; both typechecks; production build | pass |

**Older browser suites.** Fourteen Playwright suites were run against both the live build and this branch. Thirteen fail on **both**. Every check gives the same result on each side, so this branch adds no failure. Most look for screens that have since been redesigned. They need rewriting before they can protect anything.

**Not tested:** a real phone or tablet, Safari or Firefox, a production or staging database, a real sign-in provider, and a full natural playthrough from level 1.

Commands: `npm run test:reset`, `npm run test:api`, `npm run sim:era2`, `npm run test:content`, `npm run build`. The browser tests list their setup at the top of each file.

## Screens

[Town profit, desktop](screenshots/town-profit-desktop.jpg) · [phone](screenshots/town-profit-phone.jpg) · [Combat, desktop](screenshots/combat-desktop.jpg) · [phone](screenshots/combat-phone.jpg) · [Reset, desktop](screenshots/reset-dialog-desktop.jpg) · [phone](screenshots/reset-dialog-phone.jpg) · [Old device after a reset](screenshots/stale-device-phone.jpg) · [Fresh game](screenshots/fresh-game-after-reset.jpg)

[Trial of RB-ART-002](screenshots/trial-only-RB-ART-002-forest.png): test page only, not in the game.
