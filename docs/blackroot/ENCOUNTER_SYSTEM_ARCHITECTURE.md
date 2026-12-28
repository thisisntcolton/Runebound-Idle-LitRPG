# Encounter system

How Blackroot runs fights with several enemies. Gruk's own side (abilities, blocking, stamina, projectiles) is described in [COMBAT_SYSTEM_ARCHITECTURE.md](COMBAT_SYSTEM_ARCHITECTURE.md) and has not changed in kind.

## Parts

| Part | File | Job |
| --- | --- | --- |
| Battlefield | `systems/Battlefield.ts` | Every enemy on the map: thinking, movement, attacks, chants, guards, arrows, damage and death |
| Encounters | `systems/Encounters.ts` | Groups: who belongs, alarm, reinforcements, leash and reset, completion, return |
| Roles | `data-enemy-roles.ts` | What a grunt, skirmisher, guardian, brute, archer or support does |
| Groups and difficulty | `data-encounters.ts` | Placed groups and the six difficulty profiles |
| Hit shapes | `systems/HitShapes.ts` | Single, cone, sweep, circle and line, for blows that reach several |
| Scene | `scenes/MainScene.ts` | Draws, plays sounds, pays rewards, saves |
| Bench | `data-encounter-bench.ts` | Test groups, in `--mode fixture` builds only |

The rules know nothing about Phaser. They ask a host about walls, sight and Gruk's place, and report what happened as cues. That is why they can be tested in Node and reused in the Depths.

## One enemy record

The old scene stored a main enemy, helpers and legacy enemies differently. All are now a `Foe` with its own health, timers, role, route, mood and guard. Village raiders keep their own saved system and join the fight as targets.

`mood` is one of unaware, watching (a faction at peace), engaged or returning.

## Clock

The battlefield advances in slices of at most 32 ms on its own clock, and at most 250 ms per frame. Menus, dialogs, a hidden tab and region changes stop it. A blow therefore lands after the same fighting time at any frame rate, and nothing lands behind a menu.

## Thinking and moving

- Fighting enemies decide every 96 ms, resting group members every 224 ms and a lone creature every 64 ms, spread over time.
- Melee enemies take places around Gruk; those without a turn circle further out. Skirmishers prefer his back. Archers and supports keep a distance and look for a clear line.
- Bodies push each other apart without passing through walls.
- At most two route searches start per slice.
- There is no spatial grid. Twenty enemies make 190 pairs, which costs less than keeping a grid.

## Taking turns

A difficulty profile limits how many enemies wind up at once, the time between two starts and the time between two landings. Whoever waited longest goes next. Warnings stay readable in a crowd because of this, not because enemies got weaker.

## Life of an encounter

1. **Dormant.** Members rest or patrol.
2. **Active.** Gruk is seen, or one is struck. The alarm reaches linked members within `alarm`.
3. **Reinforcements**, if defined, arrive once.
4. **Reset** when all members have gone home. Survivors heal. The fallen stay down.
5. **Complete** when everyone, reinforcements included, is down.
6. **Return** as a whole after `respawn`, once Gruk is 150 pixels away or enters the map again.

`changes` reports `activated`, `reinforced`, `reset` and `completed`, each once. A dungeon room can open its door on `completed`; `respawn:{kind:'once'}` already exists for rooms.

## Factions

A group with a `faction` follows that faction's standing. Goblins at Neutral only watch. From Unfriendly they attack at 60% of the usual sight distance, at Hostile the full distance, at Hated 120%. Striking one goblin rouses its own group at any standing. A peaceful enemy is never chosen or caught by a wide blow unless the player picks it.

## Rewards

Each member pays its creature's usual experience and loot once, when it dies. The save records its slot at that moment. There is no bonus for clearing a group.

## Save

One optional field: `wild.encounters`, for example `{"goblin-watchfire":{"down":["bow"],"until":1798492113921}}`. No version change or migration. Unknown groups and slots are dropped on loading. The released build ignores the field and keeps it.

## Adding a group

Add an entry to `encounters`. Keep ids and slots for good, because saves refer to them. The test "placed encounters are well formed" checks entrances and people. Then run `node test/orc-encounter-balance.cjs`.

## Relation to `feature/blackroot-v017-age-of-adventure`

Audited, not merged. It has three commits from merge base `86edccc` (30 files, +702/−45): sub-stepped walking, facing, camera zoom, depth sorting and canopy, plus gathering feedback and preferences.

- **Conflicts:** it rewrites `Player.move`, `swing`, `flinch` and `cancelSwing`, and edits the same parts of `MainScene.ts`. The current versions carry block pacing, wind-ups and guard breaks that the older branch does not know.
- **Worth adopting later:** the pure helpers in `AdventureMovement.ts` (`walkPosition`, `movementFacing`, `actorDepth`) and `WorldInteraction.ts`.
- **Recommendation:** port those helpers in a small branch of their own. Do not merge the old branch.
