# Codex handoff: G6-ART-001 — artwork integration brief

The user has approved the 2D pixel-art direction and six business stages: **beer stand → tiki bar → shack → store → restaurant → multistory corporation**. From Ale to Empire is a working title, not a final brand.

## Instructions for the next implementation task
1. Inspect the Idle Realms monorepo, existing game registration, routing, responsive canvas conventions, save isolation, branch policies and installed game tooling before choosing an implementation architecture. Do not assume a stack or path solely from this archive.
2. Keep Game 6 isolated from other games. Create a dedicated feature branch only after the implementation task is authorized; no merge or production deploy without approval.
3. Extract this pack to a temporary directory, verify files against `docs/asset-manifest.json`, review the preview and technical art notes. Place only the required `runtime/` assets under the game-specific static asset directory; preserve the source-art elsewhere as provenance if repository storage policy permits. The manifest uses archive-relative paths; rewrite the root mapping at import, not the stable IDs.
4. Prioritize the initial beer stand loop. Preserve the story: a repeatedly rejected adventurer turns to selling beer to passing heroes. Do not start the player with a completed tavern.
5. Build the first location using grass/dirt tiles, roadside scenery, the beer stand, supplies and recognizable customers. Reuse the individual counter, tapped barrel, mugs, coin icons and reaction sprites for meaningful service interactions. The merchant sprite sheet has 4 walking directions; static NPCs are intentionally front-facing only and are not animated four-direction characters.
6. Use nearest-neighbor rendering. Follow origin metadata for draw ordering; do not derive the physical collision polygon from the entire image rectangle. Establish separate pathfinding/service positions. Test scene readability at mobile and desktop widths.
7. Do not implement the later economy solely because art exists. The building sprites are a progression foundation, not an approved balancing sheet or feature spec.
8. Do not crop master art on the fly; use the ready-separated runtime sprites. Use stable IDs rather than index-based lookup except for explicitly indexed atlases. Do not reuse imagery from existing proprietary games.
9. Do not use the title art as a static background in place of an interactive world. `preview/starter-scene.png` is a composited visual example, not a screenshot.
10. Keep the business mechanics configurable and save schema versioned. The art pack imposes no final costs, skill cap, employee simulation, opening gold or monetization.

## Suggested v0.1 scene assets
- `structures.01_beer_stand`
- `characters.merchant_walk_atlas`
- `characters.knight`, `characters.dwarf_miner`, `characters.elf_archer`, `characters.orc_mercenary`
- `terrain.terrain_atlas` (see tile ID map)
- `world.oak_tree`, `world.golden_tree`, `world.supply_cart`, `world.stacked_crates`, `world.road_sign`
- `props.tapped_barrel`, `props.wooden_counter`, `props.empty_pewter_mug`, `props.foaming_beer_mug`
- `icons.beer`, `icons.gold_coin`, `icons.ledger`
- `effects.reaction_order_beer`, `effects.reaction_happy`, `effects.effects_atlas`
- `ui.wood_panel`, `ui.inventory_slot`, `ui.button_teal`

## Acceptance checks for later implementation
- Initial world renders correctly at mobile portrait, mobile landscape and desktop.
- Stable asset IDs resolve without 404s; frames index correctly and use shared origins.
- Character paths and interaction zones avoid fixed props and remain physically reachable.
- Buying stock, serving a customer and reinvesting can form a complete loop.
- Existing games and saved profiles stay untouched; no deployment without permission.

This file is a handoff brief only; it does not authorize or claim a completed implementation.
