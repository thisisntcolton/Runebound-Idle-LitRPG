# Blackroot v0.16 — BR-016-01 content integration

Pack v1.0 extends the War of the Tribes implementation at `07d90b8`. The integration uses the existing faction ledger, settlement positions, combat resolver, animation controller, scene clock, equipment, and save key. All 29 source files listed by the pack manifest matched their recorded checksums and byte counts.

## Reconciliation

| Category | Supplied | Baseline → runtime | Integration and substitutions |
| --- | ---: | --- | --- |
| Factions and standing | 5 factions, 8 tiers, 10 relationship pairs | 5 → 5 factions, 8 → 8 tiers | Canonical faction IDs, starting scores and established relations take precedence. Unspecified relationships use the authored direct pairs. No spillover chain. Lore, local sayings and service identities use authored text. |
| Settlements, layouts and populations | 15 each | 15 → 15 sites, 31 → 68 combat guard slots | Authored concepts map to existing sites and entrances. Garrison slots retain native IDs. Layout points drive scenery where clear of terrain. Up to six armed slots per site and one active encounter at a time. Riverhaven remains civilian. The journal includes authored civilian headcounts, represented by existing NPCs or a reusable noncombat contact. |
| Recovery | 15 profiles | 15 sites now use authored recovery limits | New defeats use active game-day deadlines. Each return processes at most the profile's allowance for the current day. Preexisting wall-clock deadlines remain readable. |
| Enemy variants | 30 | 0 authored variants → 30 | Each named variant appears in a garrison. Defensive fighters block, skirmishers close faster, archers use ranged contact, support fighters apply slow from a telegraph, and elites use a heavier area attack. Support behavior fits solo encounters. |
| Commanders and ability concepts | 10 each | 10 → 11 runtime commanders | Nine pack concepts map to existing identities and one adds Marshal Garran Holt. Nekk remains from the baseline. Nine concepts use existing attack patterns, tuned for their roles. The single Goblin King keeps his campaign behavior and reward. |
| Items and collectibles | 40 | 30 → 61 persistent faction reward entries | Added 30 equippable commissions and one new trophy. The other nine collectible proposals map to eight existing faction trophies plus the original Goblin King Trophy. Baseline caches, kit and trophy receipts keep their IDs. Final count is 15 cache records, 11 faction trophies, and 35 faction equipment pieces. The canonical Goblin King Trophy is tracked separately in the existing Chronicle. |
| Recipes and standing unlocks | 30 recipes, 40 unlocks | 0 → 30 commissions, 0 → 40 authored unlocks | Thirty standing-gated commissions and ten request or specialist-trade unlocks. Body maps to chest, hide to rabbit pelts, cloth to leather, and fiber to existing frontier loot. Station hints map to a built Smithy or hut workbench. No new gear slots or skill tracks. |
| Loot tables | 25 | 25 content mappings | Eleven armed-site tables award stock after confirmed victories. Four peaceful tables explicitly award no conquest stock. Ten commander tables use existing persistent trophies or the new Greyshield Crest. After a victory, bulk supplies can be claimed once for that victory and respect the authored replenishment interval. Legacy one-time cache awards still have their own receipts. |
| Delivery requests | 20 | 0 recurring authored requests → 20 | Paid active requests share one receipt per faction per game day. Existing one-time site deliveries remain and use the same daily limit. A boundary restitution request provides a route from Hated through Allied without a battle or a truce. |
| Narrative and dialogue | 200 event entries, 100 dialogue lines | 189 event entries mapped to confirmed hooks, 100 dialogue lines registered | Site discovery, physical arrivals and departures, authorized services, delivered requests, standing changes, pressure thresholds, commander encounters and outcomes, and actual recovery use authored text. Dialogue offers are filtered by known facts, standing, services and site state. |
| Artwork | 100 specifications, 0 images | 100 planned specifications, 0 new production images | Native sprites, settlement props and equipment icons are reused. [Artwork backlog](BR-016-01-artwork-backlog.json) |

## Site and commander IDs

Faction aliases are `goblin-tribes` → `goblins`, `human-kingdom` → `humans`, `bandit-clans` → `bandits`, `ironfang-orcs` → `ironfang`, and `mountain-ogres` → `ogres`. Site IDs are stable save keys. Commander names with established game records take precedence over proposed names.

| Pack site suffix | Runtime site ID | Pack commander → runtime |
| --- | --- | --- |
| `briarhook-camp` | `thorn-watch` | Snag the Bent → Skiv, Braced Jab |
| `sootburrow` | `scrap-hollow` | Garrison |
| `muckwater-exchange` | `reed-fang` | Nekk retained, supply services |
| `crown-of-splinters` | `crown-clearing` | Goblin King, original campaign encounter |
| `ashbridge-watch` | `alder-post` | Captain Elowen Vale → Mara Vale, Gateward Counter |
| `barleycross-market` | `riverhaven` | Existing Riverhaven civilians and traders |
| `greyshield-redoubt` | `glade-patrol` | Marshal Garran Holt, Measured Advance |
| `ragged-ford` | `red-knot` | Mira Quickcoin → Vessa Crow, Quick Feint |
| `crooked-lantern` | `pinehide` | Garrison |
| `deadfall-roost` | `cinder-road` | Varek Splitpurse → Harl Flint, Ledger Breaker |
| `embermeet` | `iron-trail` | Provisioning and trade |
| `redtusk-proving-ground` | `oath-wood` | Korga Hammerhand → Korga Flintroot, Forge Rhythm |
| `ironfang-hall` | `slag-hall` | Chieftain Drazhul → Drog Emberhand, Oathbreaker Cleave |
| `honeycairn` | `mud-cairn` | Brom Stonekin → Ulda Longstep, Hearthward Brace |
| `thunderstep-cairn` | `high-cairn` | Gorva Cragmother → Mog Boulderback, Thunderstep |

Authored collectible IDs resolve to `faction.trophy.<runtime site>` at the mapped site. `item.splinter-crown-token` resolves to the canonical `Goblin King Trophy` discovery. The pre-pack Clearing Crown Clasp retains its existing receipt. Equipment IDs use `war.<item suffix>`. Recipe IDs retain `recipe.<item suffix>` and discovery receipts use `commission:<item suffix>`.

## Gameplay and save boundaries

The storage key remains `orc-village-v1`. The outer save format remains version 2. `wild.factions.version` advances to 2 and adds faction delivery dates, stockpile-victory receipts, specialist stock, commander discovery and active-day recovery fields. The migration retains score, conflict counters, old receipts, health, and pending legacy deadlines. New slot positions are added after the previous slot IDs. A defeated pre-pack site keeps its existing casualties and starts with its added slots unavailable until an eligible recovery visit. Previously claimed stockpiles are credited toward their recorded victories. Older Goblin King flags retain their original meaning. Skills, residents, construction and progression stay in their existing save paths.

Standing discounts apply to purchases. Resale gets no standing bonus. Quartermasters are priced above Riverhaven's basic resale value and have finite stock. A purchase or sale earns no additional standing. Existing historical trade credits remain in saves. Authored resource requests deduct carried stock and write the faction/day receipt, pressure adjustment and standing together. Crafting checks standing, station, skill and stock and commits the ownership and materials together. Discovering a commission records its plan, while current standing is still required to craft it.

### Deferred or adapted specifics

- `narr.commander.*.commander_warning` is unattached for all ten pack commanders. Existing approach and battle behavior provides no confirmed personal spoken warning. The boundary UI provides its own truthful standing warning. `narr.commander.goblin-king.commander_ability_telegraphed` is also unattached because the legacy King has no named pack ability to announce.
- Authored 20×20 layouts are concepts. Existing map anchors, footprints and navigation remain authoritative. The full authored population capacities, collision masks, formation combat and autonomous support casts are deferred. Guards beyond six at a site are represented by the mixed roster rather than additional simultaneous actors. No authored variants are omitted from the encounter pool.
- The authored pressure and raid eligibility proposal does not change existing pressure decay or launch a raid. Restitution and combat events modify pressure independently of reputation. Actual settlement readiness, warbands and territorial ownership remain for future work.
- The matched commander patterns preserve supported telegraphs and timing. Concepts such as reactive counters, formation commands or a unique animation use the nearest existing behavior. All planned production PNGs remain outstanding.

## Checks and gameplay captures

The integration checks cover the complete authored faction and settlement counts, reachable anchors, reward references, asset paths, day-limited recovery and delivery, and a simulated paid path from Hated to Allied. The pack's Python validator was inspected. This Windows environment supplies a Python Store alias, so its manifest integrity was checked with Node and runtime references with Blackroot's tests.

- 48 Blackroot regression suites, 14 responsive layouts plus the simulated hinge, Blackroot TypeScript and the production build passed. Vite reported its existing chunk size and mixed-import warnings.
- The focused Chrome walkthrough passed in 29 seconds. It uses fixtures to reach representative sites and verifies a paid request and reload lock, real garrison and commander combat, one-time cache and victory spoils, capped recovery after an elapsed game-day fixture, the original Goblin King, Ironfang trade and recruitment, commissioning with exact costs, and mobile journal rotation in emulation.
- [Human standing](br-016-01-screenshots/shot-01-human-standing.png) · [Paid faction request](br-016-01-screenshots/shot-07-paid-request.png) · [Garrison variant](br-016-01-screenshots/shot-02-red-knot-garrison.png) · [Commander encounter](br-016-01-screenshots/shot-03-commander.png) · [Cache receipt](br-016-01-screenshots/shot-04-recovered-cache.png) · [Quartermaster](br-016-01-screenshots/shot-06-ironfang-quartermaster.png) · [Commission](br-016-01-screenshots/shot-08-commission-crafted.png) · [Mobile journal](br-016-01-screenshots/shot-05-mobile-factions.png)
