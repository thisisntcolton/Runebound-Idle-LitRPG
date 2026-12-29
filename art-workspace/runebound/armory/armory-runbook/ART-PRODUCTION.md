# Art production and integration specification

The artwork uses Runebound's painted pixel-inspired fantasy textures, clear silhouettes, grounded copper/steel/rune detail and restrained endgame luminescence. Preserve the player's canonical 12-field face editor and body build; use the Living Hero pack as art foundation.

| Armory-qualified pack ID | Scope | Dependency |
|---|---|---|
| Armory/RB-ART-005 | 14 Plate and Mail sets; 4 item icons per set, modular body overlays for 7 tier bands | RB-ART-004 |
| Armory/RB-ART-006 | 14 Cloth and Leather sets, same modular geometry and 56 icons | RB-ART-004; 005 rig validation |
| Armory/RB-ART-007 | Eight weapon families, unique implements, shields/actual offhand props, exact item icon + grip maps, animation adaptations | 004; owned item registry |
| Armory/RB-ART-008 | Named sets, boss rewards; 4-piece family overlays, icons, trophy/preview | approved set IDs, corresponding region art |
| Armory/RB-ART-009 | Enchantment accents and event FX, tier/rarity treatment; reduced motion | actual enchant effect contracts |
| Armory/RB-ART-010 | Workshops, supply-chain materials, recipe icons and collectible/skill artwork, legacy backlog mapped with no duplicates | city/Portal runbooks and approved recipes |

The IDs are scoped to Armory to preserve the historical Beyond the Last Flame roadmap. Original icon backlog and region assets remain separate until integrated/reconciled.

## Modular overlay requirements
- Plate and Mail use the same four equipment slots as today's engine. Chest divides into sleeveless torso, waist/hip module, upper-arm and forearm modules; legs divide into thigh and shin; boots independent; helmet separate. A runtime equip map associates exact item ID to pieces. Mirrored paired limbs reuse the same cutout where appropriate. No glove or shield slot assumed.
- Each item layer has source crop, alpha dimensions, relative attachment and angle; parts reuse RB-ART-004 pose geometry, build scale, exact floor pivot (104,160 in the 208×184 view). The image art has no mannequin, baked head, weapons, shadows or unrelated regions. Use a canonical base garment for missing slots. Helmet drawn over selected head with toggle; mask/hair occlusion is a presentation decision, not appearance data reset. Keep face readable.
- Inventory icons 64 or 96 px alpha, identifiable at 32 px. Use same equipped piece art for icons, not mismatched random art. All material/color groups identifiable by shape and texture; show tier label in game. Normalize exports to explicit cells/pivot, use alpha padding; atlas rows never guessed. Original source masters, export/validation scripts and review contact sheets stored separately from runtime. Colors may not be tintable; retain selected hair/skin/build and undergarment where meaningful, don't falsely recolor metal.
- Actual gear icon replacements only after owner visual approval; no silent rename or substitution on existing chest/leg items. Proposed Mail IDs are **not registered game content**. A serviceable review pack is not the live renderer. Test real stage with mixed tier/family, missing/unknown item, naked/base hero, every class and extreme looks. Use hero's exact weapon/pet from host. No loop/attack timing introduced by sprites. Data-driven fallback, no new mechanics. Reduced motion still shows gear.
- Source sheets can be compression-preserving WebP for review; original generated PNGs retained in Library. Runtime transparent atlases only, eager load current item tiers, lazy-load other assets on equip. Include per-file SHA and dimensions, validation counts, approximate helmet and grip notes. Validate no clipped sampled poses, contact/duration parity, actual device review before interpreting art as complete integration.

## Quality review
Review 14 full suits, isolated pieces and icon sheet at 32px, mixed colors, 10 motion clips in live art sample, body build lean/average/broad, hair and helmet off/on, unknown/legacy fallback, exact held weapon. Readiness for game integration includes visual polish of articulated joints, face/helmet alignment, no clipped weapons, no frame drift and mobile performance. No in-game art QA can be claimed from a standalone atlas export.
