# The Blackroot Depths: requirements and roadmap

**Nothing on this page is implemented.** It records what the dungeon needs and which parts the combat work already supports.

## Structure

- Hundreds of layers eventually. First content target: 50. First playable milestone: **layers 1 to 10**.
- Layers 1 to 4 normal; every 5th a mini-boss; every 10th a major boss. A layer divisible by 10 is a major boss only.
- A checkpoint every 5 layers, earned by defeating that layer's boss, and kept in the save.
- Expedition loop: prepare in the village, descend, fight and gather, then return with what was found or push on.
- Rewards and costs run through the existing economy: food, water, repairs, arrows, stones, smithing.

## What is ready

| Need | Status |
| --- | --- |
| Combat separate from any region | `CombatDirector` asks its host about targets, walls and rewards |
| Several enemies at once | One shared enemy record, six roles, groups that take turns; measured to 20 |
| Room progress | An encounter reports activated, reinforced, reset and completed once each; `once` groups never return |
| Difficulty | Six profiles from Trivial to Boss, changing cooperation only |
| New enemies and patterns | Data only |
| Elites and mini-bosses | Variants, poise and patterns exist |
| Pressure on supplies | Stamina, condition and ammunition exist |
| Boss-taught abilities | Works: the Copperback Guardian teaches Earthshatter. A dungeon boss needs one row in `data-armory.ts` |
| Room for rewards | Rarity, modifiers, relics and unique effects are data. Dungeon equipment needs its own source name |

## What must be built

1. ~~More than one main enemy.~~ Done in BR-COMBAT-002B. See [ENCOUNTER_SYSTEM_ARCHITECTURE.md](ENCOUNTER_SYSTEM_ARCHITECTURE.md).
2. **Layer generation.** Seeded by layer number, so a layer is the same after a reload.
3. **Travel.** Regions are fixed numbers 0 to 10, and the save checks that range. Depths need their own location type rather than region 11 onwards.
4. **Save fields.** Deepest layer, checkpoints, current expedition. All optional so old saves load.
5. **Defeat rules.** What is lost, and where Gruk wakes.
6. **Art and sound.** Layer tilesets, entrances, checkpoints, bosses.

## Order

1. ~~**BR-COMBAT-003**, The Art of War.~~ Built on `feature/blackroot-art-of-war`, not yet merged. See [ART_OF_WAR_DESIGN.md](ART_OF_WAR_DESIGN.md). Still open from the original idea: armor condition, and balance from real play.
2. **BR-DEPTHS-001**, layers 1 to 10: generated layers, one mini-boss, one major boss, two checkpoints, expedition loop.
3. Layers 11 to 50, then deeper.

## Decisions needed from the owner

- What an expedition loses on defeat.
- Whether checkpoints are free to use or cost supplies.
- Whether residents can join, or only support from the village.
