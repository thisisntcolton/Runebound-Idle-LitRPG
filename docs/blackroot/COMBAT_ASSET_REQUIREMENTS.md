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

## Sounds wanted

Shield block, weapon block, perfect block, guard break, item breaking, stone impact. Short, mono, as both `.ogg` and `.m4a`. Existing sounds stand in for now.

## Delivery

Use the file names above exactly. One sheet per file. If a pose needs a wider frame, please ask first: the fishing sheet did this and needs matching code. References of the current look are in `docs/blackroot/into-the-depths-screenshots/`.
