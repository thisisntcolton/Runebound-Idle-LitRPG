# Blackroot v0.13 — The Art of War

## Combat rules

Previously, attacks connected automatically inside interaction range. Both scene paths multiplied weapon damage by Combat mastery and food power. Legacy attacks gave the Iron Sword a 5% chance to double damage. Frontier attacks subtracted one quarter of the target’s defense and rounded to whole damage. Incoming legacy damage used 2% per point of armor up to 50%, multiplied by food resistance, and let a shield halve 20% of incoming strikes. The new resolver receives attack and defense statistics, returns one outcome, and leaves animation, sound, loot, and quest reactions to the scene.

- Equal-level hit chance starts at 90%. Add the signed adjustment `contest / (1 + |contest|)`, where contest is 0.003 per level of difference plus accuracy minus evasion divided by 100. Accuracy and evasion each cap at 40. Successful hits roll critical chance separately. Ordinary accuracy caps at 98%, critical chance starts at 5% and caps at 60%, and critical damage defaults to 200%.
- Damage starts with weapon damage times the ability coefficient, then applies additive attack power, the critical multiplier, and a ±10% roll. Physical armor after flat penetration mitigates `armor / (50 + armor)`, capped at 75%. Applicable resistance caps at 65%. Guard and successful blocking reduce the remaining damage. Positive damage rounds to at least one. Life steal uses resolved damage, and tenacity reduces resolved stagger.
- Swing interval is base milliseconds divided by `1 + haste`, with a 280 ms floor. Food, equipment, Combat mastery, and Battle Cry share the attack power budget. Statuses refresh expiration without adding stacks. Shield block, Dodge Roll, and stagger use existing live action state. Boss wind-ups and vulnerable recovery windows have separate timing.
- Basic attacks use the selected target and their weapon’s angle and range. Cleave and Warlord’s Fury select up to three eligible opponents in the frontal arc. Each swing resolves an actor at most once. Physical arrows spend ammunition once per shot and check terrain before impact.

## Weapons and abilities

| Family | Damage across new equipment | Base interval | Range | Arc | Signature |
| --- | ---: | ---: | ---: | ---: | --- |
| Dagger | 7–17 | 580–680 ms | 58 | 68° | Hamstring |
| Sword | 10–24 | 800–850 ms | 70 | 100° | Heavy Strike |
| Axe | 11–28 | 940–1,110 ms | 70 | 105° | Cleave |
| Warhammer | 14–34 | 1,220–1,440 ms | 66 | 86° | Heavy Strike |
| Spear | 9–24 | 900–960 ms | 91 | 56° | Hamstring |
| Greatsword | 17–40 | 1,300–1,580 ms | 78 | 122° | Execute |
| Bow | 8–24 | 960–1,080 ms | 125 | 42° | Hamstring |

Family mastery advances after successful participation in a qualifying victory. Levels 10, 20, 30, 50, 75, and 99 improve effective stats and shorten the family’s signature cooldown by 2% each. The Character Overview shows mastery and lets players manage three equipped abilities, check combat statistics, fletch arrows, and review the current weapon.

| Combat | Ability | Stamina | Cooldown | Effect |
| ---: | --- | ---: | ---: | --- |
| 1 | Basic Attack | By weapon | Swing interval | 100% weapon damage |
| 3 | Heavy Strike | 9 | 4.2 s | 175% damage and increased stagger |
| 5 | Dodge Roll | 8 | 4.2 s | Directional roll and 310 ms evasion |
| 8 | Defensive Stance | 5 | 9 s | Four seconds of damage reduction |
| 12 | Shield Bash | 9 | 6.5 s | 65% damage and interrupt, requires shield |
| 15 | Cleave | 11 | 5.5 s | 115% damage to up to three targets |
| 20 | Orcish Battle Cry | 7 | 26 s | +15% attack damage for 15 seconds |
| 25 | Hamstring | 7 | 7.4 s | 85% damage and a 4.5-second slow |
| 30 | Execute | 10 | 8.4 s | 185% damage against targets below 25% health |
| 40 | Berserker Rage | 11 | 26 s | +30% haste and +15% incoming damage for 9.5 seconds |
| 50 | Second Wind | 0 | 35 s | Restores 25% maximum stamina |
| 75 | Warlord’s Fury | 18 | 21 s | 215% damage and stagger to up to three targets |

## Encounters and equipment

Creature profiles reuse habitat, collision, and spawn definitions. They tune approach, reach, leash, wind-up, recovery, and traits such as block, poison, slowing effects, armor, and tenacity. Frontier wolves, boars, spiders, slimes, skeletons, treants, and archers have named wind-ups. The boss pool rotates through the moves unlocked at 70% and 30% health. An outlined ground shape shows the affected area before impact.

| Encounter | Pattern pool in unlock order |
| --- | --- |
| Bristleback | Tusk Sweep, Bristle Charge, Wild Trample |
| Broodmother | Fang Lunge, Web Trap, Brood Venom, with broodlings in the later fight |
| Copperback Guardian | Hammering Fist, Stonefall, Fault Line |
| Forgotten Sentinel | Watchman’s Cut, Grave Rune, Last Vigil, with watch remnants in the later fight |
| Rabbit King | Killer Leap, Burrow Burst, Final Bite. Challenge the King again from the clearing after the original victory and respawn wait. |

Eligible spawns use 90% normal, 6% large, 3% alpha, 0.9% named, and 0.1% legendary by default. Hornets shift three percentage points from large to normal. Fenrir remains a canonical encounter. The current variant is saved alongside its base creature ID. Named specimens keep the base species’ loot and quest credit.

The gear catalog adds 61 IDs, with 21 weapons, 20 armor pieces, 5 shields, 5 rings, 5 necklaces, and 5 trinkets. There are 32 Smithing and Leatherworking recipes, 8 ordinary drop items, 6 rare-creature drop items, and 15 boss-exclusive items. The boss pools have 3 items for Bristleback, 4 for Broodmother, 3 for Copperback Guardian, 4 for Forgotten Sentinel, and 1 for Rabbit King. These include Ironhide Smiter, Venomfang Dagger, Copperheart Warhammer, Sentinel’s Greatblade, Guardian’s Bulwark, and Kingslayer’s Lucky Foot. The Braided Wolf Fang Necklace and Kingslayer’s Lucky Foot have distinct names from the existing loot records.

The Chronicle’s Bestiary records encounters, variants, victories, recovered loot, combat notes, and kills. Claimable hunting rewards open at 1, 10, 50, 100, 200, and 500 kills. Each reward is recorded against the base creature ID.

## Save migration

The existing `orc-village-v1` key and legacy progression fields remain in use. Missing combat state defaults to zero mastery and arrows, an empty Bestiary, and the default loadout. Existing tracked frontier kills can still be read by the Chronicle. Older active encounters keep their base creature and are treated as normal variants. Existing hand restrictions apply when loading or equipping a bow, greatsword, or warhammer. New accessory slots start empty. Bounded reads discard unknown ability and status IDs and restore valid timers and milestone claims.

## Artwork and verification

Released artwork is reused for the three tiers of each weapon family and for armor and accessories. The five shields need individual transparent 64 × 64 PNG icons with a centered silhouette, nearest-neighbor edges, two pixels minimum outside the silhouette, and no painted rarity frame. The required icon names are `wicker-buckler.png`, `copper-roundguard.png`, `bramble-shield.png`, `ironhide-tower.png`, and `guardians-bulwark.png`.

Gruk’s melee and ranged poses reuse existing sheets. Dedicated bow release, distinct weapon grips, shield raises, and roll directions require transparent PNG sheets with 48 × 56 px cells, four directional banks in Gruk’s existing frame order, no gutters, and the existing foot anchor. Rare encounter silhouettes use existing sprites with tint and scale. The original encounter music and impact audio are reused. Individual new boss soundtrack themes and bespoke weapon foley remain artwork and audio follow-ups.

Verification covers all 39 Blackroot Node suites, 14 responsive viewport cases and a simulated hinge, Blackroot typecheck, and a Vite production build. The local production build was exercised in Chrome on desktop and in touchscreen emulation. The fixtures cover old-save reload, keyboard focus after menus, resource spending for a new bow, arrow travel and held-fire cadence, target selection, touch dodge, boss contact and loot, repeat Rabbit King activation, background and resume, and simulated standalone safe areas.

The neutral-roll fixture verifies the 42-health Forest Wolf against an existing level-11 axe and the 138-health Copperback Guardian against upgraded gear. These are representative encounter checks. Physical iOS or Android testing, extended late-game tuning across all seven weapon families, and full playthroughs of every boss phase remain outstanding.
