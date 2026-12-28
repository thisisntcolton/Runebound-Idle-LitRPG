# Runebound progression: how it works now, and what needs your decision

Nothing in this file is implemented except where it says "fixed". Baseline: `main` at `758721c`.

## How it works today

| Part | Current rule |
|---|---|
| Levels 1–99 | One XP curve, shared by every skill. Frozen: no change proposed. |
| Era I cap | Skills stop counting at 99. XP earned past it is kept as "banked". |
| Break the Cycle | Needs 4 Ascensions, a lifetime Aurelion kill and the choice itself. Moves the save to Era II for good and raises the cap to 199. Banked XP counts at once. |
| Levels 100–199 | A second, gentler band of the same XP total. |
| Ascension threshold | Total skill level 120, 194, 315, 510, 826, then 850. |
| Fate Shards | `floor((total levels − 60) / 12) + floor(cube root of (lifetime gold / 50,000))` |
| What Ascension resets | Skills, gold, gear, items, class and talents, upgrades, hirelings, loadout. The XP-carry perk returns a slice of each skill. This includes levels 100–199. |
| What it keeps | Shards, perks, Masteries, pets, house, Codex, achievements, completed quests, Era, relationships and the Vigil's damage. |
| Descent depth | Reset, along with its bonus. The game's text says it is permanent, which is wrong. Correcting the text is part of the separate bug-fix milestone. |
| Masteries | One for each time a class tree is capped in a cycle. They stack without a limit. |

## Fixed on this branch, from now on only

- **Adventure XP.** One answer on the Road paid about 17 times what the same minutes of fighting pay. It now pays 0.85 times with random answers, 0.69 on idle and 1.52 if you always pick the best.
- **Masteries.** Capping the same tree again after an Ascension now awards again, as the game's text promises.
- **"Not In Kansas Anymore".** Salvage now counts. Hauls already made are credited once.
- **Syndicate enemies.** They now deal damage and use the same loot tiers as everyone else.

No XP, level or item is taken from any save. A player who gained levels from the old Road payout keeps them.

One case is left alone: an old save where a tree was already capped again before this fix. It cannot be told apart from a tree that was already paid for, so it gets nothing retroactively.

## Decisions for you

1. **XP already earned on the Road.** Recommended: leave it. Removing it would punish people for playing the game as shipped, and nothing in a save says where XP came from.
2. **Road gold.** A real chain of answers pays about 2.2 times the gold that the simulation reports, because the simulation counts per answer and not per walk. Recommended: decide after a week of the new XP rate. Not changed.
3. **Levels 100–199 on Ascension.** Recommended: keep the reset, and show the loss in the confirmation. Keeping them would let a player hold the 850 threshold permanently and Ascend on repeat for shards.
4. **A third cap at 299.** Recommended: no. The five regions fit inside 100–199, and levels 182–199 have little to do yet. Fill those first.
5. **Uncapped Mastery stacking.** Recommended: set a limit per class (five, for example) before five more classes arrive. Existing stacks above it would be kept.
6. **Three new skills change the shard maths.** Hunting, Leatherworking and Artificing add up to 297 levels at the Era I cap. That is about 24 more shards per Ascension and an easier threshold. Recommended: leave the new skills out of both until a simulation supports a new formula, and still show them in the player's total.

## Cloud saves and leaderboards: server first

The server rebuilds `skills` from the IDs it knows. If a client with Hunting saved to today's server, the Hunting XP would be dropped without an error, then lost when that cloud save was restored.

| Step | Change | Safe because |
|---|---|---|
| 1 | Server learns the three IDs, and keeps any other well-formed skill it does not recognise, limited in number and size | Old clients send nothing new |
| 2 | Leaderboard total is computed from a fixed, versioned list of the 13 original skills | Rankings do not move when new skills arrive |
| 3 | Leaderboard applies the Era cap. Today it uses 199 for everyone, so an Era I player's banked XP already ranks above 99 | Announce it first: some ranks will fall |
| 4 | Client ships the new skills behind a check that the server supports them | Falls back to local-only skills, with a message |
| 5 | Old client opens a new save | Unknown fields are kept by the save merge. Repeat the rollback test at each release |

The save key and version stay as they are. No database column changes, so no migration is needed for steps 1–4. The completed-quest total is capped at 100 on the server; 43 + 50 = 93 fits, but only just.
