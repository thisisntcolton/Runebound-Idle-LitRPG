# Combat art requests

For the artist producing Blackroot's original art. The game runs without any of these: each item replaces a temporary stand-in. Please do not redesign Gruk. Match `public/assets/blackroot/living/gruk/`, especially `gruk-axe-attack.png` and `gruk-club.png`.

## Shared format for Gruk's sheets

| | |
| --- | --- |
| File | PNG, 256 × 288, transparent background, no soft edges or baked shadow |
| Frame | 64 × 72 pixels, 4 columns × 4 rows |
| Rows | South, west, east, north, from the top |
| Columns | Frames 1 to 4 from the left |
| Anchor | Centre of the feet at pixel (32, 64) of every frame, the same point as in `gruk-axe-attack.png` |
| Size | Gruk's body the same height as in the existing sheets |
| Folder | `public/assets/blackroot/living/gruk/` |
| Timing | The game sets it. Frame 3 must be the moment of contact or release |

## Priority 1: Gruk

| ID | File | Purpose | Frames | Timing at ordinary speed | Now shown as |
| --- | --- | --- | --- | --- | --- |
| BR-CA-01 | `gruk-guard-shield.png` | Holding a shield towards the enemy | 1 raise, 2 hold, 3 hold with small breath, 4 blow absorbed | Raise 110 ms, then held | Leaning body and a pale arc |
| BR-CA-02 | `gruk-guard-weapon.png` | Guarding with a weapon or axe held across the body | As above | As above | Same |
| BR-CA-03 | `gruk-throw.png` | Throwing a fist-sized stone overarm | 1 reach back, 2 full windup, 3 release with empty hand, 4 follow-through | 200 ms to release, 380 ms after | Leaning body |
| BR-CA-04 | `gruk-heavy.png` | Two-handed overhead blow, clearly slower and larger than the light attack | 1 lift, 2 held high, 3 impact, 4 recovering low | 620 ms to impact, 730 ms after | Light attack played slowly with a lean |
| BR-CA-05 | `gruk-guard-break.png` | Guard knocked aside | 1 jolt, 2 arms wide, 3 stagger, 4 regaining balance | 1200 ms | Hurt colours and text |

## Priority 2: weapons and enemies

| ID | File | Purpose | Format |
| --- | --- | --- | --- |
| BR-CA-06 | `gruk-bow.png` | Draw and release a bow | Shared Gruk format; 3 is the release |
| BR-CA-07 | `gruk-slash.png` | Sword and dagger attack; swords currently use the axe drawing | Shared Gruk format; 3 is contact |
| BR-CA-08 | `goblin-scout-attack.png`, `bandit-cutthroat-attack.png`, `goblin-archer-attack.png` | Windup and strike | 4 × 4, frame and scale of each creature's existing walk sheet; 1 and 2 windup, 3 contact, 4 recovery. Folder `living/creatures/` |
| BR-CA-09 | `goblin-scout-guard.png`, `bandit-cutthroat-guard.png`, `restless-skeleton-guard.png` | Raised guard | 1 column × 4 rows, otherwise as BR-CA-08 |

## Priority 3: effects and controls

Folder `public/assets/blackroot/beyond/advanced/` for effects and `public/assets/blackroot/beyond/icons/abilities/` for icons.

| ID | File | Purpose | Format |
| --- | --- | --- | --- |
| BR-CA-10 | `thrown-rock.png` | Stone in flight | 4 frames of 16 × 16 in a row, one full turn; centre anchor; one direction |
| BR-CA-11 | `arrow.png`, `goblin-arrow.png` | Arrows in flight | One 24 × 8 frame pointing right; centre anchor; the game rotates it |
| BR-CA-12 | `perfect-block.png` | Bright flash for a perfect block | 5 frames of 48 × 48 in a row, 260 ms in all; centre anchor |
| BR-CA-13 | `guard-break.png` | Splintering burst | 5 frames of 48 × 48 in a row, 300 ms in all; centre anchor |
| BR-CA-14 | `light-attack.png`, `heavy-attack.png`, `throw-rock.png`, `block.png` | Ability icons, readable at 28 pixels | 32 × 32 each, transparent, no frame |
| BR-CA-15 | `slot-round.png`, `slot-round-pressed.png` | Rim for the round touch buttons, matching the bronze menus | 192 × 192 with an empty transparent centre at least 132 pixels wide |

## Priority 4: fights with several enemies

Groups are readable without these, but enemies in one group now differ mainly by behaviour. All creature sheets go in `public/assets/blackroot/living/creatures/` and share this format:

| | |
| --- | --- |
| File | PNG, 128 × 128, transparent background, no soft edges or baked shadow |
| Frame | 32 × 32 pixels, 4 columns × 4 rows |
| Rows | South, west, east, north, from the top |
| Anchor and size | Centre of the feet at pixel (16, 30) of every frame; body height as in the existing walk sheet (27 pixels for goblins, bandits and undead, 20 for the rat, 17 for the wolf) |
| Attack columns | 1 and 2 windup, 3 contact or release, 4 recovery |
| Timing | The game stretches frames 1 and 2 over the warning time below |

Some walk sheets have only two rows (128 × 64). The new sheets need all four, because group members attack from every side.

| ID | File | Purpose | Warning before contact |
| --- | --- | --- | --- |
| BR-CA-16 | `goblin-warrior-guard.png` | Guardian behind a raised shield: 1 raise, 2 hold, 3 blow absorbed, 4 shield knocked aside | Held 1300 ms |
| BR-CA-17 | `goblin-warrior-attack.png` | Shield shove or short cut | 600–640 ms |
| BR-CA-18 | `bandit-enforcer-attack.png` | Brute's wide overhead swing. Frame 2 must read as "about to fall" from far away | 950–1050 ms |
| BR-CA-19 | `goblin-scavenger-chant.png` | Support with raised hands: 1 lift, 2 and 3 loop, 4 broken off by a hit | 1300 ms |
| BR-CA-20 | `goblin-salvekeeper-walk.png` | The support goblin's own look: pouch and staff, recognisable by outline | Walk cycle |
| BR-CA-21 | `bandit-bowman-walk.png`, `bandit-bowman-attack.png` | Bandit with a bow | 800 ms |
| BR-CA-22 | `bone-archer-walk.png`, `bone-archer-attack.png` | Skeleton with a bow | 800 ms |
| BR-CA-23 | `restless-skeleton-attack.png` | Skeleton guardian's cut; its guard is BR-CA-09 | 600–640 ms |
| BR-CA-24 | `barrow-ghoul-walk.png`, `barrow-ghoul-attack.png` | Elite ghoul. Larger silhouette than `grave-ghoul`, still within 32 × 32 | 950–1050 ms |
| BR-CA-25 | `forest-wolf-lunge.png` | Quick bite | 360 ms |
| BR-CA-26 | `giant-rat-attack.png` | Quick bite | 360–820 ms |

Effects and markers, in `public/assets/blackroot/beyond/advanced/`:

| ID | File | Purpose | Format | Now shown as |
| --- | --- | --- | --- | --- |
| BR-CA-27 | `rally.png` | Rallied enemies, drawn over the head | 4 frames of 16 × 16 in a row, looping at 600 ms; centre anchor | Orange edge on the health bar |
| BR-CA-28 | `mend.png` | Rising light on a mended friend | 5 frames of 32 × 32 in a row, 500 ms in all; anchor at the bottom centre | Text |
| BR-CA-29 | `alarm.png` | Mark over an enemy that has just seen Gruk | 3 frames of 16 × 16 in a row, 350 ms in all; anchor at the bottom centre | "!" as text |
| BR-CA-30 | `elite-mark.png` | Small emblem beside an elite's health bar | One 12 × 12 image | Gold edge and ★ |

Current look: `docs/blackroot/art-of-encounters-screenshots/`.

## Priority 5: techniques, weapons and relics

Every technique works today with existing poses and drawn shapes. These replace the stand-ins. The code change for each is one line in the place named.

Gruk's sheets use the shared Gruk format above: 256 × 288, 4 columns × 4 rows of 64 × 72, feet at (32, 64), folder `public/assets/blackroot/living/gruk/`. They are registered in `src/orcvillage/data-living-motion.ts` and chosen in `presentCombat` in `src/orcvillage/scenes/MainScene.ts`.

| ID | File | Purpose | Frames | Timing at ordinary speed | Now shown as |
| --- | --- | --- | --- | --- | --- |
| BR-CA-31 | `gruk-flurry.png` | Double Slash and Frenzy | 1 cut left, 2 cut right, 3 cut through, 4 recover | 170 ms windup, 240 to 420 ms of cuts, 300 ms after | Light attack |
| BR-CA-32 | `gruk-thrust.png` | Spear attacks and Piercing Strike | 1 draw back, 2 coil, 3 full reach, 4 pull back | 230 ms to contact, 440 ms after | Axe swing |
| BR-CA-33 | `gruk-spin.png` | Whirlwind. One full turn with the weapon out | 1 to 4 quarter turns, repeated for the second turn | 380 ms windup, 260 ms a turn, 520 ms after | Light attack and a circle |
| BR-CA-34 | `gruk-slam.png` | Ground Slam and Earthshatter | 1 lift, 2 held high, 3 weapon in the ground, 4 pull free | 520 to 640 ms to impact, 680 to 790 ms after | Club swing and a drawn shape |
| BR-CA-35 | `gruk-crossbow.png` | Shoulder, shoot and reload a crossbow | 1 raise, 2 aim, 3 release, 4 reload | 360 ms to release, 350 ms after | Leaning body |
| BR-CA-36 | `gruk-iron-guard.png` | Low, rooted guard with a wide stance | 1 plant feet, 2 hold, 3 hold with small breath, 4 blow absorbed | Raise 110 ms, then held | Same as Block |

Effects go in `public/assets/blackroot/beyond/advanced/` and are drawn in `src/orcvillage/assets/CombatEffects.ts`.

| ID | File | Purpose | Format | Now shown as |
| --- | --- | --- | --- | --- |
| BR-CA-37 | `thrown-axe.png` | Rough hatchet in flight | 4 frames of 16 × 16 in a row, one full turn; centre anchor | Small drawn shape |
| BR-CA-38 | `bolt.png` | Crossbow bolt, shorter and thicker than an arrow | One 20 × 8 frame pointing right; centre anchor; the game rotates it | Arrow shape |
| BR-CA-39 | `explosion.png` | Burst of an Explosive Bolt, 92 pixels across in the world | 6 frames of 96 × 96 in a row, 360 ms in all; centre anchor | Orange ring |
| BR-CA-40 | `ground-crack.png` | Earthshatter, 120 × 38 in the world, pointing right | 5 frames of 128 × 48 in a row, 400 ms in all; anchor at the left centre; the game rotates it | Pale strip |
| BR-CA-41 | `slam-ring.png` | Ground Slam, 120 pixels across in the world | 5 frames of 128 × 128 in a row, 320 ms in all; centre anchor | Pale circle |
| BR-CA-42 | `bleeding.png`, `armor-broken.png`, `slowed.png` | Marks over a wounded enemy | 12 × 12 each, one frame, transparent | Text in the target panel |

Icons are 32 × 32, transparent, without a frame, and must read at 28 pixels.

| ID | Files | Folder and place in code | Now shown as |
| --- | --- | --- | --- |
| BR-CA-43 | `double-slash.png`, `rend.png`, `piercing-strike.png`, `blood-cleave.png`, `frenzy.png`, `crushing-blow.png`, `ground-slam.png`, `execution.png`, `whirlwind.png`, `earthshatter.png`, `throwing-axe.png`, `shortbow-shot.png`, `crossbow-shot.png`, `piercing-bolt.png`, `explosive-bolt.png`, `shield-bash.png`, `iron-guard.png`, `retaliation.png`, `deflection.png`, `unbreakable.png` | `beyond/icons/abilities/`; field `icon` in `src/orcvillage/data-abilities.ts`. The four starting ones are BR-CA-14 | Weapon and loot icons |
| BR-CA-44 | `bloodroot-cleaver.png`, `ironwall-bulwark.png`, `stonebreaker.png`, `windpiercer.png`, `hunters-fang.png` | `beyond/icons/weapons-tools/`; field `art` in `src/orcvillage/data-combat.ts` | The ordinary icon of each type; the shield has none |
| BR-CA-45 | `mace.png`, replacement | `beyond/icons/weapons-tools/` | The present icon has stray pixels at its left edge |

Current look: `docs/blackroot/art-of-war-screenshots/`.

## Sounds wanted

Shield block, weapon block, perfect block, guard break, item breaking, stone impact, crossbow release, explosion, ground impact. Short, mono, as both `.ogg` and `.m4a`. Existing sounds stand in for now.

## Delivery

Use the file names above exactly. One sheet per file. If a pose needs a wider frame, please ask first: the fishing sheet did this and needs matching code. References of the current look are in `docs/blackroot/into-the-depths-screenshots/`.
