# Blackroot development handoff

The v0.12 feature branch adds four playable frontier expansions. See the [Beyond Blackroot handoff](BEYOND-BLACKROOT.md) for routes, player systems, and the consolidated artwork manifest. The sections below describe earlier checkpoints.

## Start here

- Development worktree: `C:/Users/colha/Documents/dev/blackroot-production-candidate`.
- Local checkpoint branch: `checkpoint/blackroot-living-world-20261203`. Its parent before the checkpoint was `cfe363f` (`feat(blackroot): add stories of blackroot narrative`). Use `git log -1` for the checkpoint hash; a commit cannot contain its own hash.
- The separate original worktree is `C:/Users/colha/Documents/dev/Runebound-Idle-LitRPG`, on `feature/hub-v2`. It contains substantial unrelated and unfinished changes, including the authored narrative library. Do not reset, clean, overwrite, or assume those changes are included in this checkpoint.
- The candidate was a detached HEAD before this checkpoint branch was created. This is a **local development checkpoint**, not a deployment, release approval, or proof of the current production commit. Do not push or deploy without authorization.
- This checkpoint deliberately excludes the unrelated untracked UI PNGs, `screenshots-m04b-portrait.jpg`, and the two pre-existing artwork ZIPs in the candidate worktree. Those files remain on disk. The production specification documents and source artwork/design packages needed for the candidate are included separately in the checkpoint.

## Next assignment: The Great World Remake

The owner's next priority is reconstruction of the oldest existing regions. Begin by inspecting the current runtime region definitions, connections and campaign/NPC/resource access, then determine the oldest regions from project history and existing maps. Preserve their identifiers, progression and links. Use the atlas and design packages as references, not as permission to unlock new regions or replace playable maps with static concept images. Preserve existing saves, narrative, combat, equipment, mobile and desktop controls, and other games. No remake work was started during this handoff.

Prior Living World requests remain relevant context, but unfinished items below are not completed merely because they are recorded as a backlog. Separate actual missing features from visual, balancing and verification work when planning the remake. Continue in this existing worktree; inspect `git status` before editing.

## Candidate systems and current state

- The parent commit contains the Stories of Blackroot narrative candidate, mobile HUD, themed menus and character sheet. Dialogue, event queues, narrative transactions, side quests, Chronicle and existing save support are in `src/orcvillage/systems/` and `src/orcvillage/data-*`. Preserve these and the 551-entry source library; the complete original authored library also exists as uncommitted work in the separate original worktree.
- Wilds additions in `src/orcvillage/data-wilds.ts`, `systems/WildLoot.ts`, `systems/Progression.ts` and `scenes/MainScene.ts` define 17 compatible non-boss creatures and loot/equipment integration. Three library creatures remain deferred for mechanics not supported by the existing combat system. Review `docs/blackroot/wilds/` before extending content. Combat, drops, economy and actual gameplay balance still need playtesting.
- `systems/Wilderness.ts`, `assets/Terrain.ts`, `assets/ZoneEnvironment.ts` and `data-deep-ironwood.ts` provide preliminary palettes, painted paths, decorations, resource clusters and the Deep Ironwood route graph. Much remains cosmetic; the legacy regularly spaced node distribution still exists. Do not describe these maps as fully reconstructed.
- `systems/ZoneTransitions.ts` and `MainScene.ts` provide central edge openings, paired arrivals and fade/return protection in parts of the candidate. Road, bridge, cave and building entrance types are definitions, not a complete authored entrance system. Preserve the existing region graph when improving it.
- Deep Ironwood includes landmark/discovery markers, a provisional Fenrir melee encounter, waterfall fishing through the existing fishing system, and five secret records. Secret 01 awards food and 05 wood; 04 now has a nighttime condition and awards food. These use the complete-save narrative transaction path. Secrets 02 and 03 are still discovery records rather than fully realized designed interactions. The five designed dynamic encounters are **not implemented**.
- Whispering Bog (region 10) is a provisional accessible candidate region, not a polished finished zone. Its design, crossing, accessibility and save/reload need validation. Do not add further regions under the next assignment unless separately authorized.
- Trees and actors use ground-Y depth in portions of the renderer; there are trunk collisions, separate shadows, limited placeholder vegetation, flame, smoke, water and waterfall tweens. Individual Wilds sheets can be loaded with fallback art. Four-direction idle/walk/attack are supported for compatible sheets; hurt/death keys are registered but not integrated with combat. Original creature artwork is still required.
- `systems/AmbientAudio.ts` adds procedural region-dependent ambience, a crossfade, and independent settings saved under `blackroot-ambience`. It starts after user interaction. Its sound quality, mobile behavior, audibility, resource cleanup and settings presentation have not been manually verified; the current synthesized profiles are placeholders and should not be represented as verified field recordings of each requested sound.

## Missing implementation

- Physical building interiors/entrances and exits, accurate reusable building footprints, cliffs, fences and functional gates, correctly bounded water and walkable bridges, and consistent environmental collision/layering throughout the world. Protect access to resources, NPCs, quests and regional destinations.
- Authored paired geographical entrances/exits and natural boundaries across legacy regions, while maintaining the old connectivity and input/arrival protections.
- The five Deep Ironwood encounters: traveling hunter, lost traveler, disturbed boar, nighttime wolves and unusual fishing opportunity. Complete designed secret interactions and their appropriate conditions, rewards and persistent records without duplicate rewards or consuming a choice on save failure.
- Complete ambient sound coverage and transitions where needed, and complete directional creature hurt/death integration. No Tiled importer or exported map pipeline has been implemented; evaluate it only where it helps the actual remake.
- See `LIVING-WORLD-STABILIZATION.md` for earlier details. It predates the latest ambience and nighttime fungus changes; where it conflicts with this handoff, inspect the code rather than treating either document as proof of completion.

## Stabilization and known risks

- The recent environment batch has not received comprehensive manual gameplay, collision, accessibility, visual or mobile performance verification. Test the entrances, arrival points, camera, resources, NPCs, fishing, combat and save/reload with isolated saves before release.
- Fenrir is provisional, not a verified finished boss; validate behavior, loot, health persistence, rewards and balance. Creature placement and Wilds loot/equipment balance need playtesting.
- Discovery markers can overlap other points of interest. The latest change gives nearby discoveries priority over fishing, but accessibility and interaction priority require gameplay verification.
- Environmental artwork is a mix of provisional graphics and existing sprites; decorative objects do not all have physical footprints. Natural terrain edges, foreground occlusion and water collision are incomplete.
- The procedural ambience and its mute/volume controls have not had browser or device listening tests. Audio autoplay policies, focus/visibility, transitions and cleanup are outstanding checks.
- MOB-009 (iPhone screenshot regression) and MOB-010 (standalone landscape edge space) remain open and have not been diagnosed or dismissed. Mobile visual/physical-device acceptance is deferred; do not repeat exhaustive mobile testing as part of routine feature work unless requested.
- Some source design text shows encoding artifacts when rendered in the current shell; verify actual UTF-8 content and player-facing strings before editing or distributing artwork specifications.

## Artwork and reference material

- `CREATURE-ART-PRODUCTION.md` and `creature-art-production.json` specify all 20 proposed non-boss sprites. `src/orcvillage/assets/Art.ts` is the loader contract. The provisional sheets have four direction rows and 18 cells per row (idle 4, walk 4, attack 4, hurt 2, death 4), 32-pixel cells or 64-pixel cells for designated large creatures, and bottom-center foot alignment. Confirm filenames, playback and collision against the JSON and loader before commissioning artwork. No original Wilds sheets are currently present in `assets/sprites/wilds/`; `.gitkeep` preserves the directory.
- `zones/deep-ironwood/ENVIRONMENT-ART-PRODUCTION.md` and `environment-art-production.json` cover the 46 proposed environment assets. Specifications are provisional: the document specifies seamless 32-pixel terrain tiles, transparent bottom-anchored objects, and separate collision. Consult the asset manifest and blueprint for individual requirements. Concept and layout images are references, not playable backgrounds.
- `world-atlas/` contains the supplied geography reference. `wilds/` contains supplied creature/item and artwork manifests. Existing ZIP handoffs remain untracked in the candidate worktree; do not assume they are included in this checkpoint or are up to date.

## Save and transaction invariants

- Preserve `orc-village-v1` data and version 1/2 loading in `systems/SaveSystem.ts`. Region IDs 0–9 must remain stable; the candidate accepts region 10. Preserve coordinates, respawn keys, narrative flags and receipts, quest state, Chronicle, inventory, equipment, skills, currency and progression.
- `NarrativeTransaction.ts` builds and validates a complete candidate save before persisting; apply live rewards only after successful persistence. Preserve persistent receipts, duplicate protection and failure atomicity. Avoid overwriting unrelated save fields or creating a parallel economy.
- Test old saves, candidate saves, failed storage, reloads and transition positions using isolated fixtures. Never modify the owner's production save during testing.

## Latest automated checks

The previous implementation pass ran all `test/orc-*.test.cjs` files, `npm run typecheck:orc`, and `npm run build`; all passed. The production build emitted Vite dynamic-import and large-chunk warnings. These checks were run before this documentation-only handoff and do not establish physical-device, audio, visual or full gameplay acceptance. To repeat the regression suite in PowerShell:

```powershell
Get-ChildItem test/orc-*.test.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
npm run typecheck:orc
npm run build
```

## Source map

- `scenes/MainScene.ts`: integration point for gameplay, interactions, collision, transitions, narrative and save lifecycle. Large compact methods require careful targeted changes.
- `systems/Wilderness.ts`, `systems/ZoneTransitions.ts`, `assets/Terrain.ts`, `assets/ZoneEnvironment.ts`, `entities/Tree.ts`, `assets/RiverhavenArt.ts` and `systems/Riverhaven.ts`: current map, transition, terrain, depth and collision behavior.
- `data-deep-ironwood.ts`, `data-chronicle.ts`, `systems/NarrativeEvents.ts`, `systems/NarrativeTransaction.ts`, `systems/SideQuests.ts` and `systems/SaveSystem.ts`: exploration and persistent narrative integration.
- `data-wilds.ts`, `systems/WildLoot.ts`, `systems/Progression.ts` and `assets/Art.ts`: creature, equipment, loot and sprite-loading integration.
- `systems/AmbientAudio.ts`: procedural ambient audio and independent preferences.

## Great World Remake continuation — 2026-12-03

The remake remains **under reconstruction**. No region meets the functional reconstruction standard yet. A first, replaceable village ground-detail pass in `assets/VillageGround.ts` draws burned foundations, a restored camp clearing, paths, communal paving and fortress threshold details from the existing fire, hut, hall and fortress state. It does not add collision, unlocks or save fields. It is automated-checks-only and awaits manual stabilization; artwork is placeholder. The existing menu-based hut view is not a physical interior.

Historical inspection: Blackroot Village originates in `f00c12c`; the original wilderness expansion appears in `632e4f8`. Determine the individual initial wilderness region order from that commit's definitions before selecting the next region, rather than assuming the current list order.

Exact next task: author the village's physical layout and collision around existing fixed resource and building positions, including safe relocation for old saves and accessible entrances, then implement physical hut interiors and exits without removing management menus. Existing production buildings use build-order-dependent slots in `refreshBuildings`; preserve their functionality and address coordinate migration before changing them. Follow with progression-linked structures and the remaining region remakes. All five Deep Ironwood encounters and the outstanding secret interactions remain unfinished. Existing artwork archives are still untracked and were not integrated in this pass.

Validation for this pass: all `test/orc-*.test.cjs` scripts, `npm run typecheck:orc` and `npm run build` passed. Build retains Vite chunk/dynamic-import warnings. No manual gameplay or device verification was performed. Checkpoint remains `4356418`; this pass is uncommitted and must be preserved with the existing untracked artwork files.

### Continuation: walkable hut room

Checkpoint `5a68dfa` records the preceding ground-detail pass; its earlier uncommitted-status note is historical. The established author identity was recovered from recent repository commits and used only for checkpoint commands; no Git settings were changed.

Built huts now open a shared walkable placeholder room with walls, furniture collision, a bed offering the existing rest/sleep actions, and a doorway returning to the exact exterior entry position. Saving while inside records the exterior position, so reload returns outside without introducing a new save format. The room is not yet visually or manually gameplay verified. Automated geometry reachability coverage was added; all Blackroot regression scripts, typecheck and build passed. Vite still reports existing bundle warnings.

Next: implement village exterior physical footprints, authored entrances, safe relocation and progression-linked defences while preserving building placement and resource access. Other building interiors, the remainder of the village reconstruction and all regional remakes remain unfinished. Verify the hut's touch, keyboard, save/reload and rest interactions in the later stabilization phase.

### Continuation: reusable rooms and fortress boundary

Built village production/civic structures now offer entry to a shared placeholder workshop room (except the stockpile, which retains its existing storage interaction). The work station invokes the building's existing management, crafting or production menus; hut rest behavior remains available. This uses the prior exterior return-position save behavior. The fortress milestone adds independently defined collidable palisade segments and matching placeholder graphics, with the four existing cardinal routes left open. Saved village positions on those new segments are relocated deterministically on load, and interior returns are checked against them. These are permanent openings, not implemented operable gates. New geometry tests cover openings and relocation; all Blackroot regression scripts, typecheck and build passed. Manual gameplay and visuals remain unverified.

Village is still under reconstruction, not functionally reconstructed. In particular: the existing approximate building footprint collision and build-order placement remain; authored doors, roof occlusion, genuine districts and physical terrain, operable gates, broader safe-position checks and distinct appropriate interior furnishings are unfinished. Verify workshop menu access, storage, return positions, boundary collision, resources and all approaches. Exact next task: implement coherent building footprints and entrances without blocking the tightly packed existing building slots or old resource positions, including relocation against all collision geometry. Then complete village districts, terrain and defenses before moving to the oldest wilderness region. No wilderness remake was started.

### Village continuation after production release

Development branch: `feature/blackroot-village-reconstruction`, based on production checkpoint `32d9cbd`. Fortress gates can now be opened and closed at each road using the contextual action; closed gate collision is separate from art, closing is refused while Gruk occupies its footprint, and gates default open on reload. Saved positions in the village and interior exits are checked against active trunk, building, palisade and gate collision. Shared interior placeholder furnishings now vary for smith, farm, hall, mill/yard, quarry and other buildings, with the existing work station menus retained. Automated gate geometry and relocation tests, the full Blackroot regression suite, typecheck and build passed; the final gate-width adjustment was followed by the targeted geometry test. Vite warnings remain. This batch was not manually gameplay verified.

Village remains under reconstruction. Exact next task: author accurate exterior footprints and actual doorways that fit the current closely spaced building and resource slots; provide safe relocation after construction and on every arrival against all collision, then implement roof occlusion. Complete intentional districts and physical terrain, distinct furniture and interactive stations, resident/worker movement and environmental animation, and verify gate/road/resource accessibility. The current buildings still use approximate collisions, gates are transient rather than saved, and there is no complete district or terrain reconstruction. Do not advance to wilderness yet.

### Village continuation: arrival and construction safety

The village now runs its existing collision-aware relocation after building refresh and when arriving from another region, complementing existing load and interior-exit relocation. The ground layer adds connecting paths and milestone-dependent work-area details; an established campfire produces animated smoke. These are placeholder visual elements and do not constitute completed geographical reconstruction. All Blackroot regression scripts, typecheck and build passed; Vite bundle warnings remain. No manual gameplay verification was performed.

Exact next implementation task: replace approximate exterior building collision with authored footprints and functional doorway geometry, taking account of the current tightly packed positions and save relocation. Then implement roof occlusion, physical geographical districts and terrain, living residents/workers, and fully differentiated functional interiors. Verify the new arrival and construction relocation against all progression configurations. Village is still under reconstruction; do not start wilderness or deploy.

### Village continuation: grounded building footprints

`VillageBuildings.ts` now provides per-building grounded rectangular collision profiles for huts, production structures and storage, separately from their roof artwork. Both player movement and village safe-position checks use these profiles. Built huts and non-storage production structures also expose a contextual `ENTER BUILDING` action near their south-side approach, entering the existing shared interior; the existing building management menus remain available. A flood-fill regression checks approaches through a representative densely populated layout. All Blackroot regression scripts, typecheck and build passed; Vite warnings remain. No manual gameplay verification was performed.

This does not complete the requested building reconstruction. The profiles are initial authored approximations, not verified against each sprite's visible walls; doorway positions are interaction points rather than rendered openings in physical walls. The dense-layout test does not cover every building order, resource, transition or actual interaction priority. Current art is flattened and several up-to-100-pixel-wide sprites overlap the existing 68-by-48 build-order grid; roof and wall separation and a coherent spatial layout require modular art or repositioning with save/farm compatibility. Exact next task: validate and revise each footprint and doorway against the sprite and neighboring layouts, implement visible doorway/wall geometry and unobstructed interiors, then implement independent roof occlusion. Continue with physical districts, differentiated interiors and living residents only after those work. No wilderness work or deployment.

### Village continuation: modular building render foundation

Built huts and production structures now render generated placeholder wall and roof layers independently, using the existing footprint profiles for wall dimensions. Roofs are depth sorted at the building's ground position; the existing contextual door interactions and interiors remain in place. Unbuilt ruins and storage retain their previous art. This is a rendering foundation, not the authorized spatial redesign: positions, legacy map bounds and old plot layout remain unchanged. Existing sprites were not deleted. The new graphics, occlusion and interaction hit areas have not been manually verified. All Blackroot regression scripts, typecheck and build passed; Vite warnings remain.

The next required work is a coordinated larger village world: parameterize `Player.move` bounds, camera/world bounds, village terrain, farm placement, gates and regional arrivals; author stable per-building and residential sites; migrate old village coordinates and farm sites deterministically without changing plot contents or respawn identities; then validate connectivity and save/reload. The old scene and farm code assume 360-by-445 geography in many places, so increasing only the map size would break movement and travel. Complete those changes together before claiming the village reconstructed. No deployment or wilderness reconstruction was performed.

### Village continuation: stable structure identities

Production and civic structures now obtain positions from `systems/VillageLayout.ts` by building identity instead of construction order. This preserves each structure's assigned plot when other buildings are constructed, and existing player relocation after refresh remains active. Current plots still use the original compact world and are transitional; district labels are not completed districts. Existing farm contents remain in their existing save fields; farm-site placement still requires migration for the new map. An automated check covers plot identity, uniqueness and current bounds. All Blackroot regression tests, typecheck and build passed; Vite warnings remain. No manual gameplay verification was performed.

The village remains incomplete and the enlarged map has not been activated. Exact next implementation: replace transitional plot coordinates with a coherent enlarged authored layout, and coordinate map bounds, `Player.move`, camera, terrain, gates, resource respawn keys, save-load versioning and all four region transitions. Migrate farm sites without changing crop states or losing occupied plots, then validate all buildings and resources under all construction orders. Existing interactions, hut rooms and coordinates are still tied to the old world and must be updated together. This is unfinished implementation, not a technical blocker. Do not deploy or begin wilderness.

### Expanded village map active

The village now uses a 720-by-890 world, village-specific player and camera bounds, stable structure and hut positions, organized farm sites, relocated resources, and expanded fortress barriers, gates and four paired regional arrivals. Legacy village saves are migrated once using `wild.villageLayoutVersion=1`: village player coordinates and resource respawn keys are translated, farm site coordinates are assigned by plot index, and crop arrays are preserved. Saves outside the village keep their current regional player coordinates. The production save key is unchanged. Existing interiors retain their separate movement bounds.

Automated regression scripts, `npm run typecheck:orc`, and `npm run build` passed. New tests cover migration idempotence, farm plot layout and approximate flood-fill reachability of building approaches, resources and four arrivals. An isolated browser fixture loaded and saved a legacy village position, farm growth records and a respawn timer. The expanded map has not received comprehensive desktop/mobile gameplay or visual verification. Ground and road artwork still reflects the old layout, resident positions and deeper gameplay integration need review, and the broader physical village reconstruction is not complete. No deployment occurred.

During development, opening the existing shared localhost browser page caused its local development-origin save to load and autosave under the new migration. This did not touch the production URL's separate browser storage, but the prior localhost save contents were not captured for restoration.
