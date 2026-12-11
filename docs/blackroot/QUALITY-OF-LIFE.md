# Blackroot v0.13.1 — Quality of Life

## Village, gathering, and interface changes

- Closing a Blackroot window returns focus to the game canvas. Escape and the active desktop navigation button close the window through the same dismissal path as its close button. Tab and text entry remain available inside menus.
- Woodcutting, Mining, and Fishing unlock continuous interaction at their own level 5. The unlock follows saved skill XP. Hold the configured Interact key or mobile action button while in range. Releasing, moving, switching resources, or opening a window ends the repeat. A short press at fishing spots still opens the existing interaction or starts a single cast at the docks. Continuous fishing uses the normal bite window and pauses for a new-species discovery. Blackroot has no separate Foraging skill.
- Riverhaven shops support 1, 5, 10, and Max. Quotes use the current stock, merchant funds, player gold, and carried quantities. A held transaction repeats in place, with each successful transaction written atomically before the live inventories change.
- Walkable foliage is drawn into the existing village ground texture in clusters. Roads, farm beds, building plots, gates, and interaction locations keep their original geometry and colliders.
- Incidental gathering, survival, rest, and trade remarks use a short notice. The shared minimum interval is five minutes, and a single line cannot repeat for thirty minutes. Important story and choice events retain their existing dialogue. Ambient commentary can be disabled in Settings.
- NPC introductions advance through existing authored segments. The last segment offers Finish. The original introduction, narrative history, and recruitment receipts remain in the existing save schema.
- The campfire shows the authoritative wood cost, stored wood, remaining wood, and the Restore action. The quest tracker points to Urga’s location west of the campfire and explains the hut, stored wood, foraging, and Great Hall progression.
- Construction lists the existing building and agriculture plans with All, Available, Locked, Constructed, and Upgradeable filters. It surfaces material counts and progression gates. Hut upgrades and farm interactions use their existing locations and controls.
- Free campfire and hut rest continues while Gruk remains seated. Movement, combat, and incompatible interactions cancel rest. Health and stamina still cap at their current maximums. Paid sleep and the existing Tireless Swing reward retain their original requirements.

## Desktop combat bar

The bar opens in weapon range or during engagement with a nearby opponent. Its center sits at the horizontal midpoint and 70% down the gameplay viewport. The screen-space frame stays in place as Gruk moves and the camera scrolls. It uses the desktop leather panel and bronze border, dims where it would cover a ground telegraph, and hides for dialogue, menus, fishing, or the end of an engagement. The standalone desktop Attack prompt is hidden while the combat panel supplies that action.

Attack uses the configured Interact binding. Heavy Strike uses its equipped slot’s binding and shows an unavailable state when outside the loadout. Block, Dodge, and the equipped actions share a single row of equal-size cards with pixel icons, shortcut keycaps, stamina, and recovery. Target and Clear sit alongside the encounter details in the same panel. Pointer clicks return focus to the game canvas. Tab still reaches enabled controls. The mobile HUD retains its layout and control preferences.

Chrome combat captures for visual review at [1280×720](combat-hud-screenshots/shot-combat-hud-1280x720.png), [1920×1080](combat-hud-screenshots/shot-combat-hud-1920x1080.png), [2560×1440](combat-hud-screenshots/shot-combat-hud-2560x1440.png), and [3440×1440](combat-hud-screenshots/shot-combat-hud-3440x1440.png).

## Combat formulas and starter weapons

An ordinary strike rolls hit chance first, then rolls a critical only if it connects. The hit calculation starts at 90% and adds `contest / (1 + abs(contest))`, where contest is the Combat level difference times 0.003 plus accuracy minus evasion divided by 100. Hit chance is clamped to 20–98%. Critical chance starts at 5%, adds the equipped weapon profile and gear bonuses, and caps at 60%. Critical damage defaults to double. Damage applies the ability coefficient, additive attack power including 0.25% per Combat level above 1, and ±10% variation. Physical armor subtracts flat penetration and then reduces damage by `armor / (50 + armor)` up to 75%. Elemental resistance, guard, and blocking apply separately. Effective swing interval is `base / (1 + haste)` with a 280 ms floor.

| Equipment | v0.13 damage and interval | v0.13.1 damage and interval |
| --- | --- | --- |
| Unequipped weapon slot with level-1 gathering axe | 5 damage every 1.00 s | 4 damage every 1.45 s |
| Unequipped weapon slot with level-70 gathering axe | 140 damage every 1.00 s | 6 damage every 1.45 s |
| Crude Club | 5 damage every 1.00 s | 5 damage every 1.15 s |
| Flint Dirk | 7 damage every 0.68 s | 7 damage every 0.68 s |
| Iron Sword | 12 damage every 0.90 s | 12 damage every 0.90 s |

The improvised axe remains at 4 damage through axe level 12, then reaches 5 at level 13 and 6 at level 25. Gathering upgrades, their saved levels, and their woodcutting effects stay in place. Dedicated equipment supports faster swings, higher damage, accuracy, critical bonuses, armor, and shield coverage. Heavy Strike retains its 175% coefficient and Combat level 3 requirement. A normal late-game weapon hit can still defeat a Rabbit, Rat, or Slime in one strike.

## Enemy tuning

Health, physical armor, contact damage, and base attack interval are listed in that order. Telegraph wind-ups and recovery can extend actual attack intervals. The Slime’s contact type is venom. The Goblin Scout’s occasional block remains.

| Encounter | v0.13 | v0.13.1 |
| --- | --- | --- |
| Rabbit | 10 / 0 / 0 / — | 16 / 0 / 0 / — |
| Giant Rat, frontier | 20 / 0 / 3 / 1.05 s | 24 / 0 / 3 / 1.05 s |
| Giant Rat, Northern Woods | 50 / 2 / 6 / 1.50 s | 24 / 2 / 3 / 1.30 s |
| Forest Slime | 19 / 0 / 3 / 1.60 s | 31 / 0 / 3 / 1.60 s |
| Forest Wolf, frontier | 42 / 1 / 6 / 1.30 s | 48 / 1 / 6 / 1.30 s |
| Wild Boar, frontier | 38 / 0 / 5 / 1.45 s | 55 / 0 / 5 / 1.45 s |
| Wild Boar, Northern Woods | 45 / 2 / 5 / 1.30 s | 55 / 2 / 5 / 1.45 s |
| Goblin Scout, frontier | 55 / 2 / 7 / 1.70 s | 65 / 2 / 6 / 1.90 s |
| Goblin Scout, original clearing | 50 / 0 / 6 / 1.50 s | 65 / 7 / 6 / 1.90 s |
| Bandit Scout | 35 / 1 / 5 / 1.35 s | 51 / 1 / 5 / 1.65 s |
| Bandit Cutthroat | 110 / 4 / 13 / 1.70 s | 89 / 4 / 8 / 2.30 s |
| Bandit, legacy fallback | 40 / 0 / 6 / 1.50 s | 76 / 6 / 6 / 1.95 s |

## Measured time to defeat

These are seeded medians from 2,500 trials per setup using the shipped strike resolver. The clock starts at the first attempted swing. The model uses a fresh Combat level 1 character, normal creatures, and continuous range. Movement, interruptions, enemy attacks, and consumables are outside the model. The separate browser fixture times the real Slime fight from the first click until the victory save and checks that a rapid second input causes no duplicate hit.

The Phaser encounter in local Chrome took 7.2–7.3 seconds with the Crude Club and Combat level 1.

| Encounter | Old gathering axe | Old Club | New gathering axe | New Club | New Flint Dirk |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rabbit | 1.0 s | 1.0 s | 4.3 s | 3.5 s | 1.4 s |
| Rat | 3.0 s | 3.0 s | 7.3 s | 4.6 s | 2.0 s |
| Slime | 3.0 s | 3.0 s | 10.2 s | 6.9 s | 2.7 s |
| Wolf | 9.0 s | 9.0 s | 17.4 s | 11.5 s | 4.1 s |
| Wild Boar | 7.0 s | 7.0 s | 20.3 s | 12.7 s | 4.8 s |
| Goblin Scout | 12.0 s | 12.0 s | 26.1 s | 17.3 s | 6.1 s |
| Bandit Cutthroat | 25.0 s | 25.0 s | 36.3 s | 23.0 s | 8.8 s |

In a separate seeded simulation of 2,500 daytime fights against the Cutthroat, Gruk started at full health and stood in range without dodging, healing, or using abilities. The old gathering axe won 0.0%, the revised gathering axe won 5.1%, the revised Crude Club won 93.8%, and the Club with a Leather Chestplate and Wooden Shield won 99.9%. The Cutthroat remains a risky fight with a gathering axe. A starter weapon, armor, or movement during wind-ups makes a difference.

In-progress enemies retain their saved remaining health up to the revised maximum on load. All changes use the existing save format and creature IDs.

## Reading combat stats

Base weapon damage comes from the equipment definition. The character sheet also shows effective damage before target defenses. It breaks out Combat level attack power, food, and equipment or active abilities. Accuracy refers to an equal-level target, so real hit chance still depends on the opponent’s evasion and Combat level. The same weapon preview includes its swing interval, critical chance, and multiplier. Armor displays its mitigation against physical attacks before enemy penetration.

The desktop bar estimates enemy pressure over the expected fight using the opponent’s remaining health, armor, attack strength, and cadence against Gruk’s current damage, swing interval, defense, and health. Low, Moderate, and High risk are estimates for standing in range. A boss’s phase mechanics and player positioning can change the outcome.

### Worked Bandit Cutthroat comparison

The frontier Bandit Cutthroat has 89 HP, 4 armor, 8 physical contact damage, and a 2.30 s base attack interval. It uses a normal melee swing with a 370 ms wind-up and has no authored special attack. The Bandit Scout and legacy bandit have their separate rows above.

- At Combat level 1, the starter gathering axe deals 4 base damage every 1.45 s. The Cutthroat’s 4 armor reduces an ordinary neutral-roll hit to 4 after rounding. The modeled median is 36.3 s while Gruk stays in range.
- With a Crude Club at the same Combat level, Gruk has 5 base damage and a 1.15 s interval. A neutral-roll hit deals 5 after rounding. The modeled median falls to 23.0 s.
- With the Club, Leather Chestplate, and Wooden Shield, Gruk retains the same attack profile and gains 8 armor, about 13.8% physical mitigation before penetration, plus the shield’s passive 20% block chance. Holding Block raises both guard and block chance while spending stamina. Players can trade that protection for heavier two-handed equipment as they progress.
- The dedicated Iron Battle Axe has 24 base damage, a 1.60 s interval, a 9% crit chance before other bonuses, and a two-handed requirement. It can defeat weaker early creatures in one hit through ordinary weapon progression while the woodcutting axe remains capped at 6 base damage.

## Verification

The batch covers 42 Blackroot regression suites, 14 responsive viewport cases and a simulated hinge, the Blackroot TypeScript check, and the production build. Chrome browser scenarios include menu dismissal by Escape, close button and dock, old-save level-5 chopping, fishing with an existing net, held purchases, bulk sales, campfire restoration, Urga recruitment and both authored dialogue segments, a rest past 30 seconds, village traversal, and the existing combat HUD checks. Mobile checks use Chrome touch and standalone emulation.

## Objective 13 — Eastbound ambience

The Chrome replay started on the central village road at world position (360, 510), with all four survival stats full. No positional sample starts during the village leg. The campfire layer is proximity-gated within 75 world units of the hearth, and the forge room track requires entering the smithy interior. The route passes the storage and production district without triggering a workstation sound. Footsteps begin in the frontier and use the effects bus.

Crossing east into Copper Creek introduced a continuous 2,200 Hz procedural tone on the ambience bus. The frequency bin was about 36 dB above a nearby bin with ambience soloed and the waterfall out of range. Music and effects did not carry the tone. A separate after-dark replay identified the same generator producing 1,250 Hz in the village. The fix removes the generator’s high-pitched carriers and retains the quiet daytime village tone, the recorded ambience, and the fire and wind beds.

Copper Creek’s only positional emitter is the waterfall at (188, 134), with a 112-unit radius. Its existing quadratic distance falloff and horizontal stereo pan remain. Positional recordings now start only in range, fade and stop after 0.4 seconds out of range, and maintain one voice during a short edge crossing. Returning to range after retirement starts one fresh loop. The browser regression checks the eastbound crossing, both pan directions, out-of-range retirement, re-entry, and the nighttime AAC fallback.

A follow-up spectral check sampled both recorded water loops across their full lengths. The eight-second creek bed and six-second waterfall lacked a sustained narrowband peak comparable to the original 2,200 Hz oscillator. Both recordings remain in use. The browser regression also checks that playback outlasts one full waterfall cycle with the same voice, then retires that voice after a second departure.

## Objective 14 — Creature navigation

Copper Creek is region 5. Its legacy Marsh Lurker could spawn at (180, 300), in the channel between the two bridges. The Goblin Scavenger belongs to the Forgotten Ruins roster. The Copper Creek tests use the normal Marsh Lurker spawn and exercise an existing Goblin profile on the same geometry as a browser fixture.

Ground creatures now validate their feet at spawn and along the full movement segment. Paths use existing terrain footprints and bridge openings, with room for larger specimens. Gathering nodes occupy their existing ground footprints. Pursuit routes around obstacles, gives up on unreachable targets, and returns to the creature’s validated territory. Recovery moves the existing actor to nearby clear ground and cancels its pending strike while keeping remaining health, rare variant, and loot identity. The Hornet can fly over water. No current enemy has a separate swimming behavior.

The same safeguards apply to original wilderness enemies, frontier creatures, bosses, and reinforcements. Melee contact checks the terrain between both actors. Ranged line and projectile rules, player collision, creature populations, and save data remain compatible.

The targeted Chrome replay crossed both Copper Creek bridges with the Goblin, forced an unreachable target, and recovered both the named Marsh Lurker and the named Goblin in place. Gruk could land a normal Space attack after recovery. The navigation regression also covers blocked melee at the riverbank and ruin wall, the Whispering Bog bridge, and a disconnected route with return and reacquisition.
