# The Art of War: validation report

BR-COMBAT-003, branch `feature/blackroot-art-of-war`, 28 December 2026. Windows 11, Node 24, headless Chrome 159. Released 29 December 2026 together with From Ale to Empire v0.4. All suites were run again on the combined release: 160 Node tests, and every browser suite, including all 34 Living Tribe scenes.

**No physical phone or tablet was used.** Phone and tablet results come from Chrome's emulated screen sizes and touch.

## Results

| Check | Result |
| --- | --- |
| Blackroot typecheck | Passed |
| Production build, all games | Passed; the development bench is not in it |
| Node tests | 156 of 156, 17 of them new |
| Hub, release, Adventurers Guild, content and skills tests | 6 of 6 files |
| Art of War browser suite, new | 16 of 16 |
| Four-slot combat browser suite | 17 of 17 |
| Encounter browser suite | 26 of 26 |
| Desktop browser suite | 36 of 36 |
| Village defence and resident browser checks | Passed |
| Living Tribe browser suite | 33 of 34 together; the last passed alone. See below |

No file of another Idle Realms game changed. Their own browser suites were not run.

### Timing-sensitive scenes

In an earlier run beside another suite, eight Living Tribe scenes and one encounter scene failed. The encounter scene passed when repeated. Of the eight, six passed when repeated as a group. "gruk walks" and "pickaxe" failed in that group on this branch **and on a build of the live version**, and both passed alone. In the last full run only "pickaxe" failed, and it passed alone. These scenes sample drawn frames and need a quiet computer.

### Tests that had to change

- Item counts: ten new items.
- The four slot menus became the ability book, so the loadout scene uses that.
- An item's name no longer ends in "[Common]". Rarity has its own line.
- A test that wrote the slots by hand now also writes the matching saved loadout.

## What the new checks cover

| Area | Checked |
| --- | --- |
| Techniques | All 24 performed; locks, wrong weapon, ammunition, bursts, guards |
| Loadouts | Unlock levels; recovery times, stamina and equipment unchanged by switching |
| Fights | The book can be read but not changed |
| Effects | Stack limits, renewal, end, total bleeding damage, immunity |
| Statistics | Each equals its sources and respects its limit, even with every modifier on every item |
| Modifiers | 1,200 tempered items: range, no repeats, unchanged after loading |
| Relics and lessons | Need proof or gold, paid once, relics never drop |
| Mastery | Small game teaches nothing; no credit without taking part |
| Saves | Old format, second load, damaged values |
| Screens | 320 × 568, 390 × 844, 844 × 390, 768 × 1024, 1366 × 768, 1920 × 1080: no sideways scrolling. Touch targets of at least 40 pixels, checked at 390 × 844 |

## Performance

| Scene | This branch | Live version |
| --- | --- | --- |
| Five enemies, desktop | 60 frames a second | 60 |
| Twelve enemies, desktop | 60 | 60 |
| Five enemies, phone size, processor slowed 4 × | 59.8 | 59.5 |
| Twelve enemies, the same | 60 | 59.8 |

Slowing the processor imitates weak hardware. It is not a phone.

## Known limits

- Balance is simulated against a target that stands still. See [COMBAT_PROGRESSION_BALANCE.md](COMBAT_PROGRESSION_BALANCE.md).
- Techniques use existing poses, drawn shapes and stand-in icons. See BR-CA-31 to 45 in [COMBAT_ASSET_REQUIREMENTS.md](COMBAT_ASSET_REQUIREMENTS.md).
- On the smallest screens the details panel covers the lower part of the list, which scrolls behind it.
- Village raiders bleed and have their armor broken but do not slow down.
- Arrows serve as bolts.
- Rolling back to the previous version loses new progress. See [ART_OF_WAR_INTEGRATION_NOTES.md](ART_OF_WAR_INTEGRATION_NOTES.md).

## After release

1. A fight and a look through the menus on a real phone. Still not done.
2. **If something goes wrong, fix it forward.** The version before this one opens a new save but drops techniques, modifiers, relics and the ten new items when it next saves. Go back only if players cannot play at all.
