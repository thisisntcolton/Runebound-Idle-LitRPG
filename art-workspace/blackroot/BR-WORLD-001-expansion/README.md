# Blackroot — The Connected Frontier (BR-WORLD-001)

Art/design production pack for Blackroot in the Idle Realms art workspace. Main baseline: `758721c1ef4dfd756c65817fe58a41a8139e2e98`. Art-only proposal, not deployed or integrated. Existing art style: dark outlined, earthy, detailed 2D overhead pixel art; new environmental palettes and silhouette variation retain that language.

## Scope

The prior world atlas already had ten proposed frontier zones, but the current code now implements Whispering Bog as region 10. Preserve it and make **Drowned Ghor Basin** a separate adjacent wetland. The new proposed numeric IDs 11–20 retain all earlier IDs. Each region contains four original species (40 total) and a modular environmental kit. The world design also establishes an expanded Riverhaven, shared roads, and a continuous surface camera with streamed chunks.

- `design/world-layout.json`: ten maps with dimensions, connectors, biome palette, landmarks, habitat anchors and suggested trails; existing routes and proposed additions.
- `design/riverhaven-layout.json`: proposed city footprint, roads, districts, venues and resident routines.
- `design/creatures.csv`: stable proposed creature identities, mapped artwork & specimen sizes.
- `design/CODEX-HANDOFF.md`: implementation and migration runbook.
- `regions/<id>/`: source art, runtime creature sheets, modular environmental sprites, manifest, ground patterns when available.
- `shared/`: roads, city concept and modular city art.
- `VALIDATION.md`: what was and was not validated; final completion inventory in `manifest.json`.

## Art integration guidance

Creature atlases are pixel-oriented, binary-alpha, fixed cells with a designated ground pivot. Each creature retains its own palette and size relative to Gruk (45–50 px). Use nearest-neighbor filtering. East/west rows are mirrored; front/back companion atlases are supplemental if listed in the manifest. Avoid flipping asymmetric markings unless consciously accepting the tradeoff. Retain the non-gory defeat frame until retirement. Animations are visual; existing combat resolver owns hit timing, damage, rewards, and collision. Do not award loot from sprite events. Clip metadata is authoritative for available poses; no pretend four-direction completeness.

Environment atlas cells contain one prop each. The first three cells in each region are ground texture swatches; use the separate cropped seamless-pattern tiles for practical ground fill. Keep assets and collision separate, sort actors/props by ground anchor and render foreground occluders above actors. Source art is supplied for visual reference and potential further refinement. City concept is a layout reference, not a collision map.

Road art is layered over continuous ground; the artistic road source has natural irregular edges, while the autojoin mask-derived tiles enforce repeatable edge connections. Roads should be authored centerlines with variable width, turns, junctions and appropriate terrain collision, not baked into unrelated rectangular rooms.

The pack is not permission to rename existing locations, replace saves, retune battle stats or write to main. A new gameplay feature branch should integrate incrementally. Keep the current local worktree and any other feature branch untouched.

## Additional review artifacts

- `design/world-topology.png`: schematic connections. Grey edges are legacy; gold proposed walking routes; dashed cyan intentionally separate transfers.
- `design/creature-motion-profiles.json`: per-species visual locomotion/cadence hints, keeping physical speed and hit logic engine-owned.
- `regions/<id>/layout-preview.webp`: a **technical blockout** assembled from the actual art pack, demonstrating basic scale and path/terrain placement. It is not a finished map, collision mask, or a mandate for repetitive texture tiling; use layered variation and curved terrain transitions in production.
