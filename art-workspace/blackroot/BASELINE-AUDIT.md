# Blackroot — baseline and artwork gap audit

**As of 2026-12-24.** Repository `thisisntcolton/Runebound-Idle-LitRPG`. Reviewed Git trees, branch comparisons, selected source modules and runtime registries, handoff/design/asset manifests, and original PNG samples. This is a source/art audit, not an exhaustive code review of every behavior, a fresh browser playtest, a verified physical-device run, or an independent assertion that the current production website serves a specific version. The owner's December 24 master handoff was used as design context, not release evidence.

## Verified Git baselines

| Ref | Snapshot | Relationship / consequence |
| --- | --- | --- |
| main | [4c42e59](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/4c42e59f3c2c97dffc8be2adc381e92a919c0da6) | Current remote default branch, merge of verified multiplayer infrastructure checkpoint; single-player game and disabled production multiplayer. |
| art/idle-realms-assets | [2f40ad9](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/2f40ad9569958931f52ff5bd69f685a066cfdbc2) | Art-only branch before this roadmap; diverges from main. Base from prior production `195ba3f`; do not merge wholesale. |
| Blood and Borders | [2b75a7e](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/2b75a7e8f1702c42489d46e2e4a8798c9489c31c) | Ancestor of main (main ahead 29 commits in the comparison); active goblin hostility/defense content. |
| Beyond Blackroot | [1ca70dc](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/1ca70dc1b8996426553df88a1ac2c69c8ec36e25) | Ancestor of main; four expanded frontier biomes and staged asset collections. |
| Art of War (v0.13, existing) | [41daff2](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/41daff22b2e7515f40028586eab5f1fe8fcceccc) | Ancestor of main; current weapon-family combat. Not the later v0.18 QWER assignment. |
| Age of Adventure | [8e524a3](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/8e524a3141a5b16a624872ebd668b15ff099780e) | Divergent: main 15 ahead, 3 behind in comparison. Movement and physical-interaction slice, distinct art backlog; do not assume merged. |
| War of the Tribes + BR-016-01 | [2fbdf7e](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/2fbdf7e6f4bc1e6ddb6b64c6d211bdf7f5153273) | Divergent: main 36 ahead, 2 behind. Five factions, 15 sites, ten commanders, 100 art specifications, no new production PNGs in the documented integration batch. |
| Multiplayer staging | [d8ad63d](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/commit/d8ad63d380e11b6c66dda365724e7f5a90c8b68f) | Ancestor of main (main one merge commit ahead). Checkpoint documents infrastructure validation; no hosted service or public multiplayer asserted. |

The proposed later `feature/blackroot-v018-the-art-of-war` was not present in the fetched branch list. Do not create a competing combat art contract against that unverified assignment. The current v0.13 Art of War code is present. Historical README/AGENTS and changelog version labels (v0.8.8a) are stale relative to the implementation. Confirm fresh remote refs before every future pack.

## Core experience and art implications

Blackroot is a Phaser 3 / TypeScript / Vite mobile-first 2D action/survival RPG. Entry `orcvillage.html`, implementation `src/orcvillage/`, current public art `public/assets/blackroot/` and `public/assets/orcvillage/`, built-in sprites `src/orcvillage/assets/sprites/`. Save key `orc-village-v1` and numeric region/entity IDs must remain stable. Gruk returns to a burned timber-trading village, begins with survival/gathering, rebuilds, recruits Urga and residents, crafts, explores, discovers, trades, and develops long-term skill mastery. Active play remains central; residents supplement it. Original colorful fantasy aesthetic; no copying designs from inspiration games.

| Area | Verified scope / current evidence | Art implication |
| --- | --- | --- |
| Gruk and survival | Existing directional 48×56 base and seven dedicated action sheets, movement, stamina, hunger, thirst, camp rest, crafting, fishing, interaction. | Preserve topknot, green skin, tusks, leather/timber palette and strong silhouette. Fill idle, recoil, full work/rest poses and equipment-specific action gaps. |
| Skills | 12 skills in SkillCatalog.ts, ten named milestone levels each, cap 99 in TribeMastery.ts; 48 specialist gear entries verified in that catalog. | Distinct skill emblems, mastery/reward art, tools and visual progression. Existing historical counts for total equippables/recipes require registry recheck before commissioning. |
| Cooking and farming | 40 recipe families × 5 variants (200 recipes), 13 culinary categories; 6 crop records. | Recipe-driven icons, raw/cooked variants, crop states, cookware and meal props; do not create new recipes/bonuses. |
| Fishing | 100 fish records and existing atlas with 100 numbered frame references; 20 common, 25 uncommon, 25 rare, 20 exotic, 8 legendary, 2 mythic. | Clean individual species and preserve IDs; test existing atlas first. Props for rod, net, float, fish rack and ripple. |
| NPCs | 100 visitor roster records (25 townsfolk, 20 soldiers, 20 mages, 20 travelers, 15 nobles), separate resident/survivor and Riverhaven dialogue systems. | Preserve established portraits and identity; active core characters first, visiting roster in multiple batches, no floating NPC nameplates. |
| Living village | 12 building footprints including chest; 11 architectural types; seven workplaces; timed routines; persistent workers and village defense. | Separate wall/roof at authored door anchors; identity-specific civilian and job animations with carry/deposit/rest and defensive variants. |
| Wilderness | 11 runtime regions from Wilderness.ts; four expanded frontier regions; 42 managed harvest sites, 40 named node materials, 25 authored discoveries, eight contracts and ten survivor requests documented in Beyond Blackroot. | Region-specific terrain, trails, landmark and interactable art with fixed entrances and existing collision. Audit data/IDs as needed. |
| Regular fauna/enemies | 17 wildCreatures records + 16 frontier creature records, 26 distinct regular IDs across the two arrays. Legacy rabbit/other scene encounters also exist. 20 separate official non-boss sheet specs, of which goblin-shaman and wandering-spirit do not appear in these two current arrays. | Reconcile registry with official specs; avoid replacing an existing creature with a same-name but incompatible sheet. True articulated four-way gait/windup/contact/hurt/defeat. |
| Bosses | Four frontier bosses (Bristleback, Broodmother, Copperback Guardian, Forgotten Sentinel); Rabbit King, Goblin King, Fenrir are also current/canonical encounter identities. | Bespoke silhouettes and pattern-specific telegraph and recovery; verify exact IDs and attack contact points against scene logic. No new boss mechanics. |
| Current combat | Seven weapon families (dagger, sword, axe, warhammer, spear, greatsword, bow), 12 ability definitions including basic, three selectable ability commands plus dodge/block/targeting. War gear catalogue has 61 IDs: 21 weapons, 20 armor pieces, five shields, five rings, five necklaces, five trinkets. | Art for existing grips, bow release and projectiles, dodge and block, shield icons, ability visuals, reused gear icons. Do not replace this with proposed QWER yet. |
| Factions | Main Factions.ts registers Goblin clans only for hostility; Blood and Borders raid warning, watchtower, rally/barracks and shelter behavior. | Current goblin defenders/raiders and warning horn first. Separate five-faction divergent backlog in BR-ART-021. |
| UI and narrative | Existing desktop HUD/windows, responsive mobile HUD/preferences, equipment, skill/bestiary/Chronicle/cookbook, narrative events, campaigns, merchant transactions, safe-area handling. | Cohesive component art/readable icons for actual states; keep layout and input engineering separate. |
| Multiplayer | OnlineScene, WebSocket client, server and staging docs. Current visual contract reuses fixed Gruk, tree and terrain; production checkpoint disables multiplayer/ticket path. | No required new art for foundation. Future identity markers, cosmetics, party/visit/market/dungeon art gated by approved authoritative systems. No backend changes. |

### Verified region registry

| ID | Region | Current expanded identity / priority |
| ---: | --- | --- |
| 0 | Ashen Peaks | Mountain and mining tiles, rock/ore, cliffs |
| 1 | Deep Ironwood | 46-spec pilot; native forest and waterfall, existing Fenrir encounter |
| 2 | Goblin Territory | Goblin camps, fortifications, king/raider art |
| 3 | Hunter’s Glade | Sun-Dappled Meadows, pond, hives, camp |
| 4 | Blackroot | Rebuilding village, farms, workplaces and defenses |
| 5 | Riverbend | Copper Creek, two bridges, mining and fishing |
| 6 | Abandoned Mine | Forgotten Ruins, gate/court, caches and Sentinel |
| 7 | Outer Woods | Briarwood Forest, resin, fungi, cabin, shrine |
| 8 | Bandit Camp | Encampment, hideout props, guards |
| 9 | Riverhaven | Human trading town, docks, market, merchants |
| 10 | Whispering Bog | Marsh/swamp vegetation, mud, shallow water, Marsh Lurker |

World atlas design has 20 entries (ten marked archived-existing, ten proposed). It predates the current 11-region registry. Do not infer new live regions from it or remap numeric IDs.

## Current art footprint and visual observations

A recursive main tree count of files under `public/assets/blackroot/`, `public/assets/orcvillage/`, and `src/orcvillage/assets/sprites/` yields 547 files: 448 PNGs, 27 WAVs, 42 Oggs, 19 M4As, 9 JSONs, one webmanifest and one .gitkeep. Includes atlas sheets, duplicates/derivatives, source-like art, and inactive library PNGs; excludes docs/screenshots and assets elsewhere. It is not a unique sprite or playable coverage count. Beyond manifests describe:
- 16 creature stills + 16 motion sheets (procedural pose offsets, not articulated gait);
- 57 environment entries; 40 building/interior entries; 149 32×32 icons;
- 10 survivor role entries with nine listed props (seven roles mapped; 3 quest survivors use stand-ins; eight props documented in use);
- 21 advanced animation/effect specs and eight audio refs;
- audio7 scores, ambience and SFX already present.

Sampled original Git blobs (matched local git hashes): Gruk base 384×224, chop 288×224, hut 75×65, hut5 100×66, hall 100×68, goblin-anim 384×48, forest wolf 64×64, herbalist 64×80, woodcutter motion 256×320, oak 38×44, original portrait 264×226, wood icon 32×32, Beyond town hall 147×89, NPC atlas 480×480, fish atlas 1024×640. Gruk has a strong expressive olive-green, brown-leather topknot silhouette; samples show some isolated stray pixels and a baked swing trail. Keep the original distinct body proportions and existing animation direction. Traditional orc hide/timber buildings are stronger reference for Blackroot than the mixed human cottage palette of some Beyond buildings. Existing human traveler art has recognizable faces, but static sheet portraits cannot substitute for production four-way world actors. The fish atlas visibly includes printed numbers, edge lines and artifacts in several rows; review each exact crop, not blindly replace every fish. Existing fox/wolf/role art provides a silhouette reference, but whole-pose motion proxies need actual gait. Documented advanced creature and environment source residue/clipping is not automatically accepted art.

## Critical technical conflicts and known gaps

- The current main loader and actual Gruk texture confirm **48×56** and the foot origin (24,52), direction south/west/east/north. The Age of Adventure branch's proposed documented 56×56 (28,52) is inconsistent with the main native texture. Recheck that branch's actual loader before its integration. Treat 56×56 as a possible padded source format only until approved; never swap it into the current loader. When a future wider format is needed, require corresponding importer and overlays, preserve the exact pivot, and deliver a 48×56-compatible derivative if silhouettes fit.
- Legacy Gruk walk row has four frames then four swing frames; standing idle uses frame index 4. Dedicated action sheets have six frames per facing. Current art already exists: retain it as reference and only replace reviewed derivatives.
- Official creature spec has 18 columns × 4 rows, 32×32 or 64×64 cells, south/west/east/north, 72 cells per creature. Older wilds manifest instead describes state-per-row sheets and different destination path. Current loader `Art.ts` supports the 18-column contract at `src/orcvillage/assets/sprites/wilds/`; main tree holds only .gitkeep there. Keep telegraph separate extra state/metadata if needed; do not shift loader offsets. Check species absent from current registry before activation.
- Existing item maps reuse generic resources/gear art for multiple distinct IDs; shields need dedicated 64×64 source icons and UI derivatives; skill-specific items and food families need audited art mapping. Existing fish and NPC atlases have registered IDs and source imagery; do not rename identities.
- Existing village geometry is authoritative. Wall/roof and interior art must follow authored rectangles and doors, not derive obstacles from sprite bounds. Main `VillagePackArt.ts` has reviewed hall, quarry and farm exteriors; other buildings use fallback/procedural art. Keep reviewed and existing original art until better compatible alternatives pass review.
- The 16px village terrain and 32px Deep Ironwood specs are different contracts. Do not standardize everything to 32×32. Survey each regional renderer and tile scale.
- Current v0.13 combat has weapon families/ability commands and telegraph patterns; later 5 archetypes × 4 active abilities are proposed in handoff. Do not conflate them.
- Main and unmerged War of the Tribes vary in faction schema and roster. Do not infer expansion art is live. The 100 requested faction specs are separate planning records, not files or active production assets.

## Anchored source references

All main links point at the audited revision; branch-scoped references use the verified SHA. For subsequent pack work inspect fresh refs.

- [Project entry/handoff](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/README.md), [Design](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/DESIGN.md), [Lore](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/LORE.md)
- [Beyond Blackroot](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/BEYOND-BLACKROOT.md), [Village art manifest](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/VILLAGE-ART-MANIFEST.md)
- [Creature production JSON](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/creature-art-production.json), [Deep Ironwood art spec](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/zones/deep-ironwood/environment-art-production.json), [World atlas design](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/world-atlas/world-atlas.json)
- [Art loader](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/src/orcvillage/assets/Art.ts), [Item mappings](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/src/orcvillage/assets/ItemArt.ts), [Source tree](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/tree/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/src/orcvillage)
- [v0.13 Art of War](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/ART-OF-WAR.md), [A Village That Works](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/VILLAGE-THAT-WORKS.md), [Blood and Borders](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/BLOOD-AND-BORDERS.md)
- [Age of Adventure](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/8e524a3141a5b16a624872ebd668b15ff099780e/docs/blackroot/AGE-OF-ADVENTURE.md), [Age-specific art backlog](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/8e524a3141a5b16a624872ebd668b15ff099780e/docs/blackroot/VILLAGE-ART-MANIFEST.md)
- [War of the Tribes integration](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/2fbdf7e6f4bc1e6ddb6b64c6d211bdf7f5153273/docs/blackroot/BR-016-01-INTEGRATION.md), [100-item faction artwork backlog](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/2fbdf7e6f4bc1e6ddb6b64c6d211bdf7f5153273/docs/blackroot/BR-016-01-artwork-backlog.json)
- [Multiplayer current checkpoint](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/multiplayer/PRODUCTION_CHECKPOINT_20261224.md), [Multiplayer artwork contracts](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/4c42e59f3c2c97dffc8be2adc381e92a919c0da6/docs/blackroot/multiplayer/ASSET_REQUESTS.md)

