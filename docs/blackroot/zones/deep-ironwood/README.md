# Deep Ironwood — zone design proposal
Existing region redesign, not a new duplicate region. Preserve all existing exits, saves, resource IDs and quest hooks. Concept art is visual direction only; never use it as a collision map or baked gameplay background.

## Progression
Southern safe entrance and camp; central gathering loop; northern optional combat. Keep a retreat route open. No boss gate on ordinary gathering. Fenrir, treant relocation, night spawns, foraging and recruitment are proposals, not implemented mechanics. Reuse existing registry IDs; do not create duplicate fish, items or NPCs. Rare loot and gathering rates must be reconciled with the Wilds balance work.

## Technical implementation
Convert normalized points and path graph into actual map coordinates after inspecting current region dimensions. Maintain connected walkable routes and safe spawn clearance. Separate ground, terrain edges, collision, resource nodes, decoration, foreground canopy, actors and effects. Canopies should not hide Gruk or enemies; use existing occlusion support or defer. Water and cliffs block movement except designated crossings. Keep resource interaction reachable. Use existing camera and mobile controls. Asset paths are proposed; dimensions and frame counts are deliberately unset pending engine audit. Use current tile grid and pixel density, nearest-neighbor filtering if compatible. No new renderer required.

## Audio and atmosphere
Day: birds, leaves, distant stream. Night: crickets, owls, occasional wolf howl. Local waterfall and campfire loops with distance attenuation if supported. Optional fog and fireflies, reduced on low-performance devices. Palette: canopy #34583A, moss #718044, path #A18C60, bark #594331, water #487F91, shadow #203A2B. Audio files not supplied.

## Return incentives
Ironwood harvesting, hunting materials, fishing collection, rare loot, optional discoveries and repeatable boss when available. One-time secrets and lore must persist through reload; no duplicate reward exploits. Dynamic encounters must respect safe areas and spawn caps. No mandatory night waits.

## Acceptance
Verify existing save migration and exits, all reachable POIs, obstacle collision, resource respawns, combat retreat, loot persistence, discovery deduplication, desktop/mobile camera and HUD, and regression/typecheck/build. Test actual gameplay before release. Do not deploy without approval.

## Contents
Blueprint JSON: 12 POIs, 15 links, 10 discoveries, 5 secrets, 5 encounters. Asset manifest: 46 proposed assets (not PNGs). Layout PNG is schematic. Concept PNG is existing generated art. This pack is a design handoff, not a playable map.
