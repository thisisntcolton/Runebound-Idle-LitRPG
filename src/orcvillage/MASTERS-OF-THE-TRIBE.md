# Blackroot v0.14 — Masters of the Tribe: content authoring handoff

Target: Blackroot v0.14 on production baseline `9fc0d65`. The [typed catalogue](./systems/SkillCatalog.ts) and [resolver](./systems/TribeMastery.ts) are authoritative. Submit JSON using these exact field names so the game integration can review and add it to the typed lists. No automatic pack or artwork loader exists.

## In-game coverage

- Twelve skills, existing level 1–99 curve, 120 implemented milestones (106 conventional entries and 14 field techniques), 60 one-time discoveries, 36 challenges, 48 specialized items, 120 derived achievements, 12 Grandmaster titles, and 12 work-order definitions.
- Milestone slots: 5, 10, 20, 30, 40, 50, 60, 75, 90, 99 per skill. An unfilled slot can earn a level achievement but does not advertise a reward or access unlock.
- XP routes: timber, stone/iron, landed fish/net harvests, crops, creature defeats, leather processing and equipment, smithing equipment, construction, successful cooking, wild food/plant harvest, and funded village staffing/provisioning. Equipment professions and village professions also offer work orders: their costs are consumed from village storage, with no refund, inventory output, or time gate. The chest is required, and Smithing orders also require the smithy. Work-order options come in affordable quantities 1, 10, or 100. Each successful order counts once; batch size does not change its per-order cost. Stages unlock at 1/30/75; the board shows the best tier available for each skill.
- Chronicle lists aggregate achievements by skill, claimed challenges, acquired specialized gear, recorded titles and confirmed/undiscovered entries; it does not reveal the name or reward of an undiscovered rare find. Titles are persistent Chronicle recognition, not stat buffs, buffs on equip, or cosmetic overlays.
- Level and XP use the existing progression fields; no migration rewrites valid XP. New counts begin at zero; old saves do not fabricate action history. Already-earned level achievements derive from current levels. All additions live in the Blackroot save (the optional `wild.progression.tribe` field). Work-order debits/XP and mastery claims/rewards are written as one save snapshot before publication. Rare rewards and their found ID are written alongside the successful ordinary action; a failed write is not a durable result. No ordinary reward is replaced by a rare result.
- Current events use existing Blackroot narrative boundaries: `skill-level`, `milestone.<lowercase-skill>-<level>`, `milestone.<discovery-id>`, `milestone.<challenge-or-grandmaster-id>`, `milestone.skill-crafted`, `milestone.skill-cooked`. These are reaction identifiers, not schema v2 IRNE rows. The separate IRNE 1.2 branch can adapt these boundaries without changing this save or becoming a runtime dependency. Existing gathering, skill-level, fighting, and recruitment boundaries are not replaced.

## Content expansion 001

- Accepted 72 vacant milestones. The other 48 candidates were either already occupied (37) or granted XP at level 99, where it cannot help (11). Some early amounts were raised just enough to exceed rounding on an eligible action. All existing entries and the XP curve remain in place.
- Accepted 49 discoveries. Deferred Resin Pocket, Ironwood Memory, and Creekbank Reed because they would duplicate or weaken the existing Heartwood Cache, Living Heartwood, and River Weave finds. Ancient Resin Bead targets a wood node through Foraging and cannot fire; it was not retargeted or added under another skill.
- New finds grant one existing material. Tool and region restrictions keep eligible sources authentic and partition broad wood/stone pools. Bristleback and Broodmother finds use a 10% chance per qualifying repeatable boss defeat instead of 0.4%; the Old Man of the River's find is guaranteed on that already exceptionally rare catch, and the Golden Trout find is 15% per such catch. These changes do not alter normal drops or catch rates.
- This initial expansion deferred 46 specialist candidates. The subsequent specialist completion integrated all of them without changing existing rewards or receipts.

## Specialist and Grandmaster completion

- Added 18 smithy recipes, 24 independent accomplishments, and four discovery gear rewards. Each equipment ID has one acquisition route. Recipes consume village stock and an existing frontier material in the same save as ownership. Accomplishments consult saved skill levels and region exploration; they require no challenge replay or new counters. They use the item ID as their independent claim receipt. Discovery-linked gear goes to existing ownership on the same successful action as its one-time material and discovery receipt; it is not automatically equipped.
- The eleven previously empty level-99 slots now grant non-XP effects on reaching level 99. The existing Cooking level-99 recipe milestone and all Grandmaster title conditions are unchanged. Woodcutting and Mining improve ordinary yield; Hunting improves food yield on qualifying frontier prey; Combat lowers only basic Combat attack stamina; Leatherworking and Smithing improve existing material efficiency; Construction improves its wood refund; Fishing can keep a second copy of a rod catch; Farming improves planted crop harvest; Foraging improves wild food harvest; and Stewardship reduces the food cost of regular hires. Master Construction and Smithing orders also conserve wood and iron respectively. Nets, special abilities, assigned-worker output and ordinary loot odds are unchanged.
- Four distinct additional finds award specialist equipment; they use confirmed wood, stone, rod-catch, and planted crop sources and still award one canonical stackable material each.

## Exact fields and examples

Each example below is valid content or a projection of actual configured content. Skill IDs on definitions are case-sensitive display keys, e.g. `"Woodcutting"`, not slugs. Stable content IDs use lowercase letters, decimals, dots or hyphens and must be unique across the definition lists. Do not rename a published ID: discovery and reward receipts key off it.

### Milestone and field technique

Milestone: required `skill`, `level` (one of the slots), `label` (live description); optional paired `effect` and `amount` (positive fractional number). No two milestones may use the same skill and level. A label without a supported effect must describe an already-functional unlock; labels alone never unlock recipes or resources.

```json
{"skill":"Mining","level":20,"label":"Efficient extraction: 3 percentage points of additional resource chance.","effect":"yield","amount":0.03}
```

Field technique: required `skill`, `level`, `source`, `minimum`, `bonusXP`, `label`. Adds only the highest eligible technique's flat XP bonus to a confirmed action. Exact connected combinations: Woodcutting `timber` (axe level), Mining `iron` (pickaxe level), Hunting/Combat `wilderness` (creature tier), Farming `plot` (crop level), Foraging `frontier` (node level). Same milestone slot uniqueness rule applies.

```json
{"skill":"Woodcutting","level":60,"source":"timber","minimum":31,"bonusXP":130,"label":"Expert timber: gain 130 extra XP with an axe level 31 or higher."}
```

### Rare discovery

Required `id`, `name`, `skill`, `level` (1–99), `activity`, `rarity` (`Rare` or `Legendary`), `chance` (number >0 and ≤1), `itemId` (existing material ID), `quantity` (positive integer). Optional `source` (exact string), `regions` (array of canonical numeric IDs), `toolLevel` (1–70; only Woodcutting/Mining supply it), `chronicle` (false hides the listing only), `feedback` (post-save discovery detail). One selected discovery at most per action; matching undiscovered entries are rolled in catalogue order. Base probability is multiplied by 1 plus the applicable discovery bonus and capped at 1. No reroll after a saved discovery.

```json
{"id":"flint-find","name":"Flint Seam","skill":"Mining","level":5,"activity":"harvest","source":"stone","toolLevel":1,"rarity":"Rare","chance":0.02,"itemId":"wilds.item.flint","quantity":2}
```

Live sources: Woodcutting `harvest/wood`; Mining `harvest/stone` or `harvest/iron`; Fishing `catch/<fish-id>` (rod only for discovery); Farming `harvest/<crop-id>` (including existing field potatoes); Hunting `hunt/<creature-id>` (resolved wilderness defeat); Foraging `forage/<frontier-node-id>` or `forage/food` for ordinary wild food. Other skills are valid for achievement and challenge definitions but do not emit a rare-discovery attempt. Tool level does not bypass existing tool, region, or action prerequisites.

### Challenge and skill achievement

Challenge required `id`, `skill`, `tier` (`Apprentice`, `Expert`, `Master`), `objectives` (nonempty array, all required), and `reward`. Rewards: `{"kind":"title","title":"..." }`, `{"kind":"gear","itemId":"..." }`, or `{"kind":"material","itemId":"wilds.item.<id>","quantity":1}`. A material reward must use an existing stackable material, not equipable loot. Achievement required `id`, `skill`, `label`, `objectives`; evaluated from confirmed state, no repeatable claim or item grant.

Criterion forms:
- `{kind:"level",value:<1–99>,skill?:Skill}` and `{kind:"actions",value:<positive integer>,skill?:Skill}`; missing skill means the owning definition's skill.
- `{kind:"activity",id:"<lowercase skill>.<activity>",value:<positive integer>}`.
- `{kind:"resource",resource:"wood"|"stone"|"iron"|"food",value:<positive integer>}` records ordinary world node yield; not trading, withdrawals, or paid work orders.
- `{kind:"regions",value:<1–11>}`, including the starting village.
- `{kind:"discovery",id:"<rare discovery id>"}` checks a confirmed receipt.

```json
{"id":"woodcutting-expert","skill":"Woodcutting","tier":"Expert","objectives":[{"kind":"level","value":30},{"kind":"actions","value":90},{"kind":"resource","resource":"wood","value":200}],"reward":{"kind":"title","title":"Expert Woodcutting"}}
```

```json
{"id":"foraging-level-20","skill":"Foraging","label":"Foraging level 20","objectives":[{"kind":"level","value":20}]}
```

The shipped achievement catalogue uses the ten configured milestone levels. The present challenge list uses one definition per tier per skill; the Skills panel shows the earliest unclaimed tier. Confirmed actions are also counted above the XP cap. Counts accumulate independently of claim time. No deadline, daily reset or timer.

### Specialized equipment

Required `id`, `name`, `slot` (`hands` or `waist`), `skill`, `level` (minimum to equip), `armor` (use 0 for tools/accessories intended to trade off armor), `modifiers` (object). Uses existing owned/equipped gear and replaces other gear in the same slot. Legacy items without an acquisition field still come from their existing challenges. New items use optional `acquisition`: `recipe` with `facility`, `craftSkill`, `craftLevel`, `stock`, `material`, and `quantity`; `accomplishment` with `crossSkill`, `crossLevel`, and `regions`; or `discovery` with `discoveryId`. Current recipes use the village smithy and count the item skill and equip level as an additional prerequisite. No equipment art was supplied; existing inventory treatment applies.

```json
{"id":"mastery.forester-wrap","name":"Forester’s Wrap","slot":"hands","skill":"Woodcutting","level":5,"armor":0,"modifiers":{"speed":0.06}}
```

Mechanical effects connected today:
- `speed`: Woodcutting and Mining node cooldown divisor; not movement, attack speed, or new regeneration.
- `yield`: additive extra-unit chance for Woodcutting/Mining nodes or planted Farming harvests, or one bonus food roll on qualifying frontier prey or wild plants. Never multiplies inventories.
- `discovery`: relative multiplier on new eligible discovery rolls only, not legacy loot tables.
- `craft`: Leatherworking processing and applicable legacy equipment, and Smithing legacy gear; at most one saved unit on an eligible cost above one, never free crafting. Not frontier/war/cookbook recipe cost reduction.
- `xp`: percentage bonus applied to existing skill XP paths and village orders; applies to the skill only.
- `build`: Construction wood refund on eligible structures, with a whole-unit discount on Wood at level-99 Construction work orders. The level-99 Smithing `craft` benefit also discounts iron on Smithing orders.
- `catch`: chance of one additional copy of a landed rod fish; no extra XP roll or discovery roll.
- `combat-stamina`: reduction from baseline stamina on standard Combat attacks, not spells, specials, or the Hunting attack path.
- `recruit-cost`: Stewardship regular hire fee only, rounded reduction of the initial 50 food. Not scripted recruits or visitor fees.

Highest applicable equipped bonus per effect/skill, plus earned milestone bonuses. Total added modifier is capped at 0.25, except discovery at 0.75. Bonuses do not alter combat attack/defense statistics. Only use combinations with connected paths.

### Grandmaster

Required `id`, `skill`, `title`. Requires level 99 and all three mastery challenge receipts of that skill. Title is one-time Chronicle recognition. Unique names per skill; no universal modifier or bonus on claim.

```json
{"id":"woodcutting-grandmaster","skill":"Woodcutting","title":"Keeper of the Heartwood"}
```

## Balance evidence

Existing cumulative XP = round(10,000,000 × ((level − 1) / 98)^3.5). Comparison uses the classic cumulative floor(sum(floor(i + 300 × 2^(i/7)))/4) for i from 1 to level − 1. The classic curve would delay the first levels and substantially lower midgame thresholds; replacing it would change existing ranks, access and milestones. No threshold changes were made.

| Level | Blackroot XP | Classic XP |
| --- | ---: | ---: |
| 2 | 1 | 83 |
| 5 | 137 | 388 |
| 10 | 2,347 | 1,154 |
| 20 | 32,088 | 4,470 |
| 30 | 140,962 | 13,363 |
| 50 | 883,883 | 101,333 |
| 75 | 3,741,276 | 1,210,421 |
| 90 | 7,137,954 | 5,346,332 |
| 99 | 10,000,000 | 13,034,431 |

Representative code-derived rates (not whole-route playtest medians):
- Woodcutting 1: 10 XP/tree, five one-second actions with an axe at level 1, ceiling ~120 XP/active minute at the node; 14 such trees suffice for level 5. Respawn, traversal and stamina lower actual rates.
- Woodcutting 60 with a level-31 axe: 140 XP/tree; the tool gives two hits and a nominal one-second cooldown before level mastery, ~5,000 XP/active minute at nodes under ideal chaining. Level 90 with axe 51: 380 XP/tree, ideal ~17,400 XP/active minute with uninterrupted nodes; actual route pace drops with respawn and movement.
- Iron at Mining 60/75 and pickaxe 31: 205 XP per completed node. At level 90 and pickaxe 51: 430. These are per node, not per strike. Pickaxe 11 remains the normal initial iron gate.
- Tier-3 wilderness defeat: base 60 Combat XP/30 Hunting XP. At level 75, 570 Combat/450 Hunting before additive percentage bonuses; at an assumed three defeats per active minute this is ~1,710/~1,350 base XP/min. Actual encounter and respawn time depends on gear/route.
- Pumpkin harvest: 180 base XP at unlocked level 35; 390 at Farming 40 and 1,200 at Farming 75. Water 10, mature time 60 min before the existing cultivation modifier; plots can run together. This is an existing crop clock, not a new mastery wait.
- Stewardship: one low-tier provision order consumes 5 wood + 8 food for 120 base XP; level 30 order consumes 20 wood + 26 food for 2,000 base XP; level 75 order consumes 55 wood + 70 food for 13,200 base XP, before the level-20 bonus. A 10-order batch is one UI interaction but consumes ten times the materials. Measure the supply route rather than extrapolating menu-click XP/min.
- Starter discovery odds were 1.5–2% for regular entries and 0.4% for the original Legendary entry: ~50–67 or 250 eligible actions per first hit in expectation, before modifiers. Only qualifying successful actions count; neither time nor failed attempts accrue rolls.
- Challenges use thresholds 5/30/75 and at least 12/90/300 relevant action credits, with extra region, gathered-resource, or skill-activity checks as defined. Existing completed regions count; elapsed time and storage transfers do not.

Long-route and level-99 pacing still need hands-on playtesting, especially Fishing, Cooking, Farming and combat respawn routes. Material costs and production availability determine true order throughput. No claim is made that the measured ceilings are attainable in normal play.

## Canonical IDs and validation

Activities: `Woodcutting.harvest`, `Mining.harvest`, `Farming.harvest`, `Fishing.catch`, `Hunting.hunt`, `Combat.defeat`, `Leatherworking.craft`, `Smithing.craft`, `Construction.build`, `Cooking.cook`, `Foraging.forage`, `Stewardship.manage`. Use lowercase skill prefixes in an `activity` criterion. Repeatable work-order credits classify by skill and are not evidence of a particular physical crafted item. Regions use number IDs, not display names; 3, 5, 6, and 7 have frontier aliases.

Taxonomy: `wilds.item.*` IDs reference existing item/material data. Specialist IDs start with `mastery.`; do not use them as stackable material drops. Do not invent unsupported equipment slots, recipe/crop/creature/building unlock effects, passive XP tokens, arbitrary quest scripts, new gameplay conditions, new drop categories, or promises to reveal NPC lore. User-provided artwork and broader production data are deferred. Test a new catalogue with `node --test test/orc-tribe-mastery.test.cjs`, `npm run typecheck:orc`, and `npm run build`. Adding new item rewards requires updating the known material list tested by validation, not mass-generating placeholder items.
