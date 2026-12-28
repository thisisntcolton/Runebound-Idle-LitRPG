# Integration notes

Branch `feature/blackroot-art-of-war`, started from `7cd81fe` (the live version at the time).

## New files

| File | Holds |
| --- | --- |
| `data-stats.ts`, `data-effects.ts`, `data-armory.ts` | Statistics and limits, lasting effects, modifiers, relics, lessons, manuals |
| `systems/CombatStats.ts` | Named sources of every statistic |
| `systems/EffectBoard.ts` | Effects on one enemy |
| `systems/StrikeRules.ts` | How a blow changes with its target |
| `systems/GearTraits.ts` | Rarity, tempering, relics |
| `systems/GearInspection.ts` | Item facts and comparison |
| `ui/AbilityBook.ts`, `ui/StatSheet.ts`, `ui/GearCard.ts`, `art-of-war.css` | Screens |

## Shared files that changed

Enemy decisions, movement, group rules and encounter data are untouched.

| File | Change | Why |
| --- | --- | --- |
| `Battlefield.ts` | `slowUntil` became `effects`; optional host call `bleed` | Bleeding and broken armor need a place on the enemy |
| `Encounters.ts` | A reset clears `effects` | Follows from the above |
| `CombatDirector.ts` | Weapon checks, wood as ammunition, bursts, guard techniques; optional host calls `wood`, `takeWood` | Techniques |
| `Fighter.ts` | Several blows in one action; perfect window per guard | Double Slash, Frenzy, Whirlwind, Deflection |
| `CombatResolver.ts` | New optional statistics. No formula changed | Statistics |
| `Guard.ts`, `Durability.ts` | Guard strength; durability follows the item's present rarity | Modifiers |
| `SaveSystem.ts` | Health and stamina may load above 100, up to the equipment limits | Hale and Enduring items |
| `MainScene.ts` | Wiring and menus | |

Another branch that uses `foe.slowUntil` must call `foe.effects.apply('slow', now, {duration})` instead.

## Save

The key stays `orc-village-v1`. New fields sit in `wild.progression.combat`: `art`, `learned`, `taught`, `feats`, `searches`, `sets`, `set`, `traits`, `scrap`. All are optional when loading. `art: 1` marks a save whose one-time change (mace mastery) is done.

**Rolling back:** the previous version loads a new save, but drops these fields and any of the ten new items as soon as it saves. Techniques, modifiers and relics would then be lost. Rolling back after players have used the new version therefore needs a plan first.

## For the dungeon milestone

- Boss-taught techniques: add a manual row with `taught: 'boss'` and the creature's id, or use `{depths: layer}` as an unlock until the layer exists.
- Dungeon-only equipment: add a new `GearSource`. `rollWarGear` draws only from the source it is asked for, so nothing leaks into early loot.
- Enemies with real armor would give penetration and Stonebreaker more to do.

## Before merging

1. Compare with `main` for changes in the shared files above.
2. Run the Node tests and the seven Blackroot browser suites.
3. Play a fight on a real phone. That has not been done.
