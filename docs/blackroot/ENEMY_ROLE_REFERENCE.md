# Enemy roles

A role decides behaviour. Health, damage, defense, loot and experience always come from the creature. Values are in `src/orcvillage/data-enemy-roles.ts`; distances are map pixels, times milliseconds at Standard difficulty.

| Role | Speed | Stands at | Pause between attacks | Poise | Guard chance | Attacks (warning, share of damage) | How to beat it |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Grunt | 100% | 24–32 | 1900 | 0.20 | 8% | Swing twice (520, 90%), Overhead Blow (820, 125%) | Learn the third blow |
| Skirmisher | 115% | 24–32, behind Gruk | 1700 | 0.05 | – | Quick Strike (360, 65%), then backs off for 900 | Turn towards it; any hit interrupts |
| Guardian | 85% | 24–32 | 2300 | 0.40 | 70%, front only, 1300 long | Shield Shove (600, 80%), Measured Cut (640, 100%) | Heavy Attack, or step behind it |
| Brute | 75% | 28–38 | 3000 | 0.65 | – | Crushing Swing (950, 135%), Ground Slam all round (1050, 150%) | Step away, then strike during its 1300–1500 recovery |
| Archer | 95% | 72–125 | 2700 | 0.05 | – | Arrow Shot (800, 100%), needs a clear line | Sidestep, block, or stand behind a tree |
| Support | 95% | 80–130 | 2600 | 0 | – | Desperate Jab (560, 60%) | Hit it during the chant |

Poise is the share of stagger an enemy shrugs off.

**Support.** Three chants at Standard, 6.5 seconds apart, each warned for 1.3 seconds. It mends 25% of a friend's health below 65%, or rallies friends for 20% more damage over 6 seconds. It never raises the dead.

**Elite.** A gold bar, a ★ in the title, 0.10 more poise and an additional slam every third attack. Health and damage stay the creature's own.

## Difficulty

Profiles change cooperation only, never health or damage.

| Profile | Winding up at once | Between starts | Between landings | Warning length | Pause | Extra poise | Support charges |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Trivial | 1 | 1100 | 700 | 125% | 140% | 0 | 1 |
| Easy | 1 | 800 | 550 | 115% | 120% | 0 | 2 |
| Standard | 2 | 550 | 420 | 100% | 100% | 0 | 3 |
| Challenging | 2 | 420 | 330 | 100% | 92% | 0.05 | 3 |
| Elite | 3 | 320 | 260 | 95% | 85% | 0.10 | 4 |
| Boss | 3 | 380 | 300 | 100% | 90% | 0.10 | 3 |

## What the player sees

- Ground shape before a melee blow, a line before an arrow, a ring during a chant.
- Orange bar edge: rallied. Blue: staggered and open. Gold: elite or boss.
- With several enemies, only the target keeps a full-size health bar, and Gruk stands in a pale ring.
- The risk word covers the target's whole group.
