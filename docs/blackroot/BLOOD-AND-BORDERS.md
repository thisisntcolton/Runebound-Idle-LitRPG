# Blackroot v0.16 development: Blood and Borders

Branch: `feature/blackroot-v016-blood-and-borders`. Baseline: v0.15 at `c3e6b6192a2db38388df4926dfcc0c4599155f7d`. This is a development build, not a production release. Gruk still does the fighting and the resident roster is unchanged in ownership and identity.

## Rules and pacing

- The **Factions** view is accessible from the existing campaign board. The Goblin clans start at Neutral for legacy saves; the old raid/kill totals aren't imported or repurposed. Individual goblins remain hostile at any faction standing.
- Confirmed kills grant 55 hostility for a scout, 75 for a warrior, 90 for a berserker, and 175 for the Goblin King. Successful village defense adds 25 once, regardless of how many raiders were killed. A confirmed kill updates the aggregate and the last six actions. The cap is 1,000. Thresholds are Neutral 0, Unfriendly 100, Hostile 250, Hated 500. Six legacy scouts plus their king cross 500; fewer fights can suffice with tougher regional goblins. This is a provisional cadence based on existing target and respawn counts, not a measured natural campaign.
- Eligibility requires Hated, a Great Hall and Urga, a valid North Road approach, and no existing raid or cooldown. It doesn't require defenses. The first warning gives 60 seconds of active play; a staffed, accessible Watchtower adds 30 seconds when the warning is scheduled. A warning can mature away from the village, but attackers only become active when Gruk returns to its exterior. Leaving during an active encounter suspends it without clearing or rerolling it. Menus and hidden tabs don't run the raid clock.
- One archetype: two raiders, 42 HP each, rank 5 and base damage 7. At two prior successful defenses the budget becomes three, with 58 HP, rank 9 and base damage 10. There are no reinforcements, conventional Goblin Territory drops, or ambient raid respawns. Attackers try to reach the North Road rally or pursue nearby Gruk, use the same creature pathfinding and attack presentation, and replan with a one-request-per-update budget. Walls and gates block both movement and strike lines. If attackers cannot finish, they withdraw at 165 active exterior seconds. Withdrawal is not a paid victory.
- A Barracks has two Guard slots, and a Watchtower one Lookout slot. Assignments live on real recruits and exclude their previous civilian workplace. Defensive slots don't consume production upkeep or contribute resource output. Guards travel to the rally during an assault. If at least one holds it and Gruk is within 75 world units, incoming raid base damage is reduced by 2, non-stacking. Guards do not attack or earn XP/loot. Lookouts keep watch and civilians shelter at the commons. Afterward normal schedules resume. Alert behavior does not itself change civilian production rates.
- Defeat uses ordinary Gruk death and respawn, plus at most 10 stored wood lost. Victory adds 20 stored wood and records the result in existing village history. Each outcome starts 30 minutes of active-play cooldown. No permanent damage, resident injuries/deaths, or offline attacks.

## Persistence and foundation

The existing save key and top-level v2 format are unchanged. Faction and raid records are independently versioned. The raid owns `inactive → eligible → warning → active → resolved → cooldown`, its serial, tier, time budget, live attacker positions and health, and outcome. Sprite instances, route caches and telegraphs rebuild from this state. The outcome commits cooldown, resources, faction changes, and the history entry in one save; if saving fails, it remains pending rather than paying twice. Legacy saves start Neutral with no raid and open gates; saved gate keys are restricted to the four authored roads.

Auto HUD now distinguishes a mouse-capable hybrid or a large landscape surface from handheld touch layout, without changing the Desktop/Mobile override or touch-installed mode. Route plans are invalidated after gate changes, and movement checks the intervening segment. Resident scheduling runs off-screen using village collision rather than assuming that invisible workers necessarily have reachable routes. A route not yet checked remains unknown; production still accounts for viable assignments, not physical deliveries. Rates and the hourly ledger are unchanged. Gruk's standard return-to-village recovery remains available rather than allowing a closed gate to strand a save.

## Verification

Run from the repository root:

```powershell
$orcTests = Get-ChildItem test/orc-*.test.cjs | ForEach-Object FullName
node --test @orcTests
npm.cmd run typecheck:orc
npm.cmd run build
node --expose-gc test/orc-defense-soak.cjs
$env:BLACKROOT_DEFENSE_ONLY = '1'
node test/orc-desktop.browser.mjs
```

67 Blackroot automated cases passed, as did the 14 responsive layout fixtures and simulated hinge, TypeScript and production build. The broad Chrome regression passed desktop navigation, village interaction, regional combat and travel, and emulated mobile and iOS standalone rotation. Vite still reports the existing chunk-size and mixed-import warnings.

The browser runner requires local Chrome remote debugging and Vite preview, as described in the [v0.15 report](VILLAGE-THAT-WORKS.md). Defense fixtures stage a progressed village, hostility just below Hated and some enemy HP/timers; actual attacks, assignment changes and result accounting use gameplay. This is not a natural playthrough.

The four-day accelerated Node soak ran 144,000 simulation updates per population, with procedural clock advancement, alternating gate collision, active raid routing/retreats and four hourly production payments. All populations completed seven withdrawals and four payouts.

| Residents | Wall time | Resident paths | Raid path calls | Sample p95 | Max sampled step | Post-GC heap change |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 6.3 s | 150 | 383 | 0.006 ms | 6.646 ms | +267 KiB |
| 10 | 6.4 s | 5,159 | 336 | 0.035 ms | 11.633 ms | +1,331 KiB |
| 25 | 9.3 s | 5,554 | 336 | 0.056 ms | 10.881 ms | +1,379 KiB |
| 50 synthetic | 12.2 s | 6,156 | 336 | 0.082 ms | 12.308 ms | +1,561 KiB |

The combined wall time was about 34 seconds. The harness samples one in 20 steps. Its additional collision, raid work, and duration differ from v0.15's short resident update samples, so the timings do not establish a regression percentage. Extra path work and heap at larger populations deserve review before raising caps. This does not establish a long rendered-session memory ceiling.

Focused Chrome verified normal goblin combat crossing the Hated threshold, warning persistence, real guard and lookout assignments, attacker approach, victory and exactly-once spoils, cooldown reload, defeat and respawn, a reloaded closed gate with no crossing or reward, and touch Workers rotation. Unit fixtures additionally verify a staffed warning extension, resident alert/recovery routing and partial attacker HP across reload. The two support benefits have not been timed during a natural playthrough.

Active raid frame samples (4.52 seconds each, 271 frames) measured p95 **16.7 / 16.8 / 16.7 / 16.7 ms** for 5 / 10 / 25 / 50 residents, largest interval 16.8 ms. Chrome's sampled JS heap ranged from 21.6 to 57.0 MB and fluctuated with GC; these short samples do not measure long-session growth. The prior v0.15 non-raid samples reported 16.7?16.8 ms p95. This is comparable observed frame cadence, not a controlled rendering benchmark.

Representative screenshots: [staffing](defense-v016-screenshots/shot-01-defense-assignments.png), [combat](defense-v016-screenshots/shot-02-active-raid.png), [defeat](defense-v016-screenshots/shot-03-raid-defeat.png), and [mobile Workers](defense-v016-screenshots/shot-04-raid-mobile.png).

## Remaining acceptance and next update

- Physical iOS and Android testing and a natural, progressed multi-day playthrough remain outstanding. Pacing and threat balance are provisional. A long rendered-session soak remains separate from the accelerated Node run.
- Existing goblin animation, UI feedback, a ground telegraph, and a reused warning sound are connected. Dedicated guard, lookout and civilian alert poses, a distinct alarm, and the existing civilian work/delivery/rest assets remain in the [art manifest](VILLAGE-ART-MANIFEST.md).
- Next: playtest the first defense with natural gear and arrivals, test watch and rally readability on physical devices, and instrument expensive repeated path misses. Add dedicated art/audio before expanding to more factions, diplomacy or siege mechanics.
