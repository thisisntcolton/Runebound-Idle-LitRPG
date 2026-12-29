# Auto-battler and animation art production — RB-ART-002 through RB-ART-005

## Gameplay decision

**Yes: an animated one-hero idle auto-battler is the right next evolution.** Runebound already calculates actual timed blows and gains; we should show the fight rather than make a loading bar its focal point. Keep player control over preparation and decisions, not constant clicking or manually aiming. No multiplayer roster, mandatory tactical grid or movement-based collision in the first release. That would replace the existing game rather than enrich it.

### Target scene

- A wide, layered illustrated battle stage embedded in the existing Combat → Hunting Grounds route. Hero at left, opponent at right, ground plane and legible silhouettes. Zone and opponent name, true HP values, style/stance, available supplies and loadout.
- Native action buttons: choose/retreat, current combat style, auto-eat selection, manual Strike (if enabled by the engine), guard/utility slots and cooldowns. Optional simple mode uses current cards. Explicit keyboard/touch target, Escape/back and mobile controls.
- Character uses saved body/hair/skin/cloth choices where supported; use actual equipped weapon family visuals and gear tiers only when a mapped sprite exists. Keep existing hero portrait and its customization UI; do not silently mutate the avatar.
- Monster idle/breathe, anticipation, hit contact, recoil, recovery, defeat, drop sparkle; HP bars respond to the simulation result. Miss and guard should read distinctly. Loot feed and item icons remain truthful. At high attack speeds merge overlapping decorative splats and don't lag the simulation.
- Companion and summon appear in supporting positions only when actual game mechanic supports them. No extra simulated combatants in phase one.
- Ordinary fights resolve at existing rates. Hero is automatic; user can retreat, change build and inspect drop tables. Advanced boss telegraphs and a tactical preset are a later mechanics milestone, not faked collision or damage.

### Event/renderer architecture for Codex

1. Preserve current engine as sole authority: `src/systems/combat.js`, `src/core/loop.js`, `src/systems/offline.js`, XP, loot tables, abilities, flags and quest rewards.
2. Introduce a presentation event adapter from combat-hit, combat-crit, ability-used, kill, death, and state transitions. If additional timing events are needed, emit immutable snapshots of actual encounter ID/attack sequence, actor, phase, ability ID, countdown, damage/miss/crit/heal, HP after event and target identity; never compute damage from a keyframe or schedule extra attacks. Emit engagement, respawn, retreat, and wave transitions. Deduplicate by event sequence including multi-hit; one state change cannot fire new reward.
3. Continuous wind-up uses actual playerTimer/attackInterval or monsterTimer/attackSpeed; contact/hit FX follows the actual engine result, not a speculative hit. Animation frame duration compresses or skips as needed at faster speeds. Do not delay 1.2s respawn and 0.8s wave transitions (current constants) for art.
4. Keep stage mount across renderView/kill; update DOM/Canvas sprite transforms in requestAnimationFrame, store renderer state outside save. Prefer light Canvas2D or existing dependency where warranted, no new engine dependency. Texture filter appropriate to approved art; no remote assets. Cosmetic RNG isolated from gameplay. Cancel scene subscriptions on route change, reset visual timers after reload or target swap, no memory growth.
5. Fallback to original static-card combat for unsupported special encounters, missing art, reduced motion, low performance, and selected simple mode. Preserve all existing banners: normal, rift, unstable wave/time, Descent strata/floor, Vigil/world boss preparation, guard and repo. Never show the wrong monster art because two names sound similar.
6. Render foreground only; pause/decimate when hidden; catch up state without replaying hundreds of events. Default offline policy stays camping, not AFK combat. A later opt-in offline farm feature needs resource cost, death/retreat, cap, no boss cheesing, and telemetry approval.

### User choices after stage is stable

- Battle presets: a small number of saved per-class farming/boss/survival loadouts (style, food, abilities), no duplicated inventory or free instant switching in encounter if unsupported.
- Autostop rules: stop on low selected food, death/health threshold, target kill count/quest completion. Default safe behavior, visible reason, no infinite retry of a failed encounter. Auto-switch targets is optional later; no unnecessary grind clicks.
- Elite/boss tactics: prep for tells via Guard/Utility choice, buff/food and class signature. Implement in existing fixed-tick resolver with documented bounded states and tests; optional manual moment, auto strategy remains viable. Boss flags and cooldown mechanics must be true, not aesthetic. No new time-based pressure on pure skilling/offline economy.
- Session report: kills, XP, food used, gold, item drops, time and end reason from actual state deltas. A quest objective link returns to Journal. Collection log links Codex, inventory and existing House, no duplicate mechanics.

## Art direction

Respect A Realm Reimagined's detailed fantasy illustrations, parchment cards, slate and bronze frame. Recommend painterly pixel-inspired 2D side-view sprites (not literal Blackroot top-down assets) with readable contour, limited color group per material, restrained lighting and physically aligned feet. Two genuinely directional side poses for asymmetrical weapons instead of mirroring; full four-direction characters only if later open-world movement is approved. No text baked into sprites, no fake stat numbers, no opaque backgrounds around actors. Full-body hero silhouettes consistent with portraits and classes. Preserve Aurelion's registered dragon identity; design visual reference from existing lore/art and seek owner approval.

### Technical specification (proposed; lock after pilot)

- Transparent PNG RGBA actor atlas, trimmed frames in fixed cells; 128×128 baseline hero canvas, common pivot (64,116) at planted foot origin, monsters 128–256 cells and bosses 192–384 as required, explicit pivot/scale per clip. Don't stretch larger bosses down to same body size; scene layout scales actors without changing mechanics.
- Default clips: entry/ready 4–6 frames, idle 6–8 loop, basic attack 8 key frames, alternate attack/cast 6–8, guard/hit 4–6, defeat 6–8 one-shot and hold last, victory/retreat optional 4–6. Need true anticipation/contact/recover and distinct reaction; no frame count padding from repeated same picture. Two side-facing directions; only export independent opposite where needed, otherwise documented mirrored symmetric creature. Manifest per clip: stable actor ID, source ref, cell, columns, rows/directions, rectangles, pivot, pixel scale, duration array, hold/loop, contact frame index, mirror policy, overlay anchors, file hash, QA status. Frame counts are goals, not claim of art already produced.
- Hero layering pilot: base skin/build, hair/head and outfit, hand anchors, weapon type and optional shield on **every** frame. Do not multiply every saved appearance combination by every pose; test sample combinations. If overlay can't align, ship approved canonical per-class body sprites as explicit temporary fallback and retain portrait truth. Class art and visual kit do not create gear bonuses.
- Stages: original 1536×864 or larger source, optimized runtime around 1280×720 or responsive sizes. Separate far/mid/foreground with transparent masks; shared grounded visual baseline. Portrait mobile retains both actors, crop panoramic backgrounds without cropping controls, avoid unnecessary parallax or particle load.
- Icons: clean transparent master 128×128, tested exports at 32/48/64, unique item ID mapping; rarity frame/UI text external. Atlas or named files with hash. Rewards use actual icon or approved fallback. Existing gear equips only 7 slots—no visual promise of a shield slot.
- VFX: separate alpha sprite strips for slash/thrust/pierce, projectile, elemental impacts, crit, guard, heal, poison/burn, summon, telegraph, dust and loot. Restrained cadence; reduced-motion replaces movement flashes with static state marker. No screen shake default on mobile; never rely on color-only status.
- Review deliverables: source copies, runtime exports, contact sheets, animated GIFs, manifest, geometry validation, exact existing registry mapping, gaps list. Keep masters and preview media out of public runtime. Performance target 60 fps desktop and comfortable 30+ fps low-end mobile; measure on selected devices, propose lazy load current encounter only, avoid >2 MB initial fight art pilot if feasible.

## Packs and backlog

| Pack | Planned deliverable | Verify / sequencing |
|---|---|---|
| RB-ART-002 (P0) | Hero base appearance pilot + one sword/physical kit; three existing enemies `slime`, `boar`, `wolf`; Meadow/Forest stages, hit/miss/guard/heal/loot effects; stand/attack/hurt/death | Compare 4 basic states, old hero appearance, actual gameplay. Produce contact and animation previews; first vertical slice before designing 43 enemies. Use existing illustrated cards/zone art as reference. |
| RB-ART-003 | Remaining 15 of 18 registered zone monsters, including **Aurelion**, Rat, Goblin, Ent, Bat, Skeleton, Spider, Orc, Golem, Wyvern, Drake, Knight, three Syndicate enemies; individual idle/attack/defeat/hit. 4 other zone backgrounds or appropriate stage/palette if conditional camp. | Verify rock/pixel scale, all existing IDs and boss special shape. Separate follow-up spec for finite rifts, generated Descent strata, unstable encounters, guards & Vigil; don't claim every generated variant has bespoke art. |
| RB-ART-004 | All 13 class identities, full body 2D class kits, icons, portraits for new five, unique attack/cast signature FX, class mastery crests. Shared hero base and weapon layers for full appearance. | Existing 8 classes do not need new class mechanics. New five class kit reference images approve before all poses. 5 new class signature animation groups; talents get icon grid, use shared semantic FX if identical. |
| RB-ART-005 | Audit existing 196 item IDs: 23 explicitly mapped, rest inspect fallback appropriateness; target 200 unique new icons matching approved catalog, plus missing high-use current icons in batches (prioritize visible gear/food/consumables, not duplicate mapped icons). 3 workshops and tool sets; 20 tome icons within 200, 30 achievement emblems, quest/region journal stamps, 5 boss trophy display assets. | After catalogs/recipes/slots approved; stable source ID; exact counts unique item inventory vs other decor surfaces; avoid representing planned assets as integrated. |
| RB-ART-006–010 | Per new zone: 1 stage + 1 optional boss stage variation, 5 enemy motion kits, encounter/telegraph FX + regional resources, quest cards, 30 item icons allocated from RB-ART-005 (not double count). | Sequential; same scale and shared pipeline, boss needs attack tells, damage/hurt/defeat. |
| RB-ART-011 | Alive Hearthwick: compact idle/workshop loops for smithing, cooking, fishing, logging, new skills; NPC stance variations, pet animation, interactive trophy displays. | Extend approved Town art, no literal animation of existing static map NPCs without actual identity. Do not duplicate Blackroot village simulation. |

## Acceptance for visual-only pilot

Same seeded outcomes, player/monster HP and XP, loot/food/inventory and kill/death counters with renderer on/off, no decorative RNG shifting the sequence. Rifts/Descent/Vigil/guard/unstable states tested or preserved via fallback; save/reload and retreat correct; no extra reward after finishing animation. Screen captures (320,390,768,1440 and landscape), keyboard and reduced-motion, long-running 30-minute no listener/DOM leak, no clipped HUD or duplicate events. No claim of gameplay visual quality until owner plays it. Codex must not produce substitute art; ask ChatGPT for precise missing IDs.

## RB-ART-003 production status

[The Original Bestiary](RB-ART-003-original-bestiary/README.md) first batch exported and geometry-validated: 7/15 remaining registered zone actors, 175 unique poses, 23 static special portraits. No new encounter IDs, animations for special generated encounter variants, or gameplay integration are implied. See manifest pending lists for remaining actors and arenas.
