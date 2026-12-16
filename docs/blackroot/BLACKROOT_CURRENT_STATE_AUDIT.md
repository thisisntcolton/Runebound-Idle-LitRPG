# Blackroot current state audit and development roadmap

15 December 2026 · Idle Realms · Blackroot (Game 4)

## 1. Executive summary

The latest Blackroot development state is **v0.14, Masters of the Tribe**, at `238cd8e`. The live game is **v0.13.1 Quality of Life with the desktop combat HUD correction**. The live site reports the newer monorepo SHA `1bb0e1e` because other games have shipped since the last Blackroot release. The tracked Blackroot source and assets on that SHA match `9fc0d65`.

The development build has **12 skills**, **120 milestones**, **36 mastery challenges**, **48 specialist equipment items**, **138 equippable item IDs**, **60 new rare discovery IDs**, **200 cooking recipes**, **100 fish**, and **11 region IDs**. The main loops are usable through their ordinary interfaces. The strongest design is the connection between Gruk’s work and visible village milestones. The largest gameplay gap is the connection between individual residents and the work, upkeep and defense of the village. **Game quality 6.3/10 · release readiness 5/10** for the audited development build.

Prioritize **v0.15 — A Village That Works**. Complete a small, observable resident-to-workplace loop after closing v0.14’s release verification gaps. This connects existing professions, buildings and resource demand, makes the bottlenecks explainable, and creates concrete decisions for players who already have tools and skills. More catalogue entries would leave that gap intact.

## 2. Repository and version

| Scope | Evidence and finding |
| --- | --- |
| Starting checkout | `release/gods-pit-gp002` at `916eb01`, tracked and untracked worktree clean by `git status -sb`. Local `main` was `9fc0d65` and eight commits behind fetched `origin/main`. |
| Remote sources | `git fetch origin --prune`, `git ls-remote --heads origin`, `git branch -avv`, and path-filtered all-ref history. Older Blackroot feature heads include Art of War `41daff2`, Beyond Blackroot `1ca70dc`, and Quality of Life `7fe58e1`. The v0.14 remote head is `238cd8eceeb7c2a9a82c2cb22f065e0d7b1d0a26`. |
| Main vs development | Git shows four v0.14-only commits and 13 changed files in the branch-side diff, including the skill catalogue, mastery resolver, creature pose controller, scene integration and regression files. The monorepo commits on main after `9fc0d65` contain no edits to the Blackroot entry, source or tracked Blackroot public asset directories. |
| Live | Public `/api/version` returned `1bb0e1e`, branch `main`, target `production`, deployment `dpl_6rxbpME8rpJpDqt5gjzeLMGG6cLg`. Public `orcvillage.html` referenced `orcvillage-YQYXmGsk.js` and `orcvillage-BE0hlDr0.css`, the established v0.13.1 HUD bundle names. Local v0.14 built `orcvillage-Cje1Ufs1.js`. The API version `2.0.0` describes the repository package. |
| Delivery base | `audit/blackroot-current-state` created directly from the v0.14 remote-tracking branch. The checkout’s original working branch, `main`, and the distinct narrative-engine branch are independent references. |

[Live Blackroot](https://runebound-idle-lit-rpg.vercel.app/orcvillage.html) · [Live version endpoint](https://runebound-idle-lit-rpg.vercel.app/api/version) · [Development checkpoint](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/238cd8e)

Vercel uses the Vite production build, serves `dist`, and rewrites `/orcvillage` to the game entry. The hub label and the older `README.md`, `MECHANICS.md` and `ROADMAP.md` describe historical states. The v0.14 authoring handoff and the actual catalogues take precedence for this audit. [Vercel configuration](../../vercel.json) · [v0.14 authoring handoff](../../src/orcvillage/MASTERS-OF-THE-TRIBE.md)

## 3. Changes since the historical checkpoint

There are **zero subsequent Blackroot v0.14 commits** on the verified development branch. The sequence ending at the supplied checkpoint is important for reconciling historical counts.

| Commit | Verified change |
| --- | --- |
| `eec030e` | Masters progression foundation, Foraging and Stewardship, action credits, skills and Chronicle integration. |
| `e16898e` | Creature ground anchors, stable movement loops, wind-up/recovery ownership, hit and death presentation. |
| `593079d` | First authoring pack integrated. The handoff records 72 accepted milestone entries and 49 discoveries, with unsupported or overlapping proposals deferred. |
| `238cd8e` | Specialist acquisition, eleven capstone effects beside Cooking’s existing capstone, additional discovery gear and work order progression. |

A separate narrative development branch contains Blackroot hooks at `8dd09cb` and `1bc78b6`. Those changes are on a sibling line and precede the v0.14 tip by commit timestamp. They are neither a later Masters checkpoint nor evidence of unfinished edits in the clean working tree. No additional Blackroot descendant of the supplied checkpoint was found among the fetched remote heads. The stated **58 passing tests** cannot be treated as a directly comparable current count without its original runner and unit of measurement. This audit reports script invocations and named cases separately.

## 4. System inventory

Status applies to the audited v0.14 implementation. **COMPLETE** means current purpose, access and behavior are supported by evidence. **FUNCTIONAL** supports a usable loop with significant remaining work. **PARTIAL** has connected pieces with a missing loop. **PLACEHOLDER** primarily communicates intent. **BROKEN** requires an observed failure. **MISSING** has no connected gameplay. Confidence varies between browser evidence, automated behavior, and source inspection.

### Player, gathering and production

| System | Status | Evidence and remaining gap |
| --- | --- | --- |
| Movement and collision | FUNCTIONAL | Keyboard and touch movement, normalized diagonals, world/residential collision, edge transitions and save relocation. Fresh movement and reload observed. Camera pan and prompt priority complicate early navigation. [Player](../../src/orcvillage/entities/Player.ts) · [Village geometry](../../src/orcvillage/systems/VillageGeometry.ts) |
| Gruk animation | FUNCTIONAL | Directional walking and separate gathering/combat art. Fresh chopping shows a visible action/impact cycle. No frame-by-frame exhaustive equipment/action review. [Player](../../src/orcvillage/entities/Player.ts) |
| Health, stamina, hunger, thirst, rest | FUNCTIONAL | World decay, separate replenishment, rest/sleep and combat restrictions. Survival suite exercises effects and thresholds. Early affordances compete for the same context action. [Survival](../../src/orcvillage/systems/Survival.ts) · [Survival tests](../../test/orc-survival.test.cjs) |
| XP, skills and ranks | FUNCTIONAL | Twelve connected skill keys, saved XP, explicit hard cap, and action-based grants. Individual skill pacing diverges substantially. [Progression](../../src/orcvillage/systems/Progression.ts) · [Skill catalogue](../../src/orcvillage/systems/SkillCatalog.ts) |
| Milestones, mastery, achievements and titles | FUNCTIONAL | Tested gate, claim, repeat protection and old-save behavior. Chronicle recognition is persistent. Mastery route diversity and the level-99 journey lack prolonged browser verification. [Tribe resolver](../../src/orcvillage/systems/TribeMastery.ts) · [Mastery tests](../../test/orc-tribe-mastery.test.cjs) |
| Inventory, storage and equipment | FUNCTIONAL | Chest unlocks normal inventory access. Ownership, slot conflicts, offhand/two-handed and modifiers are tested. Multiple inventories and recipe sourcing add discovery friction. [Scene inventory](../../src/orcvillage/scenes/MainScene.ts) · [Equipment tests](../../test/orc-character-equipment.test.cjs) |
| Death and recovery | FUNCTIONAL | Pending-death persistence, confirm/cancel, recovery and resource consequence; equipment/storage handled separately. Long cross-region death sequences remain a test gap. [Scene](../../src/orcvillage/scenes/MainScene.ts) · [Browser runner](../../test/orc-desktop.browser.mjs) |
| Woodcutting | FUNCTIONAL | Five starter strikes for three wood and 10 XP observed. Tool gates, yield, respawn and hold use are connected. The between-node route can become repetitive. [Economy](../../src/orcvillage/systems/Economy.ts) |
| Mining | FUNCTIONAL | Stone and iron tiers with separate hit counts, pickaxe gate and milestone techniques. Financing the first pickaxe and iron threshold can bottleneck the build loop. [Economy](../../src/orcvillage/systems/Economy.ts) · [Tool purchase](../../src/orcvillage/systems/UpgradeSystem.ts) |
| Fishing | FUNCTIONAL | Pole/net, bite windows, skill-filtered collection and trade. Rod-only specialist discovery eligibility is intentional. A 100-fish catalogue is deeper than the variety of active decisions per cast. [Fish](../../src/orcvillage/systems/Fish.ts) · [Timing](../../src/orcvillage/systems/ActiveFishing.ts) |
| Hunting | FUNCTIONAL | Creature kills, loot and hunting XP, regional prey and discoveries. Hunting shares combat actions and has little independent tracking or pursuit gameplay. [Wild roster](../../src/orcvillage/data-wilds.ts) · [Loot](../../src/orcvillage/systems/WildLoot.ts) |
| Foraging | FUNCTIONAL | Connected in v0.14 to successfully harvested wild foods, frontier plant nodes and rare discoveries. Presentation overlaps general gathering. [Skill catalogue](../../src/orcvillage/systems/SkillCatalog.ts) · [Scene harvest](../../src/orcvillage/scenes/MainScene.ts) |
| Farming | FUNCTIONAL | Six planted crops, timed water/plant/harvest, persistent plots, well, irrigation and granary. Plot parallelism is more important than the decisions within a crop cycle. [Crops](../../src/orcvillage/systems/Farming.ts) · [Placement](../../src/orcvillage/systems/FarmPlacement.ts) |
| Cooking | COMPLETE for the catalogue/cookbook loop | Registry, ingredient withdrawals, serving cooldowns, expiry, one-time milestones, discovery and Chronicle are exercised by unit tests and browser fixtures. Broader balance and late utilization still need measurement. [Recipes](../../src/orcvillage/data-cooking.ts) · [Cooking tests](../../test/orc-cooking.test.cjs) |
| Crafting, smithing, leather processing | FUNCTIONAL | Multiple gear families, leather conversion, smithy/material gates and v0.14 specialist recipes. Access and transaction patterns vary between legacy, frontier and newer gear. [Scene crafting](../../src/orcvillage/scenes/MainScene.ts) · [War gear](../../src/orcvillage/data-combat.ts) |
| Tools, resource rarity and regeneration | FUNCTIONAL | Axe/pickaxe ranks, region materials, timed depletion and one-time finds. Raw material catalogues include labels and art beyond the connected loot list. [Economy](../../src/orcvillage/systems/Economy.ts) · [Frontier](../../src/orcvillage/data-frontier.ts) |
| Stewardship and provision orders | PARTIAL | Twelve staged work-order definitions across four occupations and a real Stewardship XP/cost path. Spent resources create progression and credits. The board has little relationship with an observable resident’s needs or schedule. [Mastery](../../src/orcvillage/systems/TribeMastery.ts) · [Work-order UI](../../src/orcvillage/scenes/MainScene.ts) |

### Combat, exploration and world

| System | Status | Evidence and remaining gap |
| --- | --- | --- |
| Active combat and weapon/loadout progression | FUNCTIONAL | Melee/ranged, stamina, timings, status, shields, dodge, custom controls, three equipped slots and seven weapon families. Browser/seeded balance fixtures exercise representative encounters. Dedicated equipment carries progression. [Resolver](../../src/orcvillage/systems/CombatResolver.ts) · [Loadout](../../src/orcvillage/systems/CombatLoadout.ts) |
| Creature movement, scale and AI | FUNCTIONAL | Footprint-aware pathfinding and bridge routing, leashes, failed-route recovery and blocked melee. v0.14 separates movement presentation from pose state. Enemy variation uses habitat, authored tiers, profiles and variant odds. Runtime profile variety is narrower than the roster. [Navigation](../../src/orcvillage/systems/CreatureNavigation.ts) · [Animation](../../src/orcvillage/systems/CreatureAnimation.ts) |
| Loot, bosses and camp encounters | FUNCTIONAL | Repeatable regional bosses, telegraphs, kill/loot paths, Goblin King camp/relic, Rabbit King and Fenrir. Fallback encounters share profiles and visual assets. [Boss patterns](../../src/orcvillage/data-combat-enemies.ts) · [Frontier roster](../../src/orcvillage/data-frontier-creatures.ts) |
| Faction reputation and threatened village | MISSING | NPC-local relationships, combat raid counters and static defensive structures exist. Source exposes no cross-faction reputation loop with escalating attacks, defense resolution or settlement damage. [NPC state](../../src/orcvillage/systems/Npcs.ts) · [World state](../../src/orcvillage/systems/Wilderness.ts) |
| Exploration and secrets | FUNCTIONAL | Four authored frontier aliases, routes, artifacts, contracts, survivors, rewards and provisional Bog. Deep Ironwood has real landmarks/caches and Fenrir, with documented dynamic encounters still pending. Legacy transitions remain more generic than frontier. [Frontier definitions](../../src/orcvillage/data-frontier.ts) · [Deep Ironwood](../../src/orcvillage/data-deep-ironwood.ts) |
| World visuals, day/night and interaction | FUNCTIONAL | The village has staged districts and interiors. Frontier layering, animated water, lamps and night effects communicate place. Provisional legacy scenery and collision/perceived depth are uneven. [Village assets](../../src/orcvillage/assets/VillageLife.ts) · [Zone transitions](../../src/orcvillage/systems/ZoneTransitions.ts) |
| Narrative and environmental storytelling | FUNCTIONAL | Dialogue and transactional rewards, quest/Chronicle conditions, contextual reactions and anchored discoveries. Some archived lore, dynamic encounters and dialogue material are gated or provisional. [Dialogue](../../src/orcvillage/systems/Dialogue.ts) · [Narrative transactions](../../src/orcvillage/systems/NarrativeTransaction.ts) |
| Score, ambient and positional audio | FUNCTIONAL | Independent volume/mute controls, regional score, day/night layers, positional waterfall pan/fade and contextual effects. Browser effects behavior can vary at page startup, and layered worker activity is sparse. [Ambience](../../src/orcvillage/systems/AmbientAudio.ts) · [Music](../../src/orcvillage/systems/MusicMix.ts) |

### Village and interface

| System | Status | Evidence and remaining gap |
| --- | --- | --- |
| Construction and upgrades | FUNCTIONAL | Twelve principal structure types, four agriculture projects, campfire restoration, gated construction menu and physical management entry points. Progression costs/benefits sit in more than one action path. [Structures](../../src/orcvillage/systems/VillageBuildings.ts) · [Story](../../src/orcvillage/systems/Story.ts) |
| Resident recruitment and professions | FUNCTIONAL | Urga, authored frontier candidates, weighted visitors, specialties and modifiers. Recruitment is stronger than post-recruitment characterization. [Frontier residents](../../src/orcvillage/data-frontier.ts) · [Progression](../../src/orcvillage/systems/Progression.ts) |
| Worker identity, jobs and staffing | PARTIAL | Assignment gates use Urga, sites, capacity and stock. Anonymous numeric workers and named recruit bonuses remain separate mechanisms. One local visual actor represents an entire active workplace. [Scene](../../src/orcvillage/scenes/MainScene.ts) · [Village Life](../../src/orcvillage/assets/VillageLife.ts) |
| Resident route AI and schedules | PLACEHOLDER | Local yoyo workstation movement and proxy work poses show activity. No continuous home-to-job travel, personal workday scheduler or pathfinder-backed resident journey. Rotating visitors are an availability timer. [Village Life](../../src/orcvillage/assets/VillageLife.ts) |
| Upkeep, morale and personality | PARTIAL | Basic staff consume food per production tick and named recruits hold limited traits/relationship data. No village-wide morale or individual upkeep/equipment decision loop. [Progression](../../src/orcvillage/systems/Progression.ts) |
| Storage, active and passive production | FUNCTIONAL | Deposit/withdraw and separate carried resources, in-game production clock with food check and per-role rates. Stock is a numerical record with no storage-capacity planning loop. Offline-production accounting and long-horizon balance are weak. [Economy](../../src/orcvillage/systems/Economy.ts) · [Scene save](../../src/orcvillage/scenes/MainScene.ts) |
| Village defenses and late progression | PARTIAL | Physically meaningful gates/obstacles and visual expansion, campaign finish at Hall 5/population 100 and collection/mastery afterwards. No threat-driven role for watchtower, barracks and fortress staffing. [Campaign](../../src/orcvillage/systems/Campaign.ts) · [Village layout](../../src/orcvillage/systems/VillageLayout.ts) |
| Desktop HUD, menus and focus | FUNCTIONAL | Equipment/search/journals, settings, central combat controls, automatic desktop mode and configurable shortcuts. Playable with keyboard and pointer. Dense late-game catalogues and canvas accessibility remain limiting. [Desktop HUD](../../src/orcvillage/ui/DesktopHud.ts) · [Input](../../src/orcvillage/systems/InputSystem.ts) |
| Mobile/tablet HUD and controls | FUNCTIONAL | Safe-area and viewport sizing, touch profiles, editable buttons, floating/fixed joystick, handedness, modal scrolling and navigation. Menu access depends on progression and smallest layouts still need physical-device testing. [Touch preferences](../../src/orcvillage/ui/MobilePreferences.ts) · [Responsive UI](../../src/orcvillage/ui/ResponsiveUIManager.ts) |
| Tooltips, feedback and accessibility | PARTIAL | Labelled DOM controls, keycap labels, desktop comparisons, notifications, settings and reaction throttling. The action/range world has limited semantic equivalent for a screen reader. Contrast, keyboard-only progression and reduced motion need manual coverage. [Desktop tooltip](../../src/orcvillage/ui/DesktopTooltip.ts) · [Narrative events](../../src/orcvillage/systems/NarrativeEvents.ts) |
| Save management | FUNCTIONAL | Local format v2, v1 migration, confirmed transactions for newer loops, reload and safe placement tests. Browser storage is origin-local, legacy paths have different failure semantics, and no import/export or synced save route was found. [Save system](../../src/orcvillage/systems/SaveSystem.ts) · [Migration tests](../../test/orc-unified-save.test.cjs) |

## 5. Quantitative census

Counts below are for `238cd8e`. For structured exports, the audit used the repository's `test/load-orc-typescript.cjs` loader, counted canonical IDs, and grouped by runtime slot, source or activity. Reachability means a connected path was traced or tested. A route with gates or rare drops is not equivalent to recording every item in a playthrough.

| Category | Exact scoped count | Access and exclusions |
| --- | ---: | --- |
| Skills and caps | 12 skills, ranks 1–99 | Axe and pickaxe rank cap 70. Ten milestone levels per skill at 5/10/20/30/40/50/60/75/90/99. Both new skill XP paths are connected. |
| Skill milestones | 120 | 95 ordinary catalogue rows, 14 field techniques and 11 appended capstone rows. Cooking already supplies its level-99 slot. Some rows describe an existing unlock or recognition. They are not 120 new mechanics. |
| Mastery and achievements | 36 challenges, 36 associated reward definitions, 120 derived skill achievements | Three challenge tiers per skill. The catalogue awards two pieces of gear and 34 challenge titles. Legacy, cooking, campaign and bestiary achievements use separate mechanisms, so 120 is the derived skill achievement subtotal. |
| Titles | 46 named mastery titles | 34 challenge titles and 12 Grandmaster titles. Chronicle recognition requires the appropriate claims. Grandmaster requires rank 99 and three challenge receipts. |
| Equipment | 138 canonical inventory-equippable IDs across 11 slots | 10 craftable legacy, four legacy wilderness drops, 15 frontier, 61 Art of War and 48 specialist. The four legacy drops are the Ironwood Sword, Helm, Round Shield and Ancient Sword. |
| Weapons, armor and accessories | 32 weapon-slot, 83 body-slot, 8 offhand, 15 accessory-slot entries | Body slots include head 7, chest 7, legs 5, feet 6, hands 30 and waist 28. Many specialist hands/waist entries trade armor for a field effect, so 83 is an equipment-slot count. Most weapons require craft, loot or boss gates. |
| Specialist equipment | 48 | 18 recipe, 24 accomplishment, four rare discovery and two original challenge reward paths. Tests verify the 46 newly completed specialist acquisition paths alongside the original two. |
| Crafting recipes | 71 permanent equipment crafts, plus other crafting actions | 10 legacy, 11 frontier, 32 Art of War and 18 specialist. Cooking, arrow batches, processing, containers, pole/net and tool transactions are separate. The twelve resource-consuming work orders award training/credits without equipment output. |
| Tools | 2 levelled primary tool tracks, 2 fishing implements, 1 bucket and 4 waterskin tiers | Axe and pickaxe ranks are not 140 disjoint item IDs. Rod and net differ mechanically. The standalone art catalogue includes additional tool icons. |
| Food, fish and crops | 200 cookbook recipe outputs, 100 fish IDs, 6 planted crop IDs | Recipes span 13 categories and six rarity tiers. Lots of cooked food is obtained through skill, facility, experimentation or discovery unlocks. Water, ordinary food and meal rules use separate stores. |
| Resources | 4 base stock currencies, 42 frontier harvest rows, 40 distinct frontier node material IDs | Wood, stone, iron and food are base stock. Other stacks arise from loot, fish, plants, caches, recipes and plot results. No reliable global total combines these namespaces without counting aliases or names with no acquisition. |
| Village facilities | 12 principal build types, 4 agriculture projects, 1 restored campfire | 4 hut upgrades after level 1 per hut, 4 hall upgrades after restoration, 9 each for yard and mill. Thirteen hut sites in the scene yields 52 possible per-hut tier advances. Agriculture projects are plot, well, irrigation and granary. Six Riverhaven building entries and eight venues are separate world content. |
| Residents | 4 ordinary labor roles, 10 authored frontier recruitment definitions, 100 NPC catalogue IDs, 6 Riverhaven resident entries | Urga is an additional story recruit. Generic visitors use five recruitment rarity values. One dialogue ID or portrait does not imply a recruitable character, personal worker assignment or scheduler. |
| Enemies and bosses | 30 unique IDs across three creature catalogues, 33 IDs in the bestiary roster | 17 legacy wild rows, 16 frontier nonboss rows with 15 unique IDs, four frontier boss rows. The bestiary adds Rabbit, Rabbit King and Fenrir. Goblin King is a separate scene-gated boss and legacy fallbacks reuse rank/IDs. At least seven named boss encounters across frontier four, Rabbit King, Fenrir and Goblin King. Variant and region copies are excluded from the roster count. |
| Loot | Two main data-driven resolvers, one additional war-gear source mapping, plus legacy script rewards | Count by dispatch path rather than inflating to a separate table for every creature sharing a resolver. A lookup name in `WildLoot.ts` is not proof of acquisition. Drop sampling and authored boss gear slots are tested, full all-ID availability is open. |
| Discoveries and lore | 60 rare mastery finds, 25 frontier finds, 47 narrative world discoveries, 87 Chronicle lore definitions | The 60 new finds consist of 51 Rare and 9 Legendary. The categories are scoped registry counts. Several lore entries are story-gated or context-dependent. Killing an enemy or naming an old item in a list does not automatically connect a discovery. |
| Quests and objectives | 10 early objectives, 11 campaign completions, 17 registered side quests and 8 frontier contracts | These are runtime registries/groups. Quest dialogue and records can refer to the same arc. The historical 551 narrative-library identifiers are an archive/test validation count, not 551 quests. |
| Regions | 11 canonical IDs including the village | Four authored adventure names alias underlying IDs. Riverhaven and the enabled Bog are separate from the original nine-region travel objective. There are no extra regions behind alias names. |
| Media | 448 tracked PNG files, 88 tracked audio files in the three Blackroot asset roots | PNG total includes tiles, icons, UI and sheets, not 448 live sprites or animation frames. Audio files comprise 27 WAV, 42 OGG and 19 M4A. Audio7 loads 19 cue identities with OGG/AAC pairs: eight score cues, four ambience cues and seven effects. Extra OGG files, fallback encodes and unused art remain library assets. |
| Automation | 44 `orc-*.test.cjs` files, 1 responsive runner, 1 Chrome runner | The controller and mastery files report four and twelve named Node subtests respectively. Other assertion scripts have variable granularities. The responsive runner exercises 14 dimensions and one hinge. No repository Blackroot lint script was found. |

The inventory registry is the authoritative total. Equipment classification above groups by slot, including accessories in the main roster, and excludes named-only drops without a usable definition. [Equipment registry](../../src/orcvillage/systems/Progression.ts) · [Census source catalogue](../../src/orcvillage/systems/SkillCatalog.ts) · [Creature data](../../src/orcvillage/data-frontier-creatures.ts) · [Audio loading](../../src/orcvillage/assets/BeyondAudio.ts)

## 6. Player experience and progression horizons

| Horizon | Evidence type | Findings |
| --- | --- | --- |
| First minute | Fresh Chrome playthrough | Five-panel intro identifies Gruk and the rebuild. After skipping ahead, the first map has no immediate action prompt at the default spawn. A novice route north/west brought up a hut interaction with no wood earned. A route south to the central path and west to a nearby tree immediately found Chop. Six spaced inputs earned 3 wood and 10 XP in about 8 seconds after the intro. Position, wood and XP survived reload. |
| First five minutes | Fresh save with active movement and harvesting followed by idle observation | First harvest is quick once the player finds the target. At five elapsed minutes the intentionally idle test still had 3 wood, 10 Woodcutting XP, 100 health, about 92 hunger and 88 thirst. Bag became available on the established chest fixture. The distinction between carried wood, stored wood, deposit location and rebuilding is the main first-session teaching problem. |
| 30-minute horizon | Accelerated browser fixtures and source math | Fire restoration, Urga recruitment, opening authored dialogue, continuous gathering, hunting and travel were exercised in fixtures. This is a feasible sequence, with elapsed time determined by routing and resource availability. No full 30-minute natural progression time is claimed. |
| First hour | Source-based projection plus functional fixtures | Bucket/food loops and resource deposit remain active, with pickaxe, storage, unlocks and first purchases competing for wood. Staff production resolves at an hour of capped simulation delta. A normal first-hour route is not measured. |
| Midgame | Browser scenarios with seeded saves | Great Hall interiors and cooking, farming, smithing, trade, regional contracts/frontier access, creature combat, equipment changes and save/reload were exercised. Visible facility changes and a first dedicated weapon create tangible rewards. |
| Late game and mastery | Tests and source, accelerated read | Fortress footprint/gates, optional bosses, advanced companions, cookbook and region completion remain navigable. Skill gates and claims are unit-tested. Endgame value comes largely from collection and rate improvement, with little new settlement strategy. Level-99 routes were not played through. |

- **Onboarding and reward cadence.** The immediate goal is legible once the campfire stage is surfaced, and a successful tree fall pays visibly. The player can get prompt feedback for an unrelated point of interest before learning where the first tree and deposit are. The first large emotional reward is Urga’s return, beyond several nearly identical work trips.
- **Gathering and combat.** Strike counts and feedback distinguish tree, stone and iron. Level 5 repeat reduces repetitive inputs. Combat gives the player cadence, stamina, positioning and weapon decisions. Headless/browser experience verifies responsiveness for targeted actions, with frame pacing still dependent on device.
- **Exploration and goals.** Frontier layout, clues, side contracts and loot provide reasons to walk off-road. Several older maps still feel like routes between activities. Near-term goals are strong. Late progression can leave the player in long resource accumulation periods ahead of Hall/fortress and level caps.
- **Reasons to return.** Fishing discoveries, visitors, crop timers, merchant offers, build targets and Chronicle are durable reasons to return. The settlement has few changing demands and little persistent relationship consequence after recruitment. Repeat runs would broadly follow the same opening.
- **Strongest loops.** Gathering into visible construction, weapon improvements into readable combat, cooking/discovery into Chronicle, frontier exploration into recruits/rewards, and the local storage-to-project economy.
- **Weakest loops.** Staffing into a living settlement, resources into sustained late-game decisions, defensive construction into village vulnerability, Stewardship into real administration, and training occupation skills through resource-consuming orders.

## 7. Progression and economy

No balance values were edited. Calculations use baseline rewards and thresholds. They are idealized lower bounds or expected action counts, excluding traversal, stamina, respawns, menu time, stock transfer time and most passive income.

| Checkpoint | Source-based calculation | Consequence |
| --- | --- | --- |
| First campfire | 10 wood, starter trees give 3 each. Four tree completions and roughly 20 seconds of starter chopping before travel and deposit. | Fast proof of progress once the target and stockpile are found. |
| Campfire, first hut, Urga | 10 + 25 + 50 = 85 wood. At base yield, 29 trees and roughly 145 seconds of chopping. | Early repeat already dominates actual route time. |
| Level 5 Woodcutting | 137 XP threshold. At 10 XP per starter tree, 14 completions. | Hold-to-gather becomes a qualitative improvement before most building goals. |
| First pickaxe and stone | 200 stored wood for the first pickaxe. If funded entirely by starter trees, 67 completions and about 335 seconds of chopping. Iron gate is pickaxe 11. | Active wood is a major dependency for early mining. Frontier supply and upgraded tools alter the actual time. |
| First Hall | Live construction cost 250 wood + 100 stone. The older objective helper says 100 wood + 50 stone. Trace player-facing copies before release. | A stale narrative amount can undermine planning even when purchase prices are consistent within the construction UI. |
| Skill curve | `round(10,000,000 × ((level−1)/98)^3.5)`. Level 30 140,962 XP, 75 3,741,276, 99 10,000,000. Level 75 to 99 alone is 6,258,724 XP. | Most progression lies beyond the initial unlock rate. |
| Combat from tier-3 defeats | v0.14 documented high-rank example gives 570 Combat XP per kill. A fixed 570 XP pace from 75 to 99 would require about 10,981 defeats before other bonuses. | Use this as a throughput probe, not an expected playtime. More profitable routes can dominate. |
| Staff economy | Base outputs 30 wood, 20 stone, 10 iron, 25 food per assigned worker per hourly tick. One food upkeep per numeric worker, with Urga prerequisite, subject to facility/capacity and bonuses. | One staffed farm can support up to 25 total workers in the recurring food model before other food sinks. Initial hiring and infrastructure still require Gruk’s work. |
| Paid orders | Stewardship examples cost 5 wood + 8 food for 120 base XP, 20 + 26 for 2,000 at rank 30, and 55 + 70 for 13,200 at rank 75. Batch size scales both. | Batch XP is a resource conversion. Supply rate, not click cadence, determines sustainable XP. |
| Rare finds | A 1.5% eligible independent roll averages roughly 67 actions. A 0.4% roll averages 250. Several findings depend on a particular fish or repeatable boss. | Track time to an eligible roll and unlucky-tail duration before putting any such find on the critical path. |

**Economic risks and controls.** Riverhaven quotes cap trades by funds, stock and ownership, and write the transaction atomically. New mastery receipts and specialist recipes have repeat and failed-save guards. No deterministic infinite resource loop was demonstrated in this audit. The 25-food worker versus one-food upkeep model can lead to surplus after staffing, and repeat work orders may dominate craft proficiency when late supplies are sufficient. Those are balance hypotheses until measured with real routes. The existence of older display item IDs, repeated art and high-cost upgrades does not establish obsolescence by itself. An item-source graph, vendor round-trip checks and a route-based resource ledger are still needed.

**Storage and departure.** Construction draws from stock, personal tools and components use multiple namespaces, farming uses timestamp-based cultivation, and the worker clock accrues capped simulation delta. The worker system contains no explicit offline catch-up calculation in the inspected path. Closing the page and returning is therefore a different economic proposition for crops and staff. Measure restore behavior before proposing any offline production change.

[Economy](../../src/orcvillage/systems/Economy.ts) · [Actual Hall costs](../../src/orcvillage/systems/Story.ts) · [Mastery handoff with representative rates](../../src/orcvillage/MASTERS-OF-THE-TRIBE.md) · [Merchant transactions](../../src/orcvillage/systems/Riverhaven.ts)

## 8. Living village

**What the settlement already communicates.** A ruined village becomes a camp, then a settlement with residential and production districts, interiors, workstations and physical gates. The established fixture showed a staffed farm beside its crop prop and a separate well. Great Hall and smithy interiors support different work. Named frontier survivors and Urga have specific identity in dialogue. The building footprint, gate and staff tests are stronger evidence than artwork names alone. [Established village capture](audit-screenshots/shot-audit-established-village.png) · [Village geometry tests](../../test/orc-village-geometry.test.cjs)

**Why it still feels like a set of workplaces.** `VillageLife.refresh` creates at most one actor per active built workplace. It selects the first matching recruited sprite when available, otherwise uses a tinted Gruk fallback. Its approximately 23-unit lateral tween switches short walk/work poses near the station. It lacks a resident's home coordinate, occupancy, task queue, path to work and time-of-day shift. Night smoke, firelight and forge particles affect scenery. Worker activity uses the same local loop.

**Staffing and identity.** The population formula counts Gruk, Urga and the four stored worker counters. Named-recruit rarity can affect production separately. The town cannot answer which named person filled each paid slot or why their shift failed. The hosted work-order prototype is connected to real economics. A verified v0.14 provision order changed stock from 5,000 to 4,995 wood, 1,200 to 1,192 food and Stewardship XP from 0 to 120 through the actual menu. The settlement displayed no corresponding person performing that action.

**Defenses and responsibilities.** Housing and production infrastructure increase capacity, and gates affect traversal. Recurring cost is primarily the shared food deduction. The design gap is a resident-specific decision that affects today’s shortfall or tomorrow’s work, with understandable causes and recovery. Combat-based threats are a later dependency on this foundation.

[Village simulation](../../src/orcvillage/assets/VillageLife.ts) · [Staff and housing](../../src/orcvillage/systems/Story.ts) · [Work-order resolver](../../src/orcvillage/systems/TribeMastery.ts)

## 9. Art, animation and audio

| Area | Observed or traced | Diagnosis |
| --- | --- | --- |
| Gruk, gathering, combat | Fresh wood strikes, impact and payout, and seeded Wolf combat ran in Chrome. Foreground depth, weapon pose and both health bars were visible. | Existing motion is readable. The spacing/camera at extreme aspect ratios and transitions between tool families merit video capture before new artwork. |
| Enemies | Controller tests cover sustained movement, reversal hysteresis, wind-up ownership, hit pulse, death and sprite origins. Browser exercises Wolf, Guardian, Goblin/legacy paths and Rabbit King. | Art coverage varies by creature. The v0.14 ground anchors/state improve asset usage. A shared tint/sheet fallback is an art coverage issue. A sliding sprite on a sufficiently authored sheet calls for pose or speed/anchor inspection. |
| Village and scale | Farm facade/prop and the well communicate different roles. The well’s simple vector shapes and the worker fallback are visibly less detailed than the authored farm and creatures. | Placeholder building detail, weak resident silhouette variety and incomplete state art are separate from pixel filtering. Existing paths, gates and room layouts work independently of those gaps. |
| Field readability | Strong regional color/landmark identity in Briarwood and Copper Creek. A wolf telegraph in the combat screenshot remained visible through the deliberately dimmed fixed HUD. | On dense scenery, pickups and contextual markers compete for attention. A screenshot does not establish frame timing or all gait quality. |
| Ambience, footsteps, combat and score | The Chrome runner verified score transitions, contact audio, cliff/bridge travel, waterfall one-voice loop/pan/fade, absence of the previous whine, and mobile AAC fallback. | Sound source lifecycle is verified for those examples. This was instrumented WebAudio observation, without a physical-device listening or mix-quality evaluation. |
| Day/night and village activity | Runtime has regional tracks, day/night beds, campfire synthesis and conditional forge-room audio. | The short list of workplace audio layers does not model each job’s audible workday. Validate falloff/deduplication and off-screen activity limits before adding layers. |

Specific art classifications for future work include adding missing per-profession work art and richer well states, recording which enemies lack directional/state frames, checking existing anchors against slopes and bridges, and checking which visual issues arise from camera zoom or collision geometry. This audit created only game screenshots. [Wolf and telegraph](audit-screenshots/shot-audit-v014-wolf.png) · [Village art manifest](VILLAGE-ART-MANIFEST.md) · [Creature art production](CREATURE-ART-PRODUCTION.md)

## 10. Mobile and desktop QA

Chrome headless CDP viewport emulation used a real local production build and isolated, disposable browser contexts. Dimensions are CSS viewport pixels with DPR 1 in the supplemental matrix. The full integration runner additionally exercises mobile standalone simulation and high-DPR touch configuration. Reported sizes below describe the fresh layout when a control was visible. The floating joystick bounding box exists even when its dormant art is not shown.

| Viewport | Result | Key observations |
| --- | --- | --- |
| 390×844 | Pass | Canvas filled 390×844. Fresh action 64×64, joystick 96×96 and bottom navigation 44px high. Post-chest touch Bag opened the Gruk interface. Joystick left edge moved from about 14px to 280px when selecting left hand. [Phone capture](audit-screenshots/shot-audit-mobile-390x844.png) |
| 844×390 | Pass | Canvas filled 844×390. Action 64×64 and navigation 44px high. Full suite exercised landscape touch combat, resize and resume. |
| 768×1024 | Pass for geometry | Canvas filled 768×1024. Action 88×88, joystick 120×120. Tablet portrait used emulated touch and profile switching. |
| 1024×768 | Pass | Canvas filled 1024×768. Action 80×80, joystick 112×112. Post-chest touch Bag opened. Joystick left edge moved from about 108px to 804px when handedness changed. [Tablet capture](audit-screenshots/shot-audit-mobile-1024x768.png) |
| 1366×768 | Pass | Desktop auto, full-size canvas, no touch controls, responsive desktop dock. Fresh movement/reload and advanced Wolf combat captured. [Fresh village](audit-screenshots/shot-audit-new-village-1366x768.png) |
| 1920×1080 | Pass | Desktop auto, dock fitted, Skills and Work Orders opened. [Skills capture](audit-screenshots/shot-audit-skills-1920x1080.png) |

The full runner exercised inventory/equipment and sorting, menus and focus hand-off, custom keys, touch dodge, safe-area emulation, both orientations and reload. The supplemental contexts ended with no uncaught runtime exceptions. The scene has an initial blank render during asset startup if captured before the HUD is ready. The first quick fixture advanced on canvas creation alone and attempted a click before the scene started. The retry waited for the actual dock and player meters and then passed. The first fresh-phone Bag click also failed because the test selected a hidden pre-chest button. The post-chest retries passed. Neither failed attempt demonstrates a persistent black-screen initialization bug.

A single 60-frame headless requestAnimationFrame sample was **41.16 fps** at 1920×1080 after closing Skills, with software-rendered Chromium and multiple audit contexts. Browser console diagnostics cover uncaught exceptions in the scripted flows. A comparable baseline, broader warning and long-task capture, device memory and physical touch precision remain open.

## 11. Architecture, stability and security

| Area | Current design | Bottleneck or verification need |
| --- | --- | --- |
| Runtime and responsibilities | Phaser 3.90 and Vite 5, strict TypeScript check scoped to Blackroot. Phaser scene, entities, UI and system functions are distinct files. | `MainScene.ts` is 1,893 lines with very dense lines. It owns input, context dispatch, combat, effects, menus, movement updates, persistence, scene lifecycle, quests, village and rewards. Changes cross paths even when the new mechanic is local. |
| Game state and persisted rules | Local v2 save using `orc-village-v1`, v1 reader, village geometry migration, optional validated progression branches, bulk transaction support. | Domain fields, live Phaser entities and UI-derived state meet in the scene. Some legacy paths mutate live state before saving, while newer claims stage a snapshot. Failure and reload need common integration cases. Numeric counters are not a residency ledger. |
| Data/content maintenance | Typed skills, gear, frontier, fish, food, quests and dialogue. Content resolver tests already reuse ordinary acquisition logic. | Availability crosses multiple namespaces and separate lists. Source-only validation can pass while a scene action remains unclickable or route-gated. Add a traceable provenance graph and source/scene cross-check for new item IDs. |
| NPC, animation and pathfinding | Enemy navigation and pose controllers are reusable units with tests and explicit actor footprints. Village scenery owns local tweens. | A resident should use paths appropriate to village obstruction and doors, with bounded planning and a saved stable identity. Ground enemy navigation is evidence for reuse of ideas, not an existing resident AI. |
| Timers, listeners and memory | Visibility/listener cleanup is present in several subsystems, and creature/scenery objects have explicit cleanup paths. Crop, visitor, production and audio clocks have different semantics. | Long map cycling and resizing should record active tweens/timers, WebAudio sources, scene restart cleanup, heap and frame stalls. The audit did not prove a leak. Some repeated region effects warrant lifecycle instrumentation. |
| Assets and rendering | Packed/supplemental sprites, procedural/environment effects, WebAudio and CSS overlays. v0.14 production Blackroot JS **2,165.85 kB minified / 582.35 kB gzip**. | Large component preloads and a silent pre-HUD wait can hurt slower devices. Inspect waterfall/source retry costs and benchmark mobile before deferring groups needed on first transition. |
| Errors and regression | Save errors are handled in higher-risk newer paths. 44 executable Node suites and one broad browser runner validate much of the current game. No in-tree GitHub Actions configuration or Blackroot lint task was found. | Browser suite concentrates cross-system scenarios in one script and a timed failure can hide later coverage. Smoke artifacts should be split by critical flow and run on a production-like preview. |
| Security and cross-game dependency | Current trust boundary is origin-local saves and Vite-served assets. `npm audit --omit=dev --json` found zero registry advisories for installed production dependencies. The full registry audit reported one moderate and two high advisories in development tooling. | Keep development preview local and evaluate dev-tool upgrades in their own test lane. Local players can edit their storage, so claims about economy integrity apply to legitimate gameplay. A future shared service must validate its own events. Shared monorepo build does not imply a shared gameplay runtime here. |

Pure systems already cover survival, recipe/skill validation, navigation, combat resolution and narrative transactions. The next update can build on them by extracting the resident assignment and production ledger, action outcome records and a consistent transactional write boundary. Use legacy saves and live scene tests as the contract.

## 12. Previous backlog reconciliation

| Backlog item | Disposition | Evidence |
| --- | --- | --- |
| Twelve skills including Foraging and Stewardship | Completed on v0.14 | Both are live skill keys with activity hooks; public build is pre-v0.14. |
| Meaningful milestones and mastery rewards | Completed in implementation, pacing follow-up | 120 slots, 36 challenge claims and linked specialist routes. High-rank outcome variety is still an experience question. |
| Living NPCs, jobs, route AI and schedules | Partial | Representative work actors and fixed roles exist. Resident travel and routines are missing. |
| Resident-dependent assignments | Partial | Hiring, capacity, production sites and named bonuses are connected. Individual assignment across job changes remains missing. |
| Distinct building artwork | Partial | Major village structures and interiors differentiated. Simple well and repeated/fallback work art remain. |
| Expanded enemy variety | Completed in roster, partial in behavior variety | Canonical roster and bosses exist. Shared basic profiles and fallback art remain. |
| Grounded movement and gait | Partial | v0.14 controller and terrain solver are connected, with automated controller coverage. Long and all-direction visual review is outstanding. |
| Combat and footsteps | Completed for tested hooks | Runtime clips observed in browser scenarios. Production scope depends on the action and browser unlock state. |
| Positional environmental audio | Completed for implemented emitters | Waterfall radius, panning, voice lifecycle and ambience are exercised. Scope is the authored emitters. |
| Growing village soundscape | Partial | Regional beds, hearth and forge. No rich resident/workplace mix. |
| Goblin reputation to village attacks | Missing | Camp and relic exist, and individual NPC relationships exist. No connected faction escalation. |
| Resident equipment, upkeep and morale | Partial | Numeric upkeep and scout/occupational flavor inherited. Individual inventory and morale decisions missing. |
| Active gameplay with limited automation | Partial | Implemented rate model. Net food/work-order throughput and repeatable opportunity cost need measurement. |
| Rare discoveries and secrets | Completed in several registries, partial overall | Frontier and v0.14 finds are active. Some Deep Ironwood dynamic designs still outstanding. |
| Long-term gear and mastery | Completed in content paths on v0.14, partial as a sustained loop | Multiple drop, crafting and claim paths exist. High-rank activity diversity and endgame goals are thin. |

Historical v0.8.9 mobile recommendations and the ten-skill list are superseded as descriptions of the current branch. Use the modern production and v0.14 comparisons in this report. [Historical roadmap](ROADMAP.md) · [Prior stabilization backlog](LIVING-WORLD-STABILIZATION.md)

## 13. Idle Realms Narrative Engine readiness

The v0.14 branch has its own condition/gate evaluation, stable dialogue and discovery IDs, deterministic quest events, transactional rewards and “emit after confirmation” boundaries. `NarrativeEvents.ts` and `NarrativeTransaction.ts` are most valuable for reuse as patterns. `Dialogue.ts`, `SideQuests.ts` and Chronicle records are materially connected to Blackroot gameplay and saves.

The distinct IRNE branch already exists at `1bc78b6`. Its Blackroot `systems/narration.js` adapter maps **14 source groups** covering gathering professions, combat, cooking, crafting, construction, skill progression, village milestones, discovery and recruitment into shared outcomes. Repeated high-frequency sources are batched. The adapter includes region and metadata with Gruk as a narrator. These are real sibling-branch changes. v0.14 still has Blackroot-native event names including `skill-level`, `milestone.<discovery-id>`, `milestone.skill-crafted` and `milestone.skill-cooked`.

**Readiness is moderate.** A future integration should publish confirmed outcomes only, with stable action/event and entity IDs, region, source/tool, quantity/tier, objective/receipt relevance and event timing. Useful boundaries are completed harvest or landed catch, resolved kill, successful craft/cook/build/assign, transaction commit and rare claim. UI selection, failed inputs and preview calculations are poor achievement emitters.

Protect exactly-once rewards, player save compatibility, language/content namespaces, batching/throttling semantics and fixture compatibility. Both branches touch `MainScene.ts`, making duplicate announcements or progress credits plausible if integration is done mechanically. Keep dialogue branch logic, quest authority, materials, timing, NPC characterizations, regional maps, and the save schema Blackroot-owned. The shared layer can consume outcomes for narrative selection and formatting without owning the underlying state.

[Blackroot events](../../src/orcvillage/systems/NarrativeEvents.ts) · [Sibling branch adapter](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1bc78b6/src/orcvillage/systems/narration.js)

## 14. Verification record

Node **24.22.1**, npm **11.19.1**, Windows PowerShell and existing dependencies. Browser checks used local Vite preview. These PowerShell invocations show the actual test execution, condensed to remove output formatting.

~~~powershell
$tests = Get-ChildItem test/orc-*.test.cjs
$failed = @()
foreach ($test in $tests) {
  node $test.FullName
  if ($LASTEXITCODE) { $failed += $test.Name }
}
if ($failed.Count) { exit 1 }

npm run typecheck:orc
npm run build
node -e "const load=require('./test/load-orc-typescript.cjs'); const id=require.resolve('./test/load-orc-typescript.cjs'); const layout=load('src/orcvillage/ui/ResponsiveLayout.ts'); require.cache[id].exports=layout; process.argv[2]=id; require('./test/orc-responsive.cjs')"

npm run preview -- --host 127.0.0.1 --port 4396 --strictPort
# Separate PowerShell session with headless Chrome CDP at port 9262
$env:BLACKROOT_CHROME = 'http://127.0.0.1:9262'
$env:BLACKROOT_URL = 'http://127.0.0.1:4396/orcvillage.html'
node test/orc-desktop.browser.mjs

npm audit --omit=dev --json
npm audit --include=dev --json
~~~

| Check | Result | Scope and notes |
| --- | --- | --- |
| Blackroot Node scripts | **44 passed, 0 failed** | Includes the four creature-pose and 12 mastery subtests within their files. Aggregate assertions cannot be compared directly with the historical 58. |
| TypeScript | **Passed** | `tsc -p tsconfig.orcvillage.json`. |
| Production build | **Passed** | Vite 5.4.21, 274 modules transformed. Warnings for the shared `visiting.js` import pattern and minified chunks over 500 kB. |
| Responsive geometry | **Passed** | 14 dimension cases and a simulated hinge. |
| Existing desktop/mobile integration | **Passed, exit 0** | Completed the full script through nighttime mobile AAC fallback. The historical Great Hall effects timeout did not reproduce in this full audit run. |
| Supplemental fresh-save play | **Passed with corrected route and harness** | First exploration attempt failed to find a tree and selected a hidden, pre-chest Bag button. Corrected route harvested and reloaded, resized at all six requested sizes, observed five elapsed minutes, and found no uncaught exceptions. |
| Supplemental advanced fixture | **Passed after waiting for scene readiness** | Initial attempt ran before the first scene HUD. Retry verified visible established village, one provision order transaction, Bag after chest, mirrored controls and Wolf combat. |
| Dependency advisories | **0 production**, **3 development-tool advisories** | One moderate and two high in full registry scope. Registry advisory results are a point-in-time snapshot. |
| Lint | **Skipped** | No Blackroot lint task/configuration found. |
| Physical-device and long play | **Unrun** | No physical device or natural 30-minute, first-hour, full endgame or mastery playthrough. The five-minute horizon includes idle time. |
| Other games and unrelated integration | **Unrun** | Their entries were compiled by the monorepo build. Their gameplay suites are outside this audit. |

Temporary standard-input Node snippets reused the existing Chrome runner’s CDP helpers and the existing TypeScript loader. The browser snippets created fresh or seeded isolated contexts, resized through the requested matrix, captured screenshots, measured simple HUD bounds/RAF, and disposed those contexts without touching the user's saves. The census snippets counted exported IDs/slots and Git-tracked asset extensions. The only retained evidence is this report and its selected screenshots. [First boot intro](audit-screenshots/shot-audit-intro-1366x768.png)

## 15. Quality scorecard

Scores are audit judgments for the v0.14 build. The scale is 0–2 absent/broken, 3–4 prototype, 5–6 functional with substantial gaps, 7–8 well developed, and 9–10 polished release quality. **Overall quality is 6.3/10**, the rounded mean of the 21 experience and engineering categories below. **Release readiness is evaluated separately at 5/10.**

| Area | Score | Evidence, main deficiency and improvement with the most leverage |
| --- | ---: | --- |
| Core gameplay loop | 7 | Harvest → build → recruit is coherent. Connect resident actions and deficits to the same loop so projects continue to change play. |
| Gathering satisfaction | 7 | Five strikes, impact and payout are clear and hold unlock is tangible. Improve mixed routes and decision density between depleted nodes. |
| Combat | 7 | Ranged and melee, starter cadence, telegraphs and portable loadouts tested. Give enemy profiles more differentiated choices. |
| Exploration | 7 | Four named frontier zones plus contracts and secrets reward curiosity. Complete a small number of legacy landmarks with meaningful interactions. |
| Skill progression | 7 | Twelve skills, challenges, familiar thresholds and specialist perks. Track actual acquisition time and add choice at high ranks. |
| Equipment progression | 7 | Weapon families, rarities, slots and many acquisition routes. Show where desired equipment comes from and why it improves a build. |
| Village development | 7 | Clear building/terrain evolution and physical rooms. Make improvements affect a visible production and staffing problem. |
| Resident simulation | 4 | Named recruits and station actors exist, with proxy loops. Give a small set of resident identities a home, assigned route and shift. |
| Economy and balance | 5 | Food upkeep and multiple resource sinks work. Quantify route yield, passive surplus, storage and high-tier work-order strategy. |
| Content variety | 8 | 200 meals, 100 fish, 138 gear and eleven regions offer ample breadth. Connect marginal and uncertain entries to readable source paths. |
| Early-game experience | 6 | First payout can be quick. Improve the blind first-tree and deposit route and expose the next practical lever. |
| Mid-game experience | 7 | Trade, farming, building, quests and regional combat interlock. Make project prerequisites easier to plan across menus. |
| Endgame experience | 4 | Capstones, bosses and collections give destinations. A capstone should enable a decision or challenge with recurring value. |
| Visual presentation | 7 | Strong pixel-art identity, readable frontier and cohesive combat HUD. Bring placeholder village props and legacy landmarks into the same style. |
| Animation | 6 | Stable foreground creature poses and action ownership in the controller. Review gait, per-direction frames and fallback actors in real movement captures. |
| Audio | 7 | Regional mixes, waterfall lifecycle, combat cues and AAC fallback verified. Add carefully scoped work activity and carry out device listening. |
| Mobile usability | 6 | Touch profiles, handedness and portrait/landscape smoke pass. Validate physical ergonomics, startup and dense inventory tasks. |
| Desktop usability | 8 | Centered combat, focus hand-off, configurable binds and usable menus. Reduce repeat labels and improve long catalogue navigation. |
| Technical stability | 6 | 44 suites, strict types, full Chrome integration. Central scene coupling, dependency debt and limited long-session measurements constrain confidence. |
| Replayability | 5 | Build/loadout and collection variation exist. Early sequence and later project decisions converge across runs. |
| Player retention potential | 5 | Existing timers and projects create return targets. Residents and the settlement need changing problems that matter on return. |
| Release readiness | 5 | Build, saves and desktop/mobile emulation are encouraging. v0.14 is unshipped, with physical QA, long progression and player-facing scope confirmation outstanding. |

## 16. Critical defects and debt

| Severity | Finding | Evidence and action |
| --- | --- | --- |
| Release decision | Production and v0.14 are on different lines | Public bundle and Git agree. Treat shipping Masters as a deliberate release task with its own gate. A successful audit branch push does not ship a feature. |
| High priority | Early instructions and authoritative construction price disagree in source | `StorySystem.objective()` returns 100 wood/50 stone while `hallCosts[0]` is 250/100. Confirm every player-facing projection, then derive labels from the purchase data. The supplemental browser path did not observe the stale number in the visible UI. |
| High priority | Player-facing startup and recovery coverage is too narrow for physical mobile confidence | Canvas exists before playable HUD and an early audit click reproduced the transient blank load. Add ready/error measurements on production-like previews and test offline/slow conditions on devices. |
| High priority | Resident identity and numeric staffing can drift | Different lists power population, named bonuses and station art. There is no shared assignment receipt or “why production stopped” ledger. Establish these before expanding workforce content. |
| High priority | Multi-system mutations funnel through the scene | Old and new transaction boundaries coexist. Introduce narrow services around the next changed paths and test failed saves. |
| Medium priority | Long-run resource and skill pacing lacks observed data | The audit found large throughput differences and duplicate namespaces. Measure sensible routes and compare them using the same per-action/per-playtime metrics. |
| Medium priority | Full integration is broad but monolithic | Historically intermittent door playback and timed fixtures warrant isolated tests. This audit’s complete browser run passed. |
| Medium priority | Dev-tool dependency debt and asset warmup | Registry advisories and bundle warning warrant a dedicated maintenance pass. No production registry advisory was reported. |

The audited scenarios produced no reproducible P0 gameplay failure. Release readiness still depends on the outstanding checks.

## 17. Next three major updates

### v0.15 — A Village That Works

**Theme and player outcome.** Living production. Gruk can identify who works each job, see residents travel and work, and understand the choices behind a missed shift. Use existing Wood, Stone, Iron and Food roles and locations. Deliver the change where current village growth is already tangible.

**Objectives and dependencies.** First agree on v0.14’s release candidate and save-compatibility gates. Create stable resident/assignment records mapped from existing anonymous workers, keeping historical population/capacity intact. Pilot a bounded home-to-work shift for two roles such as lumber and farming. Connect two actual job/provision choices to the ledger and show shift state and food shortfall. Tie a Stewardship task to an existing production need. Use existing village roads, door approaches and job assets.

**Complexity and risks.** High. Legacy migration, visual/production identity mismatches, routing through buildings and hourly tick duplication are the main risks. Existing residents remain the source of staffing truth after migration. Use current production baselines for acceptance until rates are measured.

**Acceptance and tests.** Every pilot worker occupies one housing/work allocation and can be traced from assignment to output. Hire, assign, block a route, reassign, and reload with no extra workers or duplicate production. Show one real missed-shift reason and recovery path. Validate deterministic day/night shifts, region exit/re-entry, a large legacy village, mobile frame pacing and actual touch assignment. Require assignment ledger and production replay tests, migration, geometry, and browser workday flow.

**Art/audio.** Reuse available portraits and stations for the pilot. Add only missing directional/work poses discovered during an actor-state audit and two restrained workplace cues if their audio source budgets pass.

### v0.16 — The Roads of Ironwood

**Theme and player outcome.** Give the existing map stronger routes, reduce first-session ambiguity and make exploration rewards lead to practical build choices. Players learn the harvest/deposit/rebuild sequence and later solve regional problems with their tools and village capacity.

**Objectives and dependencies.** Unify cost and unlock text across journal and action menus. Use existing paths and clues to guide first timber, deposit and Urga during the opening. Complete two unfinished Deep Ironwood interactions and one repeatable regional contract loop around gathering/fishing or optional combat. Document tool, fish, creature, discovery and reward reachability and expose sensible provenance in Chronicle. Depend on a stable v0.15 ledger for village orders and on the existing safe travel route tests.

**Complexity and risks.** Medium-high. Path edits could compromise accessibility and saves. More reward IDs dilute finds and make first-session clutter worse. Favor a few connected route changes and preserve region IDs and confirmed receipts.

**Acceptance and tests.** Observe at least three fresh unaided desktop/touch sessions with recorded time to first harvest, deposit and fire. Every new contract can start, reach its target, conclude, and survive reload from each legal gate. No required rare RNG. Verify old route arrivals, blocked water, day/night audio, fisheries, quest transactions, Chronicle/accessibility and 30/60-minute route milestones.

**Art/audio.** Mostly reuse. Targeted landmark/interactable art and cues only where needed to distinguish a new mechanic from scenery.

### v0.17 — Hold the Blackroot

**Theme and player outcome.** Give established settlements meaningful preparation and defensive choices. Reputation, diplomacy and defense should interact with the real residents and supplies a player has developed.

**Objectives and dependencies.** Add one legible faction pressure track around the existing goblin camp, with warning stages, one optional resolution chain and one bounded defense encounter. Give watchtower, barracks and fortress complementary jobs. Create recovery and repeatable late-game choices, and connect selected mastery roles to alternative responses. Depend on v0.15 identity/upkeep, v0.16 travel and quest state, and an explicit policy for defeat/offline consequences.

**Complexity and risks.** High. Scope creep, an unavoidable defeat spiral, duplicate threat outcomes after restart and dependence on rare items would undermine the basic village loop. Start with readable and reversible consequences.

**Acceptance and tests.** A warning identifies what caused pressure and when action is due. Players can use at least two viable paths, one of which is provisioning/diplomacy. Save/reload at every phase conserves resources, villagers and one-time rewards. Threats have bounded losses and a tested recovery path. Record behavior during sleep, tab suspension, reconnect, combat/death and physical mobile use.

**Art/audio.** One warning cue, identifiable guard/adversary poses and defense-state feedback. Reuse existing terrain, factions, buildings and combat assets wherever their states remain readable.

## 18. Ranked backlog

H/M/L denote high, medium and low. Effort is implementation effort, and dependency indicates how much later work depends on the item. Rank separates delivery order from novelty.

| Rank | Class | Priority | Impact | Urgency | Effort | Dependency | Long-term value |
| ---: | --- | --- | :---: | :---: | :---: | :---: | :---: |
| 1 | Critical verification | Decide v0.14 release scope, verify physical devices and legacy saves | H | H | M | H | H |
| 2 | Critical usability | Verify all price/goal text and make first harvest/deposit route legible | H | H | L | M | H |
| 3 | Technical debt | Add resident assignment/source-of-truth ledger and migration replay | H | H | H | H | H |
| 4 | Gameplay | Pilot observable named work shifts and production reasons | H | H | H | H | H |
| 5 | Technical debt | Measure representative active/passive, work-order, food and ore routes | H | H | M | H | H |
| 6 | Technical debt | Split browser smoke by critical flow and log scene readiness, errors and assets | H | M | M | H | H |
| 7 | Technical debt | Apply staged-save semantics to touched new/legacy actions, cover interruption | H | M | M | H | H |
| 8 | Gameplay | Stewardship tasks tied to real village supply choices | H | M | M | H | H |
| 9 | Gameplay | Finish two existing Ironwood interactions and improve reward provenance | H | M | M | M | H |
| 10 | Visual polish | Work poses, sprite anchor/legacy coverage and well state after motion review | M | M | M | M | M |
| 11 | Technical debt | Profile mobile startup, long sessions and development-tool upgrades | H | M | M | M | H |
| 12 | Gameplay | Connected goblin pressure, defense and capstone use | H | M | H | H | H |
| 13 | Visual polish | Region/workplace audio budgets, readability and accessibility review | M | M | M | M | M |
| 14 | Optional | More equipment/fish names, new maps or seasonal layers | L | L | H | L | L |

## 19. Decisions and open questions

1. Should v0.14 ship as a standalone milestone once its release checks close, or stay on the feature branch until a tighter post-mastery loop exists?
2. What should count as an actual resident when converting historic worker counters and named-recruit bonuses? Decide whether anonymous staff acquire stable identities and how existing houses map to them.
3. Which parts of production advance while away, and what is the player's intended split of active versus passive earnings at early and mature stages?
4. Is the current level-99 throughput target desirable for every skill, including those primarily sustained by orders, predictable crops or gated encounters? Measure before changing the curve.
5. Can the first testing cohort identify inventory/chest gating and the difference between carried and stored material without guidance?
6. Which early inputs, asset budget and separate physical device classes define the supported production release floor?
7. What consequence for ignoring faction pressure is acceptable, and which forms of defense are optional? Set this before implementing escalation.
8. Who owns future narrative outcome schema coordination across the existing sibling branch and Blackroot, and what save/reward guarantees must remain engine-independent?

## 20. Verification limits and Git delivery

The audit exercised one development SHA and compared deployed identity by Git path history, the public version API and the live game bundle names. The scoped census distinguishes definitions and verified paths. It does not claim every rare probability, acquisition, animation clip, NPC, narrative branch or accessibility path was observed in play. Rankings and retention judgments are qualitative. No telemetry or player panel was available.

The browser tests used Chromium emulation. Physical iOS/Android/tablets, long frame/memory capture, exhaustive sound listening, full play from fresh save through 30 or 60 minutes, and a complete late-game/mastery route remain unverified. The first five-minute session includes an explicitly idle interval and temporary emulated view changes. There is no playtime estimate presented as a measured player median.

Git delivery was scoped to audit documentation and its screenshot evidence. The delivery commands are listed below. The completed audit commit hash and remote push outcome are reported with the conversation summary.

~~~powershell
git status -sb
git fetch origin --prune
git ls-remote --heads origin
git branch -avv
git log --all --oneline -- src/orcvillage
git diff --exit-code 9fc0d65 origin/main -- src/orcvillage orcvillage.html public/assets/blackroot public/assets/orcvillage
git switch --no-track -c audit/blackroot-current-state origin/feature/blackroot-v014-masters-of-the-tribe
git add -- docs/blackroot/BLACKROOT_CURRENT_STATE_AUDIT.md
git add -f -- docs/blackroot/audit-screenshots
git diff --cached --check
git commit -m "docs(blackroot): audit current game state and prioritize development roadmap"
git push -u origin audit/blackroot-current-state
git ls-remote --heads origin audit/blackroot-current-state
~~~
