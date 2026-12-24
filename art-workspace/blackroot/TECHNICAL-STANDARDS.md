# Blackroot art delivery and validation standards

For producers and later Codex implementation. This is a specification and review checklist, not an executable change. Source code and confirmed target branch contracts take precedence over historical docs; log conflicts instead of silently shifting pixel sizes or game IDs.

## Original style and asset identity

- Reference current Gruk base sprites, portrait, original hut/hall and actual scene rendering. Colorful, stylized, readable fantasy pixel art; use original designs, no external IP character/UI replication. Preserve Gruk's distinct olive-green skin, tusks, topknot, proportions and current leather/wood/iron motifs. Orc village design is heavy wood, patched hide, stone, iron, tusks and banners; Riverhaven more human merchant colors and settlement architecture; different biomes have distinctive foliage/stone/water palettes, but keep perspective and character scale aligned.
- Use nearest-neighbor, transparent RGBA PNG backgrounds; avoid antialiasing, opaque matte, stray pieces from adjacent cells, fake transparency, embedded captions, grid, baked rarity badge, nameplate, selection effects or non-motivated shadows. Source art may be large, runtime is native logical pixel size. Source PNGs remain separate, without lossy recompression.
- Keep current runtime pixels where already approved; new art can be alternate candidates or compatible replacement, not a forced redesign. All identity mapping is by exact stable source key. Distinguish a catalog entry, a source file, a visual variant, a unique frame, an atlas cell, and an integrated game asset.

## Native frame contracts — verified current main vs planned

| Asset type | Native and grid | Origin / order / timing | Notes |
| --- | --- | --- | --- |
| Gruk legacy base | 48×56, 8 columns × 4 rows = 384×224 | S,W,E,N; origin (0.5,52/56) = (24,52); scale .85; row starts r×8, walk 0–3 at 9fps then swing 4–7 at 12fps; idle frame 4 | Match actual loader and original PNG. The swing and idle use the same base row; reviewed derivative must preserve the old contract. |
| Gruk existing actions | 48×56, 6 columns × 4 rows = 288×224 | S,W,E,N, each direction six frames, 12fps default, existing event timings may override | chop, pickaxe, gather, harvest, bucket, fish, club. New clips need accepted loader/keys. |
| Gruk new idle/hurt/work | Proposed current-compatible 48×56: 4×4 idle = 192×224; 3×4 hurt = 144×224; 6×4 work = 288×224 | same anchor; idle about 5fps, hurt about 12fps, work contact at frame index agreed with code | Later branch doc proposes 56×56/anchor (28,52); if source padded, explicitly record crop/pivot and provide actual accepted runtime format. No silent incompatible substitution. |
| Existing resident survivor proxies | 64×80 cells, 4×4 = 256×320 | (32,77); existing proxy pose rows are state groups, not true direction banks. idle 3fps, walk 7, work 5, interact 8 | 7 mapped survivor roles; inspect exact ID/manifest. |
| Proposed resident production action banks | 64×80, 6×16 = 384×1280; secondary 6×12 = 384×960 | S,W,E,N within each group; walk/work/carry/idle 6/6/6/4 frames, 7/5/7/3fps; deposit/secondary work/rest 4/6/4, 6/5/3fps; unused cells transparent, (32,77) | v0.15 manifest, apparent height 24–28 world pixels. No character displacement in atlas. Defense poses four directions × four frames. Urga/generic worker legacy request uses separate 32px sheet. |
| Creature official non-boss | 18 columns × 4 direction rows; normal 32×32 = 576×128, large 64×64 = 1152×256 | S,W,E,N, row offset direction×18; idle 0–3 6fps loop, walk 4–7 10fps loop, attack 8–11 10fps once, hurt 12–13 10fps once, death 14–17 8fps once. Bottom-center foot pivot with exact native frame anchor per creature. | Current glob loader expects filename slug, 64px only for black-bear, dire-wolf, mossback-troll, corrupted-treant, marsh-lurker; others 32px unless target contract revised. Older alternate state-row document is not compatible. Separate extra telegraph frames, do not move standard offsets. |
| Beyond creature existing | 64×64 cells, 3 rows x 4 frames in manifest; existing portrait/still and motion assets | origin (.5,.9375), existing proxy offsets | Retain as references, no claim of articulation. Existing legacy rabbit/goblin/bandit banks 48×48 cells, 8 frames horizontal; retain fallback. |
| Bosses | 64×64 minimum proposed, adjust with actual intended silhouette and view | ground-center pivot; independent contact, recovery and telegraph; native extent reviewed | No attack timing from animation completion. Extra sheet sizes only with approval. |
| Item icons | 32×32 RGBA; five shield detailed sources 64×64 per current Art of War spec | center silhouette, 2px transparent padding for shield, generous safe margin for all | No text/frame/rarity baked in; optional matched world props with actual dimensions. |
| Fish | current atlas 1024×640, Fish.ts stores 100×64 frames; 100 species | maintain exact fish ID, checked rectangle mapping, optional 32×32 thumbnail | Review original labels and borders; produce clean crops, not cut off tails. |
| NPC atlas | current 480×480, 100 48×48 cells | existing frame keys npc-001…npc-100; preserve face/occupation reference | Static portrait vs world actor is a different asset type (actor approx 28 world px when rendered). |
| Village terrain | 16×16, 256×128 RGBA original requested atlas | top-left, solid surfaces opaque, transitions alpha | wrap checks all edges; no fixed gameplay objects in ground layer. |
| Deep Ironwood terrain | 32×32 | top-left, seams all edges | 46 assets have exact individual sizes in authoritative JSON; animated 4 cells horizontally at 6fps where specified. |
| Other regional terrain | current region-specific 16 or 32px | actual region renderer, grid and overlap | don't normalize incompatible tile sizes. |
| UI | actual existing texture contract; 32×32 item/ability defaults where applicable | scale at native resolution with 9-slice metadata, state variants | UI text stays runtime localized; keyboard/touch focus and accessible contrast. |

## Village geometry — requested wall/roof files at native 1:1 pixels

Use `docs/blackroot/VILLAGE-ART-MANIFEST.md` and actual `systems/VillageBuildings.ts`. The rows below are exact requested exports, not a mandate to discard existing reviewed derivatives.

| ID | Wall w×h | Roof w×h | HalfWidth / back / front / doorHalfWidth |
| --- | --- | --- | --- |
| hut | 42×28 | 54×23 | 21 / 23 / 5 / 7 |
| hall | 60×31 | 72×30 | 30 / 25 / 6 / 10 |
| smith | 46×27 | 58×23 | 23 / 22 / 5 / 8 |
| yard | 44×23 | 56×23 | 22 / 18 / 5 / 8 |
| mill | 46×25 | 58×23 | 23 / 20 / 5 / 8 |
| quarry | 44×25 | 56×23 | 22 / 20 / 5 / 7 |
| stockpile | 44×22 | 56×23 | 22 / 17 / 5 / 9 |
| farm | 48×25 | 60×23 | 24 / 20 / 5 / 8 |
| tower | 28×23 | 40×37 | 14 / 18 / 5 / 6 |
| barracks | 46×26 | 58×30 | 23 / 21 / 5 / 8 |
| fortress | 52×30 | 64×30 | 26 / 24 / 6 / 9 |

File names `<id>-wall.png`, `<id>-roof.png`. Chest is the twelfth footprint, a prop not wall/roof architecture. Encampment shelter 49×36 grounded at original hut plot. Wall horizontal anchor centered; vertical anchor back/(back+front). Roof bottom-center at y-back+5 (depth building y+0.2); walls depth y; shadow separate. Keep open door recess alpha in lower 3–4px and doorway width. Existing reviewed hall/quarry/farm derivatives use source-specific doorX and scale; don't assume their larger art dimensions are these requested ones. Preview native assembly with ground anchor and collision guides.

Interior floors/walls 256×256 with 16px tiles; fixture overlay sizes and top-left anchor in `systems/HutInterior.ts` and manifest. Furnishings atlas 512×256 (16 × 64px cells; clip to actual fixture bounds), floor depth 2000, clear room lane x72–288, y172–430. Gate frames horizontal 80×20 and vertical 20×80, two frames open then closed; collision 76×9 / 9×76 when closed; validate open gap. Settlement FX 192×64 (6×2 cells 32px) drawn 8–24px at separate motivated sources.

## Pack structure and handoff

Inside `art-workspace/blackroot/BR-ART-###-descriptive-slug/` use:

- README.md (pack ID, baseline SHA(s), scope, reference files, status, limitations, integration instructions; include explicit approval gate)
- source-art/ (high-res originals and any source metadata; no gameplay runtime imports)
- runtime/ (loose sprites, compatibility atlases, optional native-sized variants)
- previews/ (labeled contact sheets, true-scale comparisons, transparent background previews, animation strips or GIF using existing generated frames)
- manifest.json (machine readable asset IDs and technical contract)
- validation.json (file count, verified native geometry, transparent padding/alpha, animation counts, anchor/rect checks, crop consistency, known issues; actual integration separately)
- optional mapping.csv (existing game IDs → asset IDs, exact targets and status e.g. preserved, replacement-candidate, new-supported, future-only).

Manifest per asset: stable art ID, target game entity/key and source ref, file path, intended runtime path, source artwork, native width/height, atlas rectangle, per-clip direction order/frame indices/fps/loop, pivot pixels + normalized origin, foot/hand/placement anchor, scale, layer/depth/occlusion, independent footprint reference (do not infer from image), transparency, compression, SHA-256, art status, approved visual variants. Do not label contact frame as authoritative damage time; it is a visual sync hint. Collect real metadata, not guessed values.

### Acceptance and validation

1. Inspect actual current asset and source at native scale and enlarged nearest. Use original user artwork as reference. Create one representative pilot, then replicate a consistent approved visual recipe.
2. Validate PNG dimensions, failed/truncated files, RGBA alpha coverage, margin, hard edges, unintended residue, clipped silhouettes, non-empty used cells and transparent unused cells; atlas rectangles in range without overlap and exact pixel equivalence to loose exports. Source file provenance and SHA-256.
3. Validate ordered frame counts (state/direction), anchor consistency, visible foot planting, weapon socket alignment, scale, true articulated motion, state semantics and motion at native scale (not just enlarged sheet). Keep baked FX separate if they conflict with runtime overlays.
4. Verify underlying art IDs against actual source; report missing/ambiguous/deferred IDs. Confirm node stages, doors, roof fade, terrain seams (repeat test), collision-independent props, occlusion and depth in assembly previews. Distinct silhouette and luminance at 1×; no color-only indicators.
5. Preview at desktop and narrow touch viewport scale before integration; review readability around mobile HUD safe areas. Consider texture memory, atlas loading, duplicates, animation throughput and culling in browser integration; do not assume a universal texture cap.
6. Report honest statuses: proposed → generated → art QA passed → owner approved → integrated on named feature branch → game verified. Only actual tested steps can be marked complete. A rendered mockup is not a screenshot of live gameplay. 
7. Integration separate: inspect fresh refs/ancestry and AGENTS.md; preserve save key, IDs, current game systems and unrelated games. Copy approved runtime assets selectively; keep original fallbacks until tested, no new art branch merge by default. Validate typecheck/build, relevant existing tests, browser actual behavior, native loading on mobile/desktop, actual physical-device results only if performed. No integration/deployment authorized by this document.

