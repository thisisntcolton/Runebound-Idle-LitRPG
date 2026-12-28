# Into the Depths: combat design (BR-COMBAT-001 and 002)

Four abilities, timed blows, a guard that matters, and enemies that show what they are about to do. Blackroot stays bright and stylised; only the way it plays moves towards an action RPG. Values are in [COMBAT_BALANCE_REFERENCE.md](COMBAT_BALANCE_REFERENCE.md), code structure in [COMBAT_SYSTEM_ARCHITECTURE.md](COMBAT_SYSTEM_ARCHITECTURE.md).

## What was there before

Base: `main` at `1f90d4f`.

| Area | Before | Now |
| --- | --- | --- |
| Hits | Landed the moment the key went down, on a locked target in range | Land after a windup, on whoever is in reach and in front |
| Action bar | Attack plus three slots, dodge, block, target and clear; seven buttons on phones | Four slots, with dodge, target and free aim as small extras |
| Block | Shields only; raised a dice-roll chance | Any implement; directional, held, costs stamina and condition |
| Stamina | Never returned during a fight | Three quarters of combat stamina returns after a breath |
| Durability | Did not exist | Shield, weapon and axe wear; broken items wait for repair |
| Goblins, bandits, Goblin King | Hit after 300 ms without a warning | Marked, readable patterns |
| Menus | An enemy blow could land the moment a menu closed | Every combat clock waits while a menu is open |

## Controls

| Action | Desktop | Touch |
| --- | --- | --- |
| Move | WASD or arrows | Joystick |
| Slot 1 to 4 | 1 to 4, or click | Large button and the three around it |
| Block | Hold 4 | Hold |
| Light attack | Also Space / Interact on an enemy | Large button |
| Dodge, next target, free aim | V, T, Y | Buttons under the target's name |
| Aim | Nearest enemy ahead; a mouse moved in the last three seconds points the way; click an enemy to choose it | Nearest enemy ahead, within reach |

All keys can be changed in Settings. Number keys do nothing while typing, in menus or in the village (except during a raid). Gruk stays on the enemy he is fighting until it falls, leaves his reach or he turns away.

## The four starting abilities

- **Light Attack**: quick; hold to keep swinging.
- **Heavy Attack**: 2.25 times a light blow. Staggers, breaks guards, and does 25% more while an enemy recovers. Gruk is slow and exposed during the windup, and a heavy enemy blow interrupts it.
- **Throw Rock**: uses one carried stone, taken when it leaves the hand. An interrupted throw keeps the stone.
- **Block**: hold. Uses shield, then weapon, then tool, then bare arms. It covers the front only. Raise it within 180 ms of a blow for a **perfect block**: far less damage, stamina and wear, and the attacker staggers. Without enough stamina the guard **breaks**.

Any four different abilities can be equipped from Character → Combat loadout, outside combat. All ten earlier abilities remain and keep their unlock levels, except that Heavy Attack is now available from level 1.

## Enemies

Every pattern has a windup shown on the ground that fills as the blow approaches, then a recovery in which the enemy is open. Creatures work through a fixed order, so a fight can be learned: a goblin slashes twice, then winds up an overhead smash. Alpha, named and legendary specimens add a slam. Goblins, bandits and skeletons sometimes raise a guard, which only guard-breaking blows get through. Bosses cannot be interrupted. Enemy health was not raised.

## Decisions where the brief met existing systems

1. **Damage per swing.** Weapon damage was balanced for about one swing a second. At 550 ms, fights lasted half as long and bosses fell in 5 to 7 seconds. Uncooled attacks therefore carry 65% of listed weapon damage. Light to heavy stays 1 : 2.25.
2. **Weapon speed and stamina.** 550 ms / 3 stamina and 1350 ms / 12 stamina hold for a weapon of ordinary weight; the weapon's own speed and stamina cost scale both.
3. **Shield block chance** became lower guard stamina, so better shields keep their worth.
4. **Economy.** The gathering axe can always be repaired, for free if there is no wood, because wood needs an axe. Patching away from a smithy stops at 50%.
5. **First stones.** A new game starts with five carried stones, since the first pickaxe costs 200 wood. Existing saves are given nothing.
6. **Unmerged work.** `feature/blackroot-v017-age-of-adventure` also changes movement and Player and was left alone. Expect conflicts there. `feature/blackroot-v016-war-of-the-tribes` is an older faction content pack.

## Limits

- Throwing, shooting and guarding have no drawings yet. Gruk leans and a pale arc marks the guard. These are placeholders: see [COMBAT_ASSET_REQUIREMENTS.md](COMBAT_ASSET_REQUIREMENTS.md).
- Double Slash, Rend and other advanced abilities are not implemented. The definitions can hold them.
- Crossbows have handling values but no item.
- Touch was tested in Chromium's emulation, not on physical devices.
