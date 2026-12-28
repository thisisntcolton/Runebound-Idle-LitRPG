# Combat system architecture

Rules decide, the scene answers questions about the world, and presentation shows what happened. The rules run in Node without Phaser.

```
keyboard ─ InputSystem ─┐                         ┌─ CombatHud (slots, banner)
touch ──── CombatHud ───┴─ press/release ─ CombatDirector ─ cues ─ MainScene ─ Player, CombatEffects, sound
                                              │
             Fighter · Targeting · Guard · Projectiles · Durability · CombatResolver · CombatLoadout
```

| File (`src/orcvillage/`) | Responsibility |
| --- | --- |
| `data-abilities.ts` | Ability and weapon-handling definitions, all player tuning |
| `data-combat-enemies.ts` | Enemy profiles, patterns, variants |
| `systems/CombatDirector.ts` | Slots, input, stamina, attacks, projectiles, incoming blows |
| `systems/Fighter.ts` | State machine: idle, windup, active, recovery, blocking, guard broken, staggered, dead |
| `systems/Targeting.ts` | Who is ahead, and turning |
| `systems/Guard.ts` | What Gruk strikes and guards with, and what a blocked blow costs |
| `systems/Projectiles.ts` | Flight for both sides: speed, range, radius, piercing, collision |
| `systems/Durability.ts` | Wear, thresholds, repair prices |
| `systems/EnemyTactics.ts` | Poise, stagger, enemy guards |
| `systems/CombatProgress.ts` | Saved combat state, unlocks, equipping |
| `systems/CombatResolver.ts` | Unchanged: hit chance, critical hits, armor, resistance |
| `assets/CombatEffects.ts` | Numbers, guard arc, missiles, warnings, hit-stop, shake |
| `ui/CombatHud.ts`, `combat.css` | One set of controls with a desktop and a touch layout |

## Rules worth keeping

- **Time.** The director advances in 8 ms slices, so 4 ms and 200 ms frames give the same fight.
- **One blow, one hit.** Damage is applied from the fighter's single `strike` event. A projectile remembers whom it struck.
- **Hit-stop is a picture.** It freezes drawing only.
- **Letting go.** `reset()` ends every held control. Blur, menus, travel, defeat and leaving combat all call it.
- **Pausing.** `MainScene.updateCombat` moves enemy clocks along while a window is open.
- **Rewards.** Kill experience, mastery, loot and factions use the existing code. Thrown rocks give no weapon mastery.

## Adding things

- **An ability:** add an entry to `combatAbilities` with id, name, description, icon, unlock, stamina, cooldown, timing, targeting, animation and sound. Strikes and throws need nothing else. A new self effect also needs a branch in `MainScene.performAbility`.
- **An unlock:** `unlock` accepts a Combat level, weapon mastery, or being taught by a trainer, boss or manual. The last has no source in the game yet.
- **A weapon family:** add a row to `weaponStyles`, and `styleOverrides` for a single unusual item.
- **A thrown weapon:** add a `projectile` with another ammunition kind and extend `ammoIssue` and `land` in the director. Piercing already works.
- **An enemy pattern:** add it to the creature's list. `missile: true` turns the warning into a flying shot.

## Saves

The save key and version are unchanged. `wild.progression.combat` gains three optional fields:

| Field | Meaning | Missing or damaged |
| --- | --- | --- |
| `slots` | Four different ability ids | The four starting abilities; unknown or repeated ids are replaced |
| `wear` | Share of condition used, by item id | Undamaged |
| `breath` | Combat stamina still to return | 0 |

The old `loadout` stays in the save. The release that is live now (`1f90d4f`) reads a new save, ignores the new fields and keeps its own ability choices.
