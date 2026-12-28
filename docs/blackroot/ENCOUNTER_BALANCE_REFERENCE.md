# Encounter balance

**Principle.** Groups are hard because enemies work together, not because their numbers are higher. No creature's health or damage was changed for this milestone.

## Placed groups

| Group | Map | Difficulty | Members' total health | Sees at | Alarm | Follows for | Returns |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Creekbank Rat Nest | Copper Creek | Easy | 72 | 52 | 70 | 95 | 12 min |
| The Briar Pack | Briarwood Forest | Standard | 144 | 66 | 90 | 125 | 14 min |
| Goblin Watchfire | Goblin Territory | Standard | 175 | 80 | 110 | 135 | 15 min |
| The Toll Crew | Bandit Camp | Challenging | 240, then 140 more | 88 | 120 | 140 | 18 min |
| The Sleepless Watch | Forgotten Ruins | Elite | 247 | 74 | 110 | 130 | 20 min |

## Simulated results

`node test/orc-encounter-balance.cjs 40`: 40 fights per cell. Everyone is alerted at once. The simulated player uses no food, dodges, stones or retreat, so a real player should do better. "Careful" blocks warned blows; "careless" only attacks.

| Group | Level 1, starter | Level 5, club and shield | Level 15, sword, shield, first armor | Level 30, greatsword, forged armor |
| --- | --- | --- | --- | --- |
| Creekbank Rat Nest | 95% / 93% | 95% / 100% | 100% / 100% | 100% / 100% |
| The Briar Pack | 0% / 0% | 0% / 0% | 100% / 100% | 100% / 100% |
| Goblin Watchfire | 0% / 15% | 5% / 20% | 100% / 100% | 100% / 100% |
| The Toll Crew | 0% / 0% | 0% / 0% | 35% / 73% | 95% / 100% |
| The Sleepless Watch | 0% / 0% | 0% / 0% | 5% / 25% | 43% / 60% |

Shares won: careless / careful. With 40 fights, differences under about 15 points mean little.

## Decisions

- **Rat Nest is the lesson.** It can be won at level 1 and shows turning, blocking and stepping back.
- **Briar Pack stays at Standard.** Three fast flankers are too much for a level 5 player who stands still. They stand off the paths, see only 66 pixels and give up after 125.
- **Sleepless Watch has three members, not four.** With four, nobody won in simulation.
- **No clearing bonus.** Each member pays as usual, so groups give more per visit but not per kill.
- **Return times of 12 to 20 minutes** keep groups from becoming the best farming place.
- **Secondary targets take 70%** of a wide blow, so width helps without beating a focused attack.
- **Risk word.** It now counts the target's whole group. Before, one goblin of four read "Low risk".

## Watch in real play

1. The step between level 5 and 15 at the Briar Pack and the Watchfire. If players get stuck, set the pack to Easy first.
2. Whether the Sleepless Watch is worth its risk at level 30.
3. Whether players notice that goblins at Neutral will not attack.
