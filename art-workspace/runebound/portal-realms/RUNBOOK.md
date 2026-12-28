# Runebound: Portal Realms
## Expansion production runbook · RB-PR-001 · v0.1 design and delivery contract

**Date:** 2026-12-28 · **Project owner:** Colton Hahne · **Repository:** thisisntcolton/Runebound-Idle-LitRPG  
**Inspected main:** `1f90d4f506ea03225651b70f37718130db5dfa81` (reconfirm at engineering kickoff).  
**Status:** proposed design, not production code or approved final balance numbers. All milestone gates require owner review.  
**Companions:** [CATALOG.md](CATALOG.md) (world roster, 50 quests, 30 achievements, 200 item concepts), [ART-PRODUCTION.md](ART-PRODUCTION.md) (visual contracts and art backlog), [CODEX-M0.md](CODEX-M0.md) (first implementation assignment).

## 0. Executive decision

**One hero. One permanent home. Five distinct alternate worlds. One connected economy.**

Era I remains the story of escaping the System's repeating cycle. Era II becomes the story of discovering other realities and building a lasting legacy. Hearthwick is the anchor: never replace the home town with another set of samey maps. Portals lead to playable settlements, work sites, encounters and regional economies. Players can go home at any time when it is safe to end their current encounter. The game remains an idle LitRPG: meaningful decisions followed by productive idle time, not an action RPG or a mandatory daily chore simulator.

The central loop: discover a world → perform local work, explore and defeat creatures → acquire distinct materials → ship materials home or process locally → upgrade Hearthwick and regional outposts → unlock new projects, equipment, recipes and worlds → repeat with more options, not simply higher multipliers.

Success is not determined by adding 100 more levels. A new Era II player should see why their town matters within the first session, and have a reason to return to it after every major excursion.

### Relationship to prior work

- Preserve the original campaign, current Wastes/Descent/Ledger/Syndicate/Vigil/Road, pets, housing, talents, quests, achievements, legacy system, and animated battle stage. Do not replace existing source IDs or revoke earned progress.
- Retain **Beyond the Last Flame**'s approved production targets (50 permanent quests, 30 achievements, 200 new inventory items, 25 new region enemies including bosses, 5 new classes and 3 new skills). The five *Portal Realms* are the revised expansion geography, not five worlds in addition to five new linear regions. Map Cinderwake Expanse into Emberforge; preserve Mirrorfen's identity; use the Hollow Archive and Astral Engineworks as Astralis sub-areas; reserve Unwritten Crown as the cross-world finale trial, not a sixth world at launch. Verdantia and Frostward replace two of the earlier sequential-region slots. Do not duplicate prior draft catalogs. If an older draft item, quest or region actually shipped, reconcile the ID and budget in a migration ledger before introducing a replacement.
- Previously planned hero/enemy animation and UI quality-of-life work remains useful. Audit whether RB-ART-002 and other earlier packs have landed; never assume the art-only branch matches the runtime. Preserve the read-only animated battle stage and its Simple View.
- The art workspace is a reference branch, not a gameplay merge target. Engineering starts from the latest agreed main in its own isolated worktree, explicitly imports documentation and selected approved assets only, and never merges art-only branch wholesale.

## 1. Baseline, blockers and hard invariants

The following is source inspection, not a new live session or gameplay benchmark. The main tip at inspection included the production Runebound combat fixes. Reproduce every claim on the engineering branch before changing it.

| Finding | Source anchor | Consequence |
|---|---|---|
| Era II entry requires 4 Ascensions, lifetime Aurelion kill and Break the Cycle; level 99 alone is not an era trigger | existing main progression contract and era/ending code | Portal intro uses Era II and campaign flags; distinguish earned vs effective levels |
| 1–99 XP table frozen; new band through 199 costs 150,447,737 total XP per skill vs 13,034,431 at 99 (11.54× total) | src/core/xp.js | Keep existing raw XP; no third cap; fill the sparse endgame |
| Woodcutting late tier 65, then 105/130/165; Mining 60 then 105/132/166; Fishing 62 then 106/133/167; last Runecrafting unlock 182 | src/data/skills.js | Fill dead stretches with practical milestones, side objectives and recipe uses |
| Ascension thresholds 120, 194, 315, 510, 826, then 850; skill XP resets apart from carry perk in both eras | src/core/state.js, src/systems/prestige.js | Do not make permanent levels qualify endlessly for repeat shards |
| Era I razes Hearthwick. Era II currently retains land/buildings, downgrades each upgraded building by one level, clears stock/progress/staff | src/systems/prestige.js | Do not claim all town progress currently persists; preserve current contract until migration approval |
| Each unspent Fate Shard adds 2% to both XP and gold before other multiplier layers | src/data/upgrades.js, src/core/state.js | 250 shards = 6×, 1,000 = 21× before perks, class, home, buffs, etc. Repeated Ascensions compound |
| Town has 9 plots, 9 building types, 5 maximum building levels, staffing, input stock, wages/commission and passive generators | src/data/town.js, src/systems/town.js | Foundation is usable; expand strategically instead of replacing |
| Plot costs 5,000 × 3^index (9th = 32,805,000g; extrapolated 18th = 645,700,815,000g); upgrade cost also exponential | src/data/town.js | Introduce district permits and fixed cost bands after modeling; no blind extension |
| Town initialization replaces the plots array when its length differs from 9; public snapshot truncates to 12 plots | src/systems/town.js, api/town.js | Append-only migration and server-first snapshot contract are P0 before any slot expansion |
| Town buffs stack per staffed plot even if not currently producing; business gold flows through global gold multiplier; stock is consumed before payroll affordability check | src/systems/town.js, src/systems/inventory.js | Bound bonus aggregation, fix atomic input/payroll transaction, reconcile actual vs quoted net profit |
| Hard reset exists under Settings > Save management, but local-only reset and cloud reconciliation are not coordinated | src/ui/panels.js, src/ui/render.js, src/core/save.js, src/core/cloud.js, api/save.js | Safe account-aware reset is first playable deliverable; do not erase any owner data |
| Server normalizes skills by known SKILL_IDS; rankings derive levels from XP | api/_lib/validate.js, src/core/state.js | Deploy validator/migrations before enabling new skills; era-aware leaderboard; no extra stat-point or shard exploit |
| Earlier report identified Beastmaster companion kills bypassing Attack XP | prior owner report (not independently reproduced in this runbook) | P0 regression reproduction; fix only if still present, through canonical kill/reward flow |

Existing source docs in main: `docs/runebound-last-flame/PROGRESSION-CONTRACT.md`, `EXPANSION-PLAN.md`. Previous art runbook under `art-workspace/runebound/`. The earlier audits identify Road XP, class mastery, salvage credit, Syndicate and rift issues; check regressions rather than reapplying fixes blindly.

### Non-negotiable boundaries

1. Freeze 1–99 XP thresholds; preserve existing XP, IDs, gold, assets, achievement eligibility and valid save data in migrations. No silent delevel, confiscation or global reset. New balancing applies prospectively, with explicit player-facing explanations.
2. One hero can perform one reward-bearing primary activity at a time. Travel ends/suspends the previous activity; no parallel hero instances, combat timers, full-rate XP from several worlds, or double rewards from render events. Separate outposts are bounded businesses, not independently grinding heroes.
3. Hearthwick remains usable, accessible and authoritative. Old game features do not require portals. Existing quests, skills and classes remain available.
4. Every new currency/resource has a defined source and sink. No paid advantage, forced return schedule, login penalty, loot boxes, NFT dependency, real-time player market or cross-game save coupling in this expansion. Cross-game trophies may export as optional non-mechanical records later.
5. Use deterministic simulation time; client wall clock is not trusted to mint resources. Offline and active progression share canonical production/reward operations and an explicit time budget. No unbounded catch-up loops.
6. Existing offline combat policy remains camping. Any opt-in offline auto-combat is a later, isolated proposal.
7. Never use a live DB or production save for destructive testing. No deployment, merge, push of gameplay, or account reset without owner approval.

## 2. Era II player experience, progression and world gates

### Entry and first hour

Aurelion's defeat has exposed a fracture in the System, not ended its mystery. After Break the Cycle, the old hearth portal appears in Hearthwick. Introduce a short quest, **The Door That Stayed**, using existing NPCs where appropriate. Show the new era banner, a portal atlas, the first town permit, and two exploration options. Portal travel is an explicit action, not forced map transitions; it does not reset stats, inventory, stamina, quests, equipment or town. Arrival starts from a safe settlement. Returning to Hearthwick is free after resolving/retreating an encounter; never strand a player behind a travel fee.

| Progression layer | What moves forward | Proposed pacing, to SIMULATE |
|---|---|---|
| Era II onboarding | portal, map, first district permit, first shipment and resource use | first real purchase within 15–30 active minutes of breaking the cycle; first shipment within 30–90 min |
| 99–119 band | first world choice Emberforge or Verdantia; one small outpost, 12 town plots | a new decision or goal every 2–5 earned skill levels in relevant tracks; first district goal ~4–8 effective hours |
| 120–139 band | access Mirrorfen; more advanced trade and equipment, 15 town slots when civic requirements met | new material/recipe/contract payoff each play session; do not require leveling every skill |
| 140–159 band | Frostward; expedition logistics, survival equipment, cross-world production | region-specific challenge milestones, not a pure HP ladder |
| 160–179 band | Astralis; advanced research and automation, 18 plots when civic requirements met | high-end tool & portal upgrades; milestones measured in sessions/days |
| 180–199 band | legendary cross-world projects, Unwritten Crown finale and mastery challenges | capstone reward, craftable endgame set, trophy and repeatable long-tail contracts |

Bands are suggested relevant *earned* skill or combat-readiness ranges, not universal minimums or fixed live numeric gates. No class-only bypass of quest/clear gates. All classes can finish all worlds with appropriate alternate preparation routes. First 99–119 track is open-choice between industry and natural resources; optional visiting unlocked worlds never destroys progress. Era II player with previously banked XP can access skill-gated content quickly, but still needs first-clear, infrastructure, research and world discovery. Existing Aurelion progression is not diluted.

### Sample loop: a practical reason to return

An Emberforge shipment of Cinder Iron and Ember Steel arrives at the warehouse. Hearthwick builds its foundry specialization with Ancient Timber from Verdantia, fabricates a Heatproof Workbench, and uses that to produce a caravan frame. The frame extends shipment capacity. Mirrorfen contracts unlock an agent who requests enchanted timber and steel in exchange for a rare reagent, which enables a Frostward winter kit. The kit allows a regional boss attempt. The boss trophy opens a new civic project rather than granting an enormous universal XP bonus.

Use quests and journal links to make the next step visible; never force the user to identify an obscure recipe manually. Each world has a safe hub, two resource/work sites, a combat site and a boss encounter. Each location is a panel/scene resident in the same app; no page reload and no new game/save.

## 3. World atlas and identity

| Realm | Role in network | Local choices | Hub / exploration / combat | Export and import |
|---|---|---|---|---|
| Emberforge (`emberforge`) | metallurgy and industrial capacity | heat budget, ore refinement, throughput vs safety | Cinderwake Foundry / basalt survey, smelting halls / Crucible Depths | Cinder Iron, Ember Steel, heatproof parts; needs timber, food, coolant |
| Verdantia (`verdantia`) | food, timber, herbs, hides and habitat | sustainable harvest, husbandry and plot rotation | Greenheart Commune / ancient groves, hunting clearings / Thornwild | Ancient Timber, Verdant Resin, pelts, produce; needs tools, metal and provisions |
| Mirrorfen (`mirrorfen`) | commerce, salvage and alchemy | contract routes, cargo choice, paced price variation | Lantern Quay / fen gardens, drowned vault / Reflection Marsh | Moonleaf Extract, lens glass, trade goods; needs processed materials and rations |
| Frostward (`frostward`) | expeditions, defensive equipment and rare crystals | expedition loadout, weather risk, supply duration | Ironfrost Hold / ice shelf, trail camps / Whitefang Pass | Frosthide, Frost Crystal, expedition badges; needs warm clothing, meals and steel |
| Astralis (`astralis`) | magical engineering, archives and research | research queue, component allocation, automating selectively | Starlit Nexus / Hollow Archive, Astral Engineworks / Orrery of Echoes | Astral Crystals, runic assemblies; needs crafted alloys, hides, lenses and relics |

World currencies should be minimal. Use shared gold for labor, travel services and goods; use **Portal Essence** (resource, not arbitrary new cash), regional reputation/permits as finite unlocks, and the same item registry. Do not add one coin per world. Regional market variation is bounded, seed-stable and visible; buy→sell→ship loops must lose money absent active transformation or finite contract reward. No mandatory changing real-time market. Outpost supply shortfall pauses operation cleanly without debt; no loss of items or payroll on failed shifts.

### Portal tiers

| Tier | Unlock | Capability |
|---|---|---|
| 0 | Era I | No Portal Realms UI except optional lore, no old-game feature changes |
| 1 | Era II intro | Personal travel to Hearthwick/first discovered realm(s), manual gathering and shared inventory |
| 2 | First trade/project | Outbound/inbound cargo contracts and finite manual shipments |
| 3 | First outpost permit | One operational outpost; others discovered then licensed separately |
| 4 | Borough project, multi-region supply | Auto-routing, a modest second logistics lane, staffing presets |
| 5 | City project, Astralis research | Multiple bounded shipments/expeditions; additional outpost capacity, capped throughput |
| 6 | Cross-world final project + realm first clears | Unwritten Crown capstone, trophy and repeatable challenges; **future legendary world slots only**, no automatic cap 299 |

Personal travel remains available regardless of cargo fuel or outpost state. Manual hero-acquired goods enter shared player inventory; automatic outposts deliver to their local storage and must be shipped. Cargo uses reserved quantities, not duplicate inventory. A portal trip switches active location only after validation, clears old renderer subscriptions/timers, and commits one state transition. Always show current realm, home shortcut, cargo queue and optional summary.

## 4. Hearthwick overhaul: permanent economic center

### Layout, plot model and purchasing

Separate district pages on a coherent larger town map; retain the 3×3 Old Hearthwick grid's existing plot IDs/positions. Expand through 9→12→15→18 slots in phased releases. 24 plots only revisited after performance/economy review. Do not squeeze all plots into one map or add another scrolling card list as the default.

| Tier / district | Slots | Unlock condition (proposed) | Economic role |
|---|---:|---|---|
| Old Hearthwick | 9 existing | existing rules unchanged | houses the original 9 plots and businesses |
| Freehold / Merchant Quarter | +3 = 12 | Door That Stayed + first charter, construction supplies and modest gold | Town Hall, warehouse, trade |
| Borough / Craftsmen's Ward | +3 = 15 | operate first two realm supply routes + civic project; relevant trained skill | manufacturing and specialists |
| City / Arcane District | +3 = 18 | multiple realm proofs + research and infrastructure | advanced tools, research and automation |
| Capital | reserved +6 = 24 | separate future approval | not shipped in this runbook |

Each permit is a one-time purchase with construction materials, not an exponential extension of old index pricing. First three new plots need only Era II materials from readily accessible worlds, later ones require tiered processed goods. Price using modeled time-to-afford, not arbitrary massive numbers. Existing owned slots stay owned; if an older save has 9 owned, new slots must not overwrite them. UI: district selector, production/status badges, buy/upgrade dialogue with exact costs, resupply/paused buttons, detail panel, search/filter, accessible keyboard and escape/outside-click dismiss; preserve small-screen access.

### Businesses

Existing buildings stay: Lumber Yard, Market Stall, Gilded Bean/Café, Apothecary, Smithy, Long Rest/Inn, Hatchery, Herb Garden, Quarry. New buildings are options competing for limited plots; not every player must build everything.

| Building | Unlock | Inputs / behavior / output | Constraint |
|---|---|---|---|
| Town Hall | Freehold | charters, project queue, policy choice and civic status | one flagship; progression not an XP faucet |
| Warehouse | Freehold | shared stock routing, max reserves, project earmarks | one flagship; no item creation, no moving protected gear/quest goods |
| Trade Guild | Freehold | regional supply orders, finished trade goods, reputation | orders finite or time-budgeted; not global infinite profit |
| Caravan Depot | first realm shipment | cargo staging, packing, route capacity | shipment slots and fuel, no duplication or instant infinite selling |
| Hunters' Lodge | Verdantia | track leads, hunting preparation, local hide processing | no automatic hero XP |
| Tannery | Verdantia | hides + tannins → leather/components | respect input/stock and wage costs |
| Artificer's Workshop | Astralis intro/bridge research | alloys, crystals, runes → components, attachments and machines | queue and unique blueprints; no universal stacking |
| Arcane Academy | Borough research | runes/tomes → local research/discoveries | bounded project progress; no free skill levels |
| Training Grounds | combat milestone | supplies → training drills, test builds, class preparation | no parallel full-rate combat XP |
| Expedition Hall | Frostward discovery | send a staffed expedition with provisions | existing expedition mechanics reuse when viable; finite jobs |
| Grand Library | research civic project | catalog discoveries, recipes and research | permanent research unlocks and small targeted bonuses only |
| Museum | first realm trophy | trophies/relic exhibits and collection log | cosmetics and modest capped rewards |
| Master Kitchen | Verdantia trade path | ingredients → prepared food/provisions | no duplication; recipes require appropriate skill unlock |
| Treasury | town-economy upgrade | reserve funds, payroll controls and real accounting | no interest loop, no gold printing |

**Initial implementation (M1):** Town Hall and Warehouse only; the rest are staged with world releases. Town buffs are an economic design constraint: a level 5 café gives +15% XP under current additive rule, so duplicating many cafés inflates all skilling. Preserve existing effects until an explicit reviewed balance migration; new specialization/district bonuses are mutually exclusive or capped by category. Default rule under proposal: one strongest flagship effect per category plus a small capped contribution from ordinary buildings; decide caps only after simulation.

### Specializations after level 5

Instead of generic level 6–10 inflation, allow a visible branch choice with a deliberate one-time re-specialization cost and preview. Existing building level and input rules remain until chosen.
- Lumber Yard: Timber Mill (component throughput) OR Ancient Grove (special wood cultivation after discovery).
- Smithy: Weapons Foundry (weapon components) OR Armorer's Hall (defense components).
- Apothecary: Medical Clinic (healing supply) OR Alchemical Lab (reagents).
- Market Stall: Merchant Exchange (contracts) OR Regional Bazaar (merchant access).
- Hatchery: Aquaculture Ponds (food) OR Exotic Nursery (pet-related supply).
- Inn: Adventurer Hostel (expeditions) OR Trade Lodge (non-stacking commercial services).
Initially ship two specializations, then validate the UI/invariants before extending. All existing levels 1–5 preserved, no forced re-specialization.

### Civic projects & things to buy

| Project | Requirements (illustrative) | Permanent reward |
|---|---|---|
| Freehold Charter | Era II intro, common timber, stone, gold | 3 extra plots and Town Hall |
| Great Warehouse | carpenter/smith inputs + labor | reserved stock and routing policies |
| Grand Marketplace | trade permits, finished regional products, gold | new rotating contract choices |
| Interrealm Trading Road | labor + Ember Steel + Ancient Timber | improved cargo throughput, not global gold |
| Craftsmen's Guildhall | two realm supply chains and skill proof | 3 more plots, specialization permits |
| Grand Observatory | Astral components, Frost Crystal, alloys, lenses | research slots & 3 more plots |
| Hall of Legends | all five first clears, relics and crafted trophy stands | completion track, house cosmetics and title |
| Unwritten Crown | all realm proofs, max-tier portal project, legendary set components | endgame trial, title, permanent legacy trophy |

Other purchases: tool attachments, bag upgrades/crafting loadout slots (do not introduce forced capacity limits on old inventory), tool/workshop upgrades, employee training, job presets, route slots, building skins, house rooms/furniture/trophy cases, maps and research blueprints. No paywall or premium economy. No new isolated currency for each feature.

### Business QA and town UX

Fix atomic transaction: preview exact inputs, goods value, cost and payday; verify all stock AND payroll before mutating; one commit consumes stock, deducts gold, produces and records revenue. Failure pauses without any consumption. Show net/hour based on actual post-multiplier/garnish, not hypothetical gross. Warehouse has per-item min keep, per-building max target, priorities, Transfer Now and pause. No circular stock feeds, unlimited retries, hidden sales of reserves, protected item consumption, or cross-world magic transfer. Town screen reports running / paused / awaiting staff / out of stock / cannot afford wages. New district visitors/public snapshots validated, no private stock exposed.

## 5. Outposts, portal logistics and time

Every realm starts with a single licensed outpost pattern (1–3 work positions, not a clone of Hearthwick). Player chooses a primary task and staff specialization; keep one job queue per installation. Local workers process/generate at a lower bounded rate than active hero gathering. Hero supplies unlock, special recipes and rare boss drops; passive generators do not create first-clear or unique quest items. Allow local stock buffers and a capped logistics lane. Players pay wages and supply input, storage and transport; lack of resources simply pauses. Town jobs and outpost jobs are separately identified but share a scheduler, budget and source ledger.

State model (illustrative; conform to actual state/version conventions):

```
portalRealms: {
  version, activeRealmId: "hearthwick", unlockedRealmIds,
  portalTier, firstClears: { realmId: true }, discoveryFlags,
  projects: { projectId: { status, contributed, completedAt } },
  outposts: { outpostId: { realmId, kind, level, workerIds,
      storage, job, progressMs, status, lastSettledAt } },
  shipments: { shipmentId: { from, to, manifest, state, departAt,
      arrivalAt, reservedAt, appliedAt } },
  routes: { routeId: { quotas, priority, enabled } },
  reputation: { realmId: rank },
  lastSettledAt, processedRewardIds /* bounded idempotency ledger */
}
town: existing structure + district metadata, appended plots, stable IDs
skills: existing XP registry + approved new skill IDs (behind unlock flags)
```

This is a design sketch, not an authoritative serialization schema. Store sparse bounded maps; don't persist UI sprite progress, transient combat sparkles or arbitrary user-entered IDs. Define maximum counts and lengths on server. Initial schema should be inert for pre-Era-II players, and old saves retain all legacy fields. Stable IDs and migration version are independent of display names.

### Shipment state machine

Draft → reserve resources and fee atomically → in transit → delivered and applied exactly once → archived summaries. Cancel permitted before departure with explicit refund; after departure only completion (or documented predictable return). Validate source storage, destination capacity, route and unlock, fee and timestamp before reservation. Save/reload, retry, background tabs, concurrent devices and offline catch-up must not re-apply a shipment. Use server revision/epoch for synchronized saves; dedupe shipment IDs and first clears. Transport never grants XP or generates duplicate gold. Trade contracts pay finite rewards for actual reserved/delivered inputs. Fee/budget simulated before approval.

### Scheduler requirements

One monotonic simulation cursor and bounded elapsed interval. Offline settlement runs once per elapsed slice across all active town/outpost jobs; no multiplying capped hours by portal visits, tab count or reload. Each job gets actual simulated elapsed within global policy (parallel passive work allowed, not additional hero time). Resource dependency order deterministic; use event batches or analytically capped cycles for long absences. Define stable priority (wages and input reservation before output, completion before scheduled next delivery), carry fractional progress correctly, limit catch-up operations, report skipped/exhausted jobs. Preserve existing offline_cap rules until approved; do not grant offline combat. Record source attribution without large per-tick saves. Simulate active vs offline outcomes with same inputs and elapsed time; all differences intentional and documented.

Management UI: Command Center with active realm, outpost per-world cards, queues, local stock, payroll, next arrival, status, filters, pause/resume, route editor and links to relevant page. One-screen summary; no requirement to visit all five portals daily. No timers that punish missing a login.

## 6. Progression balancing contract (M0 research and approval, then M1+ implementation)

### Mathematical reality

The exact XP table (checked against current formula, not playtime) is:

| Earned level | Total XP | Additional XP beyond 99 |
|---:|---:|---:|
| 99 | 13,034,431 | 0 |
| 105 | 16,601,092 | 3,566,661 |
| 120 | 28,130,536 | 15,096,105 |
| 130 | 37,890,474 | 24,856,043 |
| 150 | 62,387,090 | 49,352,659 |
| 165 | 85,114,201 | 72,079,770 |
| 182 | 115,383,839 | 102,349,408 |
| 199 | 150,447,737 | 137,413,306 |

At illustrative fixed 9,000 XP/min, 105→130 is ~39.4h for one skill, 99→199 ~254.5h. Actual skills have different base rates, action times, multipliers, unlocks and offline contribution. Do not treat that example as a predicted player playthrough. Early unlocks should not require every skill 99; Era II gate + relevant activity or quest proof is sufficient.

### Risk controls

- Current effective shard factor = 1 + 0.02 × unspent shards. Candidate *Era II-only* functions to compare (not approved): current linear; soft diminishing curve with first 50 shards unchanged followed by lower marginal gains; bounded asymptotic curve. Example research curve `1 + 0.02*min(S,50) + 0.25*log2(1+max(0,S-50)/25)` produces ~2× at 50, ~2.4× at 100, ~2.8× at 250, ~3.3× at 1,000, before other multipliers. Do NOT ship this formula without measured player impact and owner approval. Retain earned shard balances and purchased perks. Compare effect on spending incentives; prefer meaningful shard spends rather than punishing hoarding.
- Separate XP bonuses, raw resource yield, time speed, vendor prices, business margins/gold, and offline hours into explicit multiplier channels. A portal shipment is transfer, not income. Outpost operating revenue should use one deliberately bounded local business/progression channel, not multiply through every global hero buff. Avoid compounding speed with yield and global gold inadvertently.
- Baseline town currently can purchase multiple same-buff buildings; new slots and outposts must have capped active roles and non-stacking flagship buffs. Simulate actual existing 9-slot builds including all cafés, inns, markets, generators. Protect players' past purchases; show any planned changes before migration.
- Use valuable equipment, research, building permits, shipments and finite projects as sinks. Keep lower-tier goods useful (workers' meals, construction, bridge recipes). No huge gold-only gates to counter a broken multiplier.
- New skills excluded from legacy total-level eligibility, pending Fate Shards, character stat point calculation and legacy ranking numerator/base until a separately approved formula. Use explicit legacy skill set (with starting HP baseline), public overall total and separate Era II mastery metrics. Server derivation must respect actual era and earned levels. Avoid rank inflation from banked XP in Era I or class level boosts. New class masteries bounded by distinct meaningful goals; audit existing mastery cap behavior first.

### Permanent legacy after the cycle

Proposed destination: non-destructive **Legacy Expeditions** and cross-world civic achievements become the primary Era II progression; repeatable Ascension is optional and still clearly describes cost. Distinguish complete, durable discovery/first-clears/civic project proofs from repeatable cycle activity.

Current `ascend()` still wipes skill XP (subject to carry) and strains town. **Do not change that in M0.** For M1+, owner must decide on an explicit model:
1. Interim: current reset and strain contract, warnings enumerate lost progress including post-99, town loss and warehouse/outpost rules. Permanent portal discoveries/clear flags do not repay rewards. No hidden promise of post-cap skill preservation.
2. Preferred long-term option: protect earned post-99 mastery by storing separate permanent era expertise or a carefully modeled retained XP ledger; separate new-cycle qualification from permanently held XP, via fresh cycle-earned milestones and a minimum meaningful interval, not the fixed 850 sum. No same-day repeat farming. New earned expertise must be challenge/quest/skill linked rather than a simple second free stat multiplier. Migrate without lowering raw XP or breaking original actions; prove no duplicate banked XP. A proposed explicit Reforging/Legacy quest track can replace repeatable destructive reset as the Era II long-term loop after approval.
3. Town persistence: keep district land, completed civic projects, research, world discovery and first-clears as durable. Choose separately whether ordinary staff/stock/outpost levels are strained or retained; ensure no permanent production lost without preview. Active shipments/expeditions must settle/cancel/refund once under defined rules. Avoid a free stocked network upon returning to level 1. Do not introduce a new strain on already earned property without review.

### Simulation matrix (blocking gate)

Use actual production entrypoints or parity-tested simulator; seeded RNG, integer rounding, actual timers/input costs/eligibility, side-by-side baseline and candidates. Run representative active and offline profiles across 1h/8h/24h/7d/30d/90d, 0/50/100/250/500/1,000 shards, no/partial/max town (including repeated buff buildings), no vs high perks/home/pets/masteries, all current classes, low vs high stats, banked XP, old Era II save and repeated Ascension optimizers. Model first 4 ascensions, every later cycle, new town routes, all high-value resources, best/worst trades and offline catch-up. For each report median and p10/p90 when stochastic; XP/hr by skill, gold gross/net and sources, costs, skill unlock interval, milestone/permit time, shards/hr, staffing, stockouts, time to max, and what activity dominates. Compare active vs offline, intentionally low engagement vs optimizers. Avoid unsupported forecasts; record real simulation command and version. Calibration targets pending owner sign-off:

| Test | Target/guardrail |
|---|---|
| Era I parity | Existing valid saves unchanged; no intentional 1–99 curve or action reward changes in portal feature |
| Intro relevance | First meaningful purchase within ~15–30 active min; first shipment within 30–90 min for newly entered Era II profile |
| Mid/late agency | Meaningful choice/goal every ~2–5 relevant earned levels or 1–2 active hours; longer major projects but useful interim goals |
| Activity viability | Comparable same-band active paths within a reasonable envelope; previous runbook's 15% best-path reward delta a *review threshold*, not blanket equality |
| Offline | No full-rate parallel hero XP; no free boss clears, offline duration and resources respected; bounded compute |
| Prestige | No immediate re-ascend from kept permanent levels; shard gain/hour cannot accelerate unboundedly; no stat/leaderboard exploit |
| Town | Advanced network is useful but cannot buy all future districts on entry; no zero-cost gold chain, infinite resale, stock duplication or negative balances |
| Migration | Raw legacy XP, equipment/IDs, gold, buildings, history and achievements survive unchanged; lock step server/client, recoverable backup |

Approve candidate curves, gate numbers and affordability after measured results. Do not silently alter economy early to hit an illustrative target.

## 7. New skills and class path

Unlock skills as distinct journeys after Era II onboarding; no XP is awarded until actual activity unlock. New skills start at 1, with their own 1–99 track initially using frozen threshold curve; no unreviewed 100–199 band or inflation of total. A future extension is a separate content decision. Both earned level and explicit quest/world proof are checked. Support active and bounded existing offline mechanics where appropriate (not new parallel hero actions).

| Skill | First unlock | Core loop | Tier milestones 1/15/30/50/70/85/99 (proposals) |
|---|---|---|---|
| Hunting | Verdantia trail quest | scout tracks, select target/location, prepare, resolve hunt, harvest materials | tracks / bait / terrain / elite trails / rare habitat / cross-world hunts / legendary licenses |
| Leatherworking | first successful hunt + Tannery tutorial (can buy/import hide if combat-first) | tan hide, stitch, reinforce, choose armor/accessory/component recipes | scraps / basic leather / reinforced / specialist armor / cold-weather / arcane laminates / masterwork patterns |
| Artificing | early prototype at Town workshop; full discipline unlock via Mirrorfen/Astralis research, suggested mid Era II | alloys + runes + optics + hides → components, tools, cargo machinery, specialization blueprints | simple gears / lenses / attachments / cargo frames / sigils / automation / legendary assembly |

Artificing prototypes before full unlock are civic work orders, not free skill XP. Existing Woodcutting, Mining, Fishing, Smithing, Cooking, Farming, Alchemy, Thieving, Runecrafting and four combat skills feed the new loops; extend them through skills and world-specific action tiers. Use stable action/recipe IDs, clear requirements, no orphan resources. Provide actual progression recipes between 105/130/165; 182–199 should include discoveries, masterwork and capstone tiers.

Five new classes (same hero, existing loadout/Ascension systems preserved): Paladin (guard/ward + sustained defense), Necromancer (bounded summons/debuff), Shaman (elemental totems/utility), Artificer (gadget timing and maintenance), Druid (nature/form support). Release Paladin/Necromancer only after foundation and class QA; Shaman/Artificer/Druid stagger later. No class required to unlock a world or recipe; no mandatory reroll, no exclusive resource economy. Validate all reward sources on kills from summons, damage-over-time or thorns; avoid repeated mastery/first-clear rewards. Read prior CLASSES-SKILLS and reconcile current talent registry, signature abilities, unlocks and class selection before adding new IDs. Class 'Artificer' is distinct from skill 'Artificing'.

## 8. Combat, collections, quests and content budget

Retain existing auto-battler: one hero, actual weapon/companion, visual strikes/hit/guard/heal/loot/defeat, Simple View and reduced motion. Animation must subscribe to real events and never determine reward time, hit result, RNG, XP or death. Full drawn art progressively replaces moving portraits/emojis. Add readable region-specific mechanics via canonical combat resolver, e.g. Emberforge heat buildup; Verdantia root/snare; Mirrorfen illusion phases; Frostward chill counter; Astralis construct shield/charge. Telegraphed, bounded counterplay through prep and existing Guard/Utility/Strike; accessible automatic behavior, no frantic clicking or class-gated wins. Boss first clear persists and pays once. Ordinary enemies can repeat; moving worlds resets encounter visuals, not durable loot.

Each realm: 5 registered new enemies including 1 boss, 8 permanent quests, 30 net-new inventory items, 5 achievements. Hearthwick/bridge: 10 quests, 50 items, 5 achievements. Counts total **50 quests, 30 achievements, 200 items, 25 creatures**. Class/tome concepts budgeted in 200; not separate count inflation. Five world chapters with distinct early/late activities, optional supply contracts (repeatable templates separate from permanent counts), collections and trophies. See CATALOG for proposed named content, objectives, category list and source/sink assignments. A project, boss cosmetic or decor not registered as inventory is not counted as an item. Existing content is not removed.
 
Collection log: per-world bestiary, all items and discovery sources, quest progress, first-clear trophies, recipe research, pet and mastery lists. Reward collections modestly (trophy/title, targeted perk or cosmetic) rather than another global multiplier. Allow existing inventory/achievements/history to populate safely without replaying rewards. New achievements server recognized and durable. Quests have one-time rewards with stable IDs; retroactive progress eligible only where accurately recorded and explicitly approved, not repeat farm.

## 9. Save architecture, reset and compatibility

### Immediate safe reset (M0)

Existing local hard reset backs up and replaces state but is not a full account reset; cloud may repopulate old state. Upgrade Settings > Save management to **Reset Runebound progress**. Offer export backup first, show precise losses (progress, skills/classes, gold/shards, home, town, pets, quests and achievements, public town/leaderboard) and non-losses (account identity, other games). Strong confirmation (type RESET RUNEBOUND) and cancel. Never execute against owner data in development.

- Signed-out: local Runebound key only; clear game state, stale session references and offline cursor, immediately persist a truly fresh default; reset active view; do not clear all localStorage or other titles.
- Signed-in: verify identity/session and use explicit protected Runebound-only reset endpoint; transactional fresh save or deletion with authoritative generation/epoch/revision marker; clear derived leaderboard and public town snapshot; invalidate stale/in-flight writes and old tabs/devices. Settings/account remain as selected. Pause sync/ticks while resetting. If request fails, preserve current save and report; do not show success before server acknowledges. Resume from confirmed new state; old remote cannot win blank reconciliation. A backup is never silently re-imported.
- Back up export/local safely before reset; offer accessibility and visible cancellation; consider optional separate fresh test profile later, not a gameplay dependency. Server-side ownership checks, CSRF/session validation as appropriate and rate limits; no cascade to other games, user account, shared identity or NFT trophies.
- Test signed-out/in, reload, backup/import, network failure, two tabs, old cloud write, stale offline replay, public projections, cancellation, cross-game storage isolation; use isolated temp DB/mock only. If real server path untestable, report the blocker and do not claim safe production reset.

### Server-first rollout and migrations

Schema changes must be additive/versioned. Snapshot validation and public projection shape must support approved plot limits/districts without exposing stock or private staff details. Append missing old plots or district slots while preserving any recognized extra data; never reinitialize entire array based on length. Stable ID mapping from legacy indexes. Upgrade validator skill and item registries, era-aware leaderboard, title/achievement IDs and bounded maps before client writes new content. Feature flags hide new skill IDs until server can round trip. Preserve legacy player raw XP (including banked XP), unlock flags and all unknown safe fields needed for forward compatibility. Old clients must not overwrite new state: negotiate schema/revision or stop writes with explicit upgrade required. Do not promise old binary can preserve new schema without verifying.

Migration fixtures: fresh Era I; early/near Aurelion; 4 ascensions but not broken; banked XP at 99; established Era II max town/staff/stock; legacy item/pet/home/quests; malformed/truncated save; future-version save; signed-out, signed-in sync, import/export, multiple tabs; partial shipment and pending first-clear. Verify exact legacy field parity, append-only changes, backwards handling, bounded save size, rollback snapshot (no new-feature writes until rollback strategy verified). Mask settings/account identifiers in QA screenshots. Protect player assets during feature disable: dormant new fields retained, not deleted. Keep current production schema until deployment sequencing approved.

## 10. Implementation architecture & UI

Use the existing app router and state/event systems. Suggested names under existing conventions (adapt after discovery): `src/data/portal-realms.js` for declarative realm metadata; `src/systems/portals.js` for gates/travel; `src/systems/logistics.js` for transactions; registry modules per world; town district/warehouse extensions; a single authoritative simulation runner. Avoid new framework or separate app/save. Cross-module APIs return structured failure + no side effect on validation failures. Register stable keys in registries; route logic queries activeRealmId. Keep visual state out of durable save; use lazy-loaded approved textures.

Screens: existing Hearthwick plus district selector and building detail; Portal Atlas and route selection; realm overview with map, optional work/combat/research panels; Command Center; logistics/cargo and project management; Journal chapters & collection log; inventory source/sink hints. Retain existing controls and quick navigation: Escape, outside click, Back, home and mobile touch; route/dialog cannot trap input. Browser Back has sensible behavior; no swipe-only controls. Dark parchment/bronze art style consistent with Reimagined UI, not Blackroot's top-down map conventions. No large interface plugin. Compact UI defaults, meaningful status and next action rather than filler. Reduced motion, keyboard focus, readable text at 320–1440 px, no game-breaking mobile overlay.

## 11. Delivery milestones (review after each; no all-at-once implementation)

| ID | Scope | Depends on | Acceptance / release gate |
|---|---|---|---|
| RB-PR-000 / M0 | Reconfirm baseline, reset flow, reproduce known combat/town bugs, fix confirmed Beastmaster reward/parity & atomic payroll bug if contained; simulator/baseline reports, migration & economy proposals | owner kickoff | local/cloud reset tests with isolated DB; exact legacy XP parity; real baseline/proposed data; stop for approval before any substantive economy rebalance |
| RB-PR-010 / M1 | Server-first save/validator compatibility, append-only district slots, Hearthwick 9→12, Town Hall, Warehouse, district UX and first civic projects | M0 contract/candidate balance approved | full old-save parity; snapshot round trip; no duplication, no new skills yet; 12 plots work on mobile; stock routing tests |
| RB-PR-020 / M2 | Portal Atlas, active realm router, safe return, tier 1–2, state/scheduler and first shipment, command center foundations; new content disabled/placeholder on dev only | M1 compatible schema | repeated travel/reload/tabs/offline cannot duplicate hero or shipments; existing campaign works; no actual new world claims until art & loop available |
| RB-PR-030 / M3 | Emberforge vertical slice: local hub, 2 work sites, 5 enemy kits incl boss, 8 quests, 30 items, 5 achievements, first licensed outpost, bridge charter & first materials | M2 + PR-ART-001/002 | actual complete source→sink chain, all classes reach boss; art/animations verified; no stale task; wage/route/sim budget |
| RB-PR-040 / M4 | Verdantia + Hunting & Leatherworking, 5 enemy kits, 8 quests/30 items/5 achievements; bridge catalog tranche & cross-world trade; Paladin/Necromancer when class art + simulator ready | M3, server skill whitelist, art003/007 | full 99 new-skill progression fixtures, cloud round trip, no stat/shard inflation, no class-required content |
| RB-PR-050 / M5 | Mirrorfen, cargo automation tier 3–4 and Borough 15 plots; 5 enemies/8 quests/30 items/5 achievements; introduce contracts, refinery/trade UX & Artificing prototypes | M4 art004 | no buy/sell arbitrage, no duplicate shipments, transport queue UX, all-class viability |
| RB-PR-060 / M6 | Frostward & expeditions, 5 enemies/8 quests/30 items/5 achievements, Shaman/Druid as approved; new adventure preparation | M5 art005/007 | deterministic provisioning, bounded conditions, no daily punishment; cold and defense builds test |
| RB-PR-070 / M7 | Astralis, full Artificing, 5 enemies/8 quests/30 items/5 achievements, Artificer class, advanced routing, City 18 slots, tier 5; finish bridge budget | M6 art006/007 | server-safe new skill, no global stacking, late-game projects/recipes meaningful, 18-slot public view & performance |
| RB-PR-080 / M8 | Unwritten Crown cross-world capstone, tier 6, trophy and Legacy Expedition contract; finish 50/30/200 totals, collection log/polish | M7 + owner legacy/Ascension model approval | no repeats/XP reset surprise, all IDs reachability, cap 199 rewarding, complete whole-era playthrough |
| RB-PR-090 / M9 | regression and release readiness | all prior gates | natural fresh game & representative mature saves, tests and real device/perf evidence, server rollout/rollback plan, owner approval; no deploy automatically |

Emberforge-first is an engineering vertical slice. Final launch may expose Verdantia as the alternate first destination only once both worlds are complete. Release behind flags or staged feature previews until that choice is available. Bridge content budget is 10 quests, 50 items, 5 achievements total spread M1–M8, not per milestone. Do not ship missing-art placeholders as completed production worlds. Art-only work can proceed in parallel by pack after IDs and reference approval.

## 12. Verification and engineering reports

At kickoff, run confirmed scripts from actual package.json (baseline currently includes `npm run build`, `test:content`, `test:skills`, `test:reach`, `balance`, `sim:levels`, `sim:cycle`, `sim:prestige`, `sim:road`, `sim:deep`, `sim:boss`, `test:api`, browser suites `test:era1`, `test:era2`, `test:ascension`, `test:townlife`, `test:boss`, `test:classes`, `test:browser` etc). Record if scripts have drifted, environmental blockers or preexisting failures; don't label old failure new or silently skip. Use prepared saves in test fixtures plus natural playthrough, not only cheat saves.

Add automated coverage:
- XP table exact, era 1 and era 2 cap/banked behavior, permanent proof vs cycle replay, mastery and shard math, legacy XP parity.
- reset and multi-device stale generation; cloud normalization of new fields; old save migration; public snapshots / leaderboard limits.
- non-destructive travel, switching during active work/combat, global activity invariant, back/escape/touch, save/reload.
- economic transaction rollback for stock/payroll/fuel, reservation, arrival, cancel, repeat request, route quota, offline idempotency, invalid inputs, no negative quantity, no infinite arbitrage.
- all quest and recipe dependencies reachable from every class, one-time first clears, new item and quest IDs unique, actual source/sink reachable, complete catalog counts.
- animated battle display on/off parity under seeded combat; reduced motion, no event leaks, no decorative RNG or missing textures, boss reaction actual hit timing.
- 320/390/768/1440 px and mobile landscape; 30-minute active/offline catch-up, all-world switch stress, max 18 plot + all outpost stress. Aim 60fps desktop/30+fps modest mobile with lazy loading; report device and measurement, not claims from extrapolation.
- other games smoke start and cross-game data isolation.

Each milestone report: branch/starting SHA and dirty state; scope and what changed; files and schema diff; exact commands with pass/fail counts; before/after deterministic balance, save parity and simulation profile outputs; UI captures desktop/mobile; assets integrated and missing IDs; known gaps/preexisting failures; owner decisions; recommended next milestone. No merge/deploy or new scope without approval. No production DB in tests. Report truthfully if running DB/browser unavailable.

## 13. Open decisions for owner (M0 review)

A. Which diminishing-return shard curve and existing-town bonus treatment, if any? Use pre/post modeled profiles; keep earned balances, no retroactive confiscation.  
B. Is Legacy Expedition an alternative to destructive Ascension, or should Era II retain optional reset with protected mastery and entirely fresh-cycle eligibility? Keep current contract until explicitly approved.  
C. Permanent town/outpost policy: what does optional Era II Ascension retain, strain, cancel/refund? District ownership and civic projects recommended durable.  
D. Approve proposed 12→15→18 city, no 24 at launch; new skill cap 99 until content supports extension.  
E. Gate worlds with earned relevant progression + quests/gates, first choice Emberforge/Verdantia. Approve catalog revisions and names, exact prices/drops/recipe/time numbers only after source-backed sims.  
F. Confirm no offline auto-combat, monetized advantages or public real-money trading in scope.  
G. Approve art pilot and exact ID manifest before production export; missing assets remain explicit review gates.  
H. Approve release sequencing/schema migration and staging reset before any production DB action.

## 14. Source anchors

- [Runebound main commit at inspection](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/1f90d4f506ea03225651b70f37718130db5dfa81)
- [XP table](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/src/core/xp.js), [multipliers, cap and threshold](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/src/core/state.js), [Ascension](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/src/systems/prestige.js)
- [Town definitions](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/src/data/town.js), [town production and buff aggregation](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/src/systems/town.js), [public snapshot](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/api/town.js)
- [Save](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/src/core/save.js), [Cloud](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/src/core/cloud.js), [Save API](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/api/save.js), [Validator](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/api/_lib/validate.js)
- [Existing progression contract](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/docs/runebound-last-flame/PROGRESSION-CONTRACT.md) and [expansion plan](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1f90d4f/docs/runebound-last-flame/EXPANSION-PLAN.md). These are prior proposals, not permission to implement all features.
