# BR-ART-025A — Gruk bow and finishing polish

Art-only follow-up to [BR-ART-025](../BR-ART-025-gruk-actions/README.md), not a replacement for that pack. All four atlases use 64×72 cells, pivot (32,64), actual transparent RGBA PNG, direction rows south / west / east / north. 48 independently generated key poses, 4 atlases. No gameplay changes.

| Clip | Contact preview | Columns | Behavior |
|---|---|---:|---|
| Bow | [gruk-bow](previews/gruk-bow-contact.png) | 4 | ready, draw, release, recovery; one-shot |
| Foraging replacement | [gruk-gather-clean](previews/gruk-gather-clean-contact.png) | 4 | ready, reach, collect, recover; same timing as original engine |
| Rest breathing | [gruk-rest-breath](previews/gruk-rest-breath-contact.png) | 2 | low-frequency optional loop after seated settle |
| Sleep breathing | [gruk-sleep-breath](previews/gruk-sleep-breath-contact.png) | 2 | low-frequency optional loop after sleep settle |

[Manifest](manifest.json) • [Geometry validation](validation.json)

Bow uses independent front/back reauthored aiming poses with a compact shortbow and actual alpha. Release pose at column 2; projectile movement/consumption/damage remain simulation-owned. North bow/arrow tip extends slightly above Gruk's usual standing body; keep established character scale. The corrected forage is a newly generated reference-matched candidate with a dark outline rather than a light matte; visually QA its transition and background in the actual game. Rest/sleep breathing pairs are matched to the old final-pose extent and grounded pivot; preserve the original settle/exit and test the join for a slight palette/pose difference. Timing in manifest is recommendation only. No bow trajectory, gameplay or online-scene integration was implemented.

Runtime and source review images are supplied; the new breathing sheet is a single source master covering both 2-frame clips. Source masters are cleaned review-resolution copies, original generations retained separately. All geometry checks pass, engine/owner review pending. Do not overwrite other BR-ART-025 actions or modify save data. Online Gruk remains a separate integration decision.

## Animated previews

- [Bow](previews/gruk-bow-motion.gif)
- [Foraging](previews/gruk-gather-clean-motion.gif)
- [Seated breathing](previews/gruk-rest-breath-motion.gif)
- [Sleeping breathing](previews/gruk-sleep-breath-motion.gif)

The GIF shows the four directions side-by-side, and repeats for review only. Runtime bow/forage are simulation-owned one-shot actions or transitions, not continuous attacks.
