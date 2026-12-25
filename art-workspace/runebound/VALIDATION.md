# Draft catalog validation and rollout gate

Static registry review and design validation, December 24 2026. Existing baseline items/quests/achievements were imported as declarative JS modules from verified main `758721c1ef4dfd756c65817fe58a41a8139e2e98` for exact IDs/counts. No browser gameplay test or live player save was used.

| Checked draft | Count | Result |
|---|---:|---|
| New quest rows, unique proposed IDs and names | 50 | Pass; 10 bridge side quests, 5 regions × (3 main + 5 side), 35 side and 15 main |
| New achievement rows, unique IDs and names | 30 | Pass; 10 combat, 5 class, 5 skill, 5 journal, 5 collection |
| New item rows, unique IDs and names | 200 | Pass; 50 bridge, 5 regions × 30; 75 equipment, 60 resource, 20 tome, 20 valuable, 13 potion, 12 food |
| No ID/name collision with current items, quests, achievements | 280 | Pass for each current registry |
| Zone / enemy IDs | 5 / 25 | Pass; unique and no collisions with current zone and region monster IDs |
| New quest numeric prerequisites | 50 rows | Pass; every explicit new quest ID exists and points backward (no numeric cycles). Narrative predicates still require an implementation contract. |
| Equipment slot values | 75 | Pass; existing 7-slot vocabulary; no item uses a proposed new slot |
| Explicit proposed zone/enemy references in quest, achievement, item acquisition prose | 30 / 5 / 25 distinct references | Pass; all match roster. Plain text item names/recipes are proposals; validate exact code references as part of implementation. |
| Class/skill proposals | 5 / 3 | Reviewed against current roster; none replace existing class or trainable ID. |

Draft sources and sinks are human-readable specifications, not registered recipes or tested drop tables. Before runtime: normalize recipe inputs and output IDs, numeric costs, level gates, chance distributions, ability flags, reward/counter events and UI copy. Every item must be acquired through a reachable source and have uses or legitimate collection benefit. Confirm each quest objective is genuinely reachable, not bound to a class that cannot participate in the main campaign. Validate no first-clear-only material is permanently required for repeat crafting or access; allow explicit boss replay or alternate source. The 200-discovery achievement needs a real persistent set of discovered item IDs, not inventory holdings or repeat acquisition count. Add achievement/quest event metrics idempotently (once per event), include existing Codex and actual source types.

## Code/test execution gate (not run)

- Keep baseline save key and raw XP stable. Test imported historical copied saves, round-trip local/cloud, server validator and leaderboards, two client versions and old-server/new-skill compatibility. Export/backup before any migration; no forced rollback to old server if it drops new IDs. Versioned migration and recovery contract reviewed.
- Reproduce RB-AUD-003 bugs with fixtures, compare live and Simulator XP/min, verify repeat Mastery and loot/exact once events. Lock owner decisions first.
- Use existing package scripts: npm run test:content, test:skills, test:reach, test:classes, test:ascension, test:era1, test:era2, test:road, test:deep, test:boss, test:browser, test:townlife, test:pets and relevant simulations (balance, sim:levels, sim:prestige, sim:road, sim:cycle, sim:deep, sim:boss). Add fixed RNG combat parity fixtures, progression and all 13-class encounter sim. Check API in isolated DB/test environment, never real account.
- Art geometry and event fixtures; deterministic before/after reward parity, no new timers changing attack speed, no duplicate kills or ability procs. Test render off, on, simple, reduced motion and reload/retreat. 30-minute session and resource consumption/expedition edge cases.
- Content gate each region: 5 opponents and boss clear, 8 quests / 30 IDs, reachable recipe DAG, exact first clear and repeat mechanics, no deadlocks, fair food and kill-time profile. Validate all 50 quests and 30 achievements independently, class leveling and Masteries, new skill action list including post-99.
- Production build, relevant other-game boot and save regression, physical mobile + desktop, Safari/Firefox or explicitly list untested; route/deep link and accessibility. No merge, push to main or deployment without owner decision. Produce screenshots, test output, rollback plan and GO/NO-GO recommendation.

No art was generated in this planning work, and no code is implemented. All design names, proposed stats, recipes, unlock gates and class mechanics await review.

The draft tome IDs use the existing `tome_<ability ID>` convention (`tome_rbx_...`). The 20 tomes require 20 corresponding approved ability IDs, slot assignments and mechanics, not duplicate visual icons pretending to add functionality. Items with proposed trophy display behavior need an existing House/furniture placement or separate cosmetic mapping; they are not new equipment slots. Quest/achievement IDs are stable design targets, and any engine-specific remapping needs a documented one-to-one manifest.
