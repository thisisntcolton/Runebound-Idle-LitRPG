# Living World stabilization and implementation backlog

- Verify all region transitions on desktop and mobile, including input during fades, boundary release and save/reload at arrivals. Legacy adjacency now uses central edge openings; designated bridges, caves and building entrances still need authored geometry and integration.
- Validate existing saves and resource respawn keys, collision and all exits across the full world before release.
- Complete the Deep Ironwood layout: accessible landmarks, treasure, exploration rewards, optional encounters, safe zones, terrain collision and Fenrir. Five discoverable secret records and two provisional resource caches are connected. Fenrir has a provisional melee encounter; verify balance, behavior, save/reload and rewards. Fully realized secrets and five dynamic encounters remain.
- Test waterfall fishing with actual gameplay and resolve water/collision presentation; only the existing pole-based fishing path is connected.
- Complete artwork and validate four-direction animation sheets and all animation states. Hurt and death playback is not connected to combat.
- Add terrain boundaries, building footprints, foreground occlusion, flowing water, waterfalls, smoke, swaying vegetation and regional audio with acceptable mobile budgets.
- Redesign existing legacy regions using shared definitions and verify geography against the atlas. Existing region IDs and exit links remain unchanged.
- Whispering Bog is a provisional runtime region reachable from a signposted Riverbend trail; test its crossing, fishing, gathering, discoveries, creature, travel and save/reload. It does not yet have the forthcoming detailed zone design.
- Assess Tiled export and a reusable terrain/object/collision pipeline; no Tiled importer is implemented.
- Balance existing Wilds monsters, loot and region placement; test combat, trading and persistence using isolated saves.
- Verify visual quality, accessibility, camera behavior, animation pacing and mobile performance before production.

- Environmental pass: provisional per-region palettes, curved path paint, cosmetic landmarks and extra resource clusters are present. Validate collision against artwork, landmark readability, resource reachability, transition openings, ambience and mobile performance. Cosmetic landmarks currently do not provide physical building/fence/cliff footprints.
- The five Deep Ironwood dynamic encounters are not implemented. Secrets 02?04 remain records rather than complete authored interactions; implement their intended gameplay and validate the two existing transactional caches.
