# Economy and progression report

`npm run sim:era2` prints every table here in about twenty seconds. It runs the game's own code; the candidate curves exist only in the simulator.

**Assumptions.** Crafting materials are supplied, the player always picks the best available action, and five upgrade ranks plus hirelings are owned from the start. Early cycles therefore look faster than they are. Compare the rows with each other; do not read them as playtime promises.

**Not covered.** 7-, 30- and 90-day runs, pets and home bonuses as separate cases, banked XP, and anything about outposts or shipments, which do not exist yet.

## Findings

1. **Unspent Fate Shards are the main problem.** Each adds 2% to XP and gold forever. At 1,000 shards that is 21×, and all other growth disappears beside it.
2. **Repeating Ascension accelerates without limit.** Cycle 5 takes 20 hours; cycle 30 takes 1.6.
3. **Era II is long, then trivial.** A new arrival needs about 40 hours for one skill to reach 199. A shard hoarder needs two.
4. **Era II has long stretches with nothing to unlock,** commonly 12–17 hours for a new arrival. New goals matter more there than faster XP.
5. **Copies of one building beat a varied town.** Nine Inns earn more than twice what one of each does, and nine Gilded Beans give +137% XP even with empty storerooms.
6. **Today's land formula cannot price a district.** Plots 10–12 cost 1.28 billion gold, 23 days of income at 60 shards.
7. **Being away earns the same as being present** for skills and hirelings, up to the offline cap. Combat earns nothing while away.

## Shard bonus

| Unspent shards | 0 | 50 | 100 | 250 | 500 | 1,000 |
|---|---:|---:|---:|---:|---:|---:|
| Live | 1× | 2× | 3× | 6× | 11× | 21× |
| B: slow growth after 50 | 1× | 2× | 2.40× | 2.79× | 3.06× | 3.32× |
| C: square root after 50 | 1× | 2× | 2.41× | 3.24× | 4.16× | 5.47× |
| D: levels off near 5× | 1× | 2× | 2.85× | 4.21× | 4.85× | 4.99× |

Hours per cycle, and shards per hour, when a player ascends on repeat and never spends:

| Cycle | 5 | 10 | 20 | 30 |
|---|---:|---:|---:|---:|
| Live | 20.0 h · 3.7 | 6.4 h · 11.9 | 2.6 h · 30.1 | 1.6 h · 48.0 |
| B | 22.5 h · 3.3 | 21.6 h · 3.6 | 19.3 h · 4.0 | 18.4 h · 4.2 |
| C | 22.7 h · 3.3 | 16.4 h · 4.7 | 11.1 h · 6.9 | 9.0 h · 8.6 |
| D | 20.4 h · 3.6 | 13.7 h · 5.6 | 13.2 h · 5.8 | 13.2 h · 5.8 |

D meets the runbook rule that shards per hour must not accelerate without bound: it levels off. B still creeps up, very slowly. C only delays the climb.

## Past level 99

Active hours for the median skill, starting at 99:

| Player | XP bonus | to 105 | to 130 | to 165 | to 199 |
|---|---:|---:|---:|---:|---:|
| New to Era II | 3.4× | 5.2 | 17.6 | 31.1 | 40.3 |
| Established | 16.8× | 0.9 | 2.9 | 5.1 | 6.6 |
| Shard hoarder | 54.2× | 0.3 | 0.9 | 1.6 | 2.0 |

From about 166 to 199, most gathering skills unlock nothing for a further 7–9 hours.

## Town: nine plots, level 5

| Build | Net/h, 0 shards | 60 shards | 1,000 shards | Town-wide bonus |
|---|---:|---:|---:|---|
| One of each | 0.79M | 2.32M | 26.2M | a little of everything |
| 9 Gilded Beans | 1.02M | 3.10M | 35.7M | +137% XP |
| 9 Market Stalls | 0.67M | 1.84M | 20.1M | +279% sell price |
| 9 Smithies | 1.65M | 5.24M | 61.5M | +138% damage |
| 9 Inns | 1.84M | 5.14M | 56.9M | +47 offline hours |
| 9 Quarries | 0.73M | 1.81M | 18.8M | +225% mining speed |

## Land on today's formula

| Plots | Cost | At 0 shards | At 60 | At 1,000 |
|---|---:|---:|---:|---:|
| First nine | 49.2M | | | |
| 10–12 | 1.28B | 67 days | 23 days | 2 days |
| 13–15 | 34.5B | 5 years | 1.7 years | 55 days |
| 16–18 | 933B | 134 years | 46 years | 4 years |

## Classes

One hour in the Dragonspire, every skill 99, Runite gear, new to Era II, median of five runs, no deaths. The Beastmaster figure includes the fix.

| Class | XP/h | Gold/h |
|---|---:|---:|
| Rogue | 3.71M | 127k |
| Ranger | 3.55M | 145k |
| Mage | 3.35M | 115k |
| Priest | 3.16M | 93k |
| Artisan | 2.90M | 115k |
| Beastmaster | 2.87M | 118k |
| Wanderer | 2.67M | 110k |
| Warden | 2.16M | 74k |

The Warden earns 42% less XP than the Rogue, well past the runbook's 15% review threshold. It is meant to be sturdier, so test it on harder fights before changing anything.
