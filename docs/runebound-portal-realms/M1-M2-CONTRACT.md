# Contract for Milestones 1 and 2

**Status:** M1 is live. M2 and M3 are built and waiting for review; see [M3-REPORT.md](M3-REPORT.md). Where this page and the code differ, the code is right. Decisions A and B are still open.

M1 is districts, Town Hall and Warehouse. M2 is portals, one shipment route and the scheduler.

## Decisions needed from the owner

| | Question | Recommendation | Why |
|---|---|---|---|
| **A** | Shard curve and duplicate buildings | Curve **D**, in Era II only; every shard and perk kept. In Era II, the strongest building of each bonus type counts in full and copies add a small capped amount. Existing towns see a preview first. | D ends the runaway but still rewards saving to about 5×. It is a real cut for hoarders: at 1,000 shards, 21× becomes 5×. |
| **B** | Ascension in Era II | Keep it optional. Make non-destructive Legacy Expeditions the main long-term path, in M8. No change before then. | Repeating Ascension is currently the best play and erases what portals would build |
| **C** | What Ascension does to the new town | Keep district land, civic projects, discoveries and first clears. Strain staff, stock and building levels as today. Settle or refund each shipment once. | Land bought with materials should not be bought twice |
| **D** | City size and new skill cap | 9 → 12 → 15 → 18. New skills stop at 99. | Content beyond 99 is already thin |
| **E** | First world | Emberforge, then Verdantia, opened by a quest plus one relevant skill | Its art is ready and it feeds existing smithing |
| **F** | Offline combat, paid advantages, real-money trading | None | Matches today's rules |
| **G** | Art | Approve RB-ART-002's three enemies and two arenas now. Hold its hero for an appearance review. | The enemies passed in the real stage; the hero ignores the player's chosen look |
| **H** | Release order | Server first, game second, features switched on last. Create a staging database before M1 ships. | An older server silently deletes skills it does not know |

A is the only one that blocks M1 balance. M1's save work can start without it.

**Starting price for the first district, to be simulated before use:** about 2 million gold plus Era II timber, stone and bars. That is roughly an hour of a varied nine-plot town at 60 shards, against 1.28 billion on today's formula.

## M1: save rules

**Plots**
- Plots 0–8 keep their index, position and contents forever. Districts append 9–11, then 12–14, then 15–17.
- `initTown` must add missing plots and never rebuild the list. Extra or unknown plots are kept untouched, even when the feature is off.
- District ownership is stored by ID (`merchant_quarter`, `craftsmens_ward`, `arcane_district`), not inferred from list length.
- The public snapshot limit rises from 12 to 18 on the server **before** any client can send more. It continues to show only building and level, never stock, wages or staff.
- Rolling back to a nine-plot client would erase the town, because today's `initTown` rebuilds a list of the wrong length. The append-only fix must therefore be live, on its own, before the first tenth plot exists.

**Server and version**
- The server rebuilds `skills` from the IDs it knows. A new skill sent to an older server is lost, so the registry ships to the server first.
- Add a `schema` number to saves. The server refuses a lower number than it holds, using the same refusal path as the reset, and asks the player to refresh.
- Limits enforced by the server: 18 plots, 16 projects, 8 outposts, 24 active shipments, 200 remembered rewards. The whole save stays under the existing 512 KB.

**New skills must not feed old formulas**
- `totalSkillLevel()` drives the Ascension requirement and shard payout. Pin it to the original thirteen skills in a named list.
- The same list drives stat points and the existing leaderboard total. New skills get their own Era II total.
- The leaderboard caps levels at 99 for Era I saves.

**Town Hall and Warehouse**
- One of each. The Town Hall runs projects and grants no XP. The Warehouse routes stock and creates none.
- Every transfer is checked in full, then applied in full or not at all, as shifts now are.
- Per-item minimum reserves; equipped, quest and protected items never move.

**Done when:** an old nine-plot save round-trips with no field changed; twelve plots work at 320 px; stock is conserved over a seeded thousand-transfer test; ascending, resetting, importing and visiting all work with twelve plots.

## M2: portals and shipments

- **One hero, one activity.** `activeRealmId` says where the hero is. Travelling uses the existing stop-activity path. Workers may run in parallel; the hero may not.
- **Safe return.** Going home is always free and possible. An unknown or disabled realm loads as Hearthwick, with its data kept.
- **Shipments** move draft → reserved → in transit → delivered. Goods and fee leave together at reservation; delivery applies once, by shipment ID. Cancelling before departure refunds everything. Shipments never create XP or gold.
- **One clock.** A single `lastSettledAt` covers town, outposts and shipments. Time away is settled once, within the existing offline cap, wages before output. Travelling, reloading or opening tabs never adds time.
- **Outposts** have one to three workers and bounded storage, pause when anything runs short, and take their income bonus from one local channel, not the hero's gold bonus.
- **Rollback.** Turning a feature off hides it and stops its clock. Its data stays in the save.

**Done when:** a thousand random travel, reload, two-tab and offline sequences neither duplicate nor lose an item.

## What to add for depth

Ranked by how much each ties existing systems together, against the load on a new player. All belong in Era II, so the first hours stay as they are.

1. **Regional production chains.** The only idea that connects gathering, town, crafting and combat at once. Start with one: Emberforge ore → smithy part → district project.
2. **Cross-realm civic projects.** Visible, finite goals for the 12–17 hour gaps, and a sink that is not just gold.
3. **Expedition preparation.** Food, tools and gear choices give crafted goods a purpose in combat.
4. **Town specialisation.** The right answer to nine identical buildings, once decision A is made.
5. **Contracts.** Two or three rotating orders with no expiry penalty.
6. **Equipment crafting with components**, and **collections**, as each world arrives.

Later or lighter: outposts begin with one worker job; caravans are the shipment system under another name; employees need no new system beyond training. **Avoid shortages** that punish absence. Let prices rise for wanted goods, and never let them fall for missing a day.

## Readiness

- **Classes:** new classes wait for PR-ART-007 and the class simulation. Nothing in a world may require a particular class.
- **Skills:** Hunting and Leatherworking arrive with Verdantia, Artificing with Astralis, each after its server registry entry.
- **Animation:** the stage already accepts RB-ART-002's enemies and arenas with no code change. Drawn hero layers, held weapons and effect strips need new drawing code.

## Artwork

**Ready, waiting for import approval:** Hearthwick districts and portals (PR-ART-001), Emberforge (002), Verdantia (003), slime, boar, wolf, meadow and forest (RB-ART-002). Copy only runtime files, and only for the milestone that uses them.

**Missing for the current game (RB-ART-003).** Match the live icon for each identity.

| Enemy IDs | Zone |
|---|---|
| `rat` Whisker Bandit | Meadow |
| `goblin` Goblin Skirmisher, `ent` Rotbark Ent | Forest |
| `bat` Shriekwing, `skeleton` Restless Skeleton, `spider` Broodmother | Caves |
| `orc` Cinder Orc, `golem` Basalt Golem, `wyvern` Storm Wyvern | Peaks |
| `drake` Spire Drake, `knight` Fallen Dragonknight, `aurelion` Aurelion | Dragonspire |
| `repo_clerk`, `repo_bailiff`, `repo_auditor` | Syndicate camp |

Enemy sheet: 1024×512 transparent PNG, 128×128 cells, 8 columns, feet at (64, 116), facing **left**, nothing touching a cell edge.

| Row | Clip | Frames | Milliseconds |
|---|---|---:|---|
| 0 | idle, loops | 6 | 120 each |
| 1 | attack | 8 | 90, 100, 110, **70 (blow lands)**, 80, 90, 100, 110 |
| 2 | hurt | 4 | 60, 80, 90, 100 |
| 3 | defeat, holds last | 7 | 80, 90, 100, 120, 140, 160, 400 |

Aurelion and other very large enemies may use 256×256 cells: a 2048×1024 sheet with feet at (128, 232).

Arenas: `caves`, `peaks`, `dragonspire`, `repo_camp`. 1536×512 opaque PNG, clear floor across the lower third, no characters, text or interface.

**Missing for later milestones**

| Ticket | Needed for | Contents |
|---|---|---|
| RB-ART-004 | after the hero pilot is approved | Hero looks matching the avatar editor, class outfits, weapon families; rows as RB-ART-002's hero, facing right |
| PR-ART-004 | M5 | Mirrorfen world, caravans, trade buildings |
| PR-ART-005 | M6 | Frostward world, expedition workshop |
| PR-ART-006 | M7 | Astralis world, Artificing, Observatory |
| PR-ART-007 | M4, M6, M7 | Paladin, Necromancer, Shaman, Druid, Artificer |
| PR-ART-008 | M1–M8 | Remaining bridge icons, building upgrades |
| PR-ART-009 | M8 | Unwritten Crown finale, Hall of Legends |

M1, M2 and M3 are not blocked by missing art.
