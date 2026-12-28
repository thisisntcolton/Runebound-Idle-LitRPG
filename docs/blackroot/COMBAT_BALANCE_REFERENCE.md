# Combat balance reference

Source: `data-abilities.ts`, `systems/Durability.ts`, `systems/EnemyTactics.ts`, `data-combat-enemies.ts`. Change values there and update this page.

## Formulas

- Blow = weapon damage × ability share × (1 + power) × critical × armor and resistance × ±variance. Everything after the share is the existing resolver.
- Ability share = 1.0 light or 2.25 heavy, × 0.65 for attacks without a cooldown.
- Time = listed time × weapon interval ÷ 1000 ms, limited to 0.55 to 1.6 (haste may go to half the lower limit).
- Stamina = listed cost × weapon stamina ÷ 3. Existing Combat and Hunting skill savings apply to light attacks; Tireless takes 20% off everything.
- Guard stamina = (2 + absorbed blow × factor) × shield ease, at most 45; ×1.4 for heavy enemy blows; ×0.35 when perfect.
- Lasting effort: 25% of combat stamina needs food or rest. The rest returns at 15 a second after 700 ms without spending, not while guarding.

## Starting abilities

| Ability | Windup / active / recovery | Total | Stamina | Damage | Other |
| --- | --- | --- | --- | --- | --- |
| Light | 160 / 60 / 330 ms | 550 ms | 3 | ×1.0 | Repeats while held |
| Heavy | 620 / 80 / 650 ms | 1350 ms | 12 | ×2.25 | Stagger 420, breaks guards, +25% on an open enemy |
| Throw Rock | 200 / 50 / 330 ms | 580 ms | 4 | 3, +1 per 15 levels | 900 ms cooldown, range 150, speed 270, one stone |
| Block | Held | | 2 to raise, then per blow | | 45% walking speed, 150° arc |

## Guarding

| With | Damage stopped | Stamina per point | Wear per blow |
| --- | --- | --- | --- |
| Shield | 85% | 0.55 | 0.5 |
| Two-handed weapon | 55% | 0.95 | 1.2 |
| One-handed weapon | 40% | 1.0 to 1.2 | 1.4 to 1.6 |
| Bow / crossbow | 25 / 30% | 1.4 / 1.3 | 3 / 2.5 |
| Gathering axe | 25% | 1.35 | 4 |
| Bare arms | 10% | 1.5 | none |

Wear is for a 20-point blow and ranges from half to 2.5 times with size. Perfect block: 180 ms window, 30% of the usual damage, 25% wear, 650 ms attacker stagger before poise; pressing again within 450 ms does not count. Guard break: at least 60% of the blow lands, 1.2 s open with 25% more damage taken, and 0.9 s more before guarding again.

## Condition

| Item | Points |
| --- | --- |
| Gathering axe | 40 |
| Common / Uncommon / Rare | 60 / 75 / 90 |
| Epic / Legendary / Mythical | 110 / 130 / 150 |

A landed light blow costs 0.06 to 0.12 points and a heavy twice that: about 750 landed light blows for an iron sword. A warning appears at 25%. A full smithy repair costs up to about 12% of the item's wood and iron.

## Enemy poise

Share of stagger ignored: fleeing and small animals 0, ambushers 5%, archers 10%, wolves 15%, bandits 20%, goblins 25%, boars, bears, slimes and treants 40%, armored 45%, bosses 85%. Unusual specimens add 10 to 15%. A windup is interrupted when 180 ms or more is left. Bosses are never interrupted. Guard chance when Gruk winds up: goblins 35%, bandits and skeletons 20%, at most every 4.2 s.

## Before and after

`node test/orc-depths-balance.cjs`, 60 standing fights each, without moving, dodging or food. "Skilled" guards 80% of blows and uses heavies in openings.

| Enemy, equipment | Before | Light attacks only | Skilled |
| --- | --- | --- | --- |
| Goblin Scout, axe | 92% wins, 28 s, 15 health left | 95%, 26 s, 20 | 100%, 25 s, 53 |
| Goblin Scout, club and shield | 17 s, 52 | 15 s, 60 | 14 s, 85 |
| Bandit, club and shield | 20 s, 46 | 18 s, 51 | 16 s, 76 |
| Forest Wolf, club and shield | 12 s, 55 | 11 s, 55 | 11 s, 81 |
| Bristleback, sword and shield | 10 s, 59 | 8 s, 66 | 8 s, 81 |
| Copperback, sword and shield | 11 s, 49 | 10 s, 53 | 10 s, 71 |
| Forgotten Sentinel, sword and shield | 98%, 12 s, 34 | 11 s, 43 | 11 s, 70 |

Fights last about as long as before and good play costs less health. Late weapons still end ordinary early enemies in about three seconds, as before. Without dodging, the Rabbit King wins every simulated fight both before and after. Real players should tune this next.

## Later additions

Techniques, weapon types and modifiers: [COMBAT_PROGRESSION_BALANCE.md](COMBAT_PROGRESSION_BALANCE.md).
