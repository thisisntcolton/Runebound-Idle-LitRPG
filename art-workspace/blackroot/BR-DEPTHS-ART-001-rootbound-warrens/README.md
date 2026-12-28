# BR-DEPTHS-ART-001 — The Rootbound Warrens

**Blackroot | The Depths, chapter 1 | layers 1–10 | art-only release 1.0.0**

Original warm, earthy overhead pixel art. The surface entrance descends into mossed stonework, tangled roots, abandoned excavations and damp underground chambers, with a gradual shift to darker ruins. Warm firelight contrasts with cool water and stone. These are modular building blocks for a larger interconnected dungeon, not ten finished playable maps.

![Art-direction concept](previews/rootbound-concept.webp)

## Deliverables

| Component | Runtime atlas | Grid | Contents |
| --- | --- | --- | --- |
| Ground | `terrain.png` | 4 × 12, 32 px | 12 materials × 4 cropped/edge-normalized variations |
| Wall boundaries | `wall-edges.png` | 4 × 4, 32 px | 16 cardinal masks |
| Water banks | `shoreline-edges.png` | 4 × 4, 32 px | 16 cardinal masks (0 intentionally transparent) |
| Architecture | `architecture.png` | 4 × 4, 96 px | 16 walls, corners, junctions, gaps, columns, arches, supports, rails, lintel, buttress, root beam, rubble, ledge |
| Dressing | `environment-props.png` | 4 × 4, 80 px | 16 roots, ferns, fungi, cart, crates, copper, logs, bones, pottery, equipment debris, tools, stalagmites, shrine, webbed rocks, eggs |
| Landmarks | `landmarks.png` | 3 × 2, 128 px | Surface entrance, stairs down/up, inactive checkpoint dais, treasure alcove, timber bridge |
| Ambient FX | `ambient-fx.png` | 4 × 4, 32 px | Four 4-frame loops: torch flame, dripping water, ripple, dust |

80 terrain/boundary cells + 38 static modular sprites + 16 FX frames = **134 atlas cells**. Six untouched source masters included. Use the runtime exports, not the high-resolution source art, in the game.

## Layout and chapter palette

![One contiguous assembled level](previews/layer-01-assembled.png)

One illustrative layer 1 is assembled entirely from the runtime files. Its 42 × 28 tile grid covers 1344 × 896 pixels at the proposed tile size. Six connected rooms and eight corridors provide a continuous route, with optional branches, a bridge and open areas rather than isolated rooms or a loading screen at every doorway. Assets are separately placed for draw order and collision to remain independent of the art. The JSON is an authoring example, not the dungeon engine.

![Ten layer palettes](previews/chapter-visual-atlas.webp)

| Layer | Visual identity | Gameplay/design status |
| --- | --- | --- |
| 1 | The Threshold — mossy entry, broad flagstone passages | Assembly pilot |
| 2 | Tangled Passage — root mat and packed soil | Palette only |
| 3 | Webbed Hollow — cave stone, silk and eggs | Palette only |
| 4 | Abandoned Excavation — earthen mine, supports, carts | Palette only |
| 5 | Brokentooth Den — bone-strewn gravel, wider chamber | Proposed mini-boss checkpoint |
| 6 | Flooded Passage — wet slate, blue water, timber bridge | Palette only |
| 7 | Bone Chambers — ossuary textures and pottery fragments | Palette only |
| 8 | Forgotten Watch — charcoal brick, ancient arches and rails | Palette only |
| 9 | Sealed Gate — processional approach, masonry | Palette only; door states future pack |
| 10 | Heart of the Warrens — old root-wrapped arena | Proposed major-boss checkpoint |

Layer names and motifs are proposed art directions. They do not register encounters, create checkpoints or assign rewards. Layer 1's shrine is a visual rest alcove, not a permanent checkpoint. Reserve the checkpoint dais for earned checkpoints (candidate layers 5/10) in accord with the Depths roadmap.

## Integration contract

- Read `manifest.json` for every proposed stable asset identifier, atlas rectangle, anchor pivot, clip timings, source crop and checksum. The base source alignment is documented there. Terrain uses a proposed 32-pixel native tile; actual engine tile size and scale must be confirmed with a Gruk rendering pilot. Avoid changing Gruk's canonical size.
- Draw floor → shoreline overlays → wall bases → tall props sorted by ground pivot → player/enemies → explicit foreground → cosmetic FX. Walls and rails are art overlays; the collision grid belongs to the engine. Use nearest-neighbor sampling; runtime PNG alpha is binary.
- Mask bit 1 north, 2 east, 4 south, 8 west. Wall mask represents adjacent exposed floor; shore mask represents adjacent dry bank. These are cardinal masks, not a guaranteed complete diagonal Wang tiling set. Add custom diagonal corners or engine transitions where visual review demands them.
- Static props have bottom-center pivots with four-pixel bottom padding. FX clip pivots and per-frame durations are specified in the manifest. Flame art is an overlay; place over a defined sconce, altar or pillar top. Existing landmark and support artwork includes some baked-in flames; don't double-light the same flame. Water ripple opacity is metadata, not pixel alpha. No baked dynamic lighting or real-time lighting system is included.
- The layer 1 blockout uses separate void/floor/water/bridge labels and proposed world coordinates. `m` is visually water with a timber deck, logically a proposed traversable tile. Verify doorway clearances, wall footprints, bridge geometry, actor radius and foreground coverage with real movement. The room names foreshadow later themes; they are not ten different floor locations.
- Keep the interconnected room approach and the surface/Depths location systems distinct. Use seeded layouts and progression/return checkpoints from `docs/blackroot/BLACKROOT_DEPTHS_ROADMAP.md`. Do not derive movement, interaction, combat damage, harvesting rewards or checkpoints from sprite alpha, clip timing or art names.
- Use the sample as a visual and collision-review pilot before expanding the actual map set. Tests need to cover actor passage, ability targeting, exits, combat, accessibility, save/load, device performance and fallback textures. None of those are claimed by this art-only release.

## Review and reproducibility

- [Manifest](manifest.json), [validation output](validation.json), [validation guide](VALIDATION.md)
- [Layer 1 layout](design/layer-01-layout.json), [chapter palette data](design/layers-01-10.json)
- [Architecture](previews/architecture-contact.webp), [props](previews/props-contact.webp), [landmarks](previews/landmarks-contact.webp), [ground](previews/terrain-contact.webp), [wall masks](previews/edge-contact.webp), [ambient FX](previews/fx-contact.webp), [ambient motion](previews/ambient-motion.gif)
- Re-export with Node.js and ImageMagick 7: `node scripts/export.mjs`; verify with `node scripts/validate.mjs`. The generated masters are retained unchanged. Re-exporting on a different ImageMagick version can produce different encoded bytes; validate the regenerated manifest and inspect art again.

**Scope boundary:** This completes the environment foundation and visual chapter direction. Future packs cover interactable gate/lever/chest/harvest and trap states; enemies, bosses and directional combat; UI, maps and rewards; deeper chapter themes. No independent torch fixture atlas, dynamic lighting or fully authored floor map beyond the layer 1 blockout. All integration is pending. No gameplay code, live assets, balance, saves or deployment modified. The art branch remains independent.
