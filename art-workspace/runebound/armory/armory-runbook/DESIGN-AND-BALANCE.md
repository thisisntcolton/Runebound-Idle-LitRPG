# Armory design, economy and balance contract

## 1. Player-facing equipment depth

At each material band the player chooses between protection, speed/accuracy, spell identity and endurance. Plate remains highest direct defense, Mail trades some bulk for useful offense/sustain, Leather favors offense and companion roles, Cloth makes mage/priest/future spell archetypes attainable without pretending cloth is metal. All pieces are compatible with any class in V1, including old equipment. No gear loss on a class switch. A hero can wear a plate chest, mail legs, leather boots, and cloth hood. Role colors are readable in icons, not mandatory palette changes for customized heroes.

The current engine uses **atk = accuracy**, **str = maximum hit contribution**, **def = hit avoidance and damage mitigation**, **hp = maximum health**. Any new critical chance, attack speed, ability power, healing, pet/summon mechanics, gathering, or income effect requires a verified consumer; no tooltip-only stats. Class visual identities do not introduce class mechanics. Do not add new parallel XP/attack loops. Existing class mechanics are powerful and can compound with gear, especially Rogue crit/speed, Warden HP/DR/thorns, Priest overlevel rewards, Beastmaster pet interactions, Mage INT scaling, and town/pet bonuses.

### First testable stat envelope (provisional, not shipped)

For each legacy slot/tier, start from its existing base and similarly budget the new family before enchantment. Test rounded values individually so tiny low-tier stats don't create dominant gear; chest and legs get the larger share. The plate set remains byte-for-byte mechanical baseline. The following is only a tier-IV whole-set illustrative comparison, computed from `mythril` tier mult 8; do not copy as final approved numbers.

| Full 4-piece set | ATK | STR | DEF | HP | Design intent |
|---|---:|---:|---:|---:|---|
| Legacy Mythril | 8 | 0 | 80 | 72 | max protective baseline |
| Silverweave Mail pilot | 16 | 8 | 64 | 58 | modest offense for less defense/HP |
| Shadowhide pilot | 24 | 12 | 48 | 43 | more offense, less durability |
| Spellweave pilot | 16 | 16 | 32 | 36 | fragile all-class offensive sidegrade until true spell effect implemented |

Do not combine every bonus with a gear-level upgrade. Raw point totals are not equivalent economic value; compare actual health, DPS and food consumption against the live formulas. For each band, test each family on each current class and normal gear, enchanting 0/3/5, multiple INT/AGI points, mastery count, pets, town perks, food, low and high Fate Shards, ordinary monsters plus hard bosses. Test mixed sets and optimal builds, not just full sets. Any change to existing stat functions, recipes, timers, Fate Shards or Ascension is separately approved.

Use consistent measured comparisons: kills/hour, expected and actual DPS, incoming damage/time, food/hour, death rate/AFK survival, XP/hour, gold/hour, total resource time/set, cost/recovery by salvage, time to reach next band. Verify one-time payouts, burn/pet/thorns kills, accuracy/DR caps and attack interval lower bound. Legacy loadout must be mechanically identical on fixed RNG and fixed timeline before new gear is equipped. Provisional goal for ordinary fights: stay within ±10–15% of equal-cost legacy net kill rate on matched level, with specializations allowed stronger niche performance if meaningful opportunity cost; no class must require the new pack to remain viable. Ratios are review thresholds, not promised formulas.

## 2. Crafting and material loops

- Hearthwick: smithing continues existing ingots and Plate recipes. Starting Mail pilot can use existing matching bars, textile backing and rings via Smithing; require only existing recipe/material IDs in pilot or add safe validated resource IDs before enabling. Price/time should match comparable slot complexity, with fewer ingots but separate material input. Provide predictable craft path, early vendor fallback and recipe discovery. Never make starting class gear rely on inaccessible Portal Realms.
- Emberforge: Cinder Iron → Ember Steel → approved regional components (actual Milestone 1/3 registry first). Heat-resistant plate/mail, tempered fasteners. Existing Crucible Helm, Smelter Coat, Basalt Legguards, Ashstep Boots, Riveted Gloves (ring slot), five weapon variants and regional jewelry already exist; map existing items first, do not invent duplicates. Preserve existing ward and heat mechanics. Repeatable materials through regional combat, gathering, outpost and shipments; complete recipes use the material rather than require unrelated dozens of items.
- Verdantia: use existing approved Hunting/Leatherworking materials, hide grades, lining, tanned components. Natural armor and bows; don't invent a second parallel hide catalog. Reconcile Trail and Dusk sets in old RB-EXP catalog before creating duplicates.
- Future realm (not named until Portal runbook): Cloth via fibers, yarn, rune thread, silk; staff/focus through artisan enchanting, woodcutting, runecrafting. Artificer components via its skill when implemented. Cloth should get introductory existing-resource recipes before the late-realm specialties.
- Potential Hearthwick facilities: use existing approved plots and chains (Blacksmith, Tannery, Tailor/Fletching Workshop, Enchanter, Jeweler) rather than force every support business into new slots. Manual training option remains; plot choices are alternatives, civic reservations stay in force. Workers use real warehouse stock, costs, shipments and offline rules, no negative payroll or raided offline output.
- Every new output has at least one sink. Salving/salvaging is optional later: return a bounded portion of base input, never generate extra bars via buy/sell/craft/salvage loops. Do not reimburse consumed enchant costs or fully restore special boss drops. Explicit preview/confirmation for rare/locked/equipped items. Compare merchant price to production cost and no infinite gold loop. Trade economy (if added) follows existing game rules and save authority.

### Equipment acquisition

Crafting is a deterministic path, bosses a distinct sidegrade path, regional gathering an alternative. Don't make viable progression depend solely on ultra-rare RNG. Repeated boss drops can use capped repeat tokens/materials converted to a selected missing piece after approved thresholds. Quest first-clear rewards one-time and stable IDs; avoid repeated Ascension farming. Prohibit duplicate paid reward from pet/burn/hurt sequence. Craft time and unlock gates must respond to permanent Era II town, Fate Shards and existing offline activity, not multiply the same benefit twice.

## 3. Unique sets (proposal; not a mechanical contract)

| Set | Source | Role | 2 / 3 / 4 piece concept |
|---|---|---|---|
| Crucible Guardian | Existing Emberforge armor quartet; proposed set tag | Warden/Paladin Plate | defense / regional resilience / real guarded-event barrier |
| Ironroad Wayfarer | Hearthwick and Road | Wanderer/Artisan Mail | durable HP / expedition supply reduction / limited utility |
| Nightstalker's Regalia | existing approved stealth/dungeon loot | Rogue Leather | precision / speed / existing Backstab synergy |
| Verdant Sovereign | Verdantia boss/hunting | Druid/Beastmaster Leather | recovery / pet support / real restorative event |
| Gravebinding Vestments | future necromancer content | Necromancer Cloth | spectral / summon duration / actual signature trigger |
| Runic Scriptor | future spell/rune content | Mage/Priest Cloth | skill-oriented offense / magic focus / bounded existing cast event |

The Crucible Guardian proposed 4-piece set reuses the four actual existing Emberforge armor IDs listed in SPECIAL-EQUIPMENT.csv; this is a set-tag concept, not a request to rename or duplicate these registered pieces. No all-or-nothing perfect set. Count equipped slots only, not inventory or duplicate copies; distinct set tags only; show 2/3/4 tally; mixed equipment may beat set for particular activities. Effects that don't exist in the engine remain conceptual, not item specs. Initially implement 2 sets only after base-family telemetry and validate exact proc timing/caps. One-time buffs and healing must be tied to authoritative state; art mirrors the real outcome.

## 4. Weapons and accessories

Eight tier families: legacy blade, dagger, bow, staff, focus (wand/scepter/tome visual variants, not separate inventory IDs initially), mace, hammer, spear. Different animation clips are not independently timed damage; use authoritative event and actual equipped item. Two-handed/offhand classification only when a schema/migration supports it. Scythe, totem, nature staff, lantern, artificer launcher and named drops are specialist visual sidegrades, not another seven-tier expansion each. They should be assigned to real planned class/content items rather than vended solely for a class. Use class flavor without false incompatible restrictions.

Initially keep seven slots; ring and amulet already supported. Optional second ring/cape/gloves/relic/offhand later individually approved, with explicit policy for 2h items and unique-equip. A bow/staff remains legal in the original weapon slot prior to that migration. Don't attach every slot at once; do not overwrite the existing chest armor with a cape just to meet desired UI. Future shields/off-hand add tradeoffs, not free extra stats. Existing enchant levels are per ID; leave them exactly as-is. Any new affix/upgrade system must clarify item ownership, variant storage and enchants, avoid per-instance duplication and random-stat save corruption.

## 5. Equipment UX

- Show equipped slots, actual visible hero, set name and family, current stat deltas vs equipped, rarity, source, crafting requirements. Icons remain understandable without color: distinct silhouette plus label. Show raw atk/str/def/hp and derived hit chance/expected damage/HP/DR as appropriate. Suggested items never silently unequip or sell.
- Filter by slot, armor family, tier, class preference, owned/equippable, favorites; sorting stable. Inventory/crafting remains navigable on phone; no menu trapping (Esc/back/click-away where appropriate, accessible focus return, explicit close).
- Loadouts initially equip owned item IDs only; combat, gathering, crafting, exploration. Atomic validation of all changes, partial conflict prompt, no conjuring gear, block unsafe swap during active resolved kill if necessary; no equipment swaps drive an extra attack. Never auto-consume or destroy gear. Old saves have no presets, so initialize empty. Keep outfit cosmetic override optional, use actual gear by default and clearly show when visual-only.
- Codex collections track actual discovery, not item art; no retroactive achievement for proposal. Optional earned named-set trophies can connect to Idle Hub later; no economy/leaderboard/NFT changes here.
- Accessibility: preserve hero's chosen skin/face/build, helmets have hide toggle (presentation only); reduced motion shows same equipped appearance without motion. Do not use class art as substitute for saved appearance. No unrequested head or body replacement.

## 6. Approval before mechanical implementation

Review stat envelope and item IDs, number of skills and workshops, costs/time, off-hand and set bonuses. Aurelion art, Portal travel, reset/Ascension, legacy Expeditions, Fate Shards and town demand remain separate decisions. Update balance report from actual integration branch; compare before/after in a throwaway save and never touch production or real player saves.
