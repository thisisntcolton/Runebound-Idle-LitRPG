# Technical art direction — G6-ART-001

## Visual identity
- Original cozy medieval fantasy, 2D pixel art. Three-quarter overhead game view with front-facing building facades.
- Detailed hand-pixel-inspired forms, warm oak and chestnut wood, olive/moss grass, soft cream, amber/gold, muted teal, burgundy and deep plum.
- Main character: adult human, chestnut hair, teal tunic, patched burgundy cloak early on, brown apron as merchant, gold-trimmed burgundy coat as magnate. Name TBD.
- Lighting reads from upper left. Characters must remain clear at mobile scale.
- Example palette (directional, not strict quantized palette): dark plum `#33282D`, walnut `#553826`, chestnut `#89502E`, amber `#C98D42`, parchment `#F0D49C`, olive `#829345`, forest `#4D643D`, teal `#31585A`, burgundy `#77333E`.

## Logical render standards
- Tile size: 32×32 logical pixels. Default pixels drawn with nearest-neighbor filtering; disable smoothing on game canvas. Avoid fractional drawing coordinates at the native scale where practical.
- Use responsive viewport framing; 1x, 2x, or 3x integer zoom when supported by viewport. Keep management text and touch controls accessible and responsive independently of the world scale.
- Actor atlas: 192×256, 4 columns × 4 rows, frame size 48×64, origin (0.5, 0.96875). Frames 0–3 south, 4–7 west, 8–11 east, 12–15 north. Idle = row's first frame, walk = row's four frames in sequence. Suggested 7 fps. Frames are original generated poses normalized to a shared frame and foot alignment, not hand-rigged.
- Static actor sprites use the supplied dimensions: standard 48×64; orc is 56×72, dwarf/goblin visually shorter. All are front-facing; only merchant has four-direction locomotion art in this pack.
- Building dimensions increase from 96×88 to 256×304. They are full exterior sprites—not modular interiors. Use bottom-center origin from manifest and a *separate* collision footprint. The art may overhang the footprint above and to the sides.
- Props/world objects: varying transparent dimensions, bottom-center origin. A counter or barrel depicted in the complete beer-stand exterior is decorative; separate interactable objects can be used for upgrades/interiors instead. Avoid obstructing the interaction area with large visual bounds.
- Inventory: 32×32 transparent canvases. Render within slots, keep item name and counts separate.
- Terrain: atlas 160×128; indices 0–19 row-major. Base grass and dirt fill, edge transitions, cobbles, planks and sandstone. Tiles have been sampled at exact 32×32, but boundaries are not mathematically seamless or a full autotile set. Test on the actual map and extend transition corners when needed.
- UI: standalone transparent panel/button art. Do not rasterize important words into images. Use real accessible text/actions and responsive containers. Test border stretching; panel art is not a validated nine-slice kit.
- Effects: 160×64 atlas, 5×2 with 32×32 frames. Sparkle frames 0–4 at ~10 fps, play once. Steam frames 5–9 at ~6 fps, loop while hot. Five reaction icons included separately.

## Progression artwork
| Stage | Stable asset ID | Proposed footprint (tiles) |
|---|---|---|
| Beer stand | structures.01_beer_stand | 3×2 |
| Tiki bar | structures.02_tiki_bar | 4×3 |
| Shack | structures.03_shack | 4×3 |
| Store | structures.04_store | 5×3 |
| Restaurant | structures.05_restaurant | 7×4 |
| Corporation | structures.06_corporation | 8×5 |

Footprints, camera, collision bounds and stage costs require gameplay design and implementation. Render full source-art masters only where needed (e.g., title art, artwork review). Never use a whole catalog sheet as a gameplay texture other than the explicitly defined runtime atlases.

## Production backlog
- Direction-specific and seated/serving/pouring/carrying animations for customers and owners; proper animation variations for later outfits.
- Modular interiors, roof hide/cutaway, walls/windows/doors/stairs, furniture placement and individual building upgrades.
- More NPCs, repeatable staff variations, neighboring settlement buildings, broad trade inventory and corner/transition tiles.
- Additional weather, cooking, pouring, audio, night-light variants and accessibility polishing.

This is a strong starting library, not the long-term 1,490-asset target.
