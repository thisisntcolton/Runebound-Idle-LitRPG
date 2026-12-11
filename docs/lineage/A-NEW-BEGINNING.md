# Lineage v0.2 — A New Beginning

Development branch `feature/lineage-v02-a-new-beginning`, based on `origin/main` at `9fc0d65`. The update covers Lineage in `src/lifesim/`, with documentation and focused tests. The other three games share the production build and received targeted regression checks.

## Playable changes

- Start in Spring with three activity points. Each Advance Season settles the current period and opens the next. Winter is followed by a birthday, year change, and any applicable life-stage transition. Routines may use some points after the refill. Quiet seasons are playable.
- Household and relationship interactions, treatment, job applications and most asset transactions are free of activity-point charges. Age, money, qualification and interaction cooldown checks still apply.
- Persistent commitments support simultaneous projects, progress, recurring charges, optional AP investment, interruptions, cancellation, and credential or skill rewards. College and trade school now take time. The writing workshop shows the same engine with an optional AP boost.
- Recurring routines can repeat age-appropriate activities, skill practice, time with contacts or contributions to investments. Players can pause, resume, reorder and cancel them. When a routine is blocked, the reason appears in its status.
- The Life screen shows a quarterly statement with income, taxes, housing, living costs, debt payments and commitment spending. Salary bands and asset listings remain annual quotes. Mortgage installments use a quarterly equivalent of the original 6% annual rate and 30-year term. Career reviews, stat drift, asset appreciation and depreciation, and existing age-related mortality still resolve annually.
- Events are indexed by stage and season, with ID lookups for pending events and chains. Random draws favor unseen eligible events and allow quiet periods. The library challenge is directly player-initiated. A photograph choice demonstrates a delayed follow-up. An uncommon missing-wallet event records a modest loss and a persistent decision.
- New journal entries use seasonal timestamps. Inheritance retains the current season. NPC birthdays use birth season where recorded, and new NPC deaths preserve their age and season.

## Content available

| Catalog | Count |
| --- | ---: |
| Events | 101 |
| Existing events kept under their original IDs | 51 |
| Attached starter events integrated | 48 |
| New event definitions | 2 |
| New executable seasonal chains | 1 |
| Core AP activities | 25 |
| Commitments | 18, including 17 qualification programs |
| Existing career tracks | 80, with four titles per track |

The ZIP supplied event seeds and design briefs. The 18 chain briefs were reference material. One chain was authored as an executable example. Counts exclude legacy story chapters and contextual actions generated from jobs, assets, relationships and life paths. See [content formats and integration](CONTENT.md) and [typed definitions](../../src/lifesim/data/content-types.d.ts).

## Save migration

The active save key remains `lifesim-save-v1`. The first original pre-v5 save is copied verbatim to `lifesim-save-v1-before-v5` before the active entry is upgraded. An annual life starts at Spring of the saved age and year. Its first three-point pool uses the fraction of Energy remaining, rounded up and bounded to 0–3. Existing education progress in years becomes four progress units per year. Career, finances, assets, family records, encounter state, known pending events, achievements, flags and supported history are carried forward. Older entries keep their year-only timestamps. Birth season defaults to Spring where the old save had only a year. Already-deceased NPCs from old saves may lack a recorded age at death.

The old engine only kept recent IDs and once-only history. Migration can carry those records forward, while older repeats that were already dropped remain unknown. Missing legacy life data receives deterministic defaults. Unsupported future save versions and malformed inputs have no guaranteed migration.

## Verification

| Check | Result |
| --- | --- |
| Lineage and targeted Blackroot, Runebound and Adventurer's Guild tests | 28 passed |
| Content validation | 101 events, 25 activities, 18 commitments, 80 career tracks passed |
| `npm run typecheck:orc` | Passed |
| `npm run build` | Passed with existing bundled-chunk and dynamic import warnings |
| Chrome local production preview | Passed at 1440 × 900 desktop, 390 × 844 mobile emulation and 844 × 390 landscape resize |
| Physical phone and other browser engines | Unrun |

[Desktop screenshot](desktop.png) · [Mobile screenshot](mobile.png)

The automated scenarios covered first-year play, transitions to Child and Adult, seasonal finance, commitments, routine pause and cancellation, repeat protection, event eligibility and delay, deterministic legacy migration, and death and inheritance. The browser check exercised touch, keyboard, journal and screen layout. To repeat, start a loopback preview and an isolated Chrome debugging session, then run `node test/lineage.browser.mjs`. The script accepts `LINEAGE_URL`, `LINEAGE_CHROME` and optional `LINEAGE_SCREENSHOTS`. For a manual check, start a life, spend an activity point, advance four seasons, and reload. In an adult life, start a workshop and routine, confirm the latest finance statement, then pause or cancel the routine.

## Foundations and next step

NPC records and the event triggers can support independent simulation. NPC employment, NPC finances, a world economy, historical calendars, and broader unexpected mortality remain future systems. Existing story sagas keep their annual due dates. Current events are bundled locally and indexed by stage and season. Catalog scale at 30,000 entries has not been profiled. The next development step is an authored multi-season career or family arc that exercises the new conditions and delayed consequences, followed by profiling on a larger generated pack.
