# G6-ART-002 | Merchant animation atlas

Original game art for From Ale to Empire, matched to the established merchant identity.

## Atlas specification

- PNG, RGBA transparent background.
- 192 × 1024 pixels; 4 columns × 16 rows; 64 frames.
- Native frame size: 48 × 64 px; no margin or spacing.
- Frame index is row-major, zero-based. The four rows in each action block are south (front), west, east, north (back).
- Rendering origin: (0.5, 0.96875); foot reference: (24, 62) within a cell. New sprites were registered to the existing feet baseline.
- Use nearest-neighbor texture filtering; no interpolation.

| Action | South | West | East | North | Loop |
|---|---:|---:|---:|---:|---|
| Walk | 0–3 | 4–7 | 8–11 | 12–15 | Yes |
| Idle | 16–19 | 20–23 | 24–27 | 28–31 | Yes |
| Pour | 32–35 | 36–39 | 40–43 | 44–47 | No |
| Serve | 48–51 | 52–55 | 56–59 | 60–63 | No |

## Timing recommendations

- **Walk:** 7 frames/sec to match the current game. Loop.
- **Idle:** 1500, 240, 120, 440 ms (neutral, breath, blink/relax, neutral); loop. A uniform frame rate is a simpler fallback.
- **Pour:** 170 ms each (680 ms total at baseline; scale timing to actual pour time). Frame 0 is empty mug, frame 1 reaches for tap, frame 2 filled with foam, frame 3 holds the filled mug. Fixed tap is a separate scene prop; only the held mug is part of the character art.
- **Serve:** 110 ms each (440 ms total suggested; hold, reach, release, return). Release visual is local frame 2, not a duplicate economic action. Do not grant revenue or XP from animation events unless the existing transaction model expressly requires it.
- The generated pouring source drew east twice, so west is a horizontally mirrored east cycle. West/east towel placement can reverse accordingly.

## Validation and integration boundary

All 64 cells are nonempty, have transparent borders, and each directional sequence has multiple unique pixel poses. New animations are generated art normalized to native resolution using nearest-neighbor sampling. The assets are structured for importing into the existing Phaser pipeline; they are not yet integrated into the game. In-engine timing, actual counter/tap position, handoff to an NPC, and appearance at physical device scale still require visual playtesting. Art variants may have slight shading and proportion shifts.

No repository modifications or gameplay changes were made.

## Included variants

- `merchant_sprite_sheet.png` — recommended unified artwork across walk, idle, pour and serve.
- `merchant_sprite_sheet_legacy_walk.png` — same exact layout, but frames 0–15 retain the existing game walk atlas pixel-for-pixel. This variant may show some style contrast between walking and the new actions. The same animation manifest applies to either PNG; only the sheet filename changes.
- `merchant_sprite_sheet.json` — frame indexing, timing recommendations and integration metadata (defaults to the recommended sheet).
- `merchant_animation_preview.gif` — illustrative animated preview using the recommended sheet. Columns left to right: idle, walk, pour, serve; rows south, west, east, north. Repeats for visual review only, including one-shot actions.
- `validation.json` — frame-wise technical checks for the recommended sheet, including verification of the original pixels in the legacy version.
