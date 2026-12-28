# PR-ART-003 — Verdantia (Runebound Portal Realms)

**Status:** art bundle exported and technically validated; ready for owner review and Codex integration. This directory is art-only. It does not add a realm, change the game, register inventory, award achievements, change saves, or publish anything live.

Verdantia is a living woodland realm supplying Hearthwick with sustainable timber, hide, resin and cultivated materials. Its moss, amber light, enormous roots, woven timber architecture and soft jade magic complement the Hearthwick and Emberforge packs. The Runebound Portal Realms catalog and production plan in the parent directory remain authoritative for mechanics and planned content.

## Contents

| Deliverable | Count and format |
| --- | --- |
| Environments | 6 original full scenes, 1280×720 runtime WebP; splash, journal, thumbnail derivatives |
| Creatures | 4 ordinary creatures, 25 distinct frames each |
| Boss | Greenheart Colossus, 30 distinct frames |
| Hunting and Leatherworking | 2 full action sheets, 16 frames each; 12 skill emblems, tools, structures and activity props |
| Regional inventory | 30 individual transparent 128×128 PNG icons plus 3 lossless WebP atlases |
| Bridge inventory | 6 individual planned Hunting/Leatherworking bridge icons plus atlas (separate from the 30 regional items) |
| World props | 16 modular transparent props |
| Outpost | 3 growth stages with common scale, individual PNGs and atlas |
| NPCs | 3 static body/portrait pairs; guide, leatherworking specialist, trader |
| Rewards | 5 achievement emblems and 1 separate placeable boss trophy |
| VFX | 4 clips, 4 drawn frames each |
| Review material | 23 preview files including GIFs, contact sheets and art-only stage mockups |
| Source | 23 original/final PNG masters; runtime assets derived from them |

## Environment mapping

| File stem | Role |
| --- | --- |
| greenheart-commune | Safe regional hub, civic center and access to work sites/outpost |
| ancient-grove | Sustainable harvesting and cultivation |
| living-trail | Hunting field and tracking |
| greenheart-tannery | Leatherworking workshop |
| under-canopy | Ordinary battle stage |
| colossus-sanctuary | Greenheart Colossus stage |

Backgrounds in `runtime/backgrounds/` are aspect-fit artwork, not tilemaps or walkable collision maps. Proposed normalized anchors and hotspots are in the manifest; confirm in the actual responsive Runebound battle stage.

## Actors and animation conventions

| Enemy ID | Creature | Frames | Reference display height |
| --- | --- | ---: | ---: |
| pr_verdantia_mossback_hare | Mossback Hare | 25 | 62 px |
| pr_verdantia_thornstag | Thornstag | 25 | 126 px |
| pr_verdantia_canopy_serpent | Canopy Serpent | 25 | 90 px |
| pr_verdantia_briar_lynx | Briar Lynx | 25 | 95 px |
| pr_verdantia_greenheart_colossus | Greenheart Colossus | 30 | 186 px |

Ordinary actor sheets: 5×5, 256-pixel cells, pivot (128,236); rows idle, approach, attack, guard/hurt, defeat. Boss sheet: 5×6, 320-pixel cells, pivot (160,296); rows idle, approach, basic attack, root wave, regeneration/hurt, defeat. Canonical enemies face left and stand on the right of the hero; no independently drawn north/south/right views. These are battle-stage animations, not Blackroot overworld movement. Reference heights are suggestions against a 112 px hero, not intrinsic pixel measurements or required combat distances. Preserve pivots and common actor scale when calculating draw sizes, including wide lunges.

The manifest contains each frame rect, source crop, pivot, durations, contact index and event suggestion. Suggested visual timing is not a game timer. Drive contact/hurt/defeat from authoritative results. Keep mechanics and Simple View identical with art enabled and disabled. Root wave and regeneration clips describe visual states only. Never add damage, healing, XP, guaranteed drops or a second encounter from animation events. Reduced motion can use an idle/contact still and omit particle FX.

## Skills and work sites

- Hunting: scout, ready (bow draw/release), set trap, harvest; four frames each.
- Leatherworking: tan, stretch, stitch, reinforce; four frames each.
- Each worker atlas uses 320×320 cells (4×4), pivot (160,296). Hunters and tanners are illustrative role characters, not hero gear overlays. Apparatus is already drawn into worker poses; don't double-layer separate benches/racks.
- Skill tools atlas: tracking emblem, live-capture trap, bow/arrows, trail marks, leatherworking emblem, workbench, tanning vat, stretching rack, untreated pelt, stitched panel, awl and cord, reinforcement rivets/strips.
- Props and worksite images may be reused for tasks already in the catalog; do not create new items for decorative tool art.
- Existing bridge-resource art in Hearthwick pack remains canonical. Six bridge icons here: Trailwalker Bow, Trail Jerkin, Tanner's Hood, Surveyor Gloves, Tome of Trail Focus, Hunter's Jerky. Confirm proposed art slugs against actual registry.

## Integration checklist

1. Read the Portal Realms RUNBOOK, CATALOG and ART-PRODUCTION documents, then `manifest.json`.
2. Import only selected runtime files in the game's asset tree. Retain PNG masters and GIFs in this art workspace. Use lazy loading by realm, encounter and skill; do not bundle all assets at game startup.
3. Map actual game entities to exact catalog enemy and achievement IDs and reconcile proposed item art slugs. Do not duplicate bridge items or award anything from art.
4. Implement shared frame lookup, aspect-fit stage placement, contact timing and fallback to Simple View. Use actual authoritative timers and progression rules.
5. Check responsive scene crops, actor scale at real encounter speeds, art on/off outcome parity, reduced motion, performance and accessibility. Verify in browser at 320/390/768/1440 widths.
6. Owner reviews visual quality; fix any source cut artifacts or animation jitter visible at actual game size before production deployment.

Review `previews/` and `VALIDATION.md` for the measured technical checks and limitations. To regenerate runtime exports from sources, run `node scripts/export.mjs` with Node and ImageMagick 7 installed, then `node scripts/validate.mjs`. The originals are never overwritten.
