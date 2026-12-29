# Runebound: The Armory
## Comprehensive design and implementation runbook · ARM-EXP-001 · 2026-12-29

**Owner:** Colton Hahne. **Status:** design/art production; not gameplay-ready until reviewed, simulated and integrated. This expansion complements Beyond the Last Flame and Portal Realms. Source baseline: main at `1a5299d013357bc441deffc27f23a05892b58434` (Beyond the Gate merge, observed during this art work; first audit at `ae46798fad14979b001158a31f6df3047a40025e`). Rebaseline against the actual integration branch before coding. A GitHub merge is not evidence of a production deployment.

### Goal

A Rogue, Mage, Warden and Artisan at the same level should have visibly different gear, combat style and reasons to gather materials. Armor is an opportunity cost, not a linear ladder everybody shares. Players should choose meaningful rewards at the current level, not spend all their time comparing hundreds of negligible upgrades.

**Core loop:** gather or trade materials → make or find gear → equip a purposeful loadout → watch your customized hero wear it in real combat → seek tougher enemies/recipes → salvage obsolete gear or build another loadout. Progress is both vertical (new material tiers) and horizontal (new roles, regional sets and alternate gear). Keep today's idle-friendly automation and actual simulation authoritative.

### Verified current state

- `src/data/items.js:88–126`: seven shared metal tiers (Bronze, Iron, Steel, Mythril, Runic, Adamant, Starfall), 5 generated slots each; exact existing 35 IDs. Note the canonical spelling is **Mythril**, and Runic's key is `runite`. Core armor slots helmet/chest/legs/boots = 28 existing pieces; all share the same stat functions regardless of class. Existing named equipment must remain, including Rat King's Crown, Vulkan's Forgehammer, Molten Greaves, Unwritten Edge, Cloak of the Seam, Dragonhide Cloak and existing rings/amulets.
- `src/data/skills.js:261–290`: seven forging bands at Smithing 5, 15, 30, 50, 70, 118, 178. Material cost, XP and time are generated independently from item definitions.
- `src/core/state.js:85,131,604–704`: seven slots (weapon, helmet, chest, legs, boots, ring, amulet). Stats sum atk/str/def/hp, boosted by per-item-ID enchants. Defense contributes to hit chance and DR; class, pet, buff, town, perk, stat and boss terms already multiply damage; class/buff/AGI affect attack interval. Do not assume new spell damage, crit, healing, item level, off-hand or resource bonus fields currently work.
- `src/systems/inventory.js:103–124`: equip moves one item into a slot and returns existing item; no class or level gate in this function today. Protect ownership, atomicity and item identity.
- `src/systems/enchant.js:13–57`: existing enchantment levels add 10% to item stats per rank, by item ID. Never copy or reset them gratuitously.
- `src/data/classes.js`: 8 active classes; 5 additional classes part of existing proposals. Class signature and penalties remain; designing preferred gear is not a class implementation.
- `src/ui/battle-stage.js:140–160`: current view keeps actual hero look, equipment weapon icon and companion; rendered fight is presentation. RB-ART-004 supplies a standalone layered art rig and is not automatically in production.
- Beyond the Gate adds 12 exact Emberforge equipment IDs including five weapon variants, four armor pieces, two ring-slot items and an amulet; some already have ward values. Their IDs, source icons, stats, ward and recipes must stay unchanged. Crucible Guardian is a proposed set tag on the current Crucible Helm, Smelter Coat, Basalt Legguards and Ashstep Boots rather than four duplicate items. Riveted Gloves occupies ring, not a new glove slot.
- Source links: [items](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1a5299d013357bc441deffc27f23a05892b58434/src/data/items.js), [skills](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1a5299d013357bc441deffc27f23a05892b58434/src/data/skills.js), [state](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1a5299d013357bc441deffc27f23a05892b58434/src/core/state.js), [inventory](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1a5299d013357bc441deffc27f23a05892b58434/src/systems/inventory.js), [class definitions](https://github.com/thisisntcolton/Runebound-Idle-LitRPG/blob/1a5299d013357bc441deffc27f23a05892b58434/src/data/classes.js).

### Scope and target

| Family | Role | Armor sets × slots |
|---|---|---:|
| Plate | mitigation, health, boss durability; heavier visual silhouette | 7 × 4 (28 existing IDs) |
| Mail | balanced endurance and offensive flexibility; ring mesh and padded cloth | 7 × 4 (28 proposed) |
| Leather | mobile, accuracy and critical/companion specialization, lower protection | 7 × 4 (28 proposed) |
| Cloth | magical/ability, recovery, low armor; woven/enchanted textiles | 7 × 4 (28 proposed) |

112 core armor pieces, of which 84 are proposed alternatives to 28 existing core armor pieces. Eight core weapon families × seven design tiers = 56 target items (seven existing Blade IDs, 49 conceptual alternatives). 48 accessory/named-set/regional entries (16 accessories, six 4-piece sets, eight additional Emberforge pieces) bring the documented target to **216 entries including 54 existing IDs**; other existing named loot remains untouched and is additional. No double counting the four existing Emberforge armor pieces assigned to a proposed set. Do not promise 200 net new or duplicate the previous 200-item expansion catalog. Existing non-core names remain; audit all drafts for identical semantics before generating IDs. No replacement of player possessions.

All four families can be worn by any class initially, and all pieces can mix across set/family/tier. Do not impose new skill or class restrictions on old gear. Preferred class equipment is initially a theme and stat tradeoff; later optional limited proficiency bonus on the appropriate gear, additive, measured, not a mandatory lock. Only real registered abilities may gain synergy. No universal set with defense AND best DPS AND best income.

### Design bands (level is current forging unlock reference, not a new equip requirement)

| Tier | Forge skill reference | Plate | Mail | Leather | Cloth |
|---|---:|---|---|---|---|
| I | 5 | Bronze | Copperweave | Rawhide | Linen |
| II | 15 | Iron | Ironmail | Tanned Leather | Woolweave |
| III | 30 | Steel | Steelmail | Hardened Hide | Silk |
| IV | 50 | Mythril | Silverweave | Shadowhide | Spellweave |
| V | 70 | Runic | Runemail | Dragonhide | Runewoven |
| VI | 118 | Adamant | Cinderweave | Wildhide | Embercloth |
| VII | 178 | Starfall | Celestial Mail | Voidhide | Astral Silk |

These are names/design bands. New craft gates need economy approval; do not assign all recipes to Smithing simply because these are today's forging levels. The existing Dragonhide Cloak is a named item distinct from a future Dragonhide family. Tier VII is not the only way to progress; boss sidegrades, specializations and regional materials create lateral choices during long Era II stretches.

### Class identity (preferred, not mandatory)

| Class | Preferred armor | Weapons / tools | Role / tradeoff |
|---|---|---|---|
| Rogue | Leather | dagger | speed/critical, squishy |
| Ranger | Leather | bow | accuracy/loot, preparation |
| Mage | Cloth | staff, wand/focus | existing INT scaling/Ember; fragile |
| Priest | Cloth | mace/scepter, focus | survival against stronger enemies |
| Artisan | Mail | hammer | workstation efficiency, baseline combat |
| Warden | Plate | blade, shield (later) | HP, DR, thorns; less speed |
| Beastmaster | Leather or Mail | spear | companion synergy without double paying kills |
| Wanderer | Mail or Leather | blade/spear | adventuring and resource choice, not best combat |
| Paladin (planned) | Plate or Mail | mace, shield | protective effects |
| Necromancer (planned) | Cloth | scythe or focus | spectral events, no extra combat actor unless approved |
| Shaman (planned) | Mail or Cloth | totem/staff | elemental support |
| Artificer (planned) | Mail | hammer/launcher | gadgets and preparation |
| Druid (planned) | Leather or Cloth | nature staff/focus | nature, healing and companion support |

### Deliverables

- [EQUIPMENT-CATALOG.csv](EQUIPMENT-CATALOG.csv) — 112 core armor IDs, 56 weapon design slots, class/family routing, art status. Proposed IDs reserved in this draft only. Existing IDs authoritative.
- [SPECIAL-EQUIPMENT.csv](SPECIAL-EQUIPMENT.csv) — 48 accessory, named-set and regional entries; 19 existing and 29 proposals. No final effects or stats.
- [DESIGN-AND-BALANCE.md](DESIGN-AND-BALANCE.md) — stat budgets, true formulas, sets, crafting/resource economy, player UI.
- [IMPLEMENTATION.md](IMPLEMENTATION.md) — staged engineering handoff, data contracts, migrations, tests, rollback, acceptance.
- [ART-PRODUCTION.md](ART-PRODUCTION.md) — pack scope, layered rig contract, exact handoff and art gates.
- [roadmap.json](roadmap.json) — trackable milestones, explicit gates.
- [VALIDATION.md](VALIDATION.md) — catalog checks, delivered art validation and explicit limits.

## Roadmap at a glance

1. ARM-M0: baseline, save/gear contract and balance instrumentation. No behavior change.
2. ARM-M1: visual gear pilot, legacy Plate equipment mapping, new mail balance tests in isolated branch; no new class or skill, existing slots only. Gear inspect and compare.
3. ARM-M2: four materials/families, crafting supply chain and class-themed weapons, combat parity + measured sidegrades.
4. ARM-M3: loadouts, mixed gear, collection and named regional sets; access and storage checks.
5. ARM-M4: enchantment extensions, accessories and off-hand/shield contract **only after server/save and balance approval**.
6. ARM-M5: specializations and cross-world sets, hero visual integration, new class enablement only after its own class milestone.
7. ARM-M6: full QA, real-phone preview, release review. No automatic deployment.

Owner decisions: approve provisional playstyles; exact stat tradeoffs/weapon tempos; whether limited proficiency and set bonuses are appropriate; skill/workshop gates and costs; whether off-hand slots and transmog should be later; Aurelion appearance remains separate. Fate Shards, Ascension, duplicate town businesses and Legacy Expeditions stay unchanged unless separately approved.

**Historical ID note:** the original Beyond the Last Flame runbook already uses RB-ART-005 through RB-ART-010 for different proposed art work. This owner-requested **Armory** track keeps those historical IDs intact. Refer to the new work as `Armory/RB-ART-005`, etc., and resolve by path. No historical content or icon obligation is cancelled.
