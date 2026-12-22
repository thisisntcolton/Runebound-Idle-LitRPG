# Blackroot v0.15 development — A Village That Works

Development branch `feature/blackroot-v015-a-village-that-works` starts at the v0.14 Masters of the Tribe checkpoint `238cd8e`. The current-state audit at `76d141f` informed this work and remains on the audit branch. The new Workers view manages the same residents that walk the village and produce supplies. Gruk still gathers the first wood, builds the village, recruits inhabitants, and supplies the stockpile.

## Player experience and architecture

- The opening quest directs Gruk from the first tree to the stockpile and the campfire. A restored hearth advances the same opening quest and awards its existing ten wood. The Great Hall objective, affordability checks, and deductions share `hallCosts`. The first hut and pickaxe also use shared costs.
- `Residents` uses `Progression.recruits` as the roster. Each entry has a persistent ID, name, trait, rarity, existing relationship value, recruitment origin and optional recorded day, profession, and one workplace. Urga is still the story companion and contributes to population separately. The Workers view shows inhabitants, available and assigned counts, worker slots, upkeep, and individual assignments. There is no new resident gear inventory or morale system. Tool text describes established workplace tools.
- `ResidentSchedule` derives state from the existing clock. At the default times residents gather at the commons from 06:30, go to work from 07:30, visit the stockpile after 17:00 when able to work, visit the commons after 18:00, and return to their huts at 20:30. IDs stagger changes by 0–40 in-game minutes. Pathfinding uses village collision and at most one plan per update, with retries and nearby recovery when terrain changes. Actors are non-blocking. Their positions and waypoints are runtime state and rebuild from home and the current clock on reload.
- `ResidentActors` presents the schedule with survivor art and existing pixel animations, including walk, lumber work and generic farm harvesting. Authored workers use compatible poses when available. The schedule withholds work and delivery poses when production is blocked. Position and animation carry no rewards.
- `VillageProduction` returns assignments, physical accessibility, projected outputs, upkeep, and the next ledger state. The same result supports Workers, workplace details, and the hourly award. Saving the stock, elapsed timer, and lifetime wood total together keeps a successful cycle from paying twice after reload. Existing work orders name Gruk and any eligible helper in the interface. Completion still spends the existing supplies and applies the original XP and training progress. A successful recruit awards existing XP. Changing jobs, viewing panels, waiting, and schedule transitions award none.
- The workplace table gives future guard and barracks roles a place to extend the roster and schedule without introducing a second resident system. Defense gameplay remains future work.

## Save migration

The storage key remains `orc-village-v1` and the top-level format remains version 2. Resident migration uses `wild.progression.residentVersion`. Existing named residents retain their IDs and are matched to legacy slots in their profession. Wood slots are allocated to the Lumber Yard before the Mill as before. Remaining anonymous workers receive deterministic negative IDs and generated names. Workers above available capacity remain available for reassignment. Named recruits without a corresponding legacy slot also remain available. After version 1 is saved, legacy counters are derived for older consumers and are never read back into new residents. No new save dependency is added for positions or animations.

Compatible village capacities, buildings, stored balances, partial production time, and existing progression fields are preserved. Work orders are immediate transactions in the verified v0.14 baseline. There is no pending work-order queue to migrate. Regression fixtures exercise representative v0.13.1 and v0.14 save shapes, including repeated loads. Original player save data was not used.

## Production contract

| Funded hourly cycle | Before v0.15 | v0.15 with a valid assignment |
| --- | --- | --- |
| Level-1 lumber workplace | 30 wood per worker | 30 wood per resident |
| Lumber upgrades | 10% per level above level 1 | Same per assigned yard or mill |
| Farm | 25 food per worker | 25 food per resident |
| Quarry and Smithy | 20 stone or 10 iron per worker | Existing work and rates continue |
| Upkeep | 1 stored food per counted worker | 1 stored food per eligible worker |

Each funded cycle pays once per 60 minutes of running simulation time. Day and night use the separately accelerated village clock. They change what residents do on screen and never trigger payouts or create offline catch-up. The rate for a worker whose workplace is invalid or known unreachable is zero. Named working residents retain their existing rarity contribution in the job they perform. A legacy recruit whose old record provided a bonus without a worker slot can be assigned to begin contributing. A missed upkeep cycle still requires stored food before the next payout. Delivery walks are presentation for a shared stockpile. They do not generate or carry a second set of resources.

At a starter tree, five seconds of uninterrupted chopping produces three wood, an ideal 36 wood/minute before movement, recovery and respawn. A level-1 lumber assignment produces 0.5 wood/minute averaged across its hourly cycle. For farming, four starter potatoes yield four food per five-minute growth cycle with water and harvesting, or up to 48 food/hour before downtime. One funded farm worker supplies 25 food/hour gross and 24 food/hour net once upkeep is paid. Crop clocks, rare drops and mastery thresholds continue through their original actions.

## Verification and fixtures

- TypeScript and Vite production build passed. Vite continued to report the existing shared chunk size and mixed import warnings.
- All 47 Blackroot Node regression suites passed. The 14 responsive layouts and simulated hinge passed. The full headless Chrome production-preview suite passed in 178.9 seconds, including desktop, mobile emulation, simulated standalone safe areas, and touch. The focused village run took 45.7 seconds, including 18 seconds of frame sampling. It also verified an Urga-assisted order, its resource deduction and XP, and the disabled repeat when supplies ran out. The Workers menu opened with touch and stayed accessible through portrait-to-landscape rotation.
- The dedicated acceptance run starts with a clean browser context and gathers three wood at a starter tree. A fixture skips repetitive wood gathering and positions Gruk at the actual stockpile. Deposit, restoration, and the quest award occur in the game. A second fixture supplies an established hearth, Urga, housing, a yard, and a farm. Recruitment, assignment, walking, work, the food shortage, food deposit, and the hourly award all occur through normal game systems. Later fixtures place the saved clock just before accounting and rest transitions. Reload checks retain identity, assignment, and the already-awarded stock.

```powershell
$env:BLACKROOT_CHROME='http://127.0.0.1:9263'
$env:BLACKROOT_URL='http://127.0.0.1:4397/orcvillage.html'
node test/orc-desktop.browser.mjs
$env:BLACKROOT_VILLAGE_ONLY='1'
$env:BLACKROOT_SCREENSHOTS='docs/blackroot/village-v015-screenshots'
node test/orc-desktop.browser.mjs
node --expose-gc test/orc-resident-performance.cjs
```

## Resident performance

The isolated Node benchmark ran 3,600 updates and 60.0 simulated seconds per fixture. Each fixture walks the same six phases with real village building footprints. The post-GC deltas include harness allocations and runtime warm-up.

| Residents | Route requests | Total update time | P95 update | Longest update | Post-GC heap delta |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 25 | 27.41 ms | 0.005 ms | 3.653 ms | −640 KB |
| 10 | 50 | 36.61 ms | 0.007 ms | 2.435 ms | +43 KB |
| 25 | 125 | 94.15 ms | 0.021 ms | 2.946 ms | +43 KB |
| 50 synthetic | 251 | 165.91 ms | 0.041 ms | 2.974 ms | +52 KB |

The headless Chrome run uses actual residents with village geometry, browser rendering and HUD. The v0.14 audit sampled a different gameplay scenario and cannot provide a like-for-like frame comparison. Its village used representative decorative workers instead of per-resident paths. Short unforced browser heap samples include garbage collection timing and do not establish a long-session memory ceiling.

| Residents | Chrome sample | Frames | P95 interval | Largest interval | JS heap start → end |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 5 | 4.509 s | 271 | 16.8 ms | 16.8 ms | 39.4 → 33.9 MB |
| 10 | 4.506 s | 269 | 16.8 ms | 33.4 ms | 22.5 → 37.6 MB |
| 25 | 4.503 s | 270 | 16.7 ms | 33.4 ms | 33.1 → 52.6 MB |
| 50 synthetic | 4.500 s | 270 | 16.8 ms | 33.4 ms | 52.7 → 26.1 MB |

## Screenshots

- [First wood and quest guidance](village-v015-screenshots/shot-01-first-wood.png)
- [Campfire quest completion](village-v015-screenshots/shot-02-hearth-restored.png)
- [Resident inspection with an upkeep shortage](village-v015-screenshots/shot-03-resident-upkeep.png)
- [Resident traveling to work](village-v015-screenshots/shot-04-travel.png)
- [Funded lumber operation](village-v015-screenshots/shot-05-funded-work.png)
- [The Lumber Yard in the world](village-v015-screenshots/shot-05a-workplace-in-world.png)
- [Evening rest](village-v015-screenshots/shot-06-evening-rest.png)
- [Mobile village at 50 synthetic residents](village-v015-screenshots/shot-07-mobile-village.png)
- [Mobile Workers panel and upkeep](village-v015-screenshots/shot-08-mobile-workers.png)

## Remaining work and next assignment

- Bespoke resident activity and role art remain partial. Current sprites reuse the existing hike, chop, harvest, and idle poses. Carrying, depositing, distinct tending and harvesting, and resting poses are specified in the [village artwork manifest](VILLAGE-ART-MANIFEST.md).
- The village advances off-screen using the existing ledger and the clock. Resident routes are simulated while the village exterior is visible. Physical mobile testing, a full natural progression run across multiple in-game days, and an extended heap soak remain open. Short headless fixtures do not represent those checks.
- Recommended next assignment is physical-device testing and a multi-day village soak, followed by integrating the commissioned resident sheets. Guard and watchtower staffing can be scoped after the current simulation has had that pass.

## Checkpoints

| Checkpoint | Commit |
| --- | --- |
| A — Onboarding and costs | `762b0b0` |
| B — Identity and assignments | `0fda166` |
| C — Schedules and navigation | `6cfb850` |
| D — Upkeep, production, and work orders | `878e21a` |
| E — Save compatibility and validation | `79c84d9` |
