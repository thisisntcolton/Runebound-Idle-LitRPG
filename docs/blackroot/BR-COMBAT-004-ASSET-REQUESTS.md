# BR-COMBAT-004 — Combat art and audio handoff

**Baseline:** production source at `33c7125`. Preserve the shape, palette, proportions and sprite scale of current Gruk. No artwork from another game is an acceptable substitute. This handoff specifies original art; it does not authorize changes to timing, damage, loot or saves.

## Inventory reconciliation

- **Integrated and retained:** the existing Gruk action sheets listed in [Combat Asset Requirements](./COMBAT_ASSET_REQUIREMENTS.md), creature and boss sheets in `public/assets/blackroot/living/`, existing advanced combat effects, gear portraits, ability icons and Beyond audio.
- **Already created, awaiting integration:** no additional Blackroot runtime artwork was found in the inspected `art/idle-realms-assets` snapshot `6e4a421` relative to the production tree. Do not remove production assets to reconcile that older branch.
- **Requires correction:** current baked-in gear is legitimate art for the existing actor but cannot be exported as-is for the overlay pilot. Produce separately registered body-only variants; do not overwrite existing sheets.
- **Deferred:** full wardrobe, loading art by region, individual NPC equipment variants, and additional ambient field effects. Avoid duplicates of the visible motion and ambient effects already present.

## Equipment pilot — P0

All files below go to `public/assets/blackroot/living/gruk/overlays/`. For **each** file: native canvas 256×288, sixteen 64×72 cells; columns are successive poses, rows are south/west/east/north; pivot (32,64) in **every** cell, by the established Gruk convention. True RGBA transparency, no matte or antialiasing halos. Time against the corresponding production pose, not a newly authored action duration. Combat pose sequence: first cell anticipation, second execution, third contact/release, fourth recovery; held guards keep their held pose, no new mechanical contact. Idle/walk and reaction sheets should follow their existing visual cadence. Use the original body sheet in the corresponding pose as the reference. Do not crop independently per frame.

| ID | Exact filename | Reference / acceptance |
|---|---|---|
| BR004-B01 | `gruk-sword-body-only.png` | Match the shipped sword action. Remove only detachable weapon/shield and helmet pixels; repair obscured pixels without altering silhouette or sprite scale. |
| BR004-B02 | `gruk-guard-body-only.png` | Match the shield guard pose and all four facings; no shield baked into the body. |
| BR004-O01 | `gruk-sword-weapon.png` | One starter sword only. Grip and contact point must align with the sword pose, even after the north and west turns. |
| BR004-O02 | `gruk-guard-shield.png` | One starter shield only. Align the grip and turn alongside the matching shield guard body. |
| BR004-O03 | `gruk-sword-helmet.png` | One existing starter helmet silhouette. Match head position in the sword action; preserve Gruk's distinctive face and scale. |
| BR004-O04 | `gruk-guard-helmet.png` | Same helmet matched to the guard action. |

**Runtime integration:** preload and nearest-filter the verified overlay and body textures with the existing living sheet loader, then opt in from the player’s equipped slot adapter via `AnimatedActor.setEquipmentLayer`. The mapping is by **exact body-only texture key**, with an explicit behind/front assignment per sheet. The renderer follows current frame, origin, lean, scale, flip, alpha and feet-based depth; missing frames, unavailable art and size mismatches leave the layer hidden. Front/back ordering is per matched sheet, not per frame; if a layer crosses the body, deliver separate front/behind coverage or agree a frame-level manifest before integration. Extend the pilot to idle/walk/reactions only when each has a matching body and overlay. Verify all directions at native scale and on mobile. **Fallback:** unchanged baked body sheets; no overlay currently activated.

## Combat action corrections — P1

The original request IDs BR-CA-01 through BR-CA-12 in [Combat Asset Requirements](./COMBAT_ASSET_REQUIREMENTS.md) remain canonical for guard, heavy, throw, bow, slash and enemy action families. Existing usable art takes priority over replacement. These requests cover remaining differentiated presentation.

| ID | Filename under `public/assets/blackroot/living/gruk/` | Existing reference and current fallback | Acceptance / runtime |
|---|---|---|---|
| BR004-A01 | `crossbow-release.png` | Bow/throw fallback action; reference equipped crossbow icon | Show braced release without changing weapon speed. Bind by confirmed crossbow action; cell 3 release. |
| BR004-A02 | `spear-thrust.png` | Generic attack pose plus straight thrust VFX | Hands and tip read in all directions; bind to confirmed spear actions; cell 3 contact. |
| BR004-A03 | `shield-bash.png` | Existing attack/guard pose and contact marks | Shield stays attached to guard hand with clear forward execution. Cell 3 contact; use Shield Bash action. |
| BR004-A04 | `dagger-slash.png` | Generic attack pose plus short straight release mark | Short, one-handed action; bind to dagger kit; cell 3 contact. |

Each action request uses the same sixteen 64×72 cells, 256×288 RGBA canvas, south/west/east/north rows, (32,64) pivot as the pilot. Playback is retimed to the action's existing windup/contact/recovery; no baked motion of the world position. Keep frames grid-aligned; hold the last pose only if the existing action does. Existing spin/slam and support telegraphs remain live Phaser effects.

## Original combat audio — P1/P2

Ship each named cue as `.ogg` **and** `.m4a` (AAC-LC for Safari), at `public/assets/blackroot/audio/combat/` (new directory to register in the existing Beyond audio loader). 44.1 kHz mono, normalized peaks below −1 dBFS, no loop, no unnecessary silence, and no copied game audio. Native/frame dimensions, directional variants, anchors and alpha: not applicable. For impact and defense, put the transient inside the first 20 ms; release must read by 40 ms. Trigger exactly once at the named confirmed event using the existing effect mixer; test overlap and iPhone audio unlock. Reuse the existing cues as loudness/style references, not as instructions to reproduce protected sounds.

| ID / priority | Filename stem | Approx. length | Runtime event / current substitute |
|---|---|---|---|
| BR004-S01 / P1 | `melee-heavy-release` | 150–250 ms | Heavy melee release / sword swing |
| BR004-S02 / P1 | `impact-blunt` | 120–220 ms | Confirmed blunt contact / generic hit or heavy slam |
| BR004-S03 / P1 | `block-shield` | 100–180 ms | Confirmed shield block / mine |
| BR004-S04 / P1 | `block-weapon` | 100–180 ms | Confirmed weapon block / mine |
| BR004-S05 / P1 | `block-perfect` | 140–260 ms | Perfect guard / forge strike |
| BR004-S06 / P1 | `guard-break` | 180–280 ms | Broken guard / debuff |
| BR004-S07 / P2 | `equipment-break` | 140–260 ms | Confirmed equipment failure / debuff |
| BR004-S08 / P1 | `impact-stone` | 80–150 ms | Confirmed rock contact / generic creature hurt |
| BR004-S09 / P1 | `bow-release` | 140–220 ms | Arrow release / no dedicated cue |
| BR004-S10 / P1 | `crossbow-release` | 110–180 ms | Crossbow release / no dedicated cue |
| BR004-S11 / P2 | `bolt-explosion` | 180–350 ms | Resolved explosive bolt / forge strike |
| BR004-S12 / P2 | `ground-slam` | 200–380 ms | Confirmed heavy contact / guardian slam |
| BR004-S13 / P2 | `creature-defeat` | 160–300 ms | Confirmed defeat / generic creature hurt |
| BR004-S14 / P2 | `rare-loot` | 300–600 ms | Confirmed rare-or-better reward / discovery (coin when gold is awarded) |

Existing reusable cues include sword swing, sword hit, creature hurt, guardian slam and coin. Use a short muted block compared to the bright perfect cue; the latter should not be louder than a boss hit. Rare rewards should be recognizable at low volume without a sustained melody.

## Backport and device checks

The Age of Adventure branch (`8e524a3`) was reviewed for diagonal facing, bounded collision steps, zoom/smoothing and canopy occlusion. Only visual diagonal hysteresis and displacement-driven facing were selected; changes to movement integration, collision and camera bounds were not transplanted into Art of War. Confirm iPhone Safari portrait/landscape, simultaneous movement and guard, safe areas after rotation, background/resume, reduced effects, audio unlock, save/reload, and crowded fights. Treat emulated touch as regression evidence, not a substitute for the device.

Before BR-DEPTHS-001, validate the original overlay and sound pack against the contract, complete the live equipment pilot, and exercise a mixed encounter and boss on physical Safari.
