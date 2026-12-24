# Blackroot — Living World motion production, wave 01

**Generated art only.** Based on repository main 4c42e59f3c2c97dffc8be2adc381e92a919c0da6. No gameplay changes, no active texture replacements, no merge.

## Coverage

| Scope | Delivered |
|---|---:|
| Gruk (idle, walk, chopping, axe attack) | 4 clips |
| Current regular creature types (26 registered + legacy Rabbit) | 27/27 |
| Current bosses (4 frontier + 3 legacy) | 7/7 |
| Named residents (10 frontier + Urga) | 11/11 |
| Additional worker role actors | 3 |
| Named townsfolk portrait-to-world | 25/25 |
| Authored pose cells | 432 |
| Exported frame cells including mirrored opposite side | 720 |
| Native animation clips | 81 |

- [Distinct frontier bosses — locomotion pilot](BR-ART-006-bosses/README.md) — 4 clips · [animated preview](BR-ART-006-bosses/previews/motion-gallery.gif)
- [Wilderness locomotion — first-pass coverage](BR-ART-005-creatures/README.md) — 30 clips · [animated preview](BR-ART-005-creatures/previews/motion-gallery.gif)
- [Gruk — chopping pilot](BR-ART-002-gruk-work/README.md) — 1 clips · [animated preview](BR-ART-002-gruk-work/previews/motion-gallery.gif)
- [Gruk — axe attack pilot](BR-ART-003-gruk-combat/README.md) — 1 clips · [animated preview](BR-ART-003-gruk-combat/previews/motion-gallery.gif)
- [Gruk — locomotion & idle](BR-ART-001-gruk/README.md) — 2 clips · [animated preview](BR-ART-001-gruk/previews/motion-gallery.gif)
- [Living residents and worker roles](BR-ART-004-villagers/README.md) — 18 clips · [animated preview](BR-ART-004-villagers/previews/motion-gallery.gif)
- [Portrait-to-world townsfolk](BR-ART-018-townsfolk/README.md) — 25 clips · [animated preview](BR-ART-018-townsfolk/previews/motion-gallery.gif)

[Full coverage and remaining roster](motion-coverage.json)

## Production choices

- Preserve canonical Gruk and existing creature/survivor silhouettes; new concepts for catalog entries with no unique existing art are explicitly proposals.
- Use real authored gait and articulated species-specific movements, not translated static sprites.
- Gruk, wolf, goblin scout, Talla, Rusk, and Walter have independent four-direction locomotion. Most other actors have 4 authored side poses, with 4 derived opposite-side frames. These are explicitly NOT complete 4-way state atlases.
- Resident and portrait actor sprites are 64×80; current creature artwork is normalized to official 32×32 / 64×64 large specs when defined; existing four frontier bosses use 96×96. Legacy boss proposals use 64×64. Gruk movement 48×56; extended weapon action 64×72 to avoid clipping and retain body size. Runtime needs explicit clip config later.
- Native pixels, no floor/background. Review pivots, action reach, readable silhouette, visual matching and handedness at actual game size. Each clip has explicit dimensions, row direction, frame rectangles, loop flag and timing. Preview GIFs share a common review speed, not actual animation timing.

## Remaining art

1. Complete independent south/north/east where currently side-only, especially asymmetric gear; expand to 6–8 gait frames if owner approves visual cadence.
2. Creature state sheets: idle, anticipation/attack, hurt, death according to the official 72-cell contract; bosses need telegraph/action/defeat and effects.
3. Gruk profession and combat variants: pickaxe, gather, harvest, bucket, fish, club, carry, hurt and death; transitions and common action anchoring.
4. Resident routines: idle breaths, carrying/depositing, turning, talking, working at stations, seated/rest, and clean transitions. Keep dialogue heads separate from world actors.
5. Other 75 NPC portraits (mages, nobles, soldiers, travelers) remain candidates for future world art; only 25 townsfolk are in scope of this round.

**Acceptance gate:** pixel geometry and source-crop checks are recorded, not in-engine testing. Get owner review, then use separate integration branch; no production approval or deployment implied.
