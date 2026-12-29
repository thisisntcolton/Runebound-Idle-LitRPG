# AOD-ART-003 — Great Works of Hearthwick

Age of Dominion production-art pack, built directly against live release `33c7125fbf48c740ad3f39052a0f9604818b06a0` and the actual `GREAT_WORKS` registry in `src/data/dominion.js`. Each of the 18 real completed project stages has one original separate illustration. No feature, project ID, cost, reward, save field, prerequisite or timing was created or changed.

| Work ID | Stage 1 | Stage 2 | Stage 3 |
|---|---|---|---|
| wall | Foundations | Ramparts | The Gatehouse |
| market | The Square | The Arcades | The Exchange |
| foundry | The Great Hearth | The Bellows Hall | The Crown Mould |
| library | The Reading Room | The Stacks | The Closed Shelf |
| caravans | Waystations | The Paved Road | The Timetable |
| legends | The Long Gallery | The Infirmary | The Eternal Flame |

## Runtime
- 18 individual RGBA PNG stage sprites, 384×384 with a common floor pivot (192,366).
- Three 3×2 lossless WebP atlases (1152×768), one per paired architectural board. Exact project ID, dimensions, pivot, atlas rect, visible bounds and SHA-256 in `manifest.json`.
- Original source review boards compressed as alpha-preserving WebP; preview contact sheet depicts the progression. Neither source nor previews should load in game.
- Shared physical scale per work; the architecture can grow while the floor anchor remains planted. These are stage illustrations, not new mechanics or synchronized animated construction frames.

## Integration — presentation only
Replace the sizing/scaffold placeholder logic in `src/ui/works.js:workPicture(w, cls)` with a registry-based visual lookup. Use **`workStage(w.id)`**, the real count of completed stages, then select `gw_${w.id}_${n}` from the manifest for n=1..3. For n=0 retain existing bare ground/timber ghost/begun treatment. While contributing to the next stage, retain the latest *completed* visual; if desired keep the existing subtle scaffold overlay only until the next stage finishes. Do not claim a stage is complete when a player merely begins paying. Reuse the same selection in both the Great Works detail card and the Town Map skyline. Leaders can show images at native square aspect or `object-fit: contain`; do not stretch wide wall or caravan silhouettes into a tall box. Alt text should state the real work and stage name. Keep existing card controls, project descriptions, focus, click-away, responsive layout and accessibility. Missing/failed asset falls back to the prior artwork.

The Great Wall stage sprites depict the entire frontage rather than three repeated stock wall pieces. Do not render these as three repeated tiles. The Caravan Network shows a compact network vignette, not a new travel realm. The Eternal Flame is illustrative, not a new animated system. No new stage-zero image is included. All 18 completed images have stable exact IDs.

Use only the required runtime representation (atlas OR PNG). Lazy load the visible detail/skyline stage; do not preload 18 large images if not necessary. No gameplay, balance, project completion, shipment, Ascension, save schema, leaderboards, cloud sync, deployments or other games may change for this art integration.

## Rebuild
`node export.cjs` (Node.js and sharp) reads the original source-map files in the creation workspace or the included compressed review boards, isolates original silhouette alpha, and normalizes sprites and atlases. The export script is design tooling only. Runtime users need only the manifest and chosen visual assets. 

## Live Dominion art mapping follow-up
The live art resolver at this release uses `ART_ROOT = '/assets/runebound/runtime/'` and the shared `art(category,file)` helper appends PNG. The simplest integration is to copy the selected stage PNGs to `public/assets/runebound/runtime/great-works/gw_<work>_<stage>.png`, then use the shared helper (or equivalent image element with meaningful alternative text). Do not place art under gameplay state keys.

For AOD-ART-003B, map the exact nine registered IDs in `itemArt` from `src/ui/realm-art.js` to `resources/dom_*` (components/resources) and `gear/dom_*` (amulet and ring), importing the PNGs into those paths. This preserves existing generic resolver/fallback.

AOD-ART-002 was authored before the actual Dominion implementation was accessible. The release now confirms these reserved civic building IDs: `pr_expedition_hall`, `pr_weapons_foundry`, `pr_artificers_workshop`, `pr_arcane_academy`, `pr_trade_guild`, `pr_caravan_depot`. Apply the new visual prototypes only as explicit presentation matches: Guild = aod_adventurers_guild, Workshop = aod_artisans_cooperative, Academy = aod_rune_research_institute, Merchant Guild = aod_merchant_exchange, Caravan Depot = aod_guild_dispatch, and keep the already existing Advanced Foundry art until an approved dedicated civic replacement is desired. The Royal Foundry is a separate Great Work, not a replacement for Advanced Foundry. Grand Warehouse is an advanced appearance candidate for the existing Warehouse, not another registered building. Unassigned prototype buildings remain review assets. Keep the actual plot reservations, such as Town Hall/Warehouse, and all plot IDs.

The RB-UI-001 armory backdrop and steel-through-Starfall weapon candidate PNGs and attachment mappings already exist in the art workspace. Integrate those as a separate presentation update to the shared live renderer; no save or economy change is required.
