# Dungeon Master narration packs (schema version 1)

The foundation pack contains 213 entries and retains this version 1 format. Its files are registered in [index.js](./index.js) and translated by the Guild adapter. For newly authored packs, use the [shared schema 2 and adapter contract](../../../shared/narrative/README.md). Packs do not need changes to combat, dice, or adventure rules.

## Manifest

```json
{
  "schemaVersion": 1,
  "count": 1,
  "files": {"combat/longsword.json": 1}
}
```

The keys in `files` match the registered relative JSON paths exactly. File values count entries, and `count` is their sum. Each file is a JSON array. A pack may add only specific entries; the combined library must retain an unconditional `any` fallback for each supported event/outcome pair.

## Entry

```json
{
  "id": "example.combat.longsword.001",
  "event": "attack",
  "outcome": "hit",
  "tag": "sword",
  "text": "{actor} strikes {target} with {weapon}.",
  "requires": {"weapon": "longsword"}
}
```

Only these fields are accepted: `id`, `event`, `outcome`, `tag`, `text`, and optional `requires`. IDs use at least two dot-separated lowercase letters/digits/underscore segments (for example `example.001`) and must be unique across all packs. Keep IDs stable after shipping. Text is plain text, nonblank, at most 1,000 characters; use only the placeholders below.

| Event | Outcomes | Allowed placeholders |
| --- | --- | --- |
| `attack` | `hit`, `miss`, `critical` | `{actor}`, `{target}`, `{target_possessive}`, `{weapon}` |
| `heal` | `success` (positive HP restored by a spell) | `{actor}`, `{target}`, `{target_possessive}` |
| `defeat` | `unconscious` (first transition from conscious to unconscious, not death) | `{target}`, `{target_possessive}` |
| `check`, `social` | `success`, `failure` (not mixed results) | `{actor}` |
| `rest` | `success` (completed short or guild long rest) | None |

`tag` can be `any` for any event. Attack entries may also use `melee`, `ranged`, `sword`, `bow`, or `wolf_bite`. A weapon placeholder needs a weapon-capable tag (`melee`, `ranged`, `sword`, `bow`) or an explicit weapon requirement; it cannot be rendered without a confirmed complete phrase such as “a longsword.” Never write “a {weapon}.” Actor and target are third-person names, including when referring to the player character. Use third-person verbs. The possessive placeholder supplies punctuation: “Lyra’s,” not “Lyra’s’s.”

## Optional requirements

Each requirement is an exact match against confirmed runtime context. All requirements must match (AND). Missing context never matches. Values are scalars, not arrays.

| Key | Applicable events | Value |
| --- | --- | --- |
| `actorRole` | attack, heal, check, social | `player`, `companion`, `enemy`, or `npc` |
| `targetRole` | attack, heal, defeat | Same role values |
| `weapon`, `creature` | attack | lowercase hyphenated slug, e.g. `longsword`, `shortbow`, `wolf` |
| `skill` | check, social | lowercase hyphenated slug, e.g. `sleight-of-hand` or `persuasion` |
| `spell` | heal | lowercase hyphenated slug, e.g. `cure-wounds` or `healing-word` |
| `rest` | rest | `short` or `long` |
| `continues` | defeat | boolean; true only if the encounter is still active |
| `retry` | check, social | boolean; true after an earlier check of the same choice at the same scene |

## Selection and editorial boundaries

Selection matches the resolved event/outcome, tag, requirements, and available placeholders. Prefer fresh entries outside the last eight IDs, then rank creature tags above weapon tags, attack-type tags, and `any`; within a tag tier, extra matching predicates increase specificity. Ties use narration-only randomness. If all matching IDs are recent, repeat an eligible one. If nothing matches, retain the mechanical message without adding prose.

Keep descriptions compatible with all outcomes they match. Do not invent movement, injuries, conditions, resource changes, surrender, death, discovery, or changes to NPC intent. Do not narrate automatic facts like “the fight continues” without a predicate. Persuasion, Deception and Intimidation are classified as social checks. Undefined or mixed outcomes, and checks overtaken by an authored timeout, retain the game’s existing feedback. Potions, Second Wind, and unsupported spell outcomes do not borrow magical-healing lines.

The selected ID, rendered text, event and outcome are saved when displayed. Combat also records the associated line index so the original mechanical history can be displayed with its prose. No events are re-narrated on reload.
