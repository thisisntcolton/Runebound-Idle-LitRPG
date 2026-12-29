# AOD-ART-003B — Dominion item icon backlog

Original matching 2D inventory art for the **nine exact registered Dominion items missing icons** in the live release's `docs/runebound-portal-realms/DOMINION.md`. Registry: `src/data/dominion.js:DOMINION_ITEMS`, release `33c7125fbf48c740ad3f39052a0f9604818b06a0`.

| Registry ID | Item | Inventory use |
|---|---|---|
| dom_seasoned_beam | Seasoned Beam | Component |
| dom_civic_girder | Civic Girder | Component |
| dom_field_kit | Field Kit | Component / mission gear |
| dom_warded_lantern | Warded Lantern | Component / mission gear |
| dom_medics_satchel | Medic's Satchel | Component / mission gear |
| dom_relic_fragment | Relic Fragment | Resource |
| dom_old_chart | Old Chart | Resource |
| dom_wayfarers_charm | Wayfarer's Charm | Amulet |
| dom_quartermasters_band | Quartermaster's Band | Ring |

Nine transparent PNGs at 96×96, filenames exactly equal to registered IDs; one 288×288 lossless WebP 3×3 atlas; original compressed review board, preview, manifest and reproducible extraction script. The original art uses matching Hearthwick bronze, iron, leather, aged parchment and runic colors. Item rarity, stats, crafting recipes and prices are not changed. The amulet and ring are inventory icons, not new body attachments.

To integrate, inspect `src/ui/realm-art.js:itemIcon` and the actual asset registry. Map each exact registered ID to its new PNG, keeping normal original item names, existing item type, rarity colors, tooltip/stat data and fallback. Use the same resolver in inventory, projects, recipes, commercial orders, guild supply/report and equipment views. Do not add duplicate items or infer inventory from art. Import runtime files only; previews/art masters are out of production downloads. No in-game or device testing was performed here.

Rebuild with `node export.cjs` (Node.js and sharp) using source-map or included compressed review board.
