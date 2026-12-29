# Rarity, modifiers and relics

## Rarity

Common (grey), Uncommon (green), Rare (blue), Epic (purple), Legendary (orange), Mythical (red).

Rarity and material are separate. A smith can raise a Crude Club to Epic; it is still a crude club, with three modifiers.

An item's rarity is what it was made or found with, plus one step for each modifier worked in. Tempering stops at Epic, so Epic and better finds cannot be tempered.

## Tempering

| To | Smithing | Scrap | Gold | Materials | Smithing XP | Part of the range |
| --- | --- | --- | --- | --- | --- | --- |
| Uncommon | 10 | 3 | 5 | 20 wood, 15 iron | 40 | 0% to 50% |
| Rare | 25 | 8 | 15 | 60 wood, 40 iron | 120 | 25% to 75% |
| Epic | 45 | 20 | 40 | 150 wood, 100 iron | 400 | 50% to 100% |

- An item holds at most three modifiers and never the same one twice.
- Reworking swaps one modifier for a different one at the present rarity. It costs half the scrap, gold and iron, and gives no experience.
- Rolls are stored when made. Loading a save cannot change them. Purchases are made on a copy and kept only once the save succeeded.

**Scrap** comes from bosses (3), large or named enemies (1 or 2), 12% of ordinary goblins, bandits, skeletons and golems (1), and second copies of owned finds (1 to 6). Second copies still give their 5 gold.

## Modifiers

| `id` | Shown as | Statistic | Range | Items | From |
| --- | --- | --- | --- | --- | --- |
| `keen` | Keen | Critical chance | +1% to +4% | weapon, ranged, hands, jewel | Uncommon |
| `brutal` | Brutal | Physical damage | +2% to +8% | weapon, ranged, jewel | Uncommon |
| `ruthless` | Ruthless | Critical damage | +8% to +25% | weapon, ranged, jewel | Rare |
| `swift` | Swift | Attack speed | +2% to +7% | weapon, hands | Rare |
| `biting` | Biting | Armor penetration | +2 to +7 | weapon, ranged | Uncommon |
| `jarring` | Jarring | Stagger strength | +6% to +20% | weapon | Uncommon |
| `barbed` | Barbed | Bleeding damage | +10% to +35% | weapon, hands | Uncommon |
| `farflung` | Far-flung | Ranged damage | +3% to +10% | ranged, hands | Uncommon |
| `balanced` | Balanced | Heavy attack ease | +5% to +14% | weapon | Rare |
| `lasting` | Lasting | Durability | +8% to +22% | weapon, ranged, shield, armor, hands, feet | Uncommon |
| `warding` | Warding | Block effectiveness | +5% to +16% | shield | Uncommon |
| `braced` | Braced | Guard stability | +5% to +15% | shield, armor | Uncommon |
| `hale` | Hale | Maximum health | +3 to +10 | armor, jewel | Uncommon |
| `enduring` | Enduring | Maximum stamina | +3 to +8 | armor, feet, jewel | Uncommon |
| `steadfast` | Steadfast | Stagger resistance | +3% to +10% | armor, shield, feet | Uncommon |
| `plated` | Plated | Armor | +1 to +4 | armor, shield, hands, feet | Uncommon |
| `easy-breathing` | Easy-breathing | Stamina recovery | +6% to +18% | armor, jewel | Rare |
| `thrifty` | Thrifty | Stamina efficiency | +2% to +6% | hands, jewel | Rare |
| `fleet` | Fleet | Movement speed | +1% to +4% | feet | Uncommon |

Equal modifiers on different items add up, to the limits below. No modifier exists for loot, experience or gathering, so equipment cannot feed the economy.

## Statistics

Each value is the sum of its named sources, held at its limit. The same sum is used in fights and on the statistics screen.

| Statistic | Group | Limit | Meaning |
| --- | --- | --- | --- |
| Physical damage | Offence | +100% | Multiplies the damage of every weapon and missile. |
| Attack speed | Offence | +80% | Weapon interval ÷ (1 + attack speed), never below 280 ms. |
| Critical chance | Offence | +55% | Added to a base of 5%. The total stops at 60%. |
| Critical damage | Offence | +100% | Added to a base of ×2. |
| Armor penetration | Offence | +100 | Points of enemy armor ignored. |
| Stagger strength | Offence | +60% | Lengthens the stagger of every blow, before the enemy’s poise. |
| Bleeding damage | Offence | +100% | Multiplies what your bleeding wounds deal. |
| Ranged damage | Offence | +50% | Added to physical damage for arrows, bolts and anything thrown. |
| Accuracy | Offence | +40 | Raises the chance to hit, with less gained for each further point. |
| Life steal | Offence | +20% | Share of a direct blow’s damage returned as health. |
| Maximum health | Resources | +60 | Added to 100 and any meal. |
| Armor | Defence | +1000 | Stops armor ÷ (50 + armor) of physical damage, up to 75%. |
| Evasion | Defence | +40 | Lowers an enemy’s chance to hit. |
| Damage reduction | Defence | +50% | Taken off every blow after armor. |
| Block effectiveness | Defence | +50% | Share of what a guard lets through that is stopped as well. |
| Guard stability | Defence | +40% | Less stamina for each blocked blow. |
| Stagger resistance | Defence | +70% | Shortens staggers that reach Gruk. |
| Extra damage taken | Defence | +25% | Added to every blow that lands. |
| Maximum stamina | Resources | +40 | Added to 100 and any meal. |
| Stamina recovery | Resources | +75% | Spent breath returns faster. It never returns more than was spent. |
| Stamina efficiency | Resources | +30% | Lowers the stamina cost of every ability. |
| Heavy attack ease | Resources | +25% | Lowers the cost of heavy techniques further. |
| Durability | Utility | +50% | Less wear on everything Gruk fights with. |
| Movement speed | Utility | +12% | Walking speed, in and out of a fight. |

### Formulas

| Value | Formula |
| --- | --- |
| Blow | weapon damage × technique share × (1 + physical damage) × critical × 0.9 to 1.1 |
| Missile | as above, with ranged damage added to physical damage |
| Armor | stops a ÷ (50 + a), up to 75%, where a is armor after broken armor and penetration |
| Hit chance | 90% + c ÷ (1 + \|c\|), between 20% and 98%, where c = 0.3% per level apart + 1% per point of accuracy over evasion |
| Critical chance | 5% + bonus, up to 60% |
| Attack time | weapon interval ÷ (1 + attack speed), at least 280 ms |
| Stamina | cost × weapon type cost ÷ 3 × (1 − efficiency − heavy ease). Always above zero |
| Breath | three quarters of stamina spent returns at 15 a second × (1 + recovery). Never more than was spent |
| Guard | takes away the guard's share, then block effectiveness from the rest |

## Relics

Relics are made at the Smithy from proven hunts. They are never found by chance and none belongs to the future dungeon.

| Relic | Effect | Proof | Smithing | Scrap | Gold | Materials |
| --- | --- | --- | --- | --- | --- | --- |
| Hunter’s Fang | Deals 20% more damage to enemies below half health. | Forest Wolves × 40 | 18 | 8 | 20 | 60 wood, 50 iron |
| Stonebreaker | Heavy techniques stagger enemies with 6 or more armor 40% longer. | Restless Skeletons × 40, defeat Copperback Guardian × 1 | 24 | 12 | 30 | 120 wood, 140 iron |
| Windpiercer | Its bolts ignore a further 14 armor and pass through one more enemy. | Goblin Archers × 50 | 34 | 20 | 60 | 300 wood, 180 iron |
| Ironwall Bulwark | A perfect block leaves Gruk taking 15% less damage for 4 seconds. | defeat Copperback Guardian × 5 | 36 | 24 | 70 | 220 wood, 320 iron |
| Bloodroot Cleaver | Heavy techniques that wound a bleeding enemy give back 6 stamina, at most once every 3 seconds. | defeat Bristleback × 8, Young Treants × 40 | 42 | 36 | 120 | 500 wood, 400 iron |

Bloodroot can return 6 stamina every 3 seconds at most, less than any heavy technique costs.
