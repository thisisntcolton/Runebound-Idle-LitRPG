# PR-ART-002 — Emberforge
**Runebound · Portal Realms · original production art v1.0 · 2026-12-28**

**Status:** exported for integration review. Art workspace only; no gameplay implementation, registry changes, progression rules, save migration, deployment or main merge. Import the selected runtime assets into the gameplay feature worktree; do not merge the art branch wholesale.

## Direction

Emberforge is an industrial volcanic realm built around heat, supply chains and craftsmanship. Cinderwake Foundry is a safe hub, not an active combat zone. Charcoal basalt, riveted copper, crimson banners, glowing molten gold and warm haze distinguish the realm from Hearthwick's green/warm medieval town. Every creature has its own silhouette and material identity. These are original pixel-inspired fantasy illustrations, not reused Blackroot artwork.

## Delivery

- Five distinct 16:9 scene masters: **Cinderwake Foundry**, **Basalt Survey**, **Smelting Halls**, **Crucible Depths**, and **Crucible Warden Sanctum**. All have 1280×720 optimized exports; chapter splash, journal and thumbnail derivatives are also supplied. Use the existing PR-ART-001 atlas and portal art for world navigation.
- Four ordinary enemies, 25 individually drawn poses each: **Cinder Mite**, **Basalt Shell**, **Forge Wraith**, **Brass Jackal**.
- **Crucible Warden**, 30 drawn poses, including separate furnace heat-pulse, cooldown and stagger.
- Three outpost stage facades: camp, staffed workshop, improved outpost. Scale is shared across stages; show growth according to real progression, not fake production.
- Three proposed NPC roles: guide, smelting specialist, trader. Each has matching static full-body and dialogue portrait art. NPC names and IDs are provisional pending gameplay approval.
- Sixteen modular props (mining, metalwork, storage, construction and walkway).
- Four regional effects with four hand-drawn frames each: mining impact, forge sparks, quench steam, heat pulse. VFX are event-driven, not gameplay timers.
- **30 new inventory icon concepts**: 12 equipment, 10 resources, 3 tomes, 2 valuables, 2 potions, 1 food. Exact CATALOG names. Isolated 128×128 PNGs and atlas versions provided.
- Five achievement emblems: pr_a006–pr_a010; one placeable trophy from the Warden’s core and armor. Trophy is decor, not a 31st item or additional gameplay reward.
- Source masters, lossless WebP runtime atlases, isolated portrait/icon PNGs, animated GIF previews, static contact sheets and exact manifest metadata. The superseded draft of Forged in Fire remains visible only in the source master; the runtime badge depicts the actual four creature types.

## Actor handoff

| Catalog ID | Size | Source frames | Event-driven motion |
|---|---:|---:|---|
| pr_emberforge_cinder_mite | 256×256 | 25 | scuttle, ember-spit tell and release, guard, hurt, crumple |
| pr_emberforge_basalt_shell | 256×256 | 25 | heavy gait, head ram, shell guard, recoil, belly collapse |
| pr_emberforge_forge_wraith | 256×256 | 25 | hover/drift, cast, recoil, ember dissipation |
| pr_emberforge_brass_jackal | 256×256 | 25 | articulated gait, crouch/pounce, recoil, side collapse |
| pr_emberforge_crucible_warden | 320×320 | 30 | idle/approach, fist strike, chest pulse tell and release, cool, stagger, collapse |

The intended camera is Runebound's **side-view auto-battler**, with hero on left and opponent on right. Do not introduce top-down/four-direction movement for this pack. These canonical sprites face left. Mirror only after explicit review of asymmetric visual details. Cell-local foot pivot = (128,236) for regular creatures and (160,296) for the boss. Normalization uses one source scale per actor and a common row ground baseline; an original pose may still have minor foot drift. The Wraith's smoke baseline is an anchor, not a literal foot. Use the manifest's per-actor display height hints relative to a nominal 112px rendered hero, not the atlas cell size itself.

Each normal sheet is five rows: idle, approach, attack, guard/hurt, defeat. The Warden adds a heat-pulse row and dedicated cooling/stagger row. Frame index is zero-based, row-major; clips may overlap intentionally. The exact suggested durations, contact index (within clip), frame rects, source-space crop and pivot are in manifest.json. No distinct second attack is claimed for the four ordinary creatures; their main attack or guard represents the documented move. Boss has distinct basic and special clips.

### Integration contract

1. Read the Portal Realms runbook, CATALOG and ART-PRODUCTION first. Reconcile new enemy, item, NPC and plot identities with actual registries. Do not invent reward items from decorative art.
2. Lazy load the selected realm backgrounds and current encounter actor. Load the Warden only when needed. Keep Simple View and motion-reduction support. Verify WebP decoding in the actual battle-stage loader; if it is PNG-specific, export lossless PNG equivalents from the included source/atlas. Do not resize cells independently.
3. Bind idle/approach/attack/guard/hurt/defeat to authoritative state and combat events. Fill/compress the windup to the actual strike time, show contact when result lands, then recover. Never make the visuals alter RNG, damage, timing, resource rewards or XP.
4. Boss telegraph shows only when the actual special warning fires; special release only when the actual event resolves; cool/stagger only during real cooldown/stagger. Do not allow art to create new gameplay phases. If reduced motion, show a still and accessible text feedback; never flash or block input.
5. Render backdrop aspect-fit or choose a responsive crop that preserves floor and actors. Normalized stage anchors are proposed; validate on real desktop/phone UI. Hub hotspots are illustrative geometry, not a movement simulation or a map collision schema. Do not paste 3D-perspective props onto a side-view battle stage unless placement is reviewed.
6. Use outpost stage sprites/props in real plot states, and show production animation only when jobs actually run. NPC portraits and body art are static from matching designs, not work/walk loops. No names baked into source.
7. Run existing saves + combat parity checks, live hit timing and high-speed/reduced-motion tests; mobile layout, texture caching, performance and accessibility checks; all 30 icon registry mappings and 5 achievement IDs. Do not alter balance to make the visual art work.

## Paths

- source/ — 19 original PNG art masters, including corrected emblem; kept unchanged.
- runtime/backgrounds/ — optimized stage / work / hub WebP and derived crops.
- runtime/actors/ — normalized lossless WebP animation sheets.
- runtime/atlases/ — transparent modular props, outpost, NPC, inventory, achievement and regional FX sheets.
- runtime/icons/ — individual 128px inventory / achievement PNGs.
- runtime/portraits/ — independent creature portrait fallback and NPC bust PNGs.
- runtime/outposts/ — individual outpost stage and trophy PNGs.
- previews/ — offline review sheets, motion GIFs, isolated stage compositions, not runtime screenshots.
- manifest.json — authoritative proposed keys, frame/rect/pivot data, source provenance and SHA-256 checks.
- scripts/export.mjs — reproducible normalization from unchanged masters; Node.js + ImageMagick 7.
- scripts/validate.mjs — independent integrity and geometry checks, Node.js + ImageMagick 7.

No external game assets, copy of an existing game, text embedded in sprite visuals, music, or new mechanics. See VALIDATION.md for actual inspections and limits.
