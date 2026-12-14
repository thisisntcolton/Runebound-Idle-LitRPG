# Idle Realms Narrative Engine (IRNE)

The [private package](./package.json) versions the engine independently of the Idle Realms site. Engine version: **1.2.0**. Shared content schema: **2**. See the [current gameplay coverage and adapter contracts](./COVERAGE.md); the original integrations below remain compatible.

The resolver turns a **resolved event** into optional plain text. It does not resolve choices, roll gameplay dice, change stats, schedule events, manage dialogue, grant rewards, or open a save. Each game owns its existing systems, interface, settings, and persistence.

## Register content (schema 2)

A library is `{manifest, files}`. The manifest has `schemaVersion: 2`, a unique `id`, a `scope`, integer `count`, and `files` mapping relative JSON file paths to counts. In the library's `files` object, use those same paths as keys and the imported JSON arrays as values. Optional `version` independently versions the pack (`MAJOR.MINOR.PATCH`, digits only; specify it on new packs). Registration validates the entire library before adding any entry, and rejects duplicate library or entry IDs across the registry.

Use `universal` only for setting-neutral content. The established game scopes are `adventurers-guild`, `blackroot`, `lineage`, `gods-pit`, and `runebound`. New scopes, event types, outcomes, and tags do not require core edits. Each game's entry point imports only its own packs. A missing optional pack can be omitted from registration; a supplied invalid pack fails validation, not eligibility.

Example manifest:

```json
{"schemaVersion":2,"id":"blackroot-ambient","scope":"blackroot","version":"1.0.0","count":1,"files":{"arrival.json":1}}
```

Example entry in `arrival.json`:

```json
{
  "id": "blackroot.arrival.river.001",
  "event": "arrival",
  "outcome": "reached",
  "tag": "region/river",
  "requires": {"history.firstVisit": true},
  "styles": ["chronicle"],
  "tones": ["reflective"],
  "weight": 2,
  "text": "{actor.name} reaches {environment.location}."
}
```

Required entry fields: `id`, `event`, `outcome`, `text`. Optional: `tag` (defaults to `any`), `requires`, `styles`, `tones`, `weight` (finite number greater than zero and at most 1e9; default 1). Entry IDs have at least two dot-separated lowercase ASCII letter/digit/underscore segments; keep IDs stable when revising prose. Library IDs, scopes, event names, outcomes, style IDs, tones, and slash-separated tag segments start with a lowercase ASCII letter and may include lowercase letters, digits, underscores, and hyphens. Text is nonblank plain text, maximum 1,000 characters. Styles and tones, when provided, are nonempty arrays of identifiers. Requirements are an AND of exact, type-sensitive scalar matches: string, finite number, or boolean. A missing value never matches.

## Normalized events and templates

Supply `{type, outcome, id?, viewerId?, actor?, target?, action?, environment?, history?, metadata?, tags?}` to your game adapter. The adapter binds `game`; the input cannot change it. `id` is an optional stable resolved-event identifier, not a template ID. Entity values can contain `id`, `name`, `role`, `kind`, `characteristics`, and `pronouns`; the other groups are game-owned plain data records. Register profiles with `entities.register(scope, profiles)` and pass `entities` to the adapter. Each profile requires a unique scoped `id` and an extensible `kind`; optional fields include `name`, `label`, `title`, `proper`, `article`, `pronouns`, hierarchical `family`, `capabilities`, `tags`, `characteristics`, `personality`, `disposition`, and `relationship`. Put profile references in `actor`, `target`, `action.instrument`, `action.ability`, `environment.locationEntity`, or `environment.conditions[]` using `{profileId, ...runtimeValues}`. Game-scoped definitions take precedence over universal profiles. Runtime facts take precedence over defaults; the main trait/relationship maps merge by property, and explicit runtime arrays replace profile arrays. Profiles contribute hierarchical tags such as `actor/entity/wolf`, `actor/family/canid/wolf`, or `instrument/capability/melee`. Put anatomy, familiarity, trust, or hostility in confirmed metadata and require it when a line depends on it. Do not use a static profile to override runtime equipment, wounds, or outcomes. Adapt only **confirmed** facts. For example, `metadata.hpRestored` should be the delta after clamping, not a die roll or the intended amount.

Use braces around exact paths: `{game}`, `{type}`, `{outcome}`, or a scalar own-property path beneath `actor`, `target`, `action`, `environment`, `history`, or `metadata`. Paths use dot-separated identifiers; there is no expression syntax, array indexing, HTML evaluation, or lookup through prototypes. Missing or blank required values make a template ineligible. An optional `{?environment.note}` becomes empty when unavailable; supply any necessary leading space or punctuation in the optional phrase itself. An entirely empty result is never selected. Safe scalar examples: `{target.name}`, `{action.instrument.phrase}`, and `{environment.location}`. Universal templates cannot interpolate game-private `metadata`, `environment`, or `history` fields; universal prose itself must also be setting-neutral.

Grammar derives `subject`, `object`, `possessive`, `be`, `verbSuffix`, `bePast`, `have`, `do`, `displayName`, `article`, and `indefinite` for each entity. Third person defaults to its literal name; supply `pronouns: {subject, object, possessive, plural}` when needed. First/second person applies only to the entity whose ID matches `viewerId`. Example: `{actor.subject} greet{actor.verbSuffix} {target.object}.` produces “Avery greets James,” “I greet James,” or “You greet James.” Literal `{actor.name}` always stays a name. `verbSuffix` is an empty string when not needed; use explicit templates for unsupported verb forms. `bePast` supports was/were, and `have`/`do` support present agreement. `displayName` prepends an optional title. `indefinite` uses a supplied article, or a simple a/an/some heuristic; set an explicit article for phonetic exceptions such as “an honest merchant.” Use `proper:true` for article-free names. The renderer capitalizes only the first character. Adapters must escape plain text for their UI.

## Selection and fallback

1. Exact event/outcome; only the current game and universal libraries are eligible. The resolver does not fall back across mechanical outcomes.
2. Filter by confirmed tag, predicates, style/tone, and renderable variables. A context tag such as `region/river/landing` also matches `region/river` and `region`.
3. Prefer entries outside the recent window, if any. Within that pool, prefer the game scope, then deeper tags, then more predicates, then style/tone restrictions. Break remaining ties by relative weight using the adapter’s separate PRNG. A large weight never outranks scope, specificity, or recent avoidance.
4. Use a matching `any` entry when specificity is unavailable. If nothing fits, return `null` and retain the game's original message. A game can explicitly use the registered universal `action/resolved` line for an otherwise undescribed completed action. Do not use that line to reinterpret a failure.

`styleProfile({id, tone, perspective, recentLimit})` sets editorial filters, grammar, and repetition window (default 8; 0 disables avoidance). It has no effect on rules or odds.

## Adapter and save contract

```js
const registry = createNarrativeRegistry([universalNarration, localPack]);
const adapter = createNarrativeAdapter({
  game: 'blackroot', registry, adapt: toResolvedNarrativeEvent,
  style: styleProfile({id:'chronicle', tone:'reflective', perspective:'third'}),
});
const receipt = adapter.describe(resolvedGameEvent, memory);
```

The adapter defaults to an independent, seedable narrative PRNG; never pass the gameplay RNG. No fetch, external API, or AI service is involved once local assets load. `select(event, recent)` is read-only. `describe(event, memory)` can record a selection through the supplied memory port. `createNarrativeMemory({readRecent, writeRecent, readReceipt?, writeReceipt?, history?})` binds that port to the current game's save. Use both optional receipt hooks and a stable event ID when the host needs replay idempotence; a saved receipt is returned before selection. Otherwise store `{id,event,outcome,text,eventId?}` with the already-resolved game event. Keep recent IDs and receipts in the same host save transaction as the resolved event and do not ask the resolver to re-render saved text. Each game/save supplies its own memory provider. `createNarrativeHistory(records, limit = 128)` indexes a bounded snapshot of confirmed chronological records (`{id,type,subjects?,...}`). Query newest-first by `{type?,subject?,limit?}`; never seed it with unconfirmed events. Pass it as the memory port’s `history`, then have `adapt(event,memory)` expose only facts relevant to the current event. Store replay receipts in bounded game-local history. A one-shot ambient toast does not need a new persistent entry.

## Developer tools

The preview runs in Node only; it is not included in any production page. Use `npm run narrative:preview -- --config request.json`, or pass `-` to read JSON from stdin. The request is `{game,event,profiles?,style?,packs?,recent?,runs?}`; `packs` lists schema-2 manifest paths relative to the request file. Guild automatically includes its shipped DM pack. Preview shows scoped candidates, renderable text, rejection reasons (including absent placeholders), finalists, fallback class, and repeated selections. Use `npm run narrative:preview -- --validate <manifest> [...]` to check file counts, duplicate IDs, and template rules; schema-1 Guild content is validated through its adapter.

Run `npm run narrative:bench` for a 100,000-entry synthetic fixture spread over five scopes. On Node 26.13.1 in the development workspace, registration took about 220 ms and the representative lookup examined 10 indexed entries instead of the 1,000 in that game's category (4,000 lookups: ~0.020 ms p50, ~0.030 ms p95; ~79 MiB process heap including the fixture). These are local measurements, not browser guarantees. Scope/event/outcome/tag indexing avoids full-library scans; very broad `any` buckets still cost in proportion to their matching rows.

## Integrations and next steps

- **Adventurer’s Guild:** The [Guild adapter](../../adventurersguild/core/narration.js) translates its [unchanged schema 1 foundation pack](../../adventurersguild/data/narration/README.md), emits normalized events after dice/game rules resolve, and retains the existing recent IDs, receipts, save key, and presentation. Future Guild schema 2 packs can call `narrationLibrary.register(pack)` with scope `adventurers-guild` in Guild’s content setup before play.
- **Blackroot:** Keep [NarrativeEvents.ts](../../orcvillage/systems/NarrativeEvents.ts) for event dispatch, queueing, priority, once/cooldown and occurrence records. Keep [Dialogue.ts](../../orcvillage/systems/Dialogue.ts) for branching and conditions, [NarrativeTransaction.ts](../../orcvillage/systems/NarrativeTransaction.ts) for effect commits, and [data-chronicle.ts](../../orcvillage/data-chronicle.ts) for conditional lore. The [first-tree adapter](../../orcvillage/systems/narration.js) supplements the existing once-gated ambient toast. The toast is transient and is not replayed from saves. A broader adapter should map confirmed event facts after a transaction commits, retain priority/cooldown, and use the existing chronicle for persistent discoveries.
- **Lineage:** Keep [events.js](../../lifesim/systems/events.js) for eligibility, scheduled consequences, and per-character count/last-seen history. Keep [dialogue.js](../../lifesim/systems/dialogue.js) for saved encounters and follow-up threads. The [risk adapter](../../lifesim/systems/narration.js) adds prose only to existing dated result rows, using the actual success/failure. Broader relationship narration should use confirmed relationship facts and keep scheduled consequences and existing rows intact.
- **God’s Pit:** The [duel adapter](../../godspit/narration.js) describes victory, defeat, or draw after settlement returns a result. One optional receipt is saved with the same match transaction and restored to the existing log. Broader attack narration needs confirmed duel events and a bounded per-duel receipt policy.
- **Runebound:** The [progression adapter](../../systems/narration.js) adds narration to the already-capped character level-up log. Rewards, popup contents, and progression hooks are unchanged. Broader encounter coverage should use resolved notifications, not the combat scheduler.

## Authoring checklist

Give each line a stable ID; scope it to the game that owns any lore; choose an exact resolved outcome; use broader tags only when the prose works for all descendants; require any anatomy, relationship, environment, or history the prose mentions; use optional phrases only when the sentence still reads cleanly without them. Do not infer a status change, motive, discovery, or historical event from narration. Include generic alternatives where useful and run the preview with both rich and missing context before shipping. Author in small independent packs; no synthetic benchmark content ships with a game.
