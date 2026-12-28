# PR-ART-001 — Hearthwick, Portals & World Atlas
**Portal Realms / Runebound · production art v1.0 · 2026-12-28**

**Status:** Original art generated, normalized and inspected; ready for integration review, not yet in the game. This asset-only pack belongs on art/idle-realms-assets. Do not merge that branch into gameplay. No save, balance, town state, portal logic or live game behavior is changed.

## Visual identity

Based on the actual original Runebound Hearthwick art at main 1f90d4f, file public/assets/runebound/runtime/locations/hearthwick-town-map.png (blob 16c4a6589cdd23bc938d2f8ec7b1e9b3f0ccb65e). Keep gold-lit medieval timber, warm cobblestones, red/olive/slate roofs, foliage and the established elevated illustrated perspective. The new editable plots have **no baked business art**. Non-interactive perimeter landmarks are scenic. Independent sprites represent owned, constructed and upgraded plots; no fake occupancy.

## What is included

| Deliverable | Count / details |
|---|---|
| District scenes | 4: Old Hearthwick (9 sites), Merchant Quarter, Craftsmen's Ward, Arcane District (3 sites each) |
| World atlas | 1 text-free connected-realms illustration (Hearthwick + Emberforge, Verdantia, Mirrorfen, Frostward, Astralis); 6 derived thumbnail crops |
| Existing town buildings | 9 exact live IDs: lumber_yard, market_stall, cafe, apothecary, smithy, inn, hatchery, herb_garden, quarry |
| New planned building facades | 14: Town Hall, Warehouse, Trade Guild, Caravan Depot, Hunters' Lodge, Tannery, Artificer's Workshop, Arcane Academy, Training Grounds, Expedition Hall, Grand Library, Museum, Master Kitchen, Treasury |
| Building variations | 1 generic construction site, 2 upgraded facades (Town Hall, Warehouse), 4 specialization facades (Timber Mill, Ancient Grove, Weapons Foundry, Armorer's Hall) |
| Portal structures | 4 matching Hearthwick stage images (dormant, charged, stabilized, expanded); 5 themed realm gates; 1 locked gate |
| Modular environmental assets | 12: crates, sacks, barrels, handcart, signpost, planter, wall, fence, lantern, scaffold, cobbled patch, materials |
| Shared interface symbols | 16: 6 realm emblems, 10 logistics/civic/status icons |
| Bridge resource art | 10 item icons corresponding to CATALOG.md's ten bridge resource concepts |
| Portal effects | 4-frame stable idle vortex, 4-frame arrival ring effect; alpha overlays with common center anchor |
| Runtime normalization | 10 uniform-cell RGBA PNG atlases / **86** unique sprite cells; 8 individual starter exports for Town Hall/Warehouse base/advanced and home gates |
| Original masters | 15 full-resolution generated PNGs in source |
| Review samples | 4 populated district composites, complete sprite contact sheet, 4-frame portal idle GIF |

Everything in this first art pack is original to the project, generated using the existing Hearthwick source map and the new atlas for visual continuity. Source masters are retained unchanged; optimized backgrounds and sprites are separate.

## File layout

- source/ — unchanged high-resolution generation masters. Some transparent source PNGs contain colored RGB outside their alpha mask; use alpha compositing rather than viewing their hidden RGB.
- runtime/locations/ — optimized WebP backgrounds, four district maps and world atlas
- runtime/atlases/ — transparent game-ready cell atlases
- runtime/individual/ — eight convenience starter PNGs, exact equivalents to corresponding atlas cells
- runtime/thumbnails/ — cropped realm images (opaque backgrounds)
- preview/ — illustrative static composites and idle preview; **not in-game screenshots**
- manifest.json — authoritative asset IDs, exact source and runtime rects, dimensions, per-cell pivots, normalized world hotspots, plot placement, SHA-256 hashes and suggested clip timing
- VALIDATION.md — numerical and visual QA, known limits and handoff

## Cell and pivot mapping

All runtime atlases are row-major, transparent RGBA. Each item has a rect [x, y, w, h] and pivot [x, y] in cell-local pixels. Use exact manifest data, not source grid guesses. Source cuts are deliberately not always equal because hand-generated spacing differs; runtime cells are equal.

| Atlas | Grid | Cell | Pivot convention |
|---|---:|---:|---|
| buildings-legacy | 3×3 | 256×256 | (128,244) planted base |
| buildings-expansion-a | 3×3 | 256×256 | (128,244) planted base |
| buildings-expansion-b | 3×2 | 256×256 | (128,244) planted base |
| building-variations | 3×2 | 256×256 | (128,244) planted base |
| portal-home-states | 2×2 | 320×320 | (160,308) planted base, shared scale |
| portal-realm-variants | 3×2 | 320×320 | (160,308) planted base, shared scale |
| modular-props | 4×3 | 128×128 | (64,119) planted base |
| ui-emblems | 4×4 | 128×128 | (64,64) center |
| bridge-resource-icons | 5×2 | 128×128 | (64,64) center |
| portal-vfx | 4×2 | 192×192 | (96,96) center |

Static facades, not procedural components or tilemaps. Layer crates/scaffold/lantern/status symbols to express progress and state. Select the advanced Town Hall/Warehouse facade when gameplay defines approved upgrade milestone. For other buildings use existing facade plus appropriate UI level badge or modular accessory until more dedicated upgrade-stage artwork is approved.

## Codex integration instructions (M1+ only)

1. Read ../RUNBOOK.md and ../ART-PRODUCTION.md. Reconcile against latest game state/renderer and actual approved IDs. This pack is **presentation only** until the corresponding gameplay milestone passes its approval gate. Keep existing runtime art available for fallback.
2. Import only selected runtime assets and manifest to an isolated feature branch; do not load source masters/previews at runtime. Lazy-load current district, visible sprites, current gate/atlas, and thumbnails on demand. No new rendering engine.
3. The original map had a 960×620 viewBox; new Old Hearthwick has a compatible ~1.548 native aspect, other districts ~1.777. Use aspect-fit and normalized plot anchors/hotspots from manifest; transform into the fitted image rectangle rather than the whole screen. Do not stretch/crop away selectable plots.
4. Preserve existing plot indices 0–8, append slots 9–11, 12–14, 15–17 only when the approved save migration and district unlocks permit. Coordinates are presentation-only; **never reinitialize or renumber a player's town based on this art**. At an anchor, render sprite using proportional cell size and subtract cell pivot. Y-sort by anchor if layering; clip nothing unnecessarily. Previews depict hypothetical fully built towns; never show them as a player's actual state.
5. World atlas: use manifest nodes and accessible DOM/SVG/button labels (names, lock/unlock, active world, shipment status). Static art contains no routing lines or embedded text. Use non-overlapping hit rectangles, or button/marker centered at centerUV; accessible list and home shortcut remain available at every supported width. The atlas can also serve as the Command Center header.
6. Portal state images are discrete state-dependent visuals, not an animation that grants progress. Optional VFX idle loop at 175ms each; arrival clip 110/150/160/180ms (reverse or short fade for departure if desired), cosmetic only; no world state changes or rewards tied to image frames. Use reduced-motion static/fade. All realm gate states unlock via real gameplay, not artwork.
7. Use existing exact registry IDs for nine original buildings. Every pr_ ID is proposed; map or alias rather than introducing unapproved gameplay definitions just because art exists. Ten bridge resources align with proposed catalog names; do not add inventory items before approved content.
8. Validate exact geometry on desktop, phone and reduced motion, actual old-save/multi-device behavior, and compare progress with renderer disabled. Report art/runtime mapping and remaining gaps. No deployment or gameplay commit without owner approval.

## Deferred / limits

- This covers the PR-ART-001 Hearthwick/district/portal art and the first ten bridge items. The five realms' full environments, creatures, class kits and remaining bridge icons have their own later PR-ART tickets.
- No unique drawn per-level facade for all 23 buildings. Generic scaffolding/accessory layers and selected advanced/specialization art support visual variation now; dedicated level-by-level or extra specialty silhouettes may follow.
- No living-resident work-loop animations or gameplay integration in this pack (planned optional follow-up after actual building placement/character IDs). Existing portrait/NPC art stays intact. Effects are short cosmetic frame sequences, not a real synchronized portal engine.
- Paving patch is a decorative module, not tested as a seamlessly tileable map tileset. All plot geometry is proposed from the illustrated scene, not a migration.
