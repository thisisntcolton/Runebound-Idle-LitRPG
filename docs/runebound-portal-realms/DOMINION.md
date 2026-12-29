# The Age of Dominion

Era II only. Branch `feature/runebound-age-of-dominion`, from `main` at `1a5299d`.

| Part | Rules | Screen |
|---|---|---|
| Living hero | `src/ui/living-hero.js`, shared with battle | `src/ui/hero-sheet.js` |
| Specialists | `src/systems/workforce.js` | `src/ui/workforce.js` |
| Finances | `src/systems/finance.js` (reads only) | `src/ui/finance.js` |
| Workshops, orders | `src/systems/works.js` | `src/ui/works.js` |
| Districts, Great Works | `src/systems/projects.js`, `src/data/districts.js` | `src/ui/civic.js`, `src/ui/works.js` |
| Adventurers' Guild | `src/systems/guild.js` | `src/ui/guild.js` |

Every price, rate, wage, odd and time is in `src/data/dominion.js`. The two district charters are in `src/data/districts.js`.

## What a save keeps

New field: `dominion`. Finished and part-paid Great Works and charters are in `town.projects`, beside the older ones.

| Ascension keeps | Ascension ends |
|---|---|
| Districts, Great Works, goods already given to them | Specialists |
| Guild charter level, reports, discoveries | Workshop batches and commercial orders |
| Adventurers, with their rank and experience | Missions still out, with nothing brought back |
| | Adventurers' contracts: signing again costs half. The Hall of Legends, finished, keeps them signed |

The client protocol is now 4. A save asks for it once `dominion.since` is set, so an older open tab can neither load nor overwrite it. Until then older tabs work as before. **Rolling the game back after players use this would lock them out of cloud saves until it is rolled forward again.**

A mission is paid for and its outcome decided and saved as the party leaves. Collecting deletes the mission and hands over the goods in one step.

## Art still missing

- Weapons in the hand: only bronze, iron and five Emberforge weapons are painted. Others show their own symbol.
- Icons: Seasoned Beam, Civic Girder, Field Kit, Warded Lantern, Medic's Satchel, Relic Fragment, Old Chart, Wayfarer's Charm, Quartermaster's Band.
- A Hearthwick armory background. The present one is drawn in CSS.
- The Great Wall and separate pictures for each Great Work stage. Stages now use size and scaffolding.
- RB-UI-001, the Living Hero Sheet prototype, was not found in the repository.
