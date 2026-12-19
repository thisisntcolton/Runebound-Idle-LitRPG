# Blackroot v0.16 development — War of the Tribes

Objectives 1–2 begin at the [v0.15 living-village checkpoint](VILLAGE-THAT-WORKS.md), `c3e6b61`. Gruk discovers faction sites in the existing world, can offer supplies or trade at friendly sites, and can fight hostile garrisons. Faction reputation changes future encounters. Settlement history controls whether guards and commanders survive a return visit, and whether a cache or trophy can still be claimed.

## Factions

| Faction | Starting score | Banner | Interests and relationships |
| --- | ---: | --- | --- |
| Goblin Tribes | −35 | Olive split fang | Goblin clans exchange salvaged iron. Rival to Ironfang. |
| Human Kingdom | 0 | Blue river pennant | Riverhaven trades timber and provisions. Allied with Ironfang and opposed to Bandit Clans. |
| Bandit Clans | −45 | Rust red knot | Outlaw companies collect tolls and stolen provisions. Opposed to the Human Kingdom. |
| Ironfang Orcs | 0 | Bronze forged tusk | Orc settlements work timber and ore. Allied with the Human Kingdom, and rivals to goblins and ogres. |
| Mountain Ogres | −15 | Violet cairn | Ogre households hold mountain passes and seek food and stone. Rival to Ironfang. |

Scores run from −100 to +100 across Hated, Hostile, Unfriendly, Neutral, Friendly, Honored, Revered, and Allied. The journal lists only known factions, displays the next standing threshold, and shows direct relationships to other known factions. Its settlement pages show the region, difficulty, commander, defenders, encounter state, and documented spoils.

- Scores at or below −40 make even normally peaceful garrisons hostile and close Riverhaven merchants. Sites with territorial garrisons become safe at Friendly (+10) unless recently attacked. Friendly sites open quartermaster trade, and Honored (+40) can unlock a settlement cache. Riverhaven continues to use its normal merchant stock and transaction interface with standing-based quotes. At Honored, Oathwood can recruit Hedra Ironweft into the existing Blackroot roster if there is housing, Urga has returned, and Gruk can pay 25 carried food.
- Confirmed member defeats, commander defeats, assaults and site victories cost 3, 12, 4 and 15 standing respectively. Assault is recorded on a successful hit, with a 12-minute window before another assault can count. Direct allies and rivals see a smaller loss or gain. Effects make one pass through the relationship table. Territorial goblins and bandits in wilderness also respond to standing. The campaign Goblin King keeps his existing aggression and story conditions.
- Each site accepts one permanent resource delivery or tribute for +18 standing. A faction's first qualifying completed trade gives +4. The receipt persists across reload and applies to the faction as a whole. Buying, reselling, reopening a menu, and repeating dialogue cannot loop reputation. Quartermasters sell a finite number of two-unit lots. Riverhaven's normal merchants keep their existing stock rules.
- Hostility pressure has its own 0–100 scale. Assaults, member defeats, commander defeats, and victories add 7, 3, 17, and 22. Four points decay per elapsed hour after the last hostile event. Retaliation becomes eligible at 60 if a commander or settlement has been defeated. The system records totals and recent incidents for future raid work.

## Settlement and commander roster

The guard count excludes the commander. All anchors are on existing maps. The same collision-aware mover, attack resolver, and animation controller handle settlement engagements and ordinary foes.

| Faction | Settlement and region | Type | Tier / guards | Commander and encounter style | Cache record |
| --- | --- | --- | --- | --- | --- |
| Goblin | Goblin King’s Camp · Goblin Territory | Headquarters | 3 / 2 | Goblin King, King of the Clearing · existing campaign encounter and royal blade | Crown Seal |
| Goblin | Thorn Watch · Briarwood Forest | Outpost | 1 / 2 | Skiv, Thorn Watch Captain · shortbow and aimed shot | Thorn Watch Tally |
| Goblin | Scrap Hollow · Forgotten Ruins | Small camp | 1 / 2 | Guard post | Scrapwright Mark |
| Goblin | Reed Fang Camp · Whispering Bog | Hunting camp | 2 / 3 | Nekk, Reed Fang Hunter · paired knives and a fast, narrow attack | Reed Fang Snare |
| Human | Riverhaven · Riverhaven | Headquarters | 1 / 0 | Trade and civilian dialogue | Riverhaven Charter Copy |
| Human | Alder Post · Copper Creek | Outpost | 2 / 2 | Mara Vale, Alder Watch Lieutenant · spear, shield, and slowing bash | Alder Passage Token |
| Human | Glade Patrol · Sun-Dappled Meadows | Hunting camp | 1 / 1 | Patrol and supply stop | Glade Supply Token |
| Bandit | Red Knot Hideout · Bandit Camp | Hideout | 2 / 3 | Vessa Crow, Red Knot Captain · cutlass and quick-cut dueling | Red Knot Ledger |
| Bandit | Cinder Road Toll · Ashen Peaks | Small camp | 1 / 2 | Harl Flint, Toll Master · mace, buckler, and slowing bash | False Toll Stamp |
| Bandit | Pinehide Cache · Deep Ironwood | Hideout | 2 / 2 | Lookouts guarding route maps | Pinehide Route Map |
| Ironfang | Slag Hall · Forgotten Ruins | Stronghold | 3 / 3 | Drog Emberhand, Forge Marshal · pavise, hammer, and guard | Slag Hall Maker’s Mark |
| Ironfang | Oathwood Village · Briarwood Forest | Village | 2 / 2 | Korga Flintroot, Oathwood Warden · axe and quick cuts | Oathwood Kin Token |
| Ironfang | Iron Trail Station · Deep Ironwood | Outpost | 1 / 2 | Supply and ore outpost | Iron Trail Waymark |
| Ogre | High Cairn Hold · Ashen Peaks | Stronghold | 3 / 3 | Mog Boulderback, Keeper of the High Cairn · stone maul and area slam | High Cairn Carving |
| Ogre | Mud Cairn Hunting Ground · Whispering Bog | Hunting camp | 2 / 2 | Ulda Longstep, Keeper of the Hunt · heavy club and area slam | Mud Cairn Bone Tally |

Each armed site has visible lookouts and one active encounter at a time. Defeating one inhabitant opens another encounter. Defeating a commander alone leaves any surviving guards in place. An entire defeated roster sets the site's victory and recovery clocks. Guard availability returns in staggered windows of about 14–22 minutes, with most commanders returning in 47–51 minutes. The legacy Goblin King remains a one-time encounter. Partially depleted garrisons, alerts, defeat and recovery appear in the journal. A date-based recovery is evaluated when Gruk returns to the site. Reaching a recovery deadline produces survivors, never player loot or reputation.

## Rewards and saves

This batch adds 30 reward entries. The baseline had zero entries in the new faction registry, with ordinary loot and the original Goblin King Trophy already present. The additions are the 15 cache records above, ten commander trophies, and five pieces of equipment. Nine new named commanders join the existing Goblin King. There are 31 regular garrison slots in the authored roster in addition to the ten commander slots.

- **Commander trophies** — Clearing Crown Clasp, Notched Thorn Quiver, Reed Fang Knife Ring, Alder Watch Brooch, Red Knot Signet, Flint Buckler Boss, Emberhand Forge Stamp, Flintroot Oath Band, Boulderback Maul Ring, and Longstep Hunt Knot.
- **Equipment** — Clearing Ward, River Watch Ring, Red Knot Charm, Ironfang Pavise, and High Cairn Pendant. These reuse the existing combat stat, equipment, save, and artwork lookup systems. They are side grades in their slots.
- **Supplies** — caches include basic resources and gold scaled to site tier. Selected larger caches also include existing tin ore, resin, coal, or fiber for crafting. Cache records and their lore go into the existing loot collection and the faction journal. Returning garrisons cannot refill a claimed cache or reissue a trophy.

The save key remains `orc-village-v1` and the outer save format remains version 2. `wild.factions.version` is 1. It holds individual faction records, the last 40 incidents, transaction receipts, and known settlement records. Each inhabitant uses a stable slot under its settlement ID. Each site tracks health changes, defeat counts, recovery time, last assault, victory count, restorations, cache claims, and quartermaster units sold. Version migration initializes new standings without attributing past hostilities. A confirmed Goblin King defeat or relic marks the existing commander absent while preserving original rewards and history. Other progress, settlement workers, and resources remain in their existing save paths.

The in-game faction journal opens via Story or the desktop Quest journal. A banner in the world offers a local interaction when Gruk is close. Seven faction event families register in the local narrative queue. The separate Idle Realms Narrative Engine branch was inspected for compatibility. Blackroot uses its existing local event and journal infrastructure for this batch.

## Scope and remaining work

Settlement inhabitants use existing sprite sets and faction-colored banners. Ogres use scaled proxy art. Terrain remains from the existing regions. Local structures and props mark camps, and site access is enforced through territorial aggression and denied services. Encounter progression runs through the existing one-primary-target combat flow. Additional patrol movement, simultaneous garrison combat, and bespoke buildings and creature sheets are future content work. The settlement journal supplies region directions and known-site details through the existing navigation UI. A separate world map, village raids, conquest, and treaties remain outside this batch.

## Verification

- All 48 Blackroot Node suites passed, including direct path checks from a regional entrance to all 15 site anchors, score thresholds, direct relationship effects, save restoration, garrison state and recovery, and one-time reward receipts. The 14 responsive layouts and simulated hinge passed. TypeScript and the Vite production build passed with the existing chunk size and mixed-import warnings.
- The existing Chrome integration suite passed after the Riverhaven marker was moved away from the Bakery entrance. The final build additionally passed the dedicated faction playthrough in 25.8 seconds and the v0.15 village playthrough in 43.7 seconds. The faction browser fixture stages equipment, village progress, and the legacy King at one remaining HP. The interactions, combat, transactions and save/reload run through the normal game. A test fixture advances a reinforcement deadline to exercise the recovery path. The v0.15 run verifies real assignment and food upkeep alongside the new faction save field.
- Browser coverage includes faction discovery, effects of trade and delivery, live garrison and commander combat, preservation of an existing wilderness variant, paid cache and trophy receipts, reinforcements, the original Goblin King, Ironfang recruitment, and opening the journal with touch before rotating the viewport. The focused run uses Chromium mobile emulation.

| In-game capture | Evidence |
| --- | --- |
| [Human standing](v016-faction-screenshots/shot-01-human-standing.png) | Riverhaven discovered and Friendly standing earned through supplies |
| [Red Knot garrison](v016-faction-screenshots/shot-02-red-knot-garrison.png) | Bandit Camp terrain, banner, and contextual combat |
| [Vessa Crow](v016-faction-screenshots/shot-03-commander.png) | Commander identity and quick-cut telegraph |
| [Claimed cache](v016-faction-screenshots/shot-04-recovered-cache.png) | One-time rewards and confirmed settlement defeat |
| [Mobile faction journal](v016-faction-screenshots/shot-05-mobile-factions.png) | Known factions and their standings before rotation |
| [Oathwood quartermaster](v016-faction-screenshots/shot-06-ironfang-quartermaster.png) | Limited lots, faction perk eligibility, and confirmed recruit |

Run the faction browser fixture with `BLACKROOT_FACTIONS_ONLY=1 node test/orc-desktop.browser.mjs`, using the existing `BLACKROOT_CHROME`, `BLACKROOT_URL`, and optional `BLACKROOT_SCREENSHOTS` environment settings. Use `node test/orc-faction-world.test.cjs` for the focused rules suite.
