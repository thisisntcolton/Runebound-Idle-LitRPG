# G6-ART-004 — Beer Stand, Tiki Bar & Tavern Environment Kit

An original modular environment art expansion for **From Ale to Empire**, based on the existing G6-ART-001 beer-stand, tiki-bar, furniture and terrain style. Intended to work alongside G6-ART-002 merchant and G6-ART-003 customer sprites.

![Modular beer stand](previews/01_beer_stand.png)

[Open stand (canopy hidden)](previews/01_beer_stand_uncovered.png) · [Tiki pavilion](previews/02_tiki_pavilion.png) · [Open tiki pavilion (roof hidden)](previews/02_tiki_pavilion_uncovered.png) · [Tavern interior](previews/03_tavern_interior.png) · [Tavern facade](previews/04_tavern_facade.png) · [Floor tile repeat preview](previews/terrain_repeat_preview.png)

These are compositions of the **actual runtime pieces** at 2× nearest-neighbor scale, with a few existing actors to show relative scale. They are visual assembly examples, not screenshots or approved game layouts.

## Runtime modules

| Category | Count | Individual sprites | Atlas |
| --- | ---: | --- | --- |
| Beer stand construction | 16 | [stand/](runtime/stand/) | [stand.png](runtime/atlases/stand.png) |
| Tiki pavilion construction | 16 | [tiki/](runtime/tiki/) | [tiki.png](runtime/atlases/tiki.png) |
| Tavern walls and architecture | 16 | [architecture/](runtime/architecture/) | [architecture.png](runtime/atlases/architecture.png) |
| Service, brewing and storage | 16 | [service/](runtime/service/) | [service.png](runtime/atlases/service.png) |
| Tables and chairs | 16 | [seating/](runtime/seating/) | [seating.png](runtime/atlases/seating.png) |
| Decor, lighting and utility | 16 | [decor/](runtime/decor/) | [decor.png](runtime/atlases/decor.png) |
| Roofs, thresholds and rugs | 16 | [roof_trim/](runtime/roof_trim/) | [roof_trim.png](runtime/atlases/roof_trim.png) |
| Floor and terrain textures | 16 | [terrain/](runtime/terrain/) | [terrain.png](runtime/atlases/terrain.png) |
| **Total** | **128** | 112 transparent object sprites + 16 floor tiles | 8 atlases |

## Technical notes

- **32 × 32 logical tile grid.** Use integer scale and nearest-neighbor filtering. Objects may span several tiles and overhang their physical footprint.
- Loose sprites use individual native canvas dimensions. Object atlases are 512 × 512, with 4 × 4 slots of 128 × 128; the terrain atlas is 128 × 128, with 4 × 4 slots of 32 × 32. The manifest contains actual native rects for extraction, not merely slot indices.
- Use [environment_manifest.json](environment_manifest.json) as the authoritative list of stable IDs, textures/rectangles, per-piece origins, logical dimensions, recommended collision footprints, semantic layers, alpha bounds and source provenance.
- Plain walls, window and door modules share a common visible height. Join wall or counter modules using measured bounds, a small overlap or trim/pillar coverage as shown in the previews; independently generated pieces are not guaranteed perfectly seamless at every join. Wide rear walls are nominally three tiles. Start with the preview coordinates, not an assumption that every object occupies exactly its canvas.
- Roofs, awnings, valances and chandeliers are on a separate roof/overhead layer. Hide or fade this layer to reveal the inside. Wall attachments are separate from physical collision.
- Ground textures fill 32 × 32 tiles; rugs, thresholds and borders are independently placeable overlays. The repeated-tile preview and edge-difference diagnostics are supplied for visual review, but these textures are not a mathematically verified seamless autotile system.
- Suggested collision rectangles are *not* gameplay collision data. In a later implementation, use physical footprints, separate interaction zones, doorway opening logic, and actor Y sorting. Test mobile scale and pathing before replacing any active assets.
- No baked characters, UI text, or scene-wide background is required to assemble the environments.

## Layout recipes

[layout_recipes.json](layout_recipes.json) lists the logical coordinates, terrain patches and draw-ordered object placements used to compose the previews. Floor-layer assets are drawn first; wall/structure and furniture layers next; attachments and optional roof overlays last. The recipes exclude character scale references, which are not furniture. They can be used as inspiration for a map builder, not as an approved game map.

## Source artwork and validation

- [source-art/](source-art/) contains the original generated masters, separate from the runtime sprites.
- [validation.json](validation.json) reports dimensions, transparent margins, atlas-region consistency, source-edge review flags, per-group counts, and tile edge diagnostics.
- Original game assets and source code remain untouched; this is an additive art-only workspace pack.
- No Codex integration, production deploy, new balancing rules, building upgrade prices, or saving changes have been authorized by this pack.
- This pack supplies the early environment kit and tavern interior foundation. Later large building stages and extended interiors (shack, store, restaurant, corporation, stairs traversal), damage/seasonal variants, tile transitions and animated lighting are still separate production work.
