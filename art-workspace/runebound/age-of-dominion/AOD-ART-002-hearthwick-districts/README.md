# AOD-ART-002 — Hearthwick: The Dominion Districts

Original Age of Dominion artwork following PR-ART-001 (Hearthwick, Portals & World Atlas). This is an **art-only** pack. It extends the existing nine businesses and district art; it does not create buildings, levels, project costs, workers, plots or a travel mechanic in code.

## Art direction and asset inventory
- Nine existing business registry IDs, three visually distinct stages each (starter / developed / masterwork). 27 drawn building sprites.
- Eight new civic/specialty architectural concepts. Asset keys are art-only proposals, not registered business types.
- Twelve independent street modules and props. Cobblestone road samples are decorative pieces, not seamless walkable tiles.
- One connected city-wide Hearthwick illustration with Old Hearthwick, Merchant Quarter, Craftsmen's Ward and Arcane District in one landscape. It is an atmospheric navigation backdrop, not a drawn representation of actual town ownership.
- Six populated district composites built from PR-ART-001's **empty plot** backgrounds and the new actual modular sprites: Old Hearthwick in three tiers; Merchant, Craftsmen's and Arcane district examples. Review only.

Runtime atlases and individual PNGs use 256×256 alpha cells, floor pivot (128,244), exact crop rectangles and SHA-256 hashes in `manifest.json`. Shared scale per existing building family makes more-developed buildings visually grow. Distinct stages are not additional gameplay building levels. The same sprite can be used at any real upgrade level dictated by a later style mapping.

## Use with existing town art and save-safe expansion
Dependency: `../../portal-realms/PR-ART-001-hearthwick-portals/`. Retain the original **empty** district canvases. The new pack's `manifest.json` mirrors their actual proposed plot anchors and native dimensions; use the upstream manifest for current location files. Code should scale using the fitted image rectangle (not viewport), draw occupied parcel sprites at its ground anchor, subtract the common pivot, and sort by ground Y. Avoid changing existing parcel IDs or occupancy based on art. New parcels 9–11, 12–14 and 15–17 appear **only when the corresponding district is actually unlocked and present in the save**. Existing 0–8 never renumber. If production identifiers differ, use a presentation mapping rather than renaming save IDs.

Illustrative stages:
- Old Hearthwick (plots 0–8): the existing businesses with starter, developed or masterwork representation.
- Merchant Quarter (9–11): existing Town Hall artwork, grand warehouse variant and merchant exchange concept. If civic reservations are approved, retain their real IDs. Do not build a second registered warehouse because there is new art.
- Craftsmen's Ward (12–14): illustrative guild hall, artisans' cooperative and foremen's hall.
- Arcane District (15–17): illustrative research institute, conservatory and guild dispatch.
This occupancy is a review scenario, **not a required town layout**, lock rule, or evidence of implemented gameplay. Display actual saved buildings only.

## Integration
The three building bands are visual groupings: use the existing building level schema and owner-approved mapping, do not change prices, output, wages, supply requirements, upgrade effects, project costs, worker rules, Ascensions or XP. Keep unmapped buildings on their existing artwork. All eight civic IDs are proposed; use them for exact real assigned building IDs only after registration decisions. AOD-ART-001 workers may be placed near the relevant real working building, not baked into sprites. Only when work actually occurs; do not drive real production from animation.

Use the overview as optional district navigation art (accessible text/controls separate), then display the existing district canvas with dynamic parcel overlays. Do not flatten the preview images into game state. Road pieces may be placed as decorative scene modules where they fit; they are not seamless auto-tiling or movement collision art. Great Works and their construction stages belong to AOD-ART-003.

Keep source masters and review compositions out of the public runtime bundle. Choose atlases **or** stand-alone sprites, not both per screen; lazy load active district and art family. No need to preload all artwork. Preserve existing clickable plot hit regions, focus, escape/back/click-away and responsive scaling. Actual Codex integration and playtesting still pending.

## Recreate
`node export.cjs` (Node + sharp) with PR-ART-001 present; source/*.webp are alpha-preserving review masters. Source-map references original generated PNG names for review records; exporter falls back to included WebPs. Atlas export is cropping, resizing, placing on transparent canvases; no new drawn frames are synthesized.

## Review status
The five atlases contain 47 independently isolated original art sprites and are stored as **lossless WebP**; all 47 individual sprites are transparent PNG. The exporter detected each full silhouette as a separate alpha component, preserving the complete outline and removing disconnected neighbor fragments. The illustrated overview is a compressed WebP. All district composites are review-only. No in-game rendering, gameplay or device tests have been run. Visual construction effects, smoke/water frame animation and Great Works construction art are future packs.
