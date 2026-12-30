# Runebound — Beyond the Last Flame
## Expansion production runbook · RB-EXP-001 · design draft v0.1

**Owner:** Colton Hahne · **Game:** Runebound, Idle Realms · **Date:** December 24, 2026  
**Source-of-truth baseline:** main at `758721c1ef4dfd756c65817fe58a41a8139e2e98`. This runbook lives on the art-only branch for review. No proposed feature is implemented, balanced, deployed or authorized for production by this document.

## Creative goal

Make Runebound a watchable, build-driven idle fantasy RPG: a player creates a hero, sees that exact hero fight, chooses a build and preparation, automates resource work, wins meaningful gear, develops Hearthwick, and returns with a reason to take another journey. Keep the distinctive System/Administrator LitRPG story and the recently shipped A Realm Reimagined parchment, stone, wood and bronze UI. Do not turn it into an unrelated action RPG, another Blackroot, or a gacha/competitive roster builder.

Aurelion, the Last Flame remains the culmination of the original Dragonspire campaign. Beyond him, an original five-region sequential expedition investigates who is sustaining the System after the player learns that its boundaries are artificial. Preserve the existing Era II Wastes, Descent, Ledger, Syndicate, Vigil and Road. The expansion is a continuation, not a replacement.

## What already exists (verified registry)

| Registry | Baseline | Draft addition | Target after this runbook |
|---|---:|---:|---:|
| Permanent quests, side quests and deeds | 43 | 50 | 93 |
| Rotating bounty templates (separate) | 5 | 0 | 5 |
| Achievements | 97 | 30 | 127 |
| Inventory items (including generated gear, eggs and tomes) | 196 | 200 | 396 |
| Regular campaign regions / conditional Syndicate camp | 5 + 1 | 5 | 10 + 1 |
| Region monster definitions | 18 | 25 | 43 |
| Classes | 8 | 5 | 13 |
| Trainable skills / combat skills | 9 + 4 | 3 + 0 | 12 + 4 |
| Learnable combat abilities | 24 | 20 tome concepts within the 200 items | 44 if approved |
| Rift dungeons / Road chains / expedition destinations | 4 / 24 / 7 | integrate existing | no committed increase |

These totals are registry counts, not a count of every generated Descent enemy, world boss, story choice or piece of furniture. Actual totals may change if the baseline advances; preserve the exact **net new** counts. See [BASELINE.md](BASELINE.md) for source evidence and caveats.

## Player loops

| Horizon | Choice | Reward / next reason to play |
|---|---|---|
| Seconds | Choose opponent, fighting style, ability loadout and food; watch strikes, misses, blocks, effects | Real progress in hitpoints, skill XP, gold and drops |
| Minutes | Choose safer farm vs challenge, swap gear and fight again; hunt, tan, forge, cook, craft | Upgrade loadout, supply next battle, finish objectives |
| Session | Quest chapters, regional hunts, one-shot boss attempts, contracts, skill upgrades and hirelings | Unlock the next region, cosmetics, recipes and blueprints |
| Days | Build Hearthwick production networks, furniture sets and trophy displays; train a different class; expeditions | New build opportunities, community identity, completing collections |
| Long term | Ascension and Masteries (after fixes), post-Aurelion gates, Era II continuation, cap goals | Permanent milestones, new class mastery, earned titles and trophies |

**Design guardrails:** one active primary activity stays the default; hirelings, existing town and pet systems retain their current roles. Materials have at least one sink; no mandatory daily streak or daily login penalty. First-clear quest/achievement rewards once, no reset farming. Boss clear gates cannot be bypassed by class bonuses or Priest's current numeric-level bypass. Optional repeat targets remain repeatable. Existing saves, titles, cosmetics, NPCs and mastered classes stay intact.

## Runbook index

- [BASELINE.md](BASELINE.md): current code/art audit and progression P0 blockers.
- [AUTO-BATTLER-ART.md](AUTO-BATTLER-ART.md): animated combat design, asset direction, specifications and quality gates.
- [CLASSES-SKILLS.md](CLASSES-SKILLS.md): 5 paths, 3 skills, talent/mastery direction and economic loops.
- [ZONES.md](ZONES.md): five sequential post-Aurelion regions and 25 proposed enemies.
- [quests.csv](quests.csv): 50 named new quests, prerequisites, objective concepts and one-time rewards.
- [achievements.csv](achievements.csv): 30 named, measurable new achievements and reward concepts.
- [items.csv](items.csv): 200 named, unique proposed items, type, acquisition, sink and art brief.
- [roadmap.json](roadmap.json): stable work-package IDs, dependencies, acceptance criteria and status.
- [VALIDATION.md](VALIDATION.md): catalog counts and implementation/test boundaries.

## Implementation and art production workstream

| ID | Deliverable | Owner / priority | Gate |
|---|---|---|---|
| RB-EXP-000 | Confirm current baseline, resolve RB-AUD-003 progression blockers and existing Era II bugs | Codex, P0 | reproduce against current code, approve migration and pacing |
| RB-ART-002 | [The First Fights](RB-ART-002-first-fights/README.md): hero appearance pilot, Slime/Boar/Wolf, Meadow/Forest arena and VFX | ChatGPT, P0 | art exported and validated; integration and owner review pending |
| RB-COM-001 | Event-driven combat renderer and all existing controls retained; legacy fast/text mode | Codex, P0 | exact mechanical parity, no new gameplay |
| RB-ART-003 | [The Original Bestiary](RB-ART-003-original-bestiary/README.md): remaining enemy animation/arena coverage | ChatGPT, P1 | art exported and validated; 15 remaining zone enemies + Vigil, seven arenas, 23 special stills; integration and owner review pending |
| RB-PROG-001 | Progression/migration contract and 3-skill pilot; cloud validator first where needed | Codex, P0/P1 | same legacy XP, no ranking inflation, review 99/199/299 decision |
| RB-ART-004 | [The Living Hero](RB-ART-004-living-hero/README.md): modular art, shared combat motion and appearance overlays | ChatGPT, P1 | standalone validation passed; live stage integration pending |
| RB-CLASS-001 | 5 paths in stages (Paladin, Necromancer first; then Shaman, Artificer, Druid) | Codex, P1 | signatures, talent trees and Mastery parity, 13-class sim |
| RB-LOOP-001 | Hunting, Leatherworking and Artificing; combat preparation presets, contracts and codex collection loop | Codex, P1 | 50 bridge items, 10 bridge quests, migration and economy tests |
| RB-ART-005 | Existing inventory icon backlog, 200 new item icons, ability/trophy art, skill scenes | ChatGPT, P1/P2 | exactly registered identity and legibility |
| RB-ZONE-001–005 | Five sequential region releases, 5 enemies, 8 quests and 30 items each | ChatGPT art + Codex gameplay, P1/P2 | previous region stable, simulation and gameplay QA |
| RB-ACH-001 | 30 permanent achievements with title/trophy links | Codex + ChatGPT, P2 | non-repeatable persistent, achievement tests |
| RB-UI-003 | Living quest journal, Codex, equipment/drops, region map, class cards, skill workshops | ChatGPT + Codex, P2 | responsive, accessible, no removed features |
| RB-EXP-VERIFY | Regression, performance, long playthrough, old saves, release report | Codex, P0 | user approval before merge/deploy |

Execution is incremental: art and presentation pilot can start concurrently with bug reproduction; potentially destructive progress and content additions wait on the progression contract. Each region is its own feature increment, not a 200-item big bang. Content review and balance are gates, not implied acceptance of invented numbers.

## Owner decisions before production

1. Approve one-hero auto-battler rather than recruiting/managing a full party. Companions/summons can be visible but no second combat economy in V1.
2. Keep active/visible battle automatic, but leave offline combat camping unchanged in the visual-only milestone. Later optional offline auto-farm needs a separate economic simulation and confirmation.
3. Approve final progression contract: do not reset levels 100–199 unexpectedly; decide whether to preserve post-cap earned levels on Ascension, and whether a third cap at 299 is a later separate Era. Keep 1–99 XP curve frozen. Resolve earned Adventure XP policy before migration; no confiscation assumed.
4. Approve five-region names and story, 3 initial skills and class concepts, 50/30/200 catalogs; exact stats, prices, recipes, reward amounts and drop rates remain provisional.
5. Authoritative cloud-save and ranking compatibility must ship before adding skill IDs. NFTs/Idle Hub trophy export are optional non-gameplay future integrations, not this expansion's dependency.

## First Codex assignment after art pilot is approved

Create an isolated feature branch from the latest agreed Runebound main; read AGENTS.md, the saved audit and this runbook. Reproduce blockers and document baseline/test results. Implement the combat scene as a read-only presentation of the existing simulation, using the approved RB-ART-002 texture manifest once available. Preserve all mechanics, existing screens, save schema, RNG, offline policy, retreat, HP, auto-food and ability controls. Do not implement new items/classes/zones, modify other games, reset saves, deploy or substitute generated artwork. Provide deterministic before/after outcome checks, desktop/mobile screenshots, missing-art IDs, tests and a review recommendation. Pause before altering progression or authoring migrations: the owner must approve those choices first.

## Delivered art packs

- **2026-12-28 — [RB-ART-002: The First Fights](RB-ART-002-first-fights/README.md)**: 42 hero poses + 75 creature poses, two wide battle arenas, nine six-frame effects, four visible-pixel hero layers, two tint masks, exact grip anchors, and original source masters. The pack is art-only. The flat hero is review-only; preserve saved appearances with gated layered rendering. Gameplay integration and device QA remain outstanding.

- **2026-12-28 — [RB-ART-003: The Original Bestiary](RB-ART-003-original-bestiary/README.md)**: 15 remaining zone enemies plus the Vigil, 400 drawn poses, 12 new matching ID portraits, 23 special stills, seven arenas and 27 original masters. RB-ART-002 + RB-ART-003 cover the full original 18 zone roster. Owner review and gameplay integration pending; no deployment.

- **2026-12-29 — [PR-ART-007A: Paladin & Necromancer](portal-realms/PR-ART-007A-paladin-necromancer/README.md)**: two class portraits and mastery crests, 50 fixed archetype reference poses, four event-driven FX strips (20 frames), manifest and validation. Not a personalized hero renderer; no game classes or mechanics added.

- **2026-12-29 — [RB-ART-004: The Living Hero](RB-ART-004-living-hero/README.md)**: 16 body pieces, 16 wardrobes including all 13 class designs, 12 candidate weapon designs, 10 shared motion clips, 91 saved appearance option values and 15 additional class effects. Raster validation passed; no class or gameplay additions.

## The Armory — design and art track

- **[ARM-EXP-001: The Armory](armory/armory-runbook/README.md)** — four armor families, 216 tracked equipment entries (54 existing IDs incl. Emberforge, 162 proposals), class identity, materials, economy, migration and QA gates. Design/art only; no items registered.
- **[Armory/RB-ART-005: Modular Plate and Mail](armory/RB-ART-005-plate-mail/README.md)** — 14 suits, 112 isolated parts, 56 individual item icons, actual-ID mapping to 28 legacy items and 28 unregistered proposals, compatible standalone rig adapter and previews. 148 raster checks; no clipped sampled poses. Main and deployment not modified by this art work.

The Armory pack IDs are explicitly scoped to this new track; the original Beyond the Last Flame roadmap retains its historic icon/zone assignments.

## Age of Dominion — living town, hero and sound

- **[RB-UI-001: Living Hero Sheet](RB-UI-001-living-hero-sheet/README.md)** — interactive art review source, polished equipment design, armory backdrop, eight exact-ID weapon/jewelry candidates, build script and model-validation notes. No gameplay integration.
- **[AOD-ART-001: Living Workforce & Adventurers' Guild](age-of-dominion/AOD-ART-001-workforce-and-guild/README.md)** — nine specialists with four work poses each, seven recruit-role standing references, guildmaster, 17 portraits, four runtime atlases, source review boards, animation preview.
- **[AOD-AUD-001: Hearthwick & Guild Sound Design](age-of-dominion/AOD-AUD-001-hearthwick-guild/README.md)** — 21 original browser-ready audio candidates (3 loops, 18 cues), event/bus metadata. Listening approval pending; all masters preserved in the private project audio archive. No audio playback code changed.

- **[AOD-ART-002: Hearthwick — The Dominion Districts](age-of-dominion/AOD-ART-002-hearthwick-districts/README.md)** — 27 legacy building upgrade sprites across nine exact registry keys, eight civic/industry architectural candidates, twelve street/prop modules, five lossless atlases, one connected city overview and six district composites using PR-ART-001's 18 proposed parcel anchors. Art-only; no parcel, business, worker or balance changes.

- **[AOD-ART-003B: Dominion item icon backlog](age-of-dominion/AOD-ART-003B-dominion-icons/README.md)** — original painted icons for all nine exact registered items listed as missing by the live Dominion release (33c7125), with transparent 96×96 PNGs, atlas, manifest and review art. No registry changes.

- **[AOD-ART-003: Great Works of Hearthwick](age-of-dominion/AOD-ART-003-great-works/README.md)** — 18 unique completed-stage sprites for the six exact live Great Works, 3 lossless atlas sheets, 384×384 standalone PNGs, original source review art, actual stage IDs, and integration map for live Dominion. Preserves real stage-zero and payment logic; no gameplay changes.


## Living Hero 2.0 — painted armory rebuild

- **[RB-ART-004R / RB-UI-002: Living Hero 2.0 – first art milestone](living-hero-2/README.md)** — owner-approved visual target, separate painted armory, five coherent high-detail sample figures (including base clothing and helmet-hidden/steel variants), twelve head studies, six aligned painted sword poses, interactive equipment preview source, art export and integration contract. Replaces the visual direction, not the live renderer or player saves. Universal appearance/armor modules remain the next milestone.

