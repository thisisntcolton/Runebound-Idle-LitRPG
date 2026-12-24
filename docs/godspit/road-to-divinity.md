# GP-002 — Road to Divinity: progression milestone

## Delivery and scope

Reviewable **partial milestone**, not completion of the full GP-002 brief and not production-ready. Baseline: production main `4c42e59f3c2c97dffc8be2adc381e92a919c0da6`; GP-003 at `12f2900` was already merged into that baseline. Work is isolated on `feature/gods-pit-road-to-divinity`. Implementation checkpoint: `6bc1bea`; the following validation commit adds this report, browser coverage and screenshots. No merge, production deployment, backend, dependency or unrelated game changes.

The existing GP-003 engine already provided deterministic automatic combat, geometric movement, defensive reactions, tactical controls, six weapon families, equipment upgrades, four rivals, matchup estimates, event-derived reports and replayable pending saves. This milestone connects rewards to owned equipment, championships and no-reset ascension rather than replacing those systems.

## Implemented

- **Acquisition:** nine deterministic found items: six Victor's weapons and three armor weights. Ordinary reward-bearing victories have a 25% seeded drop schedule; drops select unowned items. A first championship victory guarantees an unowned item while stock remains. No duplicate-item clutter, random affixes or new inventory slots.
- **Equipment:** owned weapon/armor selectors; equipping selects the matching profile. A matching item adds two effective upgrade ranks (weapon +4 damage; armor +8 HP and +6 protection), capped at the existing rank 20 limit. Purchased ranks are unchanged. Changing to a nonmatching profile suspends the bonus. Preview, difficulty estimate, renderer and frozen battle inputs use the same effective ranks.
- **Championships:** Trial of the Mortal (level 2 / 2 victories, defensive sword/heavy guardian), Gladiator's Challenge (level 4 / 5 victories / prior trial, aggressive dagger/light assassin), Champion's Trial (level 6 / 8 victories / prior trial, counterattacking hammer/medium warlord). Distinct strategies reuse supported melee systems and existing class models; no new boss-phase mechanics are claimed. Completed trials pay reduced XP/gold; overmatched practice/trial rewards taper and eventually stop. Zero-XP repeat encounters cannot farm equipment.
- **Divinity:** one per first championship win, three currently earnable. Frozen awards settle atomically with XP/gold and completion. Defeat gives no completion, loot or Divinity. Reloading or replaying cannot pay first-win Divinity twice.
- **Ascension:** Mortal → Gladiator → Arena Champion → Legendary Warrior. Each promotion requires level 2/4/6, victories 3/6/9, the corresponding championship, retained Divinity 1/2/3 and acquired gear. Promotion preserves currency, equipment, XP, upgrades and records. The next six rank names are reserved and explicitly marked unplayable; their content and detailed requirements are not implemented.
- **UI:** preparation includes progression requirements, completion count, item selectors, latest loot and no-reset promotion. Results announce loot/Divinity. Combat remains fully automatic and controls lock while a match is pending.

## Honest content counts and remaining work

| Area | Delivered state |
| --- | --- |
| Equipment | 9 found items + 9 existing free loaner profiles; 6 melee / 3 armor identities. These are rank-based variants, **not 24 mechanically distinct items**. |
| Opponents | 7 named encounters, including 3 championships; 5 distinct weapon/armor/tactic combinations. The requested 6-archetype roster is not complete. |
| Strategies | Existing 4: Aggressive, Balanced, Defensive, Counterattack. Relentless and Tactical remain unimplemented. |
| Abilities | Existing 6 weapon abilities, plus existing class passives; no claim of 12 active abilities. Existing ability policy remains configurable, not manual combat control. |
| Ascension | First 4 ranks playable; next 6 names marked planned. |
| Training | Existing gold-funded weapon/armor upgrades retained. Independent attribute training is not implemented. |

Other remaining work: supported magic/staff/battlemage design, richer item properties/rarities, six-archetype balance, additional abilities and eligibility descriptions, per-rival battle history, expanded analytics/recommendations, divine content and mobile preparation-navigation polish. Latest combat report remains persistent and event-derived, but is not a full battle-history ledger. No backend is required or added.

## Save compatibility

Save key stays `idle-realms:gods-pit:v1`; outer version stays 1. Optional `road.version = 1` adds bounded ownership, equipment, championship completion, Divinity and rank. Missing road data defaults without replacing the champion. Unknown/corrupt road versions are rejected by decode; existing read-only UI preserves raw local storage instead of resetting it.

Pending engines v1/v2/v3 remain supported. No combat-engine rules changed. New v3 pending matches freeze item-adjusted fighter inputs and an optional versioned award. Historical pending matches without that award replay identically and receive no retrospective loot. The existing seed/settlement guard prevents repeat settlement. Existing cross-tab conflict and storage-failure handling remains intact.

Compatibility is forward migration from supported old saves, not a promise that old production clients understand new championship IDs. **Do not alternate the same save between this feature build and older clients**: an old client rejects a pending new championship; older clients do not implement these rewards. This is not a production rollback certification.

## Verification performed

All checks below passed on the final feature code:

- `node --test test/godspit.test.mjs test/godspit-v2.test.mjs test/godspit-v3.test.mjs test/godspit-road.test.mjs test/godspit-presentation.test.mjs test/godspit-assets.test.mjs` — **36 tests passed**, including six road tests. Legacy engine replay, invalid/future schema handling, item stat effects/caps, deterministic drops, unavailable championships, defeats, exactly-once awards and no-reset promotions covered.
- `node node_modules/typescript/bin/tsc -p tsconfig.godspit.json` — passed.
- `npm run build` — passed. Existing large-chunk and mixed dynamic/static-import warnings remain; no new build failure.
- `npm run test:content` — passed, zero content problems.
- `node test/godspit-balance.mjs` — 4,032 seeded simulations completed. Existing balance remains asymmetric: Defensive beat Balanced 210–73 (5 draws), and a level-4 counter greatsword beat a level-6 dagger build 77–19. No universal weapon winner, but Defensive/Counter are substantially stronger than Balanced. No engine balance changes were made.
- Fresh-save road journey, without injected gold/levels/equipment: **32 simulated battles** reached Legendary Warrior; three additional championship replays left Divinity at 3. The final replayed record was level 6 / 33 victories / 9 acquired items. This proves reachability, not difficulty tuning or all-build fairness.
- `test/godspit.browser.mjs` against the production build at local port 4203 using isolated headless Chrome/CDP on port 9337 — passed. Eight emulated sizes: 320×640, 390×844, 430×932, 768×1024, 844×390, 1024×768, 1440×900, 1920×1080. Checked WebGL assets, canvas resizing, horizontal bounds, 44px preparation targets, strategies, automatic combat, equipment upgrades, acquired-item UI, pending reload, first-win championship/replay, ascension/reload, storage preservation, audio opt-in, graphics fallbacks and runtime exceptions. New progression flow uses a labeled fixture; the separate pure journey test earns all progression from fresh.
- Homepage six-game links and all five other game entry roots loaded in the browser suite. This is an entry smoke check, **not exhaustive gameplay regression of unrelated games**.
- `git diff --check` — passed.

Browser invocation after starting the production preview and an isolated Chrome instance:

```powershell
$env:GODSPIT_CHROME='http://127.0.0.1:9337'
$env:GODSPIT_URL='http://127.0.0.1:4203/godspit.html'
$env:GODSPIT_SCREENSHOTS='docs/godspit/screenshots/road-to-divinity'
node test/godspit.browser.mjs
```

**Unrun:** physical-device touch testing, Safari/iOS, long-session economy balance, all-build ascension reachability and a full unrelated-game regression suite. No production or backend validation is claimed.

## Screenshots and manual review

- [Desktop arena](screenshots/road-to-divinity/arena-1440.png)
- [Desktop preparation](screenshots/road-to-divinity/gp003-preparation-desktop.png)
- [Battle report](screenshots/road-to-divinity/arena-battle-report.png)
- [Desktop equipment/requirements](screenshots/road-to-divinity/road-equipment-desktop.png)
- [Mobile equipment/requirements](screenshots/road-to-divinity/road-equipment-mobile.png)
- [Mobile Gladiator promotion](screenshots/road-to-divinity/road-gladiator-mobile.png)
- [Landscape combat](screenshots/road-to-divinity/arena-rotated-combat.png)

Manual review: create/load a champion, choose stance/gear/rival, fight, upgrade with earned gold, inspect acquired equipment, equip a matching item, unlock and win the first trial, promote, reload and replay the trial. Confirm the champion stays intact and Divinity does not increase on the replay. Test orientation/resize without reloading.

## Art and next milestone

No new assets are required to play this slice. Existing articulated knight/berserker models, socket-based weapons, reinforcement overlays and arena are reused. Distinct championship portraits, nine inventory icons and promotion emblems would improve identity. Suggested UI exports: transparent PNG/WebP inventory icons 128×128 (64×64 display), portraits 512×512, rank emblems 256×256; preserve the current dark-bronze arena palette. These are future art requests, not missing runtime dependencies. Magic requires an agreed animation/resource/VFX design before exposing a staff or battlemage.

Next recommended milestone: replay-versioned combat tuning and attribute training, then Relentless/Tactical decisions, roster/ability expansion and a measured equipment economy. Preserve old pending rules while tuning new fights. Release status remains **NO-GO for the full GP-002 release**; this branch is ready for partial-milestone code and gameplay review only.
