# BR-ART-026 — Frontier boss combat animation pilot

Blackroot · The Living Tribe. Art-only, unintegrated. Reference assets: BR-ART-006, not replacements for existing locomotion.

## Deliverables

12 directional clip atlases / 192 individually generated source poses (four action key poses in each of four directions). Refer to [manifest.json](manifest.json) for exact rectangles, native canvas and pivot; [validation.json](validation.json) for measured geometry.

| Boss | Attack | Hurt | Defeat |
| --- | --- | --- | --- |
| Bristleback | [attack](previews/bristleback-attack-contact.png) | [hurt](previews/bristleback-hurt-contact.png) | [death](previews/bristleback-death-contact.png) |
| The Broodmother | [attack](previews/broodmother-attack-contact.png) | [hurt](previews/broodmother-hurt-contact.png) | [death](previews/broodmother-death-contact.png) |
| Copperback Guardian | [attack](previews/copperback-guardian-attack-contact.png) | [hurt](previews/copperback-guardian-hurt-contact.png) | [death](previews/copperback-guardian-death-contact.png) |
| Forgotten Sentinel | [attack](previews/forgotten-sentinel-attack-contact.png) | [hurt](previews/forgotten-sentinel-hurt-contact.png) | [death](previews/forgotten-sentinel-death-contact.png) |

- **runtime/**: transparent RGBA PNGs, fixed cell sizes per atlas, nearest-neighbor.
- **source-art/**: cleaned, point-sampled review-resolution source copies; original generations retained in generation history.
- **previews/**: contact sheets.

## Animated review

- [bristleback](previews/bristleback-motion.gif)
- [broodmother](previews/broodmother-motion.gif)
- [copperback-guardian](previews/copperback-guardian-motion.gif)
- [forgotten-sentinel](previews/forgotten-sentinel-motion.gif)

Each GIF cycles attack, hurt and defeat, simultaneously showing the four directions. Preview looping is illustrative only; in-game death does not loop.

## Contract

Rows 0–3: south, west, east, north. Columns 0–3: four temporal poses. No programmatic mirroring. All states are one-shot; defeat holds its last frame until the existing state machine despawns it. Use clip-specific pivot & dimensions, not the 96x96 walk-cell contract. Keep entity origin, collision radii, attack ranges and render scale unchanged. Use original side-view walk art until the separate directional locomotion wave. No new damage events or balance changes: animation must follow existing authoritative gameplay timing; the suggested impact key and timing are adjustable presentation metadata. Keep camera-facing hitboxes and y-depth tied to entity ground position, not sprite bounds. Validate walk-to-attack transitions and the final death pose at native in-game scale.

## Quality and boundaries

Geometry passes for the delivered atlases. Source direction rows are art candidates, especially north/south which did not exist in BR-ART-006. Attack/defeat poses can shift the outline; check proportions and poses, sword handedness, feet/leg contacts and pivot transitions in the game. Four poses are keyframes, not a guarantee of fluid final interpolation. Character fidelity and directional read require owner approval. No engine code, game save, or gameplay branch is changed.

The Goblin King, Rabbit King and Fenrir the White Fang remain a separate legacy boss wave. Dedicated idle and four-direction walk clips, and regular creature combat, remain open.
