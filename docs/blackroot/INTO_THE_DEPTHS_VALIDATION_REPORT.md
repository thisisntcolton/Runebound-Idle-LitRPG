# Into the Depths: validation report

Branch `feature/blackroot-into-the-depths-combat`, based on `1f90d4f`. Checked on Windows 11 with headless Chrome on 28 December 2026. Not merged and not deployed.

## Results

| Check | Result |
| --- | --- |
| Type check, `tsc -p tsconfig.orcvillage.json` | Pass |
| Production build, `vite build` | Pass |
| Blackroot Node tests, `test/orc-*.cjs` | 114 of 114 entries pass, including the new combat file (19 tests) |
| Responsive layout sizes, `test/orc-responsive.cjs` | 15 of 15 pass |
| New combat scenes, `test/orc-depths-combat.browser.mjs` | 17 of 17 pass on the production build |
| Desktop and mobile suite, `test/orc-desktop.browser.mjs` | Pass on the production build |
| Raid defense suite | Pass |
| Village and residents suite | Pass |
| Living Tribe scenes | 34 of 34 on the production build |
| Rollback: the live release reads a new save | Pass; equipment, mastery, arrows and old ability choices kept |
| Other games: content and skills tests | Pass |
| Other games: every entry page of the build opens without a script error | 7 of 7 |

One small change followed the raid and village runs: the ability bar now fades only for ground it would cover. Everything else in the table was run on the final code, except the rollback, Node, content and skills tests, which do not involve that display change.

Earlier runs found and fixed two faults: Gruk drifting from a boss to its helpers, and a blow landing on a closer bystander. The pickaxe scene failed once while two suites shared the computer and has passed twice since.

## Coverage of the brief

- **Combat rules (Node):** damage and timing, spam, frame rate, stamina, direction, projectiles, ammunition, every guard type, perfect block, rear attacks, guard break, condition, broken items, repair, stagger, patterns, defeat, migration.
- **Input (browser):** keys 1 to 4, moving while attacking and blocking, hold and release, three fingers at once, touch cancel, lost focus, menus, typing, defeat and travel.
- **Layout (browser):** 320×568, 390×844, 430×932, 844×390, 768×1024, 1366×768 and 1920×1080. No page scrolling, buttons on screen and at least 44 pixels, round buttons apart from each other, joystick, navigation and status.

## Tests changed on purpose

- `orc-art-of-war`: Heavy Attack no longer needs level 3 or a cooldown, so those checks use Cleave.
- `orc-early-combat`: heavy share is 2.25. This test compares the resolver over fixed intervals and does not simulate the new timing.
- `orc-desktop`: new controls. Boss and wolf fights hold the attack key instead of expecting one instant hit per tap.
- `orc-living-tribe`: the hammer scene lets the goblin land a blow before Gruk swings.

## Not checked

- Physical phones or tablets. All touch results are Chromium emulation.
- Safari and Firefox.
- Sound by ear, reduced-motion settings in a browser, and a full playthrough with a real long-running save.
- The API tests, since nothing they cover changed.

## Known limits

- Temporary visuals for throwing, shooting, guarding and missiles.
- Three added sounds exist only as Ogg, so browsers without Ogg support stay silent for them.
- A stone thrown at an animal is weak by design at higher levels.

## Pictures

In [into-the-depths-screenshots](into-the-depths-screenshots/): desktop combat, heavy windup, blocking, warnings, repairs and loadout; phone blocking; and one picture per tested size.
