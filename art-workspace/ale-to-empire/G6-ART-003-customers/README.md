# G6-ART-003 — Tavern customer animation library

Original directional extensions of the seven customer character sprites already used in From Ale to Empire. The existing customer IDs, appearance, frame sizes and grounded pivots are retained. The images in this art workspace are staged for review and integration; nothing in `public/assets` or game source has been replaced.

![Four-direction customer animation preview](previews/customer_animation_preview.gif)

Preview columns (left to right): knight, dwarf miner, elf archer, orc mercenary, goblin trader, wizard, ranger. Rows (top to bottom): south, west, east, north. The preview cycles idle, walk, order, receive, drink, pay. See the transparent native sheets below and the manifest for actual frame timings.

## Runtime atlas roster

| Character | Existing ID | Frame dimensions | Atlas dimensions | Atlas |
|---|---|---:|---:|---|
| Human Knight | `knight` | 48 × 64 | 480 × 256 | [PNG](runtime/knight_sprite_sheet.png) |
| Dwarven Miner | `dwarf_miner` | 48 × 64 | 480 × 256 | [PNG](runtime/dwarf_miner_sprite_sheet.png) |
| Elven Archer | `elf_archer` | 48 × 64 | 480 × 256 | [PNG](runtime/elf_archer_sprite_sheet.png) |
| Orc Mercenary | `orc_mercenary` | 56 × 72 | 560 × 288 | [PNG](runtime/orc_mercenary_sprite_sheet.png) |
| Goblin Merchant | `goblin_trader` | 48 × 64 | 480 × 256 | [PNG](runtime/goblin_trader_sprite_sheet.png) |
| Wizard | `wizard` | 48 × 64 | 480 × 256 | [PNG](runtime/wizard_sprite_sheet.png) |
| Ranger | `ranger` | 48 × 64 | 480 × 256 | [PNG](runtime/ranger_sprite_sheet.png) |

## Layout and clips

Each atlas has 10 columns × 4 rows (40 cells; 280 total across the seven characters). PNGs have transparent backgrounds, no spacing, nearest-neighbor sampling, and consistent grounded pivots. Rows: south/front, west/left, east/right, north/back. Columns are zero-indexed.

| Columns | Action |
|---|---|
| 0–3 | Walk cycle (four drawn keyframes) |
| 4–5 | Neutral idle cycle (two drawn keyframes) |
| 6 | Order / request gesture |
| 7 | Receive and hold ale |
| 8 | Drink |
| 9 | Pay |

The stand-alone service clips use the existing idle, request and mug keyframes to supply transitions: order (idle → request → idle), receive (request → hold), drink (hold → sip → hold), pay (idle → coin → idle). The combined service clip plays request, receive, drink, and pay. These are short standing keyframe animations rather than fully in-betweened or seated animations.

- [customer_manifest.json](customer_manifest.json): frame rectangles, directions, source ID, normalized/pixel anchor, clip frame lists and contact timing in milliseconds. Each clip is available for all four directions.
- [validation.json](validation.json): native dimensions, cell alpha bounds, frame counts, frame bounds and any mirrored or source-edge flags.
- [source-art/](source-art/): generated directional master sheets prior to normalization. The runtime sheets are the files intended for game integration.
- [previews/](previews/): animation reference showing the roster moving together.

The customer frames were normalized to the current source characters' approximate visual heights: 60 px for human-sized customers, 48 px for dwarf, 42 px for goblin, and 66 px for orc; some poses are scaled a little smaller to preserve full silhouettes within the original cells. Preserve these differences when integrating. Anchors are x = 0.5, y = 62/64 for standard frames or 70/72 for the orc.

## Integration notes

- Keep existing character IDs and original static sprite files until reviewed in game.
- Sample frame pixels with nearest-neighbor and use the per-character frame width/height; do not stretch the orc onto a standard frame.
- Use manifest directions and frame durations; idles/walks loop, customer service clips are one-shots.
- Review at actual game scale, during movement and merchant/customer interactions, before replacing active assets. No gameplay code modification, integration, or deployment was made by this art-only pack.
- Future extensions: seated customers, eating, cheers, reactions, and customer clothing variants. 

## Art review notes

The runtime files passed transparency and atlas-cell geometry checks. This is an initial authored keyframe set, not hand-polished frame-by-frame animation. Two south-facing knight walk cells are horizontally mirrored to help alternate the gait. Some generated front/back strides are subtle, and details differ slightly between walk and standing masters (notably the ranger's back pouches and wizard's robe embroidery). Wide hand/mug gestures can shift a few pixels horizontally within a cell to avoid truncation. These are visual review items for a later continuity polish pass, not changes to the existing character designs.
