# The Art of War: design

BR-COMBAT-003. Gruk still fights with four buttons. What sits behind them now grows over a whole save: techniques to learn, weapons that differ, items that can be worked on, and statistics that can be read.

The older [ART-OF-WAR.md](ART-OF-WAR.md) describes the first combat rework and stays valid for what it covers.

## Rules that do not bend

- Four active abilities, keys 1 to 4 and four touch buttons. No new combat key.
- A new Gruk has Light Attack, Heavy Attack, Throw Rock and Block, and can finish the game with them.
- Abilities, loadouts and equipment cannot be changed during a fight.
- Nothing may ask for a boss that does not exist. The unlock type `depths` is reserved for dungeon layers, always shows as unavailable, and no technique uses it yet.
- A higher rarity is never labelled an upgrade. Cards list what gets better and what gets worse.

## Techniques

There are 24 catalogue techniques, six each for light, heavy, ranged and defensive combat. All 24 work. Eight older abilities remain as "Battlecraft". See [ABILITY_CATALOGUE.md](ABILITY_CATALOGUE.md).

A technique may need a weapon type. It can still be equipped with the wrong weapon in hand; the slot then says what it needs and pressing it costs nothing.

### Ways to learn

| Way | Techniques |
| --- | --- |
| Combat level | Double Slash, Execution, Shield Bash, all Battlecraft |
| Weapon mastery | Piercing Strike, Frenzy, Ground Slam, Whirlwind, Piercing Bolt |
| Trainer at the Barracks | Rend, Crushing Blow, Iron Guard |
| Manual from enemies | Blood Cleave, Explosive Bolt |
| Existing boss | Earthshatter (Copperback Guardian) |
| Feats in fights | Retaliation (blocks), Deflection (perfect blocks) |
| Village buildings | Shortbow Shot (Lumber Yard), Unbreakable (Great Hall and three victories) |
| Crafting | Throwing Axe (Smithing 10), Crossbow Shot (own a crossbow) |

What has been learned is stored and stays, even if a building or item is lost later.

| Lesson | Combat | Gold | Materials |
| --- | --- | --- | --- |
| Rend | 10 | 15 | 40 wood, 20 food |
| Crushing Blow | 15 | 25 | 60 wood, 30 food |
| Iron Guard | 20 | 40 | 100 wood, 30 iron, 40 food |

| Manual | Teaches | Where | Chance each | Certain on defeat |
| --- | --- | --- | --- | --- |
| Red-Stained Drill Book | Blood Cleave | Carried by bandits | 2% | 80 |
| Sapper’s Notes | Explosive Bolt | Carried by goblin archers, scavengers and warriors | 1.5% | 100 |
| Rubbing of the Fault Line | Earthshatter | Taken from the Copperback Guardian | 34% | 5 |

"Certain on" is a guarantee, so bad luck ends.

## Loadouts

The first is there from the start, the second opens at Combat 20 and the third at 45. Switching changes the four slots only. Recovery times, stamina, ammunition and equipment needs stay as they are.

## Combat skill passives

| Combat level | Passive | Gain |
| --- | --- | --- |
| 10 | Weapon drill | +5% durability |
| 30 | Broad lungs | +10 maximum stamina |
| 60 | Steady breath | +15% stamina recovery |
| 75 | Unmoved | +10% stagger resistance |
| 90 | Killing edge | +10% critical damage |
| 99 | Grandmaster of war | +5% physical damage |

## The village's part

| Place | What it adds |
| --- | --- |
| Smithy | Repairs, tempering, reworking, relics |
| Barracks | Lessons. Each assigned guard, up to three, takes 10% off the gold |
| Lumber Yard | Crossbows, Shortbow Shot, 75 arrows from 10 stored wood |
| Great Hall | One condition of Unbreakable |
| Cooking | Meals add to damage, resistance, health, stamina and movement as before, now shown by name in the statistics |

Residents lower prices. They do not fight, train or earn mastery for Gruk.

## Screens

- **Ability book** (Character, or the Barracks): slots, loadouts, all techniques with filters, requirements with progress, numbers for the weapon in hand.
- **Statistics** (Character, Combat loadout): every value. Opening one shows its rule and each source by name.
- **Item cards** (Character, Equipment): rarity, type, damage or armor, durability, modifiers, unique effect, fitting and clashing techniques, and a comparison.
- **Temper and relics** (Smithy) and **Combat training** (Barracks).

Pictures: `docs/blackroot/art-of-war-screenshots/`.
