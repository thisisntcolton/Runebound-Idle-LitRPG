# Beyond the Last Flame: technical plan

A plan, not a start. The runbook's names and numbers are still proposals.

## What was checked

| Check | Result |
|---|---|
| Quests | 50: 10 bridge, 8 for each region; 15 main and 35 side |
| Items | 200: 50 bridge, 30 for each region; 75 equipment, 60 resources, 20 tomes, 20 valuables, 13 potions, 12 food |
| Achievements | 30 |
| IDs or names that clash with the game | none |
| Resources that no quest or recipe names | 5: Ashglass Stabilizer, Mirror Lens, Vellum Laminate, Orbitspring Assembly, Crown Resonator. Each says only "craft catalyst", so its recipe must be named before its region is built. |
| Region tomes | Each allows an "alternate recipe" that is not written down. Needed, or a tome depends on one rare drop. |

## Order of work

Each step is releasable alone and stops for approval.

| Step | Contents | Needs |
|---|---|---|
| 1 | This branch: progression fixes and battle stage | your review |
| 2 | Bug-fix and features brief: five bugs, action queue, unique effects, boss mechanics | step 1 |
| 3 | Drawn fights: hero, Slime, Boar, Wolf | Batch 1 art |
| 4 | Server learns new skills; leaderboard list fixed | progression decisions 3–6 |
| 5 | Hunting, Leatherworking, Artificing and the 50 bridge items and 10 quests | step 4 |
| 6 | Paladin and Necromancer | step 5 and a simulation of all classes |
| 7 | Cinderwake Expanse | boss mechanics from step 2 |
| 8 | Shaman, Artificer, Druid | step 6 |
| 9–12 | Mirrorfen, Hollow Archive, Astral Engineworks, Unwritten Crown, one at a time | the region before it |

## How each region is built

One data file for each region, `src/data/regions/<id>.js`, holding its enemies, items, recipes, quests and achievements. The existing registries read those files, so removing one removes the region. A region is finished when:

- it has exactly 5 enemies, 8 quests and 30 items, and no ID repeats anywhere in the game;
- every item has a source and a use, and every quest can be completed by every class; `test:reach` is extended to prove both;
- its boss's first clear is stored for good, survives Ascension, and pays once;
- entry needs the lifetime Aurelion kill. Regions 2–5 also need Era II and the previous boss. The Priest's level bypass does not skip these;
- the balance simulation covers every class at the intended level: kill time, food used, gold and XP an hour. No new place may beat the best existing one by more than 15% at the same level;
- saves from the previous release open, and the previous release opens the new save.

New main quests get their own chapter track in the Journal. Adding them to the end of the current main line would block Era II quests that players are already doing.

**Abilities.** The 20 tomes need 20 abilities. Each fits the present three slots (Strike, Guard, Utility) and reuses existing effect types where it can. Any new effect type is added once, with a test, before the tomes that use it.

## Quality-of-life designs

These extend systems the game has. The action queue in the next brief is the base for the first three, so none should be built twice.

| Feature | Design | Save |
|---|---|---|
| **Loadout presets** | Five named sets: gear, three abilities, food, training style, companion. Stores IDs only, so nothing is duplicated. Changes between fights, never during one. Missing gear is named and that slot is left as it is. | `presets: []`, resets on Ascension with the gear |
| **Auto-stop rules** | Stop when: food falls below N, N kills, a quest is ready, a level is reached, an item is found, or after any defeat. Checked once after each kill. The reason is written in the log and on the page. | `stopRules: {}`, kept |
| **Session summary** | Snapshot at the start of a fight, compared at its end: time, kills, XP by skill, gold, drops, food used, deaths, reason. Read from real totals, so it cannot disagree with them. | none; last one held in memory |
| **Regional contracts** | Three offers for each region: hunt, supply, or craft. No timer and no penalty for ignoring one. Pays about 10 minutes of that region's income. Uses the existing bounty code. | `contracts: {}`, resets |
| **Collection log** | A page of the Codex: every enemy and item by region, found or not, with its source once discovered. Reads what the Codex already records. | adds found item IDs to `codex` |
| **Hearthwick and House** | Region supply orders use town stock. Boss trophies are furniture with the existing placement rules. Crafts for a region use existing workshops at a higher level. | none new |

## Offline combat: a separate choice, switched off

Today a hero camps while you are away, and that stays the default. If you want it later:

- opt-in for each fight, and only against an ordinary enemy you have beaten 50 times. No bosses, Rifts, Descent or Vigil;
- the result comes from your last 10 minutes of real fighting there: kills, food and damage per minute. It is not a second combat engine;
- 40% of the live rate, no more than 8 hours, and it uses real food. It ends when the food is gone;
- no rare drops, no quest boss credit, no Mastery progress.

It touches the whole economy, so it needs its own simulation and approval.
