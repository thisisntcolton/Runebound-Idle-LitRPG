# Armory/RB-ART-005 — Modular Plate and Mail
**Runebound: The Armory · original artwork · art-only release**

Seven tier bands, 14 visually distinct suits, 112 separately drawn wearable pieces and 56 matching 96×96 transparent item icons. The Plate pieces map to exact existing equipment IDs; the Mail pieces use reserved proposal IDs from the Armory equipment catalog. **Nothing here registers a new item, recipe, skill, class or combat effect.** Owner review and actual integration remain required.

| Tier | Legacy Plate mapping | Proposed Mail family |
|---|---|---|
| I | Bronze (`bronze_*`) | Copperweave |
| II | Iron (`iron_*`) | Ironmail |
| III | Steel (`steel_*`) | Steelmail |
| IV | Mythril (`mythril_*`) | Silverweave |
| V | Runic (`runite_*`) | Runemail |
| VI | Adamant (`adamant_*`) | Cinderweave |
| VII | Starfall (`starfall_*`) | Celestial Mail |

7×2×8 independent pieces: helmet, torso, waist/pelvis, upper arm, forearm, thigh, shin, boot. Four equipped slots per suit: helmet, chest (four components), legs (two components), boots. No weapon, shield, glove, cape or jewelry slot is added. Legs and arms can reuse paired art, with mirroring/layer order adapted to motion. Inventory icons derive from the same painted parts, not separate inconsistent concepts.

## Files
- [manifest.json](manifest.json) and `runtime/armor-map.mjs`: per-item mappings, unique IDs, proposed/legacy status, source bounds and hashes, crop/padding/attachment metadata.
- `runtime/atlases/`: seven RGBA PNG sheets, 1024×256, 8×2 cells, 128×128 each. Top Plate, bottom Mail. Each part has exact crop; use manifest, not guessed cropping.
- `runtime/icons/`: 56 individual RGBA 96×96 icons by exact mapped item ID; candidate replacements for 28 existing inventory images only after approved visual review.
- `runtime/armored-hero.mjs`: reference adapter reusing RB-ART-004 shared poses, appearance model, actual weapon resolver and floor pivot. It chooses each layer from exact supplied equipment. Not the game's production renderer.
- `source/`: seven original generation review masters compressed to alpha-preserving WebP. Full original PNGs retained in ChatGPT Library.
- `previews/`: tier icon contacts, rendered full suits, animation samples, mixed gear and helmet toggle; validation report and 48 paired motion preview frames (GIF). These are reference files, do not ship to game runtime.
- `preview/index.html`: standalone interactive review with all saves' appearance options, all class wardrobes, mix slots and motion controls, proposed item preview opt-in.
- `scripts/`: reproducible source-to-atlas/icon processing, actual SVG raster review, structural validation.

## Review the actual rig

Keep the sibling `RB-ART-004-living-hero/` in the relative art-workspace layout. Serve **art-workspace/runebound** locally (e.g. `python3 -m http.server 8080` from that directory); open `http://localhost:8080/armory/RB-ART-005-plate-mail/preview/`. A local static server is necessary for ES modules. The standalone review deliberately allows Mail proposal IDs and uses review equipment; production should resolve only actually registered and owned items.

```js
import { renderArmoredHero } from './runtime/armored-hero.mjs';
const frame = renderArmoredHero({
  look: actualSavedPlayerLook,
  classId: actualActiveClass,
  equipment: actualPlayerEquipment, // IDs, or objects with id, in 4 armor slots
  weapon: actualEquippedWeaponOrNull, // exact existing registry id/icon
  clip: actualVisualEventClip,
  phase: actualVisualEventPhase,
  heroAssetBase: '/assets/runebound/living-hero/',
  armorAssetBase: '/assets/runebound/armory-plate-mail/',
  allowProposedArmor: false, // only opt-in after actual compatible IDs registered
  hideHelmet: playerCosmeticPreference,
  reducedMotion: prefersReducedMotion
});
```

Returned `equipmentResolved` maps only supported actual supplied slots, `unmappedEquipment` retains unknown IDs for the host to show their original icon/appearance fallback. The actual equipment object and look are never modified. Empty slot remains base garment; a class does not automatically get a set. Helmet rear layer and cap overlay preserve visible facial features, and hide toggle preserves ownership. Real gear conceals some clothing/hair by design. Armor metal and textile painting is fixed, not a tint override. Base uncovered clothing retains existing selected dyes.

**Attachment contract:** same 208×184 view canvas, pivot (104,160), nominal facing right as RB-ART-004. Pieces use the existing bone and build-width geometry. Plate arms/legs use slight width expansion, Mail narrower. Forearm and hand remain separate; actual weapon resolver and pet renderer stay with the game. A second far pauldron layer covers the torso's painted hollow shoulder. Helmet cap uses an approximate 40% top mask over canonical frontal head art; final game-specific helmet fitting and joint polish still required. All 10 shared clips use game-supplied phase, no independent damage timer.

## Validation and integration gates

Reproduce with Node.js and sharp; ImageMagick for atlas component detection; from this pack run `node scripts/export.mjs`, then `node scripts/validate.mjs` with the sibling runbook and RB-ART-004 present. Inspect the icon and suit contact sheets, and the [paired motion preview](previews/plate-mail-motion.gif). Validation passed 70 file dimension/hash checks, 112 modules, 56 icons, 14 full suits and 148 raster checks (100 authored keyframes across Plate and Mail plus 30 mixed-build samples; zero clipped samples). The reference adapter is deliberately standalone to avoid altering the prior pack: when integrating, refactor into a reusable layer resolver rather than maintaining a second geometry engine.

Convert only the approved runtime files to public assets; the source + preview + docs are not production downloads. Cache atlas/texture instances and lazy-load only selected tiers, preserve actual battle state, hide helmet only cosmetically, keep original icon fallback and actual pet. Preserve all 35 canonical metal weapon/armor IDs and actual named/regional equipment (including the 12 Emberforge pieces), their names, stats, recipes, enchantments and existing cloud save behavior. Mail is unregistered and its stats/recipes are **not approved by this art pack**. Any weapon/armor selection and save validation must remain in the actual game's registry and state, not inferred from art.

Known limitations: original saved vector head remains frontal atop painted 3/4 body, helmets are approximate fit; shared articulated clips are not bespoke painted frame sequences per suit; mirrored limbs share art. The reference review is not in-game browser QA or game performance measurement. The full render, equipment UI, reduced-motion behavior, equipped named drops and mobile device review must still be validated on the real stage. See `previews/validation.json` for exact measured raster/structure results.
