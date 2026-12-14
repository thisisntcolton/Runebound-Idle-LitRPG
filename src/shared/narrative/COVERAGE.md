# Gameplay coverage: IRNE 1.2

These are the live additions to the schema v2 contract. The engine and template format are unchanged. “Optional” means the field may be missing; use exact requirements or optional template segments as appropriate. Never turn an unknown field into a fact. Tables list explicit tags before Guild entity hydration; a dash means none (entries may use `tag: "any"`). Strings, numbers and booleans below are scalar types, not text formatting instructions. If no eligible content resolves, the existing feedback is unchanged.

### Adventurer's Guild (`adventurers-guild`)

Combat entity slots (where listed): `id` and `name` strings, `role` string (`player`, `companion`, `enemy`), `hp`, `maxHp`, `armorClass` numbers. Optional `armorId` (number), `shieldEquipped` (boolean for heroes), and `kind` (slug string when known). Current HP is post-resolution, not including temporary HP. Known profiles add `profileId`, `family`, and emitted entity/kind/family/capability tags. The confirmed wolf profile is `wolf`, family `canid/wolf`, capability `bite`; do not generalize this to other creatures or assume unlisted anatomy. Known weapon instruments expose `action.instrument.id`, `profileId`, `phrase` and `family` (strings); their legacy tags include `melee`, `melee/sword`, `ranged`, and `ranged/bow` as applicable. Wolf ordinary melee includes `melee/bite/wolf`. Not every attack has an identified instrument.

**Impact** (metadata): `round`, `damage`, `calculatedDamage`, `hpLost`, `tempHpLost`, `hpBefore` are numbers; `critical` is boolean; `severity` is `none`, `light`, `moderate`, or `heavy`. `damage = hpLost + tempHpLost` after capping at what the target lost; `calculatedDamage` is the resolved pre-HP-cap figure. Severity uses regular HP lost relative to **maximum** regular HP: none at zero, light below 25%, moderate from 25%, heavy from 50%. It does not imply injury, penetration or critical status.

| Event | Exact outcomes | Tags | Guaranteed context | Optional context |
| --- | --- | --- | --- | --- |
| `attack` | `hit`, `miss`, `critical` | As above; spell attacks may have no weapon tags | Combat actor and target; Impact; `metadata.attackTotal` number; `action.method` string (`melee`, `ranged`, `spell`) | `action.damageType` string when known; `action.spell` slug for selected spells; instrument as above; `metadata.missReason` is `natural-one` or `armor-class` on misses only |
| `spell` | `automatic-hit`, `save-succeeded`, `save-failed` | — | Combat actor and target; Impact; `action.method: "spell"`, `action.spell` slug, `action.damageType` string; save outcomes also carry numeric `metadata.dc`, `metadata.saveTotal` | Gear/profile fields as above. A save success may still deal damage. |
| `spell` | `effect-applied` | — | Combat actor/target; `action.method: "spell"`; `action.spell` slug; numeric `metadata.round`; `metadata.effect` is `temporary-hp` or `shield-of-faith` | Number `metadata.temporaryHp` for False Life actually applied/refreshed; number `metadata.armorClassBonus` for Shield of Faith |
| `condition` | `applied`, `removed` | — | Combat target only; numeric `metadata.round`; `action.condition` is `reaction-blocked`, `slowed`, or `guided` on application and `concentration` on removal from damage/unconsciousness | Gear/profile fields as above |
| `defeat` | `enemy-defeated` | — | Combat target only, `target.hp: 0`, numeric `metadata.round` | Gear/profile fields as above. Do not equate with narrative death. |
| `exploration` | `discovered` | `interaction` | String `environment.scene`, `metadata.interactionId`; currently `mm_013` / `inspect-box` | String `metadata.grantedFlag` only if a supported nonspell affordance defines one; none on `inspect-box` |
| `social`, `check` | `success`, `failure` | — | Existing named hero and scene; `metadata.destination` (authored scene ID); `metadata.contract` string and `metadata.total` number; `history.retry` boolean; `action.skill` is guaranteed for social only | `metadata.grantedFlag` string when the choice actually establishes a new flag, independent of the check tier; do not infer an NPC reaction from the flag name |

**Presentation, persistence, frequency:** Per confirmed action, no clock cooldown; Guild's existing eight-entry recent memory applies. Combat receipts are linked to mechanical combat log rows, use the existing dice presentation when a roll is present, and persist on the battle/save and completed encounter history. Adventure discoveries use existing outcome text/receipt and journal history; checks retain the existing committed check and receipt. Legacy heal, rest and unconsciousness hooks are unchanged. Deferred: blanket NPC dialogue effects, all-condition expiry/consumption, autonomous or unsupported spell effects, specific armor or shield attribution, anatomical details beyond registered profiles, armor penetration, motion, lasting wounds, and death prose. Do not infer any of these from an attack or save.

### Blackroot (`blackroot`)

All new rows guarantee numeric `environment.region`. No actor or target profile is supplied; do not use actor/target names, anatomy, or relationship tokens. Tags identify the hook; all fields below are under `metadata`.

| Event | Outcome | Tag | Guaranteed fields | Optional fields |
| --- | --- | --- | --- | --- |
| `gather` | `collected` | `woodcutting`, `mining`, `foraging` | `resource` string (`wood`; `stone` or `iron`; `food` respectively), `amount` number | — |
| `gather` | `collected` | `farming` | `resource: "food"`, `amount` number | `cropId` string for planted plot harvest (not wild crop gather) |
| `gather` | `collected` | `fishing` | `fishId`, `rarity` strings; `amount: 1` | — |
| `combat` | `victory` | `combat`, `hunting` | `creatureId` string, `tier` number; both tags are separate contexts for the same resolved wilderness defeat that awards Combat and Hunting XP | — |
| `cooking` | `prepared` | `cooking` | `recipeId` string, `amount` number | — |
| `crafting` | `crafted` | `crafting` | `itemId` string (frontier or Art of War catalog ID) | — |
| `construction` | `built` | `construction` | No metadata fields on existing `building-built` reaction | — |
| `progression` | `advanced` | `skill` | `skill` string, `level`, `previousLevel` numbers | — |
| `milestone` | `reached` | `village` | `milestoneId` string (rising population/hall threshold, `fire`, `fortress`, `campaign-complete`) | — |
| `discovery` | `discovered` | `discovery` | `discoveryId` string (the existing progression discovery label) | — |
| `recruitment` | `recruited` | `recruitment` | `reaction` string (`recruit` or `urga-recruited`) | — |

**Presentation, persistence, frequency:** New prose uses the existing notification surface and is not written to the Chronicle or save. Woodcutting through crafting (including hunting/combat) each sample on their own tag; always-present numeric `batchCount` and `batchTotal` follow the shared sampling rules below, and the total is units when `amount` exists, otherwise event count. All other new hooks are per existing confirmed occurrence, with no extra timer. Existing authored reactions, cooldowns, transactions and first-tree ambient prose remain independent and unchanged. Deferred: explicit building/recruit profiles, passive production summaries, legacy scripted combat narration, most side-quest interactions, historical Chronicle retrieval.

### Lineage (`lineage`)

Every new event includes `actor.name` (first and last, string), `actor.role: "player"`, `history.age`, `history.year` (numbers), `history.stage` (string). `metadata.occupation` is an optional current occupation string, not a former or promised job. Source tags are `season`, `option`, `event` for seasonal resolution, a completed life option, or an applied story choice. Rows without a narrower source restriction are emitted when their test is satisfied within one of those transactions. All field names in the field columns refer to `metadata` unless qualified.

| Event | Exact outcomes | Tag | Guaranteed fields | Optional fields |
| --- | --- | --- | --- | --- |
| `education` | `completed` | Source | `credential` string added to the character's credentials | — |
| `employment` | `started`, `ended`, `promoted` | Source; promotion only `season` | `jobId` string; former occupation string `previousOccupation` on end/promotion when the existing job has a title | Current `occupation` on start/promotion |
| `retirement` | `retired` | Source | No extra fields; actual transition into retirement | `previousOccupation` string |
| `finance` | `gain`, `loss` | Source | `cashDelta`, `balance` numbers; net signed cash delta for the whole transaction | — |
| `health` | `improved`, `declined` | Source | `healthDelta`, `health` numbers; actual stat change only | — |
| `parenthood` | `birth` | Source | `children`, `births` numbers (current child count and increase) | — |
| `relationship` | `married`, `divorced`, `changed`, `strengthened`, `weakened` | `option` | `relationshipScore` number, `previousRole` string; `target.id`, `target.name`, `target.role` strings (current related person) | — |
| `achievement` | `unlocked` | Source | `achievementId` number, `achievementName` string; newly discovered paths classified as earned only | — |
| `generation` | `inherited` | `heir` | `inheritedWorth` number; actor is the new playable heir | — |

**Presentation, persistence, frequency:** At most one added life-log row per resolved transaction (selected lines combined); life-log text persists through existing saves. No new cooldown or archived receipt store; session recency follows the shared wrapper. Authored events and existing life-log messages remain intact, including the prior `life-choice` risk narration. Deferred: relationship changes outside matched life options, causes and diagnoses of generic health deltas, birthdays and stage transitions as separate events, education enrollment/dropout, historical queries, and changes outside the three sampled transaction boundaries.

### God's Pit (`gods-pit`)

Actor/target fighter profile fields: `name`, `role` (`player` or `enemy`), `classId`, `stance` strings; `level`, `weaponRank`, `armorRank` numbers. `history.wins`, `losses`, `draws` are numbers, and `history.lastDuelOutcome` is optional; it comes from the previous recorded duel receipt, not an invented full history. Exchanges use already-stepped state. Defender is the actor of defense events.

| Event | Exact outcomes | Tags | Guaranteed context | Optional context |
| --- | --- | --- | --- | --- |
| `attack` | `hit`, `critical`, `miss` | `attack`, `critical`, `skill`, or `miss` according to the simulator event; v2 critical skills keep `skill` | Actor and target fighter profiles; `metadata.tick`, `duelVersion` numbers; `action.label` string. Hits/criticals have `metadata.damage`, `hp`, `hpBefore`, `maxHp` numbers and `critical` boolean | `action.kind` string when supplied by v2; `action.weaponFamily` (`sword` or `axe`) for ordinary hits/criticals, not skills; no damage fields on a miss |
| `defense` | `block`, `parry`, `dodge` | Same as outcome | Actor and target fighter profiles; numeric `metadata.tick`, `duelVersion`; string `action.label` | `metadata.prevented` number supplied by v2; unknown on v1 block |
| `progression` | `advanced` | `level` | Player actor, numeric `metadata.rank`, `previousRank`; `metadata.slot: "level"` | No target |
| `equipment` | `upgraded` | `weapon` or `armor` | Player actor; `metadata.slot` matches tag; numeric `metadata.rank`, `previousRank` | No target |
| `duel` | `victory`, `defeat`, `draw` | — | Existing ending hook, now with both full fighter profiles and prior career history | Previous outcome when known |

**Presentation, persistence, frequency:** Per resolved combat exchange, matching prose is appended to the existing bounded arena log row. Level and upgrade prose displays after successful persistence in that same existing log. Exchange/progression/upgrade prose is session-only; the existing `lastDuelNarration` saves the selected ending receipt. No extra timers or RNG calls to the combat simulator. v1 has no miss, parry, or dodge events. Deferred: full match history retrieval, skill-specific weapon assumptions, movement, individual death narration, and persistent exchange-by-exchange history.

### Runebound (`runebound`)

All fields below are `metadata`. No actor/target profiles are supplied by these hooks. Source is the already-resolved gameplay notification, never a forecast.

| Event | Exact outcomes | Tag | Guaranteed fields | Optional fields |
| --- | --- | --- | --- | --- |
| `combat` | `enemy-defeated` | `combat` | `monsterId` string (dungeon producer supplies a display name instead of catalog ID), `boss` boolean, numeric `batchCount` and `batchTotal` | `zoneId` string in a zone, null in a dungeon; `dungeonId` string in a dungeon |
| `combat` | `player-defeated` | `combat` | `goldLost`, `xpLost`, `foodLost` numbers; `inRift` boolean | `styleId`, `foodName`, `where` strings when available |
| `loot` | `acquired` | `loot` | `itemId`, `source` strings, `qty`, `batchCount`, `batchTotal` numbers | `rarity`, `tier` strings when supplied |
| `progression` | `advanced` | `skill` | `skillId` string, `level` number | — |
| `equipment` | `equipped` | `equipment` | `itemId`, `slot` strings | `previousItemId` string when replacing an item |
| `achievement` | `unlocked` | `achievement` | `id` string | — |
| `adventure` | `completed` | `dungeon` | `dungeonId` string | — |
| `encounter` | `resolved` | `encounter` | `id`, `option` strings, `timedOut` boolean | — |
| `adventure` | `resolved`, `completed` | `road` | `chainId`, `optionId` strings; `chosen` boolean (direct choice vs. idle default); completed is the final beat | — |

**Presentation, persistence, frequency:** Existing saved 60-row System Log, with escaped plain narration. Character progression remains its existing separate `progression/advanced` hook tagged `character`. Kill/loot narration is sampled independently; the payload identifies the current sample, not all prior coalesced items. Other hooks are per confirmed occurrence without added timers. Deferred: per-swing combat, direct text about unreported rewards, unequip and enhancement hooks, retrospective adventure history beyond existing saved mechanics/logs.

### Shared sampling, pack loading, and preview

- Blackroot and Runebound: first event for a sampled key is eligible immediately. Later matching events before 15 seconds are accumulated but do not select prose. On the next event after that interval, count and total include suppressed events plus the new event; they exclude the previously presented sample. There is no delayed flush. Up to 32 keys; aggregation is session-only. Individual fields describe the current sample, so never attach a batch total to a named item, creature, crop or region. Blackroot's batches are by activity, Runebound's by source.
- Register parsed `{manifest, files}` once before gameplay (manual static JSON import at the corresponding game's entry point; no registry-wide autoload): `registerGuildNarration`, `registerBlackrootNarration`, `registerLineageNarration`, `registerPitNarration`, or `registerRuneboundNarration` from that game's existing narration module. Register only the game scope or `universal` in each; multiple independently versioned packs may coexist with unique pack and row IDs. Universal content is neutral; it is not automatically consulted for a different event/outcome. Current style IDs/tones (all third person): Guild `living-gamebook/fantasy`, Blackroot `gruk/plainspoken`, Lineage `life-journal/reflective`, God's Pit `arena-report/ceremonial`, Runebound `system-log/system`. The new non-Guild hooks remember up to eight recently selected IDs in the current session. Only selected text/receipts are persisted where stated, not shared memory.
- [Preview fixtures](../../../scripts/narrative-coverage-fixtures.json) contain illustrative **input facts, not content entries**. Use one array member for `npm run narrative:preview -- --config <request.json>`; add `packs` and handle paths as normal. No matching prose is expected for new pairs without registered content. Add the live style profile explicitly to test style-specific rows. Schema-native pack validation: `npm run narrative:preview -- --validate <manifest.json> [...]`. Focused contract tests: `node --test test/irne-coverage.test.mjs`.
