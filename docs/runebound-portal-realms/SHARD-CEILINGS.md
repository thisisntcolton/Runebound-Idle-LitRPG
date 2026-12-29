# Fate Shard ceilings: 5×, 7.5× and 10×

A simulation only. The game still gives 2% per unspent shard with no limit.

> **Superseded.** The owner chose the 10× direction and ruled out permanent protected multipliers. The current recommendation is in [BALANCE-OPTIONS.md](BALANCE-OPTIONS.md). The tables below still hold.

**Earlier recommendation: the 10× ceiling, with every existing player keeping at least the multiplier they have on the day it arrives.** It ends the runaway and changes least for people playing now. Choose 7.5× if long-term pace matters more than a gentle change. 5× makes shards after about 300 feel worthless.

All three curves match today's bonus up to 50 shards, then ease towards the ceiling. "Ceiling" means the shard multiplier alone. Class, perk, pet and town bonuses still multiply on top of it.

## Existing players, on the day it changes

Shard multiplier, and change from today, with no protection:

| Unspent shards | Live | 5× | 7.5× | 10× |
|---:|---:|---:|---:|---:|
| 50 or fewer | up to 2× | same | same | same |
| 60 | 2.20× | 2.19× (0%) | 2.20× (0%) | 2.20× (0%) |
| 100 | 3.00× | 2.85× (−5%) | 2.91× (−3%) | 2.94× (−2%) |
| 150 | 4.00× | 3.46× (−14%) | 3.68× (−8%) | 3.77× (−6%) |
| 300 | 7.00× | 4.43× (−37%) | 5.28× (−25%) | 5.72× (−18%) |
| 500 | 11.00× | 4.85× (−56%) | 6.43× (−42%) | 7.40× (−33%) |
| 1,000 | 21.00× | 4.99× (−76%) | 7.33× (−65%) | 9.26× (−56%) |
| 2,000 | 41.00× | 5.00× (−88%) | 7.50× (−82%) | 9.94× (−76%) |

How many real players hold each balance is unknown; production was not read.

What ten more shards add to the multiplier:

| Unspent shards | Live | 5× | 7.5× | 10× |
|---:|---:|---:|---:|---:|
| 100 | 6.7% | 4.9% | 5.6% | 5.9% |
| 300 | 2.9% | 0.8% | 1.5% | 1.8% |
| 500 | 1.8% | 0.2% | 0.6% | 0.9% |
| 1,000 | 1.0% | 0.0% | 0.1% | 0.2% |

Once the next shard adds little, spending on perks beats hoarding. That is a benefit, provided there are perks left to buy.

## Long-term progression

Active hours for the median skill to go from 99 to 199:

| Player | Live | 5× | 7.5× | 10× |
|---|---:|---:|---:|---:|
| New to Era II, 60 shards | 40.3 | 40.4 | 40.4 | 40.4 |
| New to Era II, 150 | 22.2 | 25.6 | 24.1 | 23.5 |
| Established, 300 | 6.6 | 10.4 | 8.7 | 8.1 |
| Established, 500 | 4.2 | 9.5 | 7.2 | 6.2 |
| Hoarder, 1,000 | 2.0 | 8.5 | 5.8 | 4.6 |
| Hoarder, 2,000 | 1.0 | 8.5 | 5.6 | 4.3 |

A ceiling alone does not make late Era II long. Other bonuses still leave a hoarder at four to nine hours a skill.

## Town profit

Net gold an hour, one of each business at level 5:

| Unspent shards | Live | 5× | 7.5× | 10× |
|---:|---:|---:|---:|---:|
| 60 | 2.32M | 2.31M | 2.31M | 2.31M |
| 150 | 4.60M | 3.91M | 4.19M | 4.31M |
| 300 | 8.41M | 5.15M | 6.23M | 6.78M |
| 500 | 13.48M | 5.68M | 7.68M | 8.92M |
| 1,000 | 26.17M | 5.86M | 8.82M | 11.27M |
| 2,000 | 51.55M | 5.87M | 9.04M | 12.14M |

Towns stay profitable everywhere. Wages do not grow with shards, so profit falls slightly faster than the multiplier.

## Ascension speed

Hours per cycle, and shards earned per hour, when ascending on repeat and never spending:

| Cycle | Live | 5× | 7.5× | 10× |
|---:|---:|---:|---:|---:|
| 4 | 1.8 h · 22.7 | 1.8 h · 22.7 | 1.8 h · 22.7 | 1.8 h · 22.7 |
| 5 | 20.0 h · 3.7 | 20.4 h · 3.6 | 20.2 h · 3.7 | 20.1 h · 3.7 |
| 10 | 6.4 h · 11.9 | 13.7 h · 5.6 | 10.5 h · 7.3 | 9.2 h · 8.3 |
| 20 | 2.6 h · 30.1 | 13.2 h · 5.8 | 8.8 h · 8.7 | 6.9 h · 11.2 |
| 30 | 1.6 h · 48.0 | 13.2 h · 5.8 | 8.8 h · 8.8 | 6.6 h · 11.6 |

Live never stops accelerating. All three ceilings level off by about cycle 20. The jump at cycle 5 is today's higher Ascension requirement, not the curve.

## Protecting existing players

Without protection, anyone above about 100 shards is visibly weakened. The protected option stores each player's multiplier once, on the day of the change, and never pays less than that. The cost is that today's largest hoarders stay ahead of everyone who follows, for good. If that is unacceptable, the alternative is to announce the date well ahead, so players can spend surplus shards on perks first.

## How it was measured

`npm run sim:era2`, sections 1, 5 and 10–12. It runs the game's own XP, gold and town code. Assumptions favour the player: materials never run out, they always pick the best action, and five upgrade ranks and hirelings are owned from the start, so early cycles look too fast. Compare columns with each other rather than reading them as promised play times. Combat income is not included.
