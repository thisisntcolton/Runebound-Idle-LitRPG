# Progression balance

Simulated with `node test/orc-art-of-war-balance.cjs`, which uses the game's own rules. Part names (`new`, `early`, `intermediate`, `advanced`, `max`, `techniques`, `defence`, `modifiers`) print one table. The dice are seeded, so results repeat.

**What it leaves out:** Gruk and the enemy stand still. Reach, safety at a distance, enemy guards and food are not counted. Real play has not been measured.

Each fight uses the best weapon of that stage, up to three techniques that beat light attacks on one enemy, and rests when out of breath. "Armor 22" is against a skeleton. Maximum level includes three modifiers on the weapon.

### New: Combat 1, mastery 1, enemy armor 2, 55 health

| Family | Weapon | Techniques | Light only | Sustained | First 6 s | Per stamina | Armor 22 | Time to defeat | Stagger /s | Minutes to break | Of average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dagger | Flint Dirk | – | 9.7 | 9.7 | 12.8 | 2.35 | 6.8 | 4.8 s | 68 ms | 8 | 0.98 |
| sword | Settler’s Sabre | – | 10.0 | 9.8 | 14.0 | 2.08 | 7.1 | 4.0 s | 88 ms | 8 | 0.99 |
| axe | Ridge Axe | – | 10.3 | 10.3 | 13.8 | 2.34 | 7.4 | 4.3 s | 88 ms | 9 | 1.04 |
| warhammer | Quarry Maul | – | 10.1 | 10.1 | 12.4 | 2.17 | 7.1 | 4.0 s | 95 ms | 8 | 1.02 |
| spear | Reed Pike | – | 8.9 | 8.7 | 10.9 | 1.88 | 6.3 | 4.9 s | 78 ms | 8 | 0.88 |
| greatsword | Forge Greatsword | – | 11.3 | 11.4 | 15.0 | 2.13 | 8.6 | 3.3 s | 69 ms | 12 | 1.15 |
| bow | Willow Shortbow | – | 7.3 | 7.2 | 9.0 | 1.68 | 5.4 | 5.8 s | 48 ms | 15 | 0.73 |
| mace | Iron Mace | – | 10.3 | 10.3 | 12.8 | 2.41 | 7.8 | 4.3 s | 109 ms | 11 | 1.04 |
| crossbow | Yew Crossbow | – | 11.5 | 11.5 | 10.7 | 2.49 | 8.9 | 4.9 s | 72 ms | 21 | 1.16 |

### Early: Combat 10, mastery 6, enemy armor 2, 110 health

| Family | Weapon | Techniques | Light only | Sustained | First 6 s | Per stamina | Armor 22 | Time to defeat | Stagger /s | Minutes to break | Of average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dagger | Iron Stiletto | doubleSlash, rend | 16.4 | 20.6 | 29.2 | 4.02 | 15.7 | 4.2 s | 73 ms | 10 | 1.58 |
| sword | Settler’s Sabre | doubleSlash, rend | 9.9 | 12.6 | 16.7 | 2.26 | 9.7 | 6.6 s | 87 ms | 10 | 0.97 |
| axe | Ridge Axe | doubleSlash, rend | 10.2 | 14.4 | 18.2 | 2.69 | 11.1 | 6.0 s | 87 ms | 10 | 1.11 |
| warhammer | Quarry Maul | – | 9.9 | 10.1 | 12.8 | 2.15 | 7.5 | 9.2 s | 96 ms | 9 | 0.77 |
| spear | Reed Pike | rend | 8.7 | 11.1 | 13.0 | 2.16 | 8.5 | 8.1 s | 74 ms | 9 | 0.85 |
| greatsword | Forge Greatsword | doubleSlash, rend | 11.3 | 14.1 | 20.5 | 2.41 | 10.8 | 5.6 s | 61 ms | 17 | 1.09 |
| bow | Willow Shortbow | shortbow | 7.4 | 8.8 | 12.1 | 1.74 | 6.2 | 9.3 s | 50 ms | 14 | 0.68 |
| mace | Iron Mace | – | 10.0 | 10.6 | 13.8 | 2.50 | 7.9 | 7.9 s | 111 ms | 12 | 0.82 |
| crossbow | Yew Crossbow | crossbowShot | 11.4 | 14.6 | 16.6 | 2.51 | 10.5 | 6.4 s | 134 ms | 27 | 1.12 |

### Intermediate: Combat 25, mastery 14, enemy armor 4, 260 health

| Family | Weapon | Techniques | Light only | Sustained | First 6 s | Per stamina | Armor 22 | Time to defeat | Stagger /s | Minutes to break | Of average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dagger | Hunter’s Fang | doubleSlash, rend, pierce | 18.3 | 22.2 | 31.9 | 4.13 | 18.2 | 7.8 s | 72 ms | 15 | 1.04 |
| sword | Blackroot Falchion | doubleSlash, rend, pierce | 17.4 | 22.0 | 31.3 | 3.84 | 17.8 | 8.6 s | 81 ms | 17 | 1.04 |
| axe | Pitchbound Cleaver | doubleSlash, rend, crushing | 17.4 | 26.6 | 33.2 | 4.58 | 21.9 | 8.0 s | 123 ms | 18 | 1.25 |
| warhammer | Stonebreaker | crushing | 17.0 | 21.0 | 24.3 | 3.70 | 16.8 | 10.7 s | 157 ms | 13 | 0.99 |
| spear | Iron Glaive | rend, pierce | 16.0 | 21.0 | 25.3 | 3.86 | 17.3 | 10.0 s | 67 ms | 16 | 0.99 |
| greatsword | Ashguard Blade | doubleSlash, rend, crushing | 17.6 | 20.1 | 32.4 | 3.45 | 16.9 | 7.3 s | 74 ms | 25 | 0.94 |
| bow | Briarwood Longbow | shortbow, pierce | 13.4 | 16.9 | 22.4 | 3.13 | 13.0 | 12.7 s | 49 ms | 26 | 0.79 |
| mace | Flanged Mace | crushing | 16.9 | 19.6 | 22.4 | 3.87 | 17.4 | 10.7 s | 162 ms | 15 | 0.92 |
| crossbow | Siege Arbalest | crossbowShot, pierce | 18.8 | 21.8 | 27.5 | 3.79 | 18.9 | 9.4 s | 119 ms | 41 | 1.03 |

### Advanced: Combat 50, mastery 35, enemy armor 6, 520 health

| Family | Weapon | Techniques | Light only | Sustained | First 6 s | Per stamina | Armor 22 | Time to defeat | Stagger /s | Minutes to break | Of average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dagger | Venomfang Dagger | doubleSlash, rend, frenzy | 29.1 | 35.7 | 57.5 | 6.37 | 35.3 | 9.4 s | 78 ms | 16 | 1.17 |
| sword | Hollow Oath | doubleSlash, rend, frenzy | 23.2 | 27.2 | 48.0 | 4.74 | 22.4 | 14.4 s | 81 ms | 23 | 0.89 |
| axe | Bloodroot Cleaver | doubleSlash, rend, frenzy | 22.3 | 33.4 | 44.5 | 5.83 | 28.5 | 11.7 s | 89 ms | 24 | 1.10 |
| warhammer | Copperheart Warhammer | crushing, earthshatter | 23.8 | 25.6 | 33.3 | 4.45 | 25.1 | 14.7 s | 167 ms | 25 | 0.84 |
| spear | Antler Lance | rend, pierce | 24.5 | 32.5 | 42.1 | 5.76 | 27.5 | 14.0 s | 76 ms | 17 | 1.07 |
| greatsword | Sentinel’s Greatblade | doubleSlash, rend, crushing | 28.5 | 34.4 | 55.4 | 5.95 | 31.3 | 10.1 s | 72 ms | 42 | 1.13 |
| bow | Moonbranch Bow | shortbow, piercingBolt, pierce | 23.5 | 31.1 | 49.7 | 5.31 | 25.0 | 13.7 s | 50 ms | 36 | 1.02 |
| mace | Marrowknock | crushing, earthshatter | 23.5 | 28.4 | 35.5 | 4.91 | 24.4 | 15.8 s | 215 ms | 20 | 0.93 |
| crossbow | Windpiercer | crossbowShot, piercingBolt, explosiveBolt | 25.7 | 26.1 | 39.7 | 4.44 | 23.1 | 13.0 s | 133 ms | 63 | 0.86 |

### Max: Combat 99, mastery 99, enemy armor 6, 900 health

| Family | Weapon | Techniques | Light only | Sustained | First 6 s | Per stamina | Armor 22 | Time to defeat | Stagger /s | Minutes to break | Of average |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| dagger | Venomfang Dagger | doubleSlash, rend, frenzy | 39.8 | 46.4 | 73.8 | 8.04 | 45.4 | 15.7 s | 83 ms | 20 | 1.20 |
| sword | Hollow Oath | doubleSlash, rend, frenzy | 29.8 | 33.8 | 60.9 | 5.79 | 28.0 | 20.4 s | 86 ms | 25 | 0.87 |
| axe | Bloodroot Cleaver | doubleSlash, rend, frenzy | 30.2 | 42.1 | 60.7 | 7.25 | 35.9 | 17.0 s | 92 ms | 26 | 1.08 |
| warhammer | Copperheart Warhammer | crushing, earthshatter | 30.2 | 32.0 | 44.8 | 5.54 | 30.1 | 21.9 s | 189 ms | 27 | 0.82 |
| spear | Antler Lance | rend, pierce | 33.0 | 40.2 | 56.3 | 6.96 | 34.3 | 20.1 s | 80 ms | 23 | 1.04 |
| greatsword | Sentinel’s Greatblade | doubleSlash, rend, crushing | 37.3 | 42.5 | 67.6 | 7.33 | 38.1 | 14.0 s | 79 ms | 42 | 1.10 |
| bow | Moonbranch Bow | shortbow, piercingBolt, pierce | 32.0 | 40.3 | 65.3 | 7.00 | 34.0 | 20.0 s | 50 ms | 47 | 1.04 |
| mace | Marrowknock | crushing, earthshatter | 32.1 | 36.1 | 47.5 | 6.28 | 30.6 | 21.0 s | 229 ms | 24 | 0.93 |
| crossbow | Windpiercer | crossbowShot, piercingBolt, explosiveBolt | 33.1 | 35.8 | 52.2 | 6.03 | 31.8 | 17.2 s | 151 ms | 85 | 0.92 |

## Techniques

Damage gained at maximum level by adding one technique to light attacks:

| Technique | With | One enemy | First 6 s | Three enemies |
| --- | --- | --- | --- | --- |
| Double Slash | dagger | +7% | +18% | +10% |
| Rend | dagger | +13% | +17% | +16% |
| Piercing Strike | dagger | +2% | +13% | −2% |
| Blood Cleave | sword | −5% | +8% | +29% |
| Frenzy | dagger | +3% | +14% | +2% |
| Crushing Blow | axe | +21% | +10% | +22% |
| Ground Slam | warhammer | +8% | +13% | +39% |
| Whirlwind | sword | −10% | +7% | +16% |
| Earthshatter | warhammer | +1% | −1% | +28% |
| Shortbow Shot | bow | +17% | +19% | +16% |
| Crossbow Shot | crossbow | +18% | +58% | +20% |
| Piercing Bolt | bow | +6% | +18% | +7% |
| Explosive Bolt | crossbow | +7% | +13% | +29% |

A minus on one enemy is intended for Blood Cleave and Whirlwind: they pay against groups. Piercing Strike and Frenzy give little here; they are chosen for armor and for the speed that follows.

## Guarding

One ordinary blow of 20, not perfectly timed, at Combat 25:

| Guard | Technique | Damage taken of 20 | Stamina | Wear |
| --- | --- | --- | --- | --- |
| dagger | Block | 12 | 26.0 | 2.40 |
| dagger | Iron Guard | 9 | 17.4 | 2.40 |
| sword | Block | 12 | 19.1 | 2.10 |
| sword | Iron Guard | 9 | 12.8 | 2.10 |
| axe | Block | 12 | 24.0 | 2.40 |
| axe | Iron Guard | 9 | 16.1 | 2.40 |
| warhammer | Block | 9 | 21.0 | 1.80 |
| warhammer | Iron Guard | 7 | 14.1 | 1.80 |
| spear | Block | 12 | 22.0 | 2.10 |
| spear | Iron Guard | 9 | 14.7 | 2.10 |
| greatsword | Block | 9 | 21.0 | 1.80 |
| greatsword | Iron Guard | 7 | 14.1 | 1.80 |
| bow | Block | 15 | 30.0 | 4.50 |
| bow | Iron Guard | 11 | 20.1 | 4.50 |
| mace | Block | 12 | 23.0 | 2.10 |
| mace | Iron Guard | 9 | 15.4 | 2.10 |
| crossbow | Block | 14 | 28.0 | 3.75 |
| crossbow | Iron Guard | 11 | 18.8 | 3.75 |
| shield: shield | Block | 3 | 11.3 | 0.75 |
| shield: shield | Iron Guard | 2 | 7.6 | 0.75 |
| shield: war.ironwall-bulwark | Block | 3 | 10.0 | 0.75 |
| shield: war.ironwall-bulwark | Iron Guard | 2 | 6.7 | 0.75 |

## Modifiers

| Family | Plain | Three modifiers | Gain |
| --- | --- | --- | --- |
| dagger | 40.8 | 45.1 | +10% |
| sword | 30.6 | 33.6 | +10% |
| axe | 37.8 | 42.5 | +12% |
| warhammer | 28.2 | 32.6 | +15% |
| spear | 36.5 | 38.5 | +6% |
| greatsword | 37.7 | 40.9 | +9% |
| bow | 33.5 | 39.6 | +18% |
| mace | 32.2 | 36.5 | +13% |
| crossbow | 29.8 | 36.0 | +21% |

Bows and crossbows gain more because Far-flung is made for them. Without modifiers the crossbow is level with the warhammer at the bottom, and pays for its distance in damage.

## Decisions

- **Enemy armor is low.** Most enemies have 0 to 6, skeletons 22. Changing enemies was outside this milestone, so broken armor also raises damage taken by 6% per stack, and Windpiercer passes through one more enemy.
- **Warhammer** stamina went from 5 to 4 a swing. It ran out of breath and trailed every family.
- **Mace** is new and takes the club. It deals average damage and has the most stagger.
- **Crossbow** damage was lowered twice while tuning. It has the longest reach and few, heavy shots.
- **Venomfang Dagger** leads at high level because its venom ignores armor. It did so before this version. Slimes, treants and skeletons resist venom.
- **Three modifiers** are worth about 8 to 12% in close combat, up to 22% at range. Skill, technique and weapon type matter more.
- The first fights are unchanged: `test/orc-early-combat.test.cjs` still holds its original time limits.
