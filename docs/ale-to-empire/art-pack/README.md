# G6-ART-001 — From Ale to Empire
**Idle Realms / Game 6 • Artwork starter pack v1.0**

An original 2D pixel-art fantasy entrepreneurship simulator. A failed adventurer, kicked out of yet another party, starts selling beer to passing adventurers. His business evolves from one humble roadside beer stand into a multistory merchant corporation.

**Working title only:** From Ale to Empire. The project name is not locked. The six-stage business progression and 2D pixel-art direction came from the creator; the exact character appearance, color treatment and asset sizes are proposals.

## What's in the archive

| Folder | Contents |
|---|---|
| `source-art/` | 10 original high-resolution generated artwork sheets, including the opening key art. Preserve these as master artwork; do not ship all of them in the game bundle. |
| `runtime/characters/` | Three protagonist outfits, nine customer/employee designs, 16 merchant walk frames and a 4×4 motion atlas. |
| `runtime/structures/` | Six transparent business stage exteriors. |
| `runtime/props/` | Twenty-four furniture, equipment and tableware sprites. |
| `runtime/world/` | Sixteen landscape, construction and commerce objects. |
| `runtime/icons/` | Thirty-six 32×32 inventory and progression icons. |
| `runtime/terrain/` | Twenty 32×32 tile sprites and a 5×4 terrain atlas. |
| `runtime/ui/` | Twelve transparent, unlettered UI assets. |
| `runtime/effects/` | Fifteen effects/reaction sprites and a 5×2 animation atlas. |
| `preview/` | Seven assembled preview images. The roadside scene is an asset composite, not a running game. |
| `docs/` | Machine-readable asset manifest, technical art guide, validation report and Codex handoff. |

**160 runtime PNG files**: 157 individual assets/frames, three atlases. Source sheets and previews are additional. Every runtime file has a corresponding manifest record.

## Start here

1. Inspect `preview/starter-scene.png` to understand initial game scale.
2. Inspect `preview/business-progression.png` for the six approved business categories.
3. Read `docs/ART_DIRECTION.md` and `docs/CODEX_HANDOFF.md`.
4. Load production candidates by stable IDs from `docs/asset-manifest.json`.
5. Start with the beer stand gameplay. Later buildings are art-ready exteriors, not implemented business systems.

This archive contains artwork, not a game implementation, and has not modified the Idle Realms repository. It provides a first visual foundation for prototype development. Source art is AI-generated; the runtime files are alpha-preserving technical slices and point-resampled sprites. Some source masters are illustrated at slightly different pixel densities. Playtest and polish before public release.
