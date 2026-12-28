# BR-DEPTHS-ART-002 — Rootbound Warrens interactables, traps, gates and treasure

**Blackroot | The Depths — layers 1–10 | Art-only release 1.0.0**

This second Depths pack follows [BR-DEPTHS-ART-001](../BR-DEPTHS-ART-001-rootbound-warrens/README.md): original, warm moss-covered medieval pixel art, ground-anchored on the proposed 32 px grid, with weathered wood, old metal and contrasting light. It adds the visual state sequences needed to make dungeon exploration feel responsive.

![Interactables on Warrens terrain](previews/warrens-state-showcase.webp)

## Pack contents

**28 object families × four authored states = 112 object frames; 2 effect clips × four frames = 8 FX frames; 8 world pickups. Total: 128 atlas cells across 8 runtime PNG atlases.** Eight original high-resolution source masters retained separately. Runtime exports total approximately 1.1 MB; load only what is needed.

| Runtime atlas | Cell size | Object families and contents | Preview |
| --- | --- | --- | --- |
| `gates.png` | 128×128 | Iron portcullis, wooden double gate, stone seal, root gate | [Contact](previews/gates-contact.webp) · [Motion](previews/gates-motion.gif) |
| `switches.png` | 128×128 | Lever, pressure plate, rune lock, checkpoint dais | [Contact](previews/switches-contact.webp) · [Motion](previews/switches-motion.gif) |
| `mechanical-traps.png` | 96×96 | Spike plate, east-facing dart emitter, floor blade, falling rubble | [Contact](previews/mechanical-traps-contact.webp) · [Motion](previews/mechanical-traps-motion.gif) |
| `elemental-traps.png` | 96×96 | Poison vent, root snare, pendulum blade, fire vent | [Contact](previews/elemental-traps-contact.webp) · [Motion](previews/elemental-traps-motion.gif) |
| `treasure.png` | 96×96 | Wooden chest, iron chest, boss coffer, stone reliquary | [Contact](previews/treasure-contact.webp) · [Motion](previews/treasure-motion.gif) |
| `breakables.png` | 80×80 | Barrel, crate, urn, root barricade | [Contact](previews/breakables-contact.webp) · [Motion](previews/breakables-motion.gif) |
| `harvest-nodes.png` | 80×80 | Copper vein, crystal cluster, cave mushrooms, silk cocoon | [Contact](previews/harvest-nodes-contact.webp) · [Motion](previews/harvest-nodes-motion.gif) |
| `pickups-fx.png` | 64×64 | Eight world pickups and four-frame reward sparkle/triangle warning effects | [Contact](previews/pickups-fx-contact.webp) · [FX motion](previews/effects-motion.gif) |

World pickup sprites: gold coins, silver coins, copper ore, crystal shard, iron key, rune token, rolled parchment and treasure sack. These are visual kinds, not new registered item IDs, loot quantities or economy decisions.

## State contract

All object atlases are 4 columns × 4 rows. Each row has one named object and four successive authored poses.

| Family | Column 0 | Column 1 | Column 2 | Column 3 |
| --- | --- | --- | --- | --- |
| Gates | Closed | Opening 1 | Opening 2 | Open |
| Switches | Inactive | Transition 1 | Transition 2 | Active |
| Traps | Dormant | Warning | Active | Recovery |
| Treasure | Closed | Opening | Open/unclaimed | Claimed/empty |
| Breakables | Intact | Damaged | Breaking | Destroyed |
| Resources | Full | Partly depleted | Nearly depleted | Depleted |
| FX (rows 2–3 of pickups atlas) | Start | Rise | Peak | Fade |

First two rows of pickups atlas contain distinct sprites, not clips. The contact sheets are enlarged preview art. The GIFs loop solely to demonstrate frames; open treasure, depleted resources and damaged/destructed objects must not automatically loop or reset. Gate and switch reverse transitions are allowed only if the host supports them. The sparkle is one-shot; warning pulse may repeat only during a real warning.

### Integration guidance

Use `manifest.json` and [the interaction contract](design/interaction-contract.json). Each visual family defines a proposed ID, source and runtime atlas rectangles, shared scale, fixed pivot, state and suggested cosmetic duration. World objects have bottom-center ground anchors and five-pixel bottom padding; effects have centered anchors. Use integer world placement and nearest-neighbor sampling. Binary alpha is 0/255. Resolve collision against engine-authored footprints rather than sprite bounds.

- **Gates:** Keep the arch frame stable. Let the host choose the safe passable point; never let a visual transition trap an actor.
- **Switches:** Activate only after real interaction. The checkpoint dais uses a lit state after the correct boss defeat (candidate layers 5/10 per the existing roadmap); the layer 1 rest alcove does not grant checkpoint progress.
- **Hazards:** Draw warning long enough for the real telegraph window and retain a stable dormant/active silhouette. Brightening, rune/outline shape, dust or growing roots give warning cues. The real hit area, emitted projectile, pendulum sweep, damage/poise and cooldown are engine-owned. The east dart streak is a baked local emission cue, not the actual full traveling projectile. Use a visible non-color cue in the game and a stable warning under reduced motion. No balance numbers specified.
- **Treasure:** Hold open/unclaimed art until claim commits; restore claimed/empty state on reload without replaying a reward. Baked chest contents are generic visual treasure, not evidence of actual quantities or item types.
- **Breakables and harvest:** Select visual damage/depletion states from actual durability/remaining yield. Keep destroyed/depleted until the engine removes or resets them; advance on actual hit/harvest, not timer-driven art.
- **Reuse:** First pack's shrine/entrance props remain valid; use this pack's animated checkpoint for actual checkpoint instances. Never double-render a static and animated object at the same anchor. Follow Depths-specific location/save rules, preserve existing IDs/values, and use isolated integration branches.

## Review and reproducibility

- [Source-to-runtime manifest](manifest.json)
- [Integration state contract](design/interaction-contract.json)
- [Validation guide](VALIDATION.md) and [machine-readable validation](validation.json)
- [Warrens state showcase](previews/warrens-state-showcase.webp) uses the actual first pack terrain but is an art mockup, not a game screenshot.
- From this folder, use Node.js ≥20 and ImageMagick 7: `node scripts/export.mjs`, then `node scripts/validate.mjs`. The exporter expects the prior pack as a sibling directory (or pass `--environment /path/to/BR-DEPTHS-ART-001-rootbound-warrens`). Runtime atlas and preview checksums recorded in manifest; encodings may differ on different ImageMagick versions.

## Scope and known limitations

This is the complete requested first-pass chapter-1 interactable **art** pack, not a playable dungeon. Four authored states per object, not continuous high-frame-count motion, directional variants or interpolated animation. Gates are front-facing, the dart shot cue points east, and new side-facing art and separate full-projectile sprites may be required by map integration. Warning pulse fading frames are intentionally dim; keep the actual warning legible. Some glow/smoke is baked into trap poses. Final hitboxes, world scale with Gruk, occlusion, reduced-motion behavior, mobile controls, save compatibility and gameplay remain untested. Encounter art, traps' gameplay, puzzles, actual drop tables, registered new resource/item IDs and enemies/bosses are separate work. No gameplay, save, balance, production or Runebound changes.
