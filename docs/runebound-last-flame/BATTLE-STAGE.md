# The battle stage

The Hunting Grounds page now shows the fight: your hero, your weapon and pet on the left, the enemy on the right, in front of the place you are fighting. It covers every kind of fight: ordinary zones, dungeons, Unstable Rifts, the Descent, the Vigil, a guard who caught you, and Syndicate camps. Health bars, food, training style, abilities and Retreat stay where they were.

**Simple view** in the combat controls returns to the old cards. A device set to reduced motion starts there. The choice belongs to the device and is not in the save.

![Every kind of fight](screenshots/every-fight.jpg)
![Poses, simple view and landscape](screenshots/poses-and-simple-view.jpg)

## What is drawn and what is standing in

The enemy portraits, item icons, pets, hero portrait and three backgrounds are art the game already had. They are moved as whole pictures: lean, lunge, recoil, fall. **No fight has drawn animation yet.** RB-ART-002 has not been delivered; see [ART-REQUEST.md](ART-REQUEST.md). Eleven zone enemies still show an emoji, and seven places use a plain painted ground.

## How it works

| File | Job |
|---|---|
| `src/ui/battle-model.js` | Turns what the engine reports into poses and effects. Knows nothing about the page. |
| `src/ui/battle-stage.js` | One element that draws the model, moved into the panel each time it is rebuilt. |
| `src/data/battle-art.js` | The list of drawn sheets, and the check that refuses a bad one. |

Rules it keeps:

- It only listens. It never rolls, pays, spends or writes to the save.
- Its own small randomness is separate from the game's. The old floating numbers used to draw from the game's dice; they no longer do.
- The windup is fitted to the attack timer already running. The strike appears when the engine reports a hit, never before.
- Faster attacks shorten the poses. Nothing queues up; numbers that would overlap are added together.
- It runs only while visible, and has one set of listeners however often the page is rebuilt.

## Adding a delivered sheet

Copy it to `public/assets/runebound/runtime/battle/`, add its entry to `battleActors` or `battleHeroes`, and run `node --test test/runebound-battle.test.mjs`. An enemy without an entry keeps its portrait, so sheets can arrive one at a time.

## Checks

```
node --test test/runebound-battle.test.mjs
RB_BASE_URL=http://127.0.0.1:PORT RB_CHROME=http://127.0.0.1:DEBUG_PORT node test/runebound-battle.cdp.mjs
```

The first compares eight seeded fights with and without the arena watching: the whole save, the number of dice rolls and every hit must match. The second repeats that in a browser and covers sizes from 320 to 1440 px, landscape, reduced motion, keyboard, retreat, reload, page changes and a long fight.
