# Portal Realms · Art and asset production
## RB-PR-001 companion · art direction and acceptance contract

**Status:** asset production plan only. No image or animation is implied to be completed or integrated. Do not fabricate placeholder art in gameplay code or mark an asset complete because a proxy moves. Use previously approved Runebound assets where their original identity and scale match. Reconfirm current public asset manifests, RB-ART-002 pilot status and runtime battle renderer before locking art geometry.

## 1. Visual north star

Runebound retains its existing A Realm Reimagined aesthetic: detailed fantasy illustration, aged paper, stone, dark steel, warm bronze borders, muted earthy palettes, occasional magical luminosity, character portrait consistency and readable silhouettes. The new worlds share the same visual language, not the same palette. Avoid literal Blackroot top-down NPC sprites or borrowing identifiable game art; this is original Runebound work. No text, numbers, borders or HUD baked into sprites/landscapes. Asset masters remain art-only; game imports only approved optimized exports and manifest metadata.

### Hearthwick (warm home, a visible settlement)

Maintain recognizable home town buildings and residents. Old Hearthwick remains centered on established streets and familiar town. Add three navigable district vistas with distinct landmarks, street entrances and an understandable sense of scale. Visually depict changes when plots are unlocked, built, upgraded, staffed, paused or specialized. Town upgrades should be tangible, without overloading the existing grid or replacing management UI with another movement game.

- Old Hearthwick: warm stone, rough timber, moss, ochre roofs, grain and softly lit windows.
- Merchant Quarter: brick storefronts, awnings, trade hall, crates, carts, caravan arch and warehouse.
- Craftsmen's Ward: timber yards, tannery racks, forge chimneys, smithing glow, working benches and workshops.
- Arcane District: copper domes, dark observatory, glowing restrained inscriptions, geometric floor pattern, portal tower.
- Shared paving/paths, fields, signposts, gates, fences, roofs, doors and trim; modular props and occlusion layers so plots don't look like pasted cards.
- Distinguish unowned/empty, unlocked, construction progress, built levels 1–5, specialization variants and staffed/paused via visual/accessible UI overlays. No fake animated productivity when job paused. Existing nine building aesthetics first; new building art incrementally. Day/night optional palette variant only if cheap; no gameplay clock dependency.
- Resident/work loops (2–4 in first pilot): merchant at stall, smith at anvil, worker carrying crate, portal keeper. Small optional loops, not a second NPC simulation. Keep established names/portraits matching current game (verify roster). Visitor/furniture interfaces remain readable.

### Alternate realms

| Realm | Visual palette and light | Distinctive silhouettes and motifs |
|---|---|---|
| Emberforge | soot-charcoal, rust copper, deep crimson, pale molten gold, warm smoke | giant furnaces, basalt columns, slag channels, metal walkways, brass pipes, quenched weapons |
| Verdantia | moss green, deep teal, sunlit ochre, russet bark, pale jade | massive roots, living balconies, lush terraced plots, wooden bridges, woven baskets, herb racks |
| Mirrorfen | fog blue, muted indigo, algae green, dusky amber lanterns | canals, reflected silhouettes, stilt houses, reed boats, glass bottles, salvage nets, drowned vault masonry |
| Frostward | cold slate, blue-white snow, lavender shadow, amber hearth | snowbound holds, woven shelters, glacial ridges, fur tents, cairns, frost crystals, expedition trails |
| Astralis | midnight violet, dark slate, silvery white, subdued gold, turquoise runes | floating shelves, star charts, monumental gears, suspended walkways, ring portals, ancient archive towers |

Make each distinct even in grayscale (forms, density, vertical scale, materials). World atlas connects visually to Hearthwick and established Wastes narrative. Avoid five indistinguishable generic battlefields.

## 2. Required asset deliverables

### Portal system shared kit

- A coherent portal construction family: 1 home gate with progression stages inactive → charged → stabilized → expanded, 5 themed world gate variants from same silhouette grammar.
- Gate overlay VFX: dormant shimmer, activate, stabilized idle, travel dissolve/wipe, arrival; reduced-motion still or short fade. No strobe; keep input and text responsive; no blocking animation longer than actual game transition.
- 1 atlas map/master with 6 distinct emblems (Hearthwick + 5 worlds); high-res cropped realm thumbnails, transparent markers, route lines separate from base image. Region icon legible at 32/48/64 px.
- 1 Command Center scene header, 5 world status icons, cargo/route/warehouse/permit state symbols, project completion seal, common out-of-supplies/paused/in-transit/arrived icon semantics; text rendered by UI.
- Original portal/ambient sound optional after visual work; no sound tied to game logic. Existing audio settings respected. No music specified or generated in this runbook.

### Each realm's fixed bundle

| Asset | Per realm | Five realms | Notes |
|---|---:|---:|---|
| Realm splash/atlas crop | 1 | 5 | master for map/chapter |
| Safe hub illustration | 1 | 5 | room for UI hotspots, not baked labels |
| Work-location backgrounds | 2 | 10 | distinct actual local work sites |
| Ordinary combat stage | 1 | 5 | grounded actor baseline |
| Boss stage variation | 1 | 5 | consistent camera logic, readable telegraph |
| Creature actor kits | 5 | 25 | 4 regular + boss per realm, exact CATALOG enemy IDs |
| Outpost stage assets | 3 | 15 | camp + staffed workshop + improved outpost, modular |
| Local NPC body/portrait kits | 3 | 15 | guide, specialist, trader; names/IDs approved by design |
| Ambient environment props | 12–20 | 60–100 | modular transparent props, occlusion separate |
| Regional resource/work FX | 4–6 | 20–30 | mining, harvest, glow, weather/illusion etc |
| Inventory icons | 30 | 150 | allocated from total 200, not additional |
| Achievement emblems | 5 | 25 | allocated from total 30 |
| Boss trophy object | 1 | 5 | item icon only if registered; no double counting |
| Region journal chapter art | 1 | 5 | reuse splash crop where coherent |

Each of the 25 creature kits: distinct concept/reference; idle, movement/ready approach as appropriate, actual attack, alt attack where needed, hurt, defeat/settle. Boss also unique windup/tell, strike, special/phase, recover, stagger, defeat. Avoid pretending eight nearly identical standing poses are animation. A readable contact frame plus separate effect overlay means strike lands when authoritative result occurs. No visual asset determines attack time, hitbox or payout.

Specific enemy traits in CATALOG: segmented Cinder Mite, plated Basalt Shell, drifting Forge Wraith, articulated Brass Jackal, furnace guardian; springing hare, antler charge, coiling snake, stalking lynx, rooting tree boss; skimming insect, eel electric cast, clay guardian, distorted Echo Mimic, masked Quay Oracle; prowler, bulky grazer, glacier crawler, gust Revenant, giant Whitefang; drone, armor sentinel, moth, orrery knight, Nexus Archon. Keep body shape and material continuity across motions. Shared VFX may serve several enemies with per-actor timing/position.

### Hearthwick buildings

Existing 9 buildings: audit usable source art, create variants only as needed. Proposed 14 additional building identities across milestones. Start Town Hall and Warehouse; new plots: Old Hearthwick 9 existing, Merchant +3, Craftsmen +3, Arcane +3. Each district master with accessible empty plot areas; modular buildings at three visible tiers (construction/functional/advanced facade), upgrade accessories levels 1–5 and specialization overlay. Per-plot layers, no rebuilding entire town for every permutation. Specializations first Lumber Yard and Smithy, then rest only if approved.

| Kit | Required components |
|---|---|
| Town Hall | facade, civic banner, project board, charter icon, scaffolding, civic seal |
| Warehouse | empty/loading/storage variants, crate/sack/barrel variants, loading worker loop, inventory/routing status symbols |
| Trade Guild & Caravan Depot | stalls, awnings, manifest board, carts, packing/loading props |
| Hunters' Lodge & Tannery | drying racks, hides, tanning vats, racks, hooks, worker loop |
| Artificer's Workshop & Arcane Academy | benches, tools, gears, crystal apparatus, rune frames, research shelves |
| Training Grounds & Expedition Hall | target props, weapon racks, provision crates, map table, banner |
| Grand Library & Museum | doors, display cases, shelf modules, trophy pedestal |
| Master Kitchen & Treasury | cooking station, fire, storage, secure chest/ledger, status icons |

Civic project landmarks: Freehold banner, Great Warehouse, Grand Marketplace, Interrealm Road/gate, Guildhall, Grand Observatory, Hall of Legends, portal finale seal. Art represents actual milestone unlock; no need for eight full new town backgrounds.

### New skills and classes

- Hunting: 1 field scene (reuse Verdantia trail art where coherent), tracking icon, tools and trail marks, 3–4 distinct active actions (scout, ready, set trap, harvest), target material icons from budget. Use subtle action cues.
- Leatherworking: tannery workbench layers, 3–4 loops (tan, stretch, stitch, reinforce), hide/tool/component icons consistent with items.
- Artificing: assembly bench, layered machinery, 3–4 loops (calibrate, assemble, bind rune, operate), readable component icons, no labels baked into sprites.
- Five class archetypes: Paladin (broad guard, restrained gold ward); Necromancer (charcoal robes, spectral companion); Shaman (earth/air/water motifs); Artificer (brass tools/devices); Druid (linen/bark, nature effects). 1 approved portrait/class identity + compatible body sprite kit, signature animation/effect set and mastery crest per class. Preserve player appearance/gear; do not regenerate separate heroes with arbitrary face/body each action. Match canonical class art. Weapon overlays obey existing slot schema.
- Hero and companion battle backlog remains priority: finish RB-ART-002 geometry pilot and verify already imported assets before new production. Extend base hero attack/cast/guard/hit/defeat and overlays only for supported weapons. Existing pet animation or portrait fallback preserved until approved art.

### Inventory, trophies and UI

Exactly 200 new unique icon concepts: 50 bridge + 150 realm, per CATALOG. Resources and visible equipment/provisions first; map each icon to approved registered item ID, not filename guesses. 20 tomes included, 30 achievement emblems separate. 5 boss trophies with placeable decor counterpart, plus cross-world finale emblem; visual-only placeables not counted as new inventory items. Portal Essence and major cross-world components recognizable in inventory/recipe panel. Rarity frames and text remain UI, not pixels on art.

## 3. Technical spec (lock after first actual integration pilot)

- Actor art: RGBA PNG or lossless optimized equivalent supported by current loader. Pixel-inspired side-view actors, compatible with Reimagined UI. 128×128 baseline hero canvas, foot origin near (64,116), 128–256 px creature cells, 192–384 px boss cells as necessary. These are proposed inherited dimensions; actual renderer/pilot geometry takes precedence after verifying. Fixed pivot across frames, planted feet and consistent scale. Document anchor per clip for weapons, shield/projectile, contact, ground shadow and effects. No alpha halos/baked background. Independent facing for asymmetrical gear if needed; mirror only explicit symmetric policy. Battle stage left/right; not four-direction top-down by default.
- Motion: idle 6–8 distinct frames, ready/approach 4–6, basic attack 8, alternative/cast 6–8, hurt/guard 4–6, defeat 6–8 and hold last; boss telegraph 6–8 and special 8–12. Frame counts targets, not guarantee: adjust art/tempo to hit clock. Contact index and loop/hold specified. Windup fills or compresses to actual timer, contact coincides with authoritative event, recovery may blend/skip at high speed. Never delay action to finish animation.
- Environments: 1536×864+ master, 1280×720 optimized baseline or measured responsive sizes; far/mid/foreground layers and ground guide. Hub/district use separate clickable regions in JSON/UI, not labels in painting. Mobile portrait can crop without actors/critical controls; safe zones and accessible fallbacks. Separate props only as useful; avoid giant alpha textures.
- Icon: 128×128 RGBA master, recognizable 32/48/64 exports, test light and dark backgrounds; no rarity frame, text, duplicate recolor unless genuinely distinct. Optional atlases by realm.
- VFX: alpha strips for portal charge, slash, hit, block, heal, projectile, fire/cold/nature/arcane, illusion, summon, loot; contrast and motion-reduction marker. Ambient loops 6–12 frames or subtle transforms, no flashing; effects not obscure combat.
- Town building: modular tier/overlay with explicit perspective baseline approved from actual town view. No new engine. Record alpha bounds, anchors, intended on-screen size, y-order. Roads/gates/site entrances coherent across districts.
- Loading: selected realm/current fight lazy load; cache revision, release textures where appropriate; safe failure to existing Simple View. Masters, contact sheets, preview GIFs and layered sources outside runtime. Target responsive 30+ fps modest mobile and 60 fps desktop; benchmark. First-entry incremental art budget ~2 MB target per world common stage/atlas/visible sprites, larger boss kits on demand; review targets, not promises.

### Manifest schema

Each pack has versioned JSON. Example only; no asset claimed:

```json
{
  "packId":"PR-ART-002",
  "status":"planned",
  "sourceReference":"approved original Runebound reference",
  "assets":[
    {
      "id":"pr_emberforge_cinder_mite",
      "kind":"actor",
      "file":"runtime/emberforge/cinder-mite.png",
      "sha256":"<computed at production>",
      "cell":[128,128],
      "pivot":[64,116],
      "scale":1,
      "facing":"right; symmetric mirror allowed only after visual QA",
      "clips":{
        "idle":{"frames":[0,1,2,3,4,5],"durationMs":[125,125,125,125,125,125],"loop":true},
        "attack":{"frames":[6,7,8,9,10,11,12,13],"contactFrame":4,"loop":false}
      },
      "qa":{"identity":"pending","geometry":"pending","animation":"pending","runtime":"pending"}
    }
  ]
}
```

Use actual renderer's supported convention; contact index relative to clip vs atlas index clearly defined. Include dimensions, frame rectangles, durations, origins/pivots and overlay positions. Verify SHA-256, type/dimensions, background/stray pixels, frame cells/padding, stable ID mapping, variant source, original rights as appropriate. Track planned → generated → review → approved → exported → integrated → verified; generated does not mean game-ready.

## 4. Art work orders

| Ticket | Priority / milestone | Deliverable | Acceptance |
|---|---|---|---|
| PR-ART-000 | P0 parallel M0 | audit existing art-workspace and runtime, screenshots, resolve RB-ART-002 status | exact IDs, no duplicate/wrong assets, canonical direction |
| PR-ART-001 | P0 M1–M2 | Hearthwick district, first Town Hall & Warehouse kit, portal atlas + home gate + UI symbols; bridge item batch 1 | existing 9 preserved, 12-plot screens desktop/mobile; gate states distinct; text separate |
| PR-ART-002 | P0 M3 | Emberforge complete vertical slice, 5 creatures, regional FX, 30 icons, 5 emblems, trophy | hero scale and event-driven animation, no placeholder; two work sites + hub + fight and boss |
| PR-ART-003 | P1 M4 | Verdantia bundle, Hunting/Leatherworking kits, relevant bridge art | living world, correct hunter/tanner motions, five complete actor kits |
| PR-ART-004 | P1 M5 | Mirrorfen bundle, caravan/trade/warehouse visuals, Merchant + Craftsmen modules | coherent reflection motif, readable UI, resource/recipe mappings |
| PR-ART-005 | P1 M6 | Frostward bundle, expedition kit, chill cues, prep workshop | snow legibility, unobscured controls, boss scale tested |
| PR-ART-006 | P1 M7 | Astralis bundle, Artificing bench/gear/VFX, Arcane District and Observatory | distinct Archive/Engineworks, automation clarity, five complete kits |
| PR-ART-007 | P1 stagger class release | 5 new class identities, signature FX, hero overlays + unfinished RB-ART pilot as audited | portrait/body continuity, supported gear, unique class read |
| PR-ART-008 | P1 bridge & general unlocks | remaining bridge 50-icon budget, 5 emblems, additional town buildings/specializations, civic landmarks | registry diff, no double counting existing/world icons |
| PR-ART-009 | P2 M8 | Unwritten Crown finale scene, Hall of Legends and trophy display, cross-world project kit | finale uses existing bosses/safe FX, no implicit sixth world |
| PR-ART-VERIFY | P0 every pack | art review, contact sheets, animated previews, raw/runtime files, manifest, mapping and gap report | owner visual review + Codex verified runtime scenes, no hidden fallback |

Batch order: one art direction concept → one hub and combat background → one ordinary creature and boss pilot → check geometry in real stage → remaining creature kits → work scenes and props → item icons/trophies/FX → atlas export and QA. Do not mass-generate five worlds before validating actual integration. Missing art requested by Codex as exact registry ID, clip, pivot, reference and dimensions; no substitutes.

## 5. Integration QA

- Compare animation on/off with same seeded combat: HP, skill XP, pet damage, food, loot, counters, timers and first-clear flags exactly equal. Simple View retains actions. Defeat not delayed for art.
- Contact sheets verify distinct poses, consistent pivot/body size/weapon anchors, alpha edge, bounds and transparent background. Check in-game at slow and high actual attack speeds.
- Screenshot 320/390/768/1440, landscape, reduced motion, keyboard/touch; all slots/status/home visible. Home always accessible outside unsafe encounter.
- Profile 30-minute fight/travel switching, lazy load/unload, no texture/listener growth, input latency, frame intervals, download sizes and errors. Report environment and real numbers.
- Retain masters, runtime exports, previews and manifests in pack-specific art folders; import only optimized files into gameplay branch. No main merge/deploy without owner review.
