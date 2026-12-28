# Blackroot — The Living Tribe art production

**Game 4 (Gruk), Idle Realms.** Original colorful medieval-fantasy pixel art for a persistent survival, village-building and action RPG. This is an art-only workspace, not a gameplay branch, production deployment or release schedule.

Created 2026-12-24 against verified repository main `4c42e59f3c2c97dffc8be2adc381e92a919c0da6`. The art branch is deliberately independent. The baseline audit distinguishes main, unmerged initiatives, previous design documents and proposed future art.

## Working documents

- [Production roadmap](ROADMAP.md) — scoped packs, acceptance criteria, sequencing and conditional work.
- [Current-state audit](BASELINE-AUDIT.md) — source references, catalog counts, branch ancestry, visual observations and missing artwork.
- [Technical standards](TECHNICAL-STANDARDS.md) — frame contracts, pixel scale, metadata, integration and validation rules.
- [Catalog snapshot](catalog-snapshot.json) — stable existing catalog IDs and the separate faction/art specification backlogs; a starting checklist, not proof every referenced entry has unique art.
- [Pack tracker](roadmap.json) — machine-readable pack IDs, priority, dependencies, branch gates and production status.

- [Living world motion — wave 01](MOTION-WAVE-01.md) — authored sprite clips, motion previews, exact coverage and gaps.
- [Motion coverage](motion-coverage.json) — registered identity mapping and unfinished roster.

## Production index

| Pack | Focus | Status |
| --- | --- | --- |
| BR-ART-001 | Gruk — canonical character, idle and locomotion | Generated; partial motion wave — [review](BR-ART-001-gruk/README.md) |
| BR-ART-002 | Gruk — gathering, profession and survival actions | Generated; partial motion wave — [review](BR-ART-002-gruk-work/README.md) |
| BR-ART-003 | Gruk — weapon-family combat action sheets | Generated; partial motion wave — [review](BR-ART-003-gruk-combat/README.md) |
| BR-ART-004 | Village residents, Urga and frontier survivors | Generated; partial motion wave — [review](BR-ART-004-villagers/README.md) |
| BR-ART-005 | Wilderness creature directional library | Generated; partial motion wave — [review](BR-ART-005-creatures/README.md) |
| BR-ART-006 | Bosses and distinctive creature variants | Generated; partial motion wave — [review](BR-ART-006-bosses/README.md) |
| BR-ART-007 | Blackroot modular exteriors and defenses | Proposed |
| BR-ART-008 | Village interiors, furnishings and workstations | Proposed |
| BR-ART-009 | Village terrain, roads and settlement-life effects | Proposed |
| BR-ART-010 | Deep Ironwood biome kit (46-spec pilot) | Proposed |
| BR-ART-011 | Frontier and other existing regional environment kits | Proposed |
| BR-ART-012 | Riverhaven and its trading district | Proposed |
| BR-ART-013 | Resource nodes, farming, fishing props and harvesting states | Proposed |
| BR-ART-014 | Items, resources, equipment and mastery icon library | Proposed |
| BR-ART-015 | Visible equipment and synchronized overlays | Proposed; pilot first |
| BR-ART-016 | Culinary ingredients, meals and packed food | Proposed |
| BR-ART-017 | Angler’s Chronicle — 100 fish | Proposed; validate existing atlas |
| BR-ART-018 | NPC roster, portraits and dialogue presentation | Generated; partial motion wave — [review](BR-ART-018-townsfolk/README.md) |
| BR-ART-019 | Combat feedback, status effects and ability icons | Proposed; current combat first |
| BR-ART-020 | Mobile/desktop UI, map and Chronicle visual system | Proposed |
| BR-ART-021 | War of the Tribes — faction, settlement and commander art | Conditional; divergent branch |
| BR-ART-022 | Age of Adventure and proposed QWER combat art | Conditional; separate branch contracts |
| BR-ART-023 | Connected Tribes — multiplayer presentation and cosmetics | Conditional; no hosted readiness implied |
| BR-ART-024 | Future territories, dungeons, tribal/endgame and audio | Conditional; content/design approval |
| BR-ART-025 | Gruk — directional work, hauling, combat reactions and rest | Generated; 11 clips, 176 authored poses — [review](BR-ART-025-gruk-actions/README.md) |
| BR-ART-025A | Gruk — bow, clean foraging, seated/sleeping breathing | Generated; 4 atlases, 48 poses — [review](BR-ART-025A-gruk-bow-polish/README.md) |
| BR-ART-026 | Frontier boss combat — attack, hurt and defeat in four directions | Generated; 12 atlases, 192 authored poses — [review](BR-ART-026-frontier-boss-combat/README.md) |
| BR-WORLD-001 | The Connected Frontier — 10 regions, 40 creatures, roads and Riverhaven | Generated first-pass animation and environment kits; connected-world design; gameplay integration/QA pending — [review](BR-WORLD-001-expansion/README.md) |
| BR-DEPTHS-ART-001 | The Rootbound Warrens — Depths chapter 1 environment | Generated and asset-validated; engine integration pending — [review](BR-DEPTHS-ART-001-rootbound-warrens/README.md) |
| BR-DEPTHS-ART-002 | Rootbound Warrens — animated interactables, traps, gates and treasure | Generated and asset-validated; engine integration pending — [review](BR-DEPTHS-ART-002-dungeon-interactables/README.md) |
| BR-DEPTHS-ART-003 | Rootbound Warrens — eight proposed dungeon creatures and directional combat | Generated and asset-validated; engine integration pending — [review](BR-DEPTHS-ART-003-dungeon-creatures/README.md) |

A pack may be split into independently reviewable sub-batches; confirm its roster and technical requirements against the integration branch immediately before producing the art. Numbers are stable tracking IDs, not a promised chronological release schedule. Existing art that passes review is retained, not duplicated for the sake of counts.

## Workflow

1. Agree the next numbered scope; reference original runtime art and exact registered entity IDs.
2. Generate original art, normalize sprite/atlas geometry, inspect at native size and provide contact sheets.
3. Save a pack README, manifest, validation evidence, source art, previews and runtime exports under its own folder.
4. Obtain owner approval before gameplay integration; Codex owns runtime code, testing and any migrations. No replacement of live artwork, gameplay mechanics, balance, NPC identity, save data, other games, branch merging or deployment is authorized by this roadmap.
5. Update the pack tracker and README based on actual delivery and independent in-game verification. Do not mark untested textures as integrated.
