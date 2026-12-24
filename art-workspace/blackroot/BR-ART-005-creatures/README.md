# Wilderness locomotion — first-pass coverage

Every distinct current regular creature ID plus legacy Rabbit. Wolf and goblin scout have independent 4-way walk cycles; others have an authored west/front-left cycle plus mirrored east. Three legacy boss candidates are also here because their source shares the Mossback Troll sheet. All official attack/hurt/death/idle rows and most south/north rows still require production. No stand-in for a missing final gameplay texture.

**State:** generated production candidates, geometric checks passed; no owner sign-off, in-game animation QA, gameplay edits, balance changes or deployment.

- [Manifest](manifest.json) — frame rectangles, source/portrait association, direction rows, FPS, pivots, hashes and known gaps.
- [Validation](validation.json) — dimension, alpha, nonempty and distinct-frame checks.
- [Motion preview](previews/motion-gallery.gif) — review animation at enlarged pixel scale (common preview timing, not runtime pacing).

## Animation clips

| Actor | Action | Direction coverage | Native cell | Atlas |
|---|---|---|---|---|
| Goblin Scout | walk | S/W/E/N | 32×32 | [goblin-scout-walk.png](runtime/goblin-scout-walk.png) |
| Rabbit | walk | W + mirrored E | 32×32 | [rabbit-walk.png](runtime/rabbit-walk.png) |
| Wild Boar | walk | W + mirrored E | 32×32 | [wild-boar-walk.png](runtime/wild-boar-walk.png) |
| Meadow Deer | walk | W + mirrored E | 32×32 | [meadow-deer-walk.png](runtime/meadow-deer-walk.png) |
| Red Fox | walk | W + mirrored E | 32×32 | [red-fox-walk.png](runtime/red-fox-walk.png) |
| Giant Rat | locomotion | W + mirrored E | 32×32 | [giant-rat-locomotion.png](runtime/giant-rat-locomotion.png) |
| Cave Spider | locomotion | W + mirrored E | 32×32 | [cave-spider-locomotion.png](runtime/cave-spider-locomotion.png) |
| Forest Slime | locomotion | W + mirrored E | 32×32 | [forest-slime-locomotion.png](runtime/forest-slime-locomotion.png) |
| Giant Hornet | locomotion | W + mirrored E | 32×32 | [giant-hornet-locomotion.png](runtime/giant-hornet-locomotion.png) |
| Young Treant | walk | W + mirrored E | 32×32 | [young-treant-walk.png](runtime/young-treant-walk.png) |
| Restless Skeleton | walk | W + mirrored E | 32×32 | [restless-skeleton-walk.png](runtime/restless-skeleton-walk.png) |
| Goblin Warrior | walk | W + mirrored E | 32×32 | [goblin-warrior-walk.png](runtime/goblin-warrior-walk.png) |
| Dire Wolf | walk | W + mirrored E | 64×64 | [dire-wolf-walk.png](runtime/dire-wolf-walk.png) |
| Venomfang Snake | locomotion | W + mirrored E | 32×32 | [venomfang-snake-locomotion.png](runtime/venomfang-snake-locomotion.png) |
| Giant Forest Spider | locomotion | W + mirrored E | 32×32 | [giant-forest-spider-locomotion.png](runtime/giant-forest-spider-locomotion.png) |
| Black Bear | locomotion | W + mirrored E | 64×64 | [black-bear-locomotion.png](runtime/black-bear-locomotion.png) |
| Corrupted Treant | locomotion | W + mirrored E | 64×64 | [corrupted-treant-locomotion.png](runtime/corrupted-treant-locomotion.png) |
| Goblin Berserker | walk | W + mirrored E | 32×32 | [goblin-berserker-walk.png](runtime/goblin-berserker-walk.png) |
| Goblin Scavenger | walk | W + mirrored E | 32×32 | [goblin-scavenger-walk.png](runtime/goblin-scavenger-walk.png) |
| Goblin Archer | walk | W + mirrored E | 32×32 | [goblin-archer-walk.png](runtime/goblin-archer-walk.png) |
| Grave Ghoul | walk | W + mirrored E | 32×32 | [grave-ghoul-walk.png](runtime/grave-ghoul-walk.png) |
| Bandit Cutthroat | walk | W + mirrored E | 32×32 | [bandit-cutthroat-walk.png](runtime/bandit-cutthroat-walk.png) |
| Bandit Enforcer | walk | W + mirrored E | 32×32 | [bandit-enforcer-walk.png](runtime/bandit-enforcer-walk.png) |
| Bandit Scout | walk | W + mirrored E | 32×32 | [bandit-scout-walk.png](runtime/bandit-scout-walk.png) |
| Marsh Lurker | walk | W + mirrored E | 64×64 | [marsh-lurker-walk.png](runtime/marsh-lurker-walk.png) |
| Mossback Troll | locomotion | W + mirrored E | 64×64 | [mossback-troll-locomotion.png](runtime/mossback-troll-locomotion.png) |
| Goblin King | locomotion | W + mirrored E | 64×64 | [goblin-king-locomotion.png](runtime/goblin-king-locomotion.png) |
| Rabbit King | locomotion | W + mirrored E | 64×64 | [rabbit-king-locomotion.png](runtime/rabbit-king-locomotion.png) |
| Fenrir the White Fang | locomotion | W + mirrored E | 64×64 | [fenrir-the-white-fang-locomotion.png](runtime/fenrir-the-white-fang-locomotion.png) |
| Forest Wolf | walk | S/W/E/N | 32×32 | [forest-wolf-walk.png](runtime/forest-wolf-walk.png) |

## Source sheets and native contact views

- [goblin-walk](source-art/goblin-walk.png) — [native contact preview](previews/goblin-walk-contact.png)
- [wildlife-a](source-art/wildlife-a.png) — [native contact preview](previews/wildlife-a-contact.png)
- [wildlife-b](source-art/wildlife-b.png) — [native contact preview](previews/wildlife-b-contact.png)
- [wildlife-c](source-art/wildlife-c.png) — [native contact preview](previews/wildlife-c-contact.png)
- [wildlife-d](source-art/wildlife-d.png) — [native contact preview](previews/wildlife-d-contact.png)
- [wildlife-e](source-art/wildlife-e.png) — [native contact preview](previews/wildlife-e-contact.png)
- [wildlife-f](source-art/wildlife-f.png) — [native contact preview](previews/wildlife-f-contact.png)
- [wildlife-g](source-art/wildlife-g.png) — [native contact preview](previews/wildlife-g-contact.png)
- [wolf-walk](source-art/wolf-walk.png) — [native contact preview](previews/wolf-walk-contact.png)

Source sheets are review-resolution copies of the generated art (up to 768px; originals retained in generation history). Runtime PNGs are transparent, nearest-neighbor normalized and use declared foot pivots; all rows are not necessarily final directional art. For left/right mirrors, review handedness before use. Contact/action alignment and natural loop closure still require owner/in-engine review. No code or live assets were altered.
