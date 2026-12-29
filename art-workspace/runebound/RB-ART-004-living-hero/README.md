# RB-ART-004 — Living Hero

**Runebound · customizable combat hero animation and modular art pack**  
Standalone art workspace package. No gameplay, class unlocks, balance, saves, or deployments are changed.

## What is included

| Deliverable | Coverage |
|---|---|
| Modular body atlas | 16 articulated and optional costume/prop pieces; 128 × 128 cells |
| Class wardrobe atlas | 16 silhouettes, including all 8 existing and 5 proposed class identities, neutral traveler and 2 extra variants |
| Cloth-color overlay | Alpha mask for approximate dye tint, preserving most metallic detail |
| Equipment art | 12 **review-only** family designs, 2 reused exact existing inventory icons with grip mappings |
| Existing appearance options | 12 fields, original combinations retained; exact option IDs/ranges from current Runebound |
| Shared motion clips | 10 keyframed articulated clips; every supported look can use the same motions |
| Additional signature effects | Shaman, Druid, Artificer; 5 cells each. Paladin and Necromancer effects are in PR-ART-007A; earlier class effects in RB-ART-002. |
| Review materials | Six rendered samples, wardrobe and animation contact sheets, a motion GIF, interactive customization preview, automated validation report |

This is a reusable layered rig, rather than drawing a fixed hero for every appearance combination. The game's original face editor art is retained deliberately: the painted body and stylized frontal face therefore have a hybrid look. Motion is articulated, not bespoke hand-drawn frame-by-frame animation. Its most demanding poses and equipment anchors need live-stage polishing.

## Files and usage

- `runtime/hero-rig.mjs` — stateless rendering and authoring entry point.
- `runtime/pose-contract.json` — clip durations, contact phases, keyframes, class mapping and anchors.
- `runtime/asset-map.mjs` and `manifest.json` — exact crops, source dimensions, SHA-256, wardrobe IDs and candidate mappings.
- `runtime/fx/manifest.json` — effect strip cells, timing suggestions and pivots.
- `reference/appearance.mjs` and `reference/hero-head.mjs` — canonical appearance registry and SVG face artwork copied from the existing project at `ae46798`, with a head-only adapter. Use the game's actual current implementations when integrating; do not fork the save schema.
- `source/` — compressed alpha-preserving review masters; original generated sheets are also kept in the ChatGPT Library.
- `previews/` — rendered review sheets (including animated GIF). 
- `preview/index.html` — independent review app. From this directory serve the pack using `python3 -m http.server 8080` and open `http://localhost:8080/preview/`. No gameplay or saved state is involved.
- `scripts/` — reproducible atlas export, effect export, raster review, validation, and optional browser review. Node.js, sharp and ImageMagick are required for processing; Playwright+Chromium are required only for browser review. The runtime itself is dependency-free.

### Rig contract

```js
import {renderHero, CLIPS} from './runtime/hero-rig.mjs';

const frame = renderHero({
  look: player.look,                  // actual saved appearance, including indices
  classId: actualClassId,              // actual current class, never inferred from weapon
  weapon: equippedItemOrNull,          // {id, iconUrl?, icon?} from game's item registry
  clip: 'attack',
  phase: authoritativeAttackProgress,   // 0..1 from current battle event
  assetBase: '/path/to/this/pack/',
  allowCandidateWeapons: false,
  reducedMotion: prefersReducedMotion
});
```

Use the returned SVG for the visual actor, and the returned `weaponMode` to determine if the host must show its ordinary exact itemIcon. No gameplay APIs are called by this rig. ViewBox is `-24 -12 208 184`; floor pivot is (104,160) in pixel coordinates. Facing right; mirror **the entire layer group** for opponents only if appropriate; handed equipment will mirror. Keep the hero's floor pivot aligned across clips; use the host's real movement rather than moving the real combat actor based on these visual positions.

| Clip | Suggested duration | Visual contact |
|---|---:|---:|
| idle | 950 ms loop | — |
| approach | 600 ms loop | — |
| attack | 680 ms | 58% |
| ranged | 850 ms | 65% |
| cast | 820 ms | 60% |
| guard | 540 ms | 46% |
| hurt | 370 ms | 20% |
| defeat | 1150 ms | hold final |
| victory | 750 ms | — |
| recover | 640 ms | — |

The duration and contact fractions are **art suggestions**, not balance decisions. Adapt motion to combat's real event clock and visual contact to actual outcomes. Do not add a second damage/XP clock. Skip decorative effects in reduced-motion/simple view; preserve the existing portrait view and accessible labels. Never assign a new effect or ability solely because art exists.

### Integration handoff

1. Read the current stage and authoritative battle events before changing anything. Preserve the current stage's semantics for real combat, pet attacks, misses, guards, damage, heals, defeat, rewards, inventory, offline progress and all save fields.
2. Import this pack selectively; use the player's actual saved look and active class. Do not load fixed portraits from the art workspace in place of a customized hero. Keep original head-only UI portrait/edit controls intact.
3. Map event types onto the 10 clips. Existing battle stage drives timing and position; shared poses are render-only. Retain simple view and reduced motion.
4. Wardrobes are **class-themed cosmetic clothing**, not item-specific equipped armor visuals. Preserve actual inventory and equipment badges, and render the game's actual equipped item icon if no approved grip art is mapped. The 12 candidate weapons are style studies, not approved replacements or new items. Existing bronze/iron inventory icons retain their actual pixels with proposed anchors. Do not introduce proposed classes, weapons or stats with the art integration.
5. Use existing RB-ART-002 effect strips, PR-ART-007A Paladin/Necromancer strips and this pack's three new effects only for matching real events. Beastmaster companion appearance stays with the actual pet renderer; do not spawn a decorative replacement.
6. Run at all target viewport sizes and test built-in simple view, reduced motion, every existing class, several extreme saved faces/hair/builds, multiple weapon types and unknown equipment. Check stage floor alignment and defeat recovery, combat parity, save/reload, and performance on mobile. Load sheets once/cache layers instead of replacing massive DOM trees every animation tick in production. Preview is not production implementation.

## Known limits

- The face is the original stylized editor art; its viewpoint is near-frontal while the body is a painted side-facing 3/4 view. Skin tone and selectable facial detail remain accurate, but illustrated skin variants are not newly drawn.
- The rig uses shared articulated movement rather than full hand-drawn pose atlases per class. Individual armor-slot outfits, anatomy variants beyond the existing build choice, separate left-handed art, and per-weapon bespoke choreography are future work.
- The cloth tint mask and weapon grip anchors are proposed, not exact material segmentation. Art effects do not imply gameplay abilities.
- A real in-game integration and browser/mobile review have not been performed; the raster review uses the actual SVG renderer via sharp/librsvg. The browser-review script could not run here because Chromium's binary was missing.

See `previews/validation.json` for measured checks.
