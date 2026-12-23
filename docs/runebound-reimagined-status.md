# Runebound — A Realm Reimagined status

**Current milestone: RB-UI-002 local implementation and verification complete; GO for feature-branch review. Production release remains NO-GO.**

See the [final validation report](./runebound-reimagined-validation.md), [93-screen gallery](./runebound-art/SCREENSHOTS.md), [20 gameplay flow results](./runebound-art/gameplay-validation.json) and [292 native browser checks](./runebound-art/browser-validation.json). No gameplay/save schema, unrelated-game source, main/release branch or production deployment was changed. Live-backend and physical-device verification remain explicitly unrun.

## Original RB-UI-001 foundation snapshot (historical)

**Status: incomplete; not release-ready.** Branch `feature/runebound-a-realm-reimagined` was created from local `origin/main` at `86edccc`, which contains Runebound save-protection commit `77c0630`. The source checkout's unrelated pending work was left intact.

## Implemented

- Added five persistent hub tabs and contextual navigation without changing existing view IDs, actions, mechanics, or save schema.
- Added a live Master Skills Ledger using actual trainable skill IDs and levels.
- Applied Runebound-only stone, wood, parchment, bronze, button, focus, and responsive styles.
- Extracted the 192 runtime PNG assets, excluding source masters and reference mockups.

## Asset mapping used

| Existing UI | Pack asset |
|---|---|
| Header | `rewards/runebound-emblem.png` |
| Hub navigation | `navigation/town-map.png`, `hero-sheet.png`, `codex.png`, `combat.png`, `journal.png` |
| Town art banner | `locations/hearthwick-town-map.png` |
| Skills ledger | `skills/<existing skill ID>.png` where available |
| Main surface | `textures/slate-texture.png` |

All other extracted assets are presently **unmapped** and should be removed or mapped before release. The existing interactive SVG town map remains, preserving plot and place actions; the supplied illustration is displayed separately, not yet calibrated as an interactive map.

## Missing implementation and verification

- Every existing subview still needs detailed visual redevelopment. Equipment, inventory, combat, quests, Codex, appearance, Menagerie and ascension have not been visually audited end-to-end.
- No new artwork is requested yet: mapping all 192 candidate assets to confirmed game IDs must come first. Any genuinely missing artwork should be listed after that mapping.
- Responsive browser checks at all target widths, full gameplay flows, screenshot set, old-save round trip in-browser, and unrelated-game regression remain unrun.
- No commit, push, merge, PR or deployment has been made.

## Checks completed

- Baseline `test/runebound-save.test.mjs`: 5 passed.
- Updated branch `npm run build`: passed with existing chunk-size and static/dynamic import warnings.
- Updated branch `npm run typecheck:orc`: passed.
- Updated branch `npm run test:skills`: 0 problems.
- Updated branch `npm run test:reach`: 0 unreachable and 0 undiscoverable.
- Browser smoke: Town loaded on a new save; Skills hub and ledger opened. Other hubs and interactions are unverified.

## Current recommendation

**NO-GO.** Finish asset mapping, view overhaul, responsive/browser regression and save compatibility before committing and pushing as a review-ready branch.

## RB-UI-002 — milestone 1 (Town)

- Interactive supplied Hearthwick illustration replaces the duplicate banner/legacy civic map. Four calibrated native location buttons plus a complete accessible destination list retain the original `enter-place` actions and casino unlock.
- Nine business parcels remain individually selectable in an illustrated district grid, preserving the business economy and existing detail controls. The supplied civic illustration has no nine-parcel geometry; it is not used to invent parcel positions.
- House room composition, confirmed furniture icons, Square furnishings, civic introductions, resident cards, Gate and Menagerie surfaces use the new presentation language. Existing pet portraits remain authoritative; candidate dog/fox/rabbit/lizard artwork does not match the actual roster automatically.
- Explicit artwork mapping lives in `src/ui/realm-art.js`; unmapped entities retain their original icons.
- Verification: typecheck passed; production build passed (existing chunk-size/static-dynamic import warnings); skills/reachability passed; seven save/cloud tests passed; Blackroot unified-save regression passed. Isolated-browser parcel purchase and furniture placement/put-away passed. All six Town routes rendered at 320/390/768/1440 widths (24 checks), no page or main-panel horizontal overflow, no page errors. This is emulated Chromium layout testing, not physical-device certification.
- NO-GO remains: milestones 2–6 outstanding. No save or gameplay module changed.

## RB-UI-002 — milestone 2 (Hero)

- Hero Sheet now combines real character statistics, equipped slots, gear totals, enchanting and inventory in one responsive workbench. Dedicated subroutes remain reachable.
- Confirmed item artwork, empty-slot silhouettes, native inventory/equipment buttons and detailed item summaries support keyboard/touch; the illustrated item dialog retains existing sell/equip/food/potion/tome actions.
- Appearance controls, character sheet and achievement ledger are redeveloped with distinct parchment/wood compositions; existing generated hero art and all appearance options remain.
- Card actions gain keyboard activation; Escape closes existing modal dialogs. Skill summary is expandable. Inventory in the combined Hero view refreshes on skill output.
- Verification: production build/typecheck passed; isolated Chromium keyboard item details, equip, enchant to +1 and unequip passed; 20 route/width checks at 320/390/768/1440 found no main-panel horizontal overflow and no page errors. Save/gameplay modules unchanged. Final broad regression remains outstanding.

## RB-UI-002 — milestone 3 (Skills)

- Ledger now shows actual XP/progress, levels, active training and progression links. Master Ledger remains available in contextual navigation after opening a skill.
- All nine skill detail interfaces use illustrated resource workstations with live action/XP bars and a responsive improvement/hireling workshop. Upgrade tracks reflect actual purchased ranks; original timing, yields, unlocks, thieving risk and hireling task selectors are preserved.
- Path cards, talent tiers/ranks, Masteries, Ascension preview and persistence comparison have distinct parchment/wood layouts.
- Reconciled a pre-existing presentation contradiction: Path/Ascension prose claimed talent points/ranks survive, but `systems/prestige.js` and `data/persistence.js` reset them and retain Masteries. Corrected only UI copy to describe existing behavior; no progression logic changed.
- Verification: build and content audit passed. Browser keyboard-started woodcutting produced one oak log and 10 XP on the real timer; improvement and hireling purchases both reached rank 1. All 12 Skills routes at four widths passed 48 overflow checks with no page errors. Broader Path/Ascension flows remain for final regression.

## RB-UI-002 — milestone 4 (Combat)

- Hunting Grounds use illustrated monster cards and matching Meadow/Forest zone scenes. Active combat retains real HP/timers, accuracy/kill-time calculations, food, styles, drops, retreat and ability controls.
- Seven confirmed monster IDs map to matching supplied creature artwork. Unmatched creatures and zones retain original icons; no substitute locations or invented enemies were introduced.
- Mystic Rifts now use illustrated encounter cards; incursion remaining-time text updates with its live timer. Road uses supplied location art with parchment story/choice and history layouts. Ability loadout/tomes integrate confirmed ability symbols and existing unlocks.
- Verification: production build passed. Isolated-browser real-timer combat killed a slime; retreat worked; studying Heavy Blow auto-equipped it using the existing engine behavior; Road set-out/return and first Rift entry passed. All four Combat routes at four widths passed 16 overflow checks, no page errors. Earlier test attempts used an incorrect assumption that learned tomes require explicit equip; corrected the test after inspecting the existing auto-equip rule.

## RB-UI-002 — milestone 5 (Journal)

- Journal uses a two-column quest folio and bounty/lore sidebar, illustrated live rewards and completed-quest archive.
- Contextual quest buttons resolve actual goal item/skill/monster/zone definitions; no quest claims, rewards or objectives are changed. Discovered bestiary entries can be opened directly; undiscovered entries remain hidden.
- Codex uses illustrated entry cards, full-width reading pages, native keyboard toggles and relevant skill/hunting-ground links. Discovery and unread semantics remain owned by the existing system.
- Verification: production build passed; Journal-to-woodcutting navigation and keyboard Codex open passed. Eight Journal/Codex width checks passed with no overflow/duplicate IDs/page errors. A browser-only static-import harness was added for final regression because bare dynamic renderer imports after Vite HMR can otherwise inspect a second module instance; final tests will use the shared module graph.

## RB-UI-002 — milestone 6 (Final validation)

- Completed material-aware contrast, compact mobile header, populated Menagerie reflow, keyboard/dialog focus handling, URL history/deep links, live ledger refresh, non-overlapping System Log dock and Era II Wastes composition.
- Shipping audit: 87 confirmed mapped assets remain; 105 unmapped candidate PNGs were removed from the public bundle. Original RB-ART-001 package retained intact. Reference mockups, masters and documentation screenshots are not shipped as runtime assets.
- Passed: both typechecks, production build, content/skills/reachability audits, 12 presentation/save/cloud tests, 70 unrelated-game tests, three Blackroot regression suites, six existing simulations, changed-JavaScript syntax and whitespace checks.
- Passed: 20 isolated browser flow groups, version-1 save round trip, five-hub production smoke and all six unrelated entry-page boots. Native Chrome 159 passed 292 route/subview checks across eight viewport/orientation configurations, including native touch dispatch. Exported 93 desktop/tablet/mobile screenshots.
- Native screenshot testing found and fixed a populated Menagerie overflow at 320–390px. Integrated-pane screenshots with incorrect compositor bounds were discarded/replaced. Test fixtures were corrected to initialize business parcels and respect existing tome auto-equip/expedition auto-collection behavior; no gameplay fix was substituted for a test assumption.
- Final status: review-ready feature branch, no merge/deploy. Physical hardware/WebKit/Firefox and live backend-dependent account, visiting and leaderboard flows are not claimed as verified. The final report contains commands, manual acceptance steps, original-art fallbacks and precise limitations.
