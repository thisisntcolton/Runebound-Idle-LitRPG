# Blackroot village artwork production

The current village uses seeded native pixel terrain, authored geometry and procedural replacement art. The artwork below can be delivered independently. Keep the authored plots, walkable wall profiles, entrances, and exits as the alignment reference.

## BR-017 Gruk animation and equipment backlog

The slice uses the existing 56×56 pixel frame, foot anchor at (28, 52), and top-down facings ordered south, west, east and north. Frame rectangles have no padding. Deliver RGBA PNGs with transparent pixels outside the pose to `src/orcvillage/assets/sprites/`. Render with nearest sampling and preserve Gruk’s existing silhouette, proportions and skin palette. These assets are proposed for review.

| Asset | Filename and native sheet | Frame and alignment requirements |
| --- | --- | --- |
| Directional idle | `gruk-idle.png` · 224×224 | 4 frames per facing, one facing per row, four columns. Hold feet at the anchor; animate breath or weight shift, about 5 FPS. |
| Directional hit reaction | `gruk-hurt.png` · 168×224 | 3 frames per facing for contact, recoil and return, one facing per row. Use 12 FPS, no root motion and no flash baked into the pixels. |
| Workstation interaction | `gruk-work.png` · 336×224 | 6 frames per facing, one facing per row. Neutral approach, reach, contact at frame 3, return. Keep tools independent when held. |
| Equipment overlay pilot | `gruk-overlay-<item-id>-<state>.png` | Match the source state's 56×56 cells, four direction rows, column count, frame order and foot pivot exactly. Pilot one helmet and one axe before expanding to chest and hand layers. |
| Future multiplayer skin masks | `gruk-skin-mask-<state>.png` | Match the corresponding source sheet and animation frame layout pixel-for-pixel. Use transparent pixels for unaffected regions and an opaque mask for skin pixels only. Owner-approved green, red, blue, yellow and purple ramps stay out of the single-player sprite. |

## Buildings

Put the two PNGs for each building in `public/assets/orcvillage/village/buildings/`. Each is RGBA, exported at the listed size and displayed at 1 world pixel per image pixel. Use transparent pixels outside the roof silhouette and in the bottom three or four pixels of the open door recess. Keep the doorway centered. The render pivot is centered horizontally. A wall’s vertical anchor is its back distance divided by the sum of its back and front distances. A roof’s pivot is bottom center, at world `y - back + 5` with depth `building y + 0.2`. Walls use depth `building y`. Keep shadows on their own layer below the wall. Roofs and walls are static PNGs. Chimney smoke and forge sparks run separately.

| Priority and building | Exact filenames | Native and displayed wall, roof | Collision half-width, back, front, door half-width | Appearance |
| --- | --- | --- | --- | --- |
| P1 Residence | `hut-wall.png`, `hut-roof.png` | 42×28, 54×23 | 21, 23, 5, 7 | Hide and timber shelter with a thatched roof. Distinct repair details by level may reuse the silhouette. |
| P1 Great Hall | `hall-wall.png`, `hall-roof.png` | 60×31, 72×30 | 30, 25, 6, 10 | Long timber hall with ash-dark beams, paired banners and a clear public doorway. |
| P1 Smithy | `smith-wall.png`, `smith-roof.png` | 46×27, 58×23 | 23, 22, 5, 8 | Masonry forge, slate roof and a chimney at the right rear. |
| P1 Lumber Yard | `yard-wall.png`, `yard-roof.png` | 44×23, 56×23 | 22, 18, 5, 8 | Open-front timber shelter with braced corner posts and a log rack. |
| P1 Lumber Mill | `mill-wall.png`, `mill-roof.png` | 46×25, 58×23 | 23, 20, 5, 8 | Shingled workshop with a saw emblem and timber under the eaves. |
| P2 Quarry | `quarry-wall.png`, `quarry-roof.png` | 44×25, 56×23 | 22, 20, 5, 7 | Rubble stone shed with stonecutting tools and a slate canopy. |
| P2 Stockpile | `stockpile-wall.png`, `stockpile-roof.png` | 44×22, 56×23 | 22, 17, 5, 9 | Wide warehouse entrance and timber supports. Supply crates belong inside the footprint. |
| P2 Farm | `farm-wall.png`, `farm-roof.png` | 48×25, 60×23 | 24, 20, 5, 8 | Barn with green-gray trim, a faded farm symbol and a pitched roof. |
| P2 Tower | `tower-wall.png`, `tower-roof.png` | 28×23, 40×37 | 14, 18, 5, 6 | Raised watchtower with masonry supports and an unusually tall roof. |
| P2 Barracks | `barracks-wall.png`, `barracks-roof.png` | 46×26, 58×30 | 23, 21, 5, 8 | Stout communal building with an Orc clan banner and a covered entrance. |
| P2 Fortress | `fortress-wall.png`, `fortress-roof.png` | 52×30, 64×30 | 26, 24, 6, 9 | Reinforced stone gatehouse with a heavy roof and a broad approach. |

## Terrain, interiors, and settlement life

| Priority and asset | Exact destination and filename | Native and displayed dimensions, transparency | Origin, layer, collision, animation and appearance |
| --- | --- | --- | --- |
| P2 Encampment shelter | `public/assets/orcvillage/village/buildings/encampment-shelter.png` | 49×36 RGBA, 1:1. Transparent above and below the structure. | Bottom-center origin on the original hut plot and depth at that plot’s y position. Use the existing hut collision. Static. Show a soot-colored hide lean-to on simple poles. |
| P1 Surface tiles | `public/assets/orcvillage/village/terrain/terrain-atlas.png` | 256×128 RGBA PNG, 16×16 tiles at 1:1. Solid surfaces opaque and edge transitions transparent. | Top-left origin, ground depth 0. Passable. Five variations each of forest grass, swept dirt, wet mud, gravel, stone slabs, furrows, and ash. Include corners and irregular transitions. Static. |
| P1 Room floor and walls | `public/assets/orcvillage/village/interiors/floors-and-walls.png` | 256×256 RGBA PNG, 16×16 tiles at 1:1. Wall tops and cut edges use alpha. | Top-left origin in the room background, depth 2000. Outer walkable bounds are x72–288, y172–430. Include plank and flagstone floors, masonry and timber walls, beams, and south entrance trim. Static. |
| P1 Workstations | `public/assets/orcvillage/village/interiors/forge.png`, `stove.png`, `hall-map-table.png`, `sawbench.png`, `stockpile-crates.png` | RGBA PNGs at 61×76, 54×58, 61×76, 61×76 and 61×76 respectively, shown at 1:1. Transparent background. | Top-left placement matches the fixture rectangle in `systems/HutInterior.ts` at depth 2000. Do not draw feet or obstacles into the station’s walkable strip. Static furniture with optional separate flames or sparks. |
| P2 Room furnishings | `public/assets/orcvillage/village/interiors/furnishings-atlas.png` | 512×256 RGBA. Sixteen 64×64 frames. Clip each object to its authored fixture bounds at 1:1. | Top-left fixture origin, depth 2000. Beds for huts or barracks, sacks, barrels, ore baskets, tables, weapons racks, personal belongings, and clan banners. Static, collisions from the matching fixture. |
| P2 Palisade gates | `public/assets/orcvillage/village/defences/gate-horizontal.png`, `gate-vertical.png` | RGBA sheets of 80×20 and 20×80 frames respectively. Two frames per sheet, open then closed, at 1:1. | Anchor near the post line. Gate collision is 76×9 horizontally and 9×76 vertically when closed. Gate art at defence depth. Preserve a clear visual gap in the open frame. |
| P2 Settlement effects | `public/assets/orcvillage/village/effects/settlement-fx.png` | 192×64 RGBA, six 32×32 frames per row. Render 8–24 px. | Center origin, above roofs or at motivated ground sources. No collision. First row smoke, second row lantern pulse, well ripples and forge sparks. Short looping animation with transparent margins. |
| P3 Residents | `public/assets/orcvillage/village/residents/urga.png`, `worker-actions.png` | Urga sheet 128×128 RGBA with 32×32 cells. Worker sheet 256×128 RGBA with 32×32 cells. Show characters at roughly 24–28 world px. | Bottom-center foot pivot, depth at actor feet. Idle and short walk or work poses. Keep visible identities consistent with existing dialogue. Current stand-ins reuse the Gruk sprite. |

## v0.15 resident pose sheets

The existing survivor pack uses 64×80 frames, 4×4 sheets, origin `(.5, .9625)` and nearest-neighbor filtering. Keep authored survivor silhouettes and existing portraits paired by resident ID. The sheets below extend the pose set used by the resident presenter. They do not replace any recruitment portraits.

| Priority | Destination | Export and frame order |
| --- | --- | --- |
| P1 Lumber worker and farmer | `public/assets/orcvillage/village/residents/lumber-worker-actions.png`, `farmer-actions.png` | Each 384×1,280 RGBA PNG, 6 columns × 16 rows of 64×80 cells, zero padding. Each four-row group is ordered south, west, east, north. Group 1 is walk, 6 frames at 7 fps. Group 2 is work, 6 frames at 5 fps. Group 3 is carry, 6 frames at 7 fps. Group 4 is stationary idle, 4 frames at 3 fps. Unused cells are fully transparent. |
| P2 Role-specific secondary poses | `public/assets/orcvillage/village/residents/lumber-worker-secondary.png`, `farmer-secondary.png` | Each 384×960 RGBA PNG, 6 columns × 12 rows of 64×80 cells. Same orientation and foot pivot. Row groups are deposit, second work action, and seated rest. Deposit uses 4 frames at 6 fps and settles on idle. Lumber secondary work is sawing, farm primary work is tending, and farm secondary work is harvesting. Each uses 6 frames at 5 fps. Rest uses 4 frames at 3 fps. |

Anchor each frame on pixel `(32, 77)` with feet at that point. Keep the character's apparent height around 24–28 world pixels, use the existing survivor scale as reference, and leave the tool silhouette clear of the feet. Keep the character centered between frames so the path motion controls displacement. Draw logs and harvested baskets on the carry and deposit poses only. Use transparent backgrounds with no baked shadow, antialiasing, or premultiplied edge colors. Actor depth remains the ground y-coordinate. No additional collision or reward timing belongs in the artwork.

## v0.16 defense art and audio

Reuse the v0.15 64?80 resident frame and (32, 77) foot pivot for guard-ready, lookout scan, and civilian alert/shelter poses. Deliver south, west, east and north rows, each with four transparent RGBA frames, at native pixel scale. Keep resident identities readable and do not bake in a nameplate, terrain, or shadows. Existing walk and idle poses are the runtime fallback. Keep goblin attack anticipation readable over the current ground telegraph. Supply a short, distinct North Road warning horn in the existing game audio formats; the discovery cue is reused until that asset is available.
