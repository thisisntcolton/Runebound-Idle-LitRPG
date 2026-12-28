# The Art of Encounters: validation

Branch `feature/blackroot-art-of-encounters`, from `b25b222`. Not merged, not deployed.

## Automated tests

| Check | Result |
| --- | --- |
| Type check (`tsconfig.orcvillage.json`) | Pass |
| Blackroot rule tests (`test/orc-*.test.cjs`) | 139 of 139 pass; 27 are new |
| Production build | Pass; contains no test bench code |
| Repository content and skills tests | Pass |
| Layout test (`test/orc-responsive.cjs`) | Pass |

## Browser tests

Chrome 159, headless, against the production build. Bench scenes use a `--mode fixture` build.

| Suite | Result |
| --- | --- |
| Encounters, new (`orc-encounters.browser.mjs`) | 26 of 26 pass |
| Four-ability combat | 17 of 17 pass |
| Desktop and mobile game | Pass |
| Village defense and raids | Pass |
| Residents and production | Pass |
| Living Tribe | 34 of 34 pass |
| All seven game pages load without errors | Pass |

**Failures on the way.** While three or four suites shared the computer, three scenes failed once each: Living Tribe "gruk walks in four directions", Living Tribe "the hammer swings", and the desktop suite's campfire prompt. Each passed when repeated: the walk 4 of 4, the hammer 6 of 6, the desktop suite in full. The released build behaved the same in the two Living Tribe scenes. These scenes depend on timing or chance, so treat a single failure under load with care.

## Coverage of the brief

| Requirement | Checked by |
| --- | --- |
| Independent health, timing, separation, routes around walls | Rules and browser |
| Several attackers against one guard, from behind, perfect block, guard break | Rules |
| Wide and piercing blows, each enemy once | Rules |
| Archer, support, guardian, brute, skirmisher | Rules and bench in the browser |
| Alarm, faction peace, leash, reset, reinforcements | Rules and browser |
| Rewards once, also after reload and return | Browser |
| Gruk's death, travel, menus, lost focus | Browser |
| Three fingers at once in a group | Browser, emulated touch |
| Seven screen sizes from 320 × 568 to 1920 × 1080 | Browser, emulated |
| Raids, settlements, gathering, crafting, cooking, fishing | Existing suites |

## Saves

- A save from this branch was loaded in a build of the released version (`1f90d4f`): experience and wood were kept, and so was the unknown encounter field. Loaded again here, the goblin group still had its fallen archer down.
- The save version is still 2. No migration.

## Screenshots

In `art-of-encounters-screenshots/`: each placed group, mixed five on desktop and phone, twelve enemies, guardian, archer, support, and all seven sizes.

## Found and fixed while testing

- At 320 × 568 the target panel hid Gruk near the top of a map. The panel now turns see-through over him or the next blow.
- Full-size health bars covered the enemies in a crowd. Only the target keeps a full-size bar.
- The risk word ignored the rest of the group.

## Not tested

Real phones or tablets, Safari, Firefox, gamepads, screen readers, long sessions, and balance with real players.

## Known limitations

- On very small screens the character card can still cover enemies near the top of a map.
- Several roles share walk art; there are no attack or guard drawings for enemies yet.
- Raiders keep their older behaviour and do not use roles.
- Bandits have no standing system, so the Toll Crew is always hostile.
- One unexplained pause of over a second appeared once in the slowed phone measurement. See [ENCOUNTER_PERFORMANCE_REPORT.md](ENCOUNTER_PERFORMANCE_REPORT.md).

## Before release

1. Play on at least one real Android phone and one iPhone.
2. Owner approval of placed groups and their difficulty.
3. Approval to merge, which also brings in the four-ability combat work below this branch.
