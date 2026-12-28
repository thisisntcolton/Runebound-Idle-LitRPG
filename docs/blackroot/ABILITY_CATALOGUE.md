# Ability catalogue

Values come from `src/orcvillage/data-abilities.ts`. If they differ, the code is right.

**24 catalogue techniques: 24 working, 0 blocked by missing systems.** `test/orc-war-techniques.test.cjs` performs each one with a fitting weapon and checks its blows or its guard.

Damage is a share of the weapon's listed damage. Timings are for a weapon with a 1000 ms interval; faster and slower weapons scale them between 0.55 and 1.6. Stamina scales with the weapon type's cost. Damage of thrown items does not depend on the weapon.

## Light

| Ability | `id` | Weapons | Damage | Stamina | Recovery | Windup / active / after (ms) | Unlock |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Light Attack | `basic` | any | 65% | 3 | – | 160 / 60 / 330 | Known from the start |
| Double Slash | `doubleSlash` | dagger, sword, axe or greatsword | 70% × 2 | 6 | 2.6 s | 170 / 240 / 300 | Requires Combat 5 |
| Rend | `rend` | dagger, sword, axe, spear or greatsword | 70% | 7 | 5.2 s | 200 / 60 / 360 | Requires Combat 10; Learned from a trainer at the Barracks |
| Piercing Strike | `pierce` | dagger, sword, spear, bow or crossbow | 120% | 7 | 4.4 s | 230 / 60 / 380 | Requires Combat 15; Requires spear, dagger, sword, bow or crossbow mastery 10 |
| Blood Cleave | `bloodCleave` | sword, axe or greatsword | 125% | 10 | 6.5 s | 280 / 80 / 440 | Requires Combat 25; Learned from the Red-Stained Drill Book. Carried by bandits |
| Frenzy | `frenzy` | dagger, sword, axe or bare hands | 55% × 3 | 12 | 11 s | 160 / 420 / 340 | Requires Combat 35; Requires dagger, sword or axe mastery 20 |

- **Rend** leaves two bleeding wounds.
- **Piercing Strike** ignores 20 armor and reaches two enemies in line, also with a bow.
- **Blood Cleave** reaches three enemies and deals 40% more to a bleeding one.
- **Frenzy** makes Gruk 15% faster for 6 seconds if a blow lands.

## Heavy

| Ability | `id` | Weapons | Damage | Stamina | Recovery | Windup / active / after (ms) | Unlock |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Heavy Attack | `heavy` | any | 146% | 12 | – | 620 / 80 / 650 | Known from the start |
| Crushing Blow | `crushing` | axe, mace, greatsword or warhammer | 190% | 13 | 7 s | 480 / 80 / 560 | Requires Combat 15; Learned from a trainer at the Barracks |
| Ground Slam | `slam` | mace or warhammer | 135% | 14 | 9 s | 520 / 80 / 600 | Requires Combat 20; Requires mace or warhammer mastery 10 |
| Execution | `execute` | any | 185% | 10 | 8.4 s | 320 / 70 / 480 | Requires Combat 30 |
| Whirlwind | `whirlwind` | sword, axe or greatsword | 85% × 2 | 18 | 12 s | 380 / 520 / 520 | Requires Combat 40; Requires sword, axe or greatsword mastery 25 |
| Earthshatter | `earthshatter` | mace, greatsword or warhammer | 200% | 20 | 15 s | 640 / 90 / 700 | Requires Combat 45; Learned from the Rubbing of the Fault Line. Taken from the Copperback Guardian |

- **Crushing Blow** breaks armor, up to twice.
- **Ground Slam** strikes up to five enemies around Gruk.
- **Execution** needs a target at or below 25% health.
- **Whirlwind** turns twice, up to six enemies each time.
- **Earthshatter** reaches four enemies in a 120 long line and slows them for 3 seconds.

## Ranged

| Ability | `id` | Weapons | Damage | Stamina | Recovery | Windup / active / after (ms) | Unlock |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Throw Rock | `throw` | any | 3 + 1 per 15 levels | 4 | 0.9 s | 200 / 50 / 330 | Known from the start |
| Throwing Axe | `throwingAxe` | any | 8 + 1 per 5 levels | 7 | 4.5 s | 280 / 50 / 360 | Requires Combat 10; Requires Smithing 10 |
| Shortbow Shot | `shortbow` | bow | 115% | 5 | 2.4 s | 130 / 40 / 220 | Requires Combat 5; Requires a Lumber Yard |
| Crossbow Shot | `crossbowShot` | crossbow | 180% | 9 | 4 s | 360 / 50 / 300 | Requires Combat 10; Own a crossbow |
| Piercing Bolt | `piercingBolt` | bow or crossbow | 150% | 10 | 7 s | 320 / 50 / 340 | Requires Combat 30; Requires bow or crossbow mastery 15 |
| Explosive Bolt | `explosiveBolt` | crossbow | 190% | 15 | 14 s | 420 / 60 / 420 | Requires Combat 45; Learned from the Sapper’s Notes. Carried by goblin archers, scavengers and warriors |

- **Throw Rock** uses a carried stone, **Throwing Axe** a carried wood. Everything else uses arrows, which serve as bolts too. Explosive Bolt uses three.
- **Piercing Bolt** passes through up to three enemies and ignores 18 armor.
- **Explosive Bolt** deals 70% of its damage to others within 46.

## Defensive

| Ability | `id` | Weapons | Damage | Stamina | Recovery | Windup / active / after (ms) | Unlock |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Block | `block` | any | – | by blow | – | 0 / 0 / 0 | Known from the start |
| Shield Bash | `bash` | any, with shield | 65% | 9 | 6.5 s | 180 / 60 / 360 | Requires Combat 12 |
| Iron Guard | `ironGuard` | any | – | by blow | – | 0 / 0 / 0 | Requires Combat 20; Learned from a trainer at the Barracks |
| Retaliation | `retaliation` | any | 200% | 8 | 5 s | 150 / 60 / 380 | Requires Combat 20; Block 60 blows |
| Deflection | `deflection` | any | – | by blow | – | 0 / 0 / 0 | Requires Combat 30; Perfectly block 40 blows |
| Unbreakable | `unbreakable` | any | – | 12 | 40 s | 0 / 0 / 0 | Requires Combat 50; Defeat Forgotten Sentinel 3 times; Requires a Great Hall |

- **Iron Guard** stops a quarter of what Block would let through and costs a third less stamina. Gruk moves at 12% speed and cannot time a perfect block.
- **Retaliation** works for 2.5 seconds after a blocked blow.
- **Deflection** has a 320 ms perfect window instead of 180. A perfect block lowers ability costs by 20% for 4 seconds and sends missiles back. A late one stops 40% less.
- **Unbreakable** lasts 6 seconds: no stagger, no broken guard, 20% less damage.

## Battlecraft

These existed before and keep their values.

| Ability | `id` | Weapons | Damage | Stamina | Recovery | Windup / active / after (ms) | Unlock |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Dodge Roll | `dodge` | any | – | 8 | 4.2 s | 0 / 0 / 0 | Requires Combat 5 |
| Defensive Stance | `stance` | any | – | 5 | 9 s | 0 / 0 / 0 | Requires Combat 8 |
| Cleave | `cleave` | any | 115% | 11 | 5.5 s | 300 / 80 / 470 | Requires Combat 15 |
| Orcish Battle Cry | `cry` | any | – | 7 | 26 s | 0 / 0 / 0 | Requires Combat 20 |
| Hamstring | `hamstring` | any | 85% | 7 | 7.4 s | 200 / 60 / 360 | Requires Combat 25 |
| Berserker Rage | `rage` | any | – | 11 | 26 s | 0 / 0 / 0 | Requires Combat 40 |
| Second Wind | `wind` | any | – | 0 | 35 s | 0 / 0 / 0 | Requires Combat 50 |
| Warlord’s Fury | `fury` | any | 215% | 18 | 21 s | 450 / 90 / 620 | Requires Combat 75 |

## Lasting effects

| Effect | Lasts | Stacks | What it does | Immune |
| --- | --- | --- | --- | --- |
| Bleeding | 6 s | 3 | Loses health each second. | skeleton, sentinel, copperback, golem, treant, slime, spirit |
| Armor broken | 8 s | 2 | Loses a fifth of its armor and takes 6% more damage for each stack. | – |
| Slowed | 4.5 s | 1 | Moves 36% slower. | – |

A new application adds stacks up to the limit and starts the time again. Bleeding takes 12% of weapon damage each second for each stack; it cannot be critical, steal life or trigger equipment. Effects never start other effects.

On Gruk, each effect has one stack. A second use only lengthens it.

| Effect | What it does |
| --- | --- |
| Stance | Takes 32% less damage. |
| Rage | 30% faster, takes 15% more damage. |
| Battle Cry | 15% more damage. |
| Frenzy | 15% faster. |
| Unbreakable | Cannot be staggered or have his guard broken. Takes 20% less damage. |
| Ironwall | Takes 15% less damage. |
| Focused | Abilities cost 20% less stamina. |
| Slowed | Walks 42% slower. |
| Poisoned | Loses health until it wears off. |
| Dodging | Avoids anything that lands. |

## Adding a technique

Add a row in `data-abilities.ts`. Shapes, missiles, bursts, effects, guards and unlocks are fields. Only a new kind of effect needs code, in `StrikeRules.ts` or `performAbility` in the scene.
