# Idle Realms shared narrative resolver

The resolver turns a **resolved event** into optional plain text. It does not resolve choices, roll gameplay dice, change stats, schedule events, manage dialogue, grant rewards, or open a save. Each game owns its existing systems, interface, settings, and persistence.

## Register content (schema 2)

A library is `{manifest, files}`. The manifest has `schemaVersion: 2`, a unique `id`, a `scope`, integer `count`, and `files` mapping relative JSON file paths to counts. In the library's `files` object, use those same paths as keys and the imported JSON arrays as values. Registration validates the entire library before adding any entry, and rejects duplicate library or entry IDs across the registry.

Use `universal` only for setting-neutral content. The established game scopes are `adventurers-guild`, `blackroot`, `lineage`, `gods-pit`, and `runebound`. New scopes, event types, outcomes, and tags do not require core edits. Only Guild and the one-line universal foundation are registered in production today.

Example manifest:

```json
{"schemaVersion":2,"id":"blackroot-ambient","scope":"blackroot","count":1,"files":{"arrival.json":1}}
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
  "text": "{actor.name} reaches {environment.location}."
}
```

Required entry fields: `id`, `event`, `outcome`, `text`. Optional: `tag` (defaults to `any`), `requires`, `styles`, `tones`. Entry IDs have at least two dot-separated lowercase ASCII letter/digit/underscore segments; keep IDs stable when revising prose. Library IDs, scopes, event names, outcomes, style IDs, tones, and slash-separated tag segments start with a lowercase ASCII letter and may include lowercase letters, digits, underscores, and hyphens. Text is nonblank plain text, maximum 1,000 characters. Styles and tones, when provided, are nonempty arrays of identifiers. Requirements are an AND of exact, type-sensitive scalar matches: string, finite number, or boolean. A missing value never matches.

## Normalized events and templates

Supply `{type, outcome, id?, viewerId?, actor?, target?, action?, environment?, history?, metadata?, tags?}` to your game adapter. The adapter binds `game`; the input cannot change it. `id` is an optional stable resolved-event identifier, not a template ID. Entity values can contain `id`, `name`, `role`, `kind`, `characteristics`, and `pronouns`; the other groups are game-owned plain data records. Adapt only **confirmed** facts. For example, `metadata.hpRestored` should be the delta after clamping, not a die roll or the intended amount.

Use braces around exact paths: `{game}`, `{type}`, `{outcome}`, or a scalar own-property path beneath `actor`, `target`, `action`, `environment`, `history`, or `metadata`. Paths use dot-separated identifiers; there is no expression syntax, array indexing, HTML evaluation, or lookup through prototypes. Missing or blank values make a template ineligible. Safe scalar examples: `{target.name}`, `{action.instrument.phrase}`, and `{environment.location}`. Universal templates cannot interpolate game-private `metadata`, `environment`, or `history` fields; universal prose itself must also be setting-neutral.

Grammar derives `subject`, `object`, `possessive`, `be`, and `verbSuffix` for each entity. Third person defaults to its literal name; supply `pronouns: {subject, object, possessive, plural}` when needed. First/second person applies only to the entity whose ID matches `viewerId`. Example: `{actor.subject} greet{actor.verbSuffix} {target.object}.` produces “Avery greets James,” “I greet James,” or “You greet James.” Literal `{actor.name}` always stays a name. `verbSuffix` is an empty string when not needed; use explicit templates for irregular verbs other than `be`. Adapters must escape plain text for their UI.

## Selection and fallback

1. Exact event/outcome; only the current game and universal libraries are eligible. The resolver does not fall back across mechanical outcomes.
2. Filter by confirmed tag, predicates, style/tone, and renderable variables. A context tag such as `region/river/landing` also matches `region/river` and `region`.
3. Prefer entries outside the recent window, if any. Within that pool, prefer the game scope, then deeper tags, then more predicates, then style/tone restrictions. Break remaining ties with the narration-only RNG.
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

The adapter's `random` is independent by design; never pass the gameplay RNG. `select(event, recent)` is read-only. `describe(event, memory)` can record a selection through the supplied memory port. `createNarrativeMemory({readRecent, writeRecent, readReceipt?, writeReceipt?})` binds that port to the current game's save. Use both optional receipt hooks and a stable event ID when the host needs replay idempotence; a saved receipt is returned before selection. Otherwise store `{id,event,outcome,text,eventId?}` with the already-resolved game event. Keep recent IDs and receipts in the same host save transaction as the resolved event and do not ask the resolver to re-render saved text. Each game/save supplies its own memory provider.

## Existing systems and future adapters

- **Adventurer’s Guild:** The [Guild adapter](../../adventurersguild/core/narration.js) translates its [unchanged schema 1 foundation pack](../../adventurersguild/data/narration/README.md), emits normalized events after dice/game rules resolve, and retains the existing recent IDs, receipts, save key, and presentation. Future Guild schema 2 packs can call `narrationLibrary.register(pack)` with scope `adventurers-guild` in Guild’s content setup before play.
- **Blackroot:** Keep [NarrativeEvents.ts](../../orcvillage/systems/NarrativeEvents.ts) for event dispatch, queueing, priority, once/cooldown and occurrence records. Keep [Dialogue.ts](../../orcvillage/systems/Dialogue.ts) for branching and conditions, [NarrativeTransaction.ts](../../orcvillage/systems/NarrativeTransaction.ts) for effect commits, and [data-chronicle.ts](../../orcvillage/data-chronicle.ts) for conditional lore. A future adapter should map confirmed event facts after a transaction commits, respect display gating, and relay prose to its existing reaction or chronicle presentation.
- **Lineage:** Keep [events.js](../../lifesim/systems/events.js) for eligibility, scheduled consequences, and per-character count/last-seen history. Keep [dialogue.js](../../lifesim/systems/dialogue.js) for saved encounters and follow-up threads. A future adapter should describe resolved choices and append to the existing age/year/season log in [lifecycle.js](../../lifesim/systems/lifecycle.js), using confirmed relationship and life-stage context without redrawing the underlying simulation event.
- **God’s Pit and Runebound:** Register scoped packs only when a game adapter can supply confirmed outcomes and a game-local persistence port. No changes to either game are needed to define or validate content now.
