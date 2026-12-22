# Blackroot v0.17 · The Age of Adventure

## Baseline and scope

The feature branch starts at production main `86edccc`. On December 22, the production version endpoint reported `86edccc` and the Blackroot entry returned HTTP 200. The baseline includes Blood and Borders `2b75a7e` through merge `842d742`, including faction hostility, gate and defense state, raid persistence, residents, specialists, the cookbook, and the desktop and mobile interfaces. The visual audit used a local production build of the same Blackroot code. [Production build identity](https://runebound-idle-lit-rpg.vercel.app/api/version) · [Blood and Borders](BLOOD-AND-BORDERS.md)

War of the Tribes `2fbdf7e` is a separate fork. A read-only merge inspection found overlapping changes in `MainScene.ts`, `Wilderness.ts` and the desktop browser test. That fork uses faction standing and conquerable settlement records, while main's Goblin hostility is tied to raids and defense. A future reconciliation needs both outer-world conquest and home-village raid state represented independently, explicit treatment of existing faction fields, and round-trip fixtures from both branches. The v0.17 production-based slice preserves its existing faction and defense logic and leaves the conquest fork untouched. The Connected Worlds authentication branch and local Solana work are independent.

## Artistic style guide

Gruk's heavy outline, broad shoulders, olive skin, rugged gear and slightly exaggerated hands and stance set the character scale. Use native top-down pixels, nearest filtering, strong silhouettes and a readable visual distinction between terrain, paths and obstacles. Keep the existing foot pivot. Tribal roofs, timber, stone bases, tusks, campfire light and banners establish the village as an orc settlement. Use grass, flowers and saturated props to read open ground, darker foliage to suggest depth, and named biomes that are distinct at a glance. Reserve low lighting for locations and times that warrant it.

Use the colorful faction identity and exaggerated fantasy forms associated with World of Warcraft, Stardew Valley's readable physical objects and inviting village spaces, and Terraria's visibly distinctive equipment and progression. Dimraeth informs action responsiveness, physical interaction, exploration, and future cooperative play. All art in this slice is original existing Blackroot art or small adjustments to its rendering. [Dimraeth gameplay reference](https://store.steampowered.com/app/2402680/Dimraeth/)

| Surface | Current treatment and approved prototype |
| --- | --- |
| Gruk | Keep the existing sprite size, palette, four drawn facings and action sheets. Improve facing selection, add a small foot shadow, and use a restrained hit tint. A future palette mapper needs authored skin-only masks. |
| Buildings | Retain authored walls, roofs, footprints, doors and workstations. Sort individual interior furniture by its floor contact so Gruk passes visually behind or in front. |
| Terrain | Keep the village ground, tiles and coordinates. Add a narrow edge to the existing Briarwood trail and restrained pixel grit to the Goblin Territory road. |
| Vegetation | Retain all existing woodland and village placements and node data. Temporarily soften the active tree canopy covering Gruk's head. |
| Rendering | Use the existing Y-axis exterior order, fixed interior framing, and compact HUD artwork. The world remains visible under mobile controls and around the desktop prompt. |

Major sprite, tileset, perspective or palette changes require owner approval. [Artwork specifications and backlog](VILLAGE-ART-MANIFEST.md)

## Audit and comparison

Scores are qualitative observations on a ten-point scale. A score of 1 means the feature is unusable, 5 means it is functional with recurring visibility or control problems, and 10 means the intended experience is consistently clear and responsive on desktop and mobile. The scores describe this slice.

| Category | Before | After | Observation |
| --- | ---: | ---: | --- |
| Movement | 7 | 8 | Existing eight-direction controls and normalization. Bounded collision steps, preserved analog input and immediate stop improve predictability. |
| Directional animation | 6 | 7 | Four drawn directions. Prior facing remains stable around diagonal input and walk playback reflects actual motion. |
| Character proportions and sprite quality | 8 | 8 | Gruk and the character art are already recognizable. Contact shadow is additive. |
| Equipment visibility | 5 | 5 | Inventory icons and existing action poses communicate gear. Full equipment overlays are a separate art task. |
| Camera follow | 6 | 8 | A mixed-axis follow was conspicuous on diagonals. Both axes now use elapsed-time smoothing, a small lead, and a snap on travel. |
| Camera zoom | 5 | 8 | Standard, Wide and Close settings persist locally. The world remains bounded and interiors use the room fit. |
| Collision | 7 | 8 | The same terrain checks and sliding apply in smaller steps, including at boosted speed. |
| Depth sorting | 6 | 8 | Retains exterior Y-sort, adds a Gruk contact shadow and separately Y-sorts room furnishings. |
| Environmental rendering | 7 | 8 | Existing native-resolution artwork and animation continue. The occluding canopy softens locally. |
| Terrain transitions | 6 | 7 | Original trail paths retain their shape with more readable edges in the two audited regions. |
| Building presentation | 7 | 8 | The Great Hall doorway and stove remain usable. Furniture depth and side prompt leave Gruk more visible. |
| Gathering interaction | 7 | 8 | Existing hold unlocks remain. A scheduled impact commits once and walking away cancels a pending impact. |
| Crafting interaction | 7 | 8 | The existing station and catalogue stay in use. Gruk faces the chosen station and room prompt remains visible. |
| Combat presentation | 7 | 7 | Same timing, attacks and contextual bar. A brief reduced-motion-aware hit tint improves local readability. |
| Desktop controls | 8 | 8 | Existing bindings, menus, held inputs and focus handling remain. Zoom is configurable. |
| Mobile controls | 7 | 7 | Same joystick, positions and touch sizes. The contextual control includes a more descriptive accessible label. |
| HUD | 7 | 8 | Target and repeat hints appear only in context. The full-health world bar is hidden outside combat. The interior prompt moves clear of the doorway. |
| Inventory access | 8 | 8 | Existing Bag, equipment, dock and keyboard controls remain. |
| Performance | 7 | 7 | No new sprite sheets or animation textures. Path details are baked once, and nearest-node selection avoids sorting an array on every query. |

| Scene | Before | After |
| --- | --- | --- |
| Blackroot commons | [Before](age-of-adventure-shots/before-commons.png) | [After](age-of-adventure-shots/after-commons.png) |
| Great Hall interior | [Before](age-of-adventure-shots/before-hall.png) | [After](age-of-adventure-shots/after-hall.png) |
| Briarwood Forest | [Before](age-of-adventure-shots/before-woodland.png) | [After](age-of-adventure-shots/after-woodland.png) |
| Goblin Territory | [Before](age-of-adventure-shots/before-hostile.png) | [After](age-of-adventure-shots/after-hostile.png) |
| Mobile viewport | [Before](age-of-adventure-shots/before-mobile.png) | [After](age-of-adventure-shots/after-mobile.png) |

## Runtime boundaries

`AdventureMovement.ts` contains pure intent normalization, collision stepping, facing, camera response and depth rules. `WorldInteraction.ts` holds the single-use impact gate. The scene still owns input routing, target selection, stamina, node and skill validation, rewards, discoveries and save writes. Existing fishing, recipes, crafting, construction and NPC handlers still own their outcomes. Local camera zoom uses a dedicated preference key, and game saves keep `orc-village-v1` and the existing version. Basic carried resources have no general bag-slot cap, while existing item-specific validations remain with their owning systems.

A future server can replay input intents through the movement predicates and commit validated interaction commands. Facing, hit tint, particles, audio and camera remain client presentation. Persistent multiplayer should keep its own world and character saves per the Connected Worlds architecture. It still needs an authoritative simulation before clients can share rewards or progression.

## Verification

The local Chrome harness visits the same village, hall, Briarwood and Goblin Territory checkpoints and captures desktop and mobile frames. It approaches the Hall stove and Smithy workstation with normal movement and stops when the relevant prompt appears. It verifies return to the saved exterior position and saves the crossing through the open south gate into Briarwood. Gathering checks exercise cancellation before impact, successive strikes, a depleted target, the resource and XP award, and reload. The harness also checks zoom persistence, mobile joystick input, touch interaction and rotation. Run `node test/orc-adventure.browser.mjs` with a local production preview and an isolated Chrome DevTools session. The capture directory is opt-in through `BLACKROOT_ADVENTURE_SHOTS`.

In software-WebGL Chromium at 1280×720, a 90-frame Briarwood idle sample measured 16.7 ms median before and after. The 95th percentile was 16.8 ms before and 16.7 ms after. These are representative browser frame intervals. They do not measure texture memory, input-to-photon latency, sustained fights, or physical phone performance. No new image textures are downloaded by the update.

The production build, TypeScript checks, 72 Blackroot tests, 79 other game tests, content regression and responsive layout fixtures passed. The browser defense suite covered persistent raid warning, assignments, assault, spoils, defeat and mobile rotation. The extended desktop browser suite reached frontier travel, ambient audio and creature recovery. It then timed out at the starter Slime's saved first-hit health assertion. An isolated reproduction of that click recorded the expected 26 HP and canvas focus on both the production baseline and final v0.17 build. Later steps in the extended script remain unverified.

## Overhaul roadmap

| Milestone | Status and dependencies | Acceptance, risks and tests |
| --- | --- | --- |
| BR-017 · The Age of Adventure | Vertical slice. Production v0.16 as baseline. | Predictable movement and camera, coherent depth, reliable physical interaction, and readable HUD. Verify repeated and interrupted inputs, touch, interior transitions and older saves. Reconcile the conquest fork separately. |
| BR-018 · Action combat | Planned. Depends on BR-017 presentation and existing v0.13 combat catalog. | Validate telegraph readability, impact and recovery timing, stamina and cancels. Preserve approved combat formulas unless balance changes are separately tested. |
| BR-019 · The Living Wilderness | Planned. Depends on depth and camera rules. | Improve exploration landmarks, trails and environmental states in existing regions. Verify pathfinding, outdoor performance and asset consistency. |
| BR-020 · Hearth and Home | Planned. Depends on room sorting and the physical interaction contract. | Improve village work and NPC schedules with existing workplaces. Stress production, construction and room transitions on progressed saves. |
| BR-021 · Forged in Blood | Planned. Depends on action combat and equipment art specifications. | Layer readable equipment without breaking Gruk's poses. Exercise upgraded gear, mastery and varied builds without permanent classes. |
| BR-022 · Into the Depths | Planned. Depends on combat, exploration and loot validation. | Add a representative dungeon and boss progression after content approval. Verify unique rewards, resets and rare-loot persistence. |
| BR-023 · A World Alive | Planned. Depends on environmental rendering and village life. | Improve weather, wildlife, NPC behavior and ambient audio. Test overlap, culling and background return on desktop and real phones. |
| BR-024 · United Tribes | Planned. Depends on Connected Worlds account and save contracts and authoritative rules. | Prototype membership and dual-player sync, then cooperative gathering. Test server reconciliation, region isolation and exactly-once outcomes. |
| BR-025 · The First Age | Planned. Depends on the preceding feature work and beta infrastructure. | Complete old-save, device, performance and balance matrices. Define rollback criteria before any beta rollout. |

Next assignment is a contained BR-018 combat feel pass. Start with hit readability and deterministic cancel windows using the existing weapons and creatures.
