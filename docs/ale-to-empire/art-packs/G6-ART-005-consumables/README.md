# G6-ART-005 — Drinks, Ingredients, Food & Inventory Library

Original inventory and tabletop art for **From Ale to Empire**. This expansion preserves the warm, outlined pixel-art style of G6-ART-001 and is designed for the G6-ART-002/003 character and G6-ART-004 environment libraries.

![Tabletop showcase using native world sprites](previews/tabletop_showcase.png)

The showcase composes actual exported sprites on G6-ART-004 furniture, enlarged with nearest-neighbor for review. It is not a live game screenshot.

## Asset roster

| Category | Inventory icons | World/tabletop sprites | Preview |
| --- | ---: | ---: | --- |
| Served drinks | 16 | 16 | [Drinks](previews/served_drinks.png) |
| Bottled stock | 16 | 16 | [Bottles](previews/bottled_drinks.png) |
| Brewing ingredients | 16 | 16 | [Brewing](previews/brewing_ingredients.png) |
| Kitchen pantry | 16 | 16 | [Pantry](previews/pantry_ingredients.png) |
| Prepared meals and platters | 16 | 16 | [Meals](previews/prepared_meals.png) |
| Bakery, snacks and sweets | 16 | 16 | [Bakery](previews/bakery_snacks.png) |
| Vessels and supply containers | 16 | 16 | [Containers](previews/containers_supply.png) |
| Shop and inventory utility | 16 | — | [Utility](previews/inventory_utility.png) |
| **Total** | **128** | **112** | [Complete catalog](previews/all_categories.png) |

## File layout

- [runtime/icons/](runtime/icons/): 128 individual 32 × 32 transparent PNGs, centered inventory icons.
- [runtime/world/](runtime/world/): 112 individual transparent native-sized prop PNGs; small tankards, bottles and ingredients, dishes and trays, crates and kegs.
- [runtime/atlases/](runtime/atlases/): 8 icon atlases (4 × 4 cells of 32 × 32 pixels; 128 × 128 images) and 7 world atlases (4 × 4 cells of 48 × 48; 192 × 192 images). World sprites retain their individual native width/height within the fixed atlas cells.
- [source-art/](source-art/): 8 high-resolution generated masters, used as the common source for icon and world variants.
- [inventory_manifest.json](inventory_manifest.json): stable art IDs, individual paths, actual atlas rectangles, native dimensions, origin/pivot, source cell, alpha bounds, SHA-256 checksums, and advisory existing-asset cross-references.
- [validation.json](validation.json): geometry, alpha, atlas-region pixel consistency, source-edge flags and group counts.
- [previews/](previews/): eight labeled category sheets, one combined overview and one tabletop showcase.

## Integration guide

1. Use the inventory icon for inventory slots, order lists, shop displays and menus. Render the world variant at logical native size on a counter, table, storage display, or as a dropped object. UI-only utility symbols intentionally have no world variant.
2. The new IDs use `items.<category>.<name>`. These are **art IDs**, not approved item database IDs. Existing beer, coin, ledger, hammer, reputation, and mug assets are preserved; the manifest's legacy ID lists are suggestions for future mapping, not replacement instructions.
3. Use nearest-neighbor filtering and transparent PNG textures. Icons use center origin (16,16); world objects use explicit bottom-centered pivots (one logical pixel above the bottom edge). Actual atlas rectangles are supplied per variant, so no runtime cropping of source artwork is necessary.
4. The icon and world variant share the same master silhouette and colors. Tiny world props may have less fine detail by design. Placement on a table or counter is up to the scene and surface anchors; do not derive collision from the graphic rectangle. Stock items such as barrels and crates can use a separately approved collision footprint.
5. No new game items, recipes, serving animations, prices, effects, inventory limits, unlocks, or balance rules are defined by this art pack. Prepare those deliberately in a later development assignment.
6. Review icon contrast/readability in actual mobile and desktop inventory UI, and test item placement and visual overlap with actors before active integration.

## Review

The categories are a broad art foundation, including future stock and meals. The existing game presently serves beer and the extra items are not playable merely because their artwork exists. The fruit and brewing ingredients are static grouped sprites; there are no separate pouring, eating, brewing or cooking animation frames in this pack. Reuse G6-ART-002 and G6-ART-003 character animations as a starting point, then commission additional prop animation if needed.

The art stays on the dedicated `art/idle-realms-assets` branch. No gameplay code, save state, current public assets, deployment, or live balancing is modified.
