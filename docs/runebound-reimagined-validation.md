# RB-UI-002 — implementation and validation

## Recommendation

**GO for feature-branch review. Production release remains NO-GO.** The local redevelopment and available automated/browser verification are complete. Live-backend integration, physical-device certification and creative acceptance are not claimed. No merge or production deployment was performed.

Branch: `feature/runebound-a-realm-reimagined`, existing isolated worktree, baseline `86edccc`. This baseline includes Runebound's save-protection work. The repository's Blackroot-focused instructions were reconciled against the user's explicit Runebound assignment; no Blackroot redevelopment was started.

## Milestones and design comparison

| Milestone | Delivered | Local commit |
|---|---|---|
| Town | Supplied interactive diorama, native location controls/list, separate nine-parcel business district; house/furniture, Square, Long Table, Gate and Menagerie compositions | `07c4ab7` |
| Hero | Consolidated real statistics, loadout/enchanting and inventory; illustrated slots, keyboard/touch item details, appearance and achievement ledger | `83c28e8` |
| Skills | Live nine-skill XP ledger, illustrated resource workstations, improvement/hireling workshop, Path/Talents/Masteries and Ascension | `b0e3ec4` |
| Combat | Illustrated monster cards and matching locations, live combat/food/styles/abilities, Mystic Rifts, Road and tomes | `455b71c` |
| Journal | Quest folios, real illustrated rewards, contextual activity/discovered-entry links, completed archive and Codex reading layouts | `e1954e9` |
| Final validation | Responsive/accessibility fixes, route history/deep links, in-layout log dock, Wastes layout, shipping-art audit, regression harnesses and screenshots | Final milestone commit on this branch |

All 20 supplied reference mockups and the nine asset preview sheets were reviewed with the original RB-ART-001 handoff. Implementation follows their stone/walnut/parchment/bronze visual language, but keeps the repository's actual content and values. References are not executable screens, and no mockup screenshot is shipped as an interface.

The town illustration has four civic landmarks, not nine business parcels. Calibrated civic hotspots and an accessible destination list use the existing place actions; the live business district preserves every plot's management controls. This is an intentional adaptation, not invented parcel geometry.

The five primary hubs are persistent; all 34 existing routes/skill views remain reachable. Browser Back/Forward and validated fragment deep links work, including Back to the original no-fragment Town page. Appearance, pets, titles, casino, visiting, leaderboards, settings and Era II systems were not removed.

## Changed-file groups

- [Runebound entry](../runebound.html): scoped stylesheet, primary navigation, player identity, accessible navigation/dialog landmarks.
- [Presentation stylesheet](../src/runebound-reimagined.css): material tokens, screen compositions, responsive controls, dialog/log/notification surfaces and contrast.
- [Artwork mappings/components](../src/ui/realm-art.js): confirmed item/furniture/monster/ability/zone mappings, shared art rendering and item summaries.
- [Renderer](../src/ui/render.js): hub/context navigation, combined Hero, keyboard cards, modal focus handling, deep links/history, live ledger and incursion timer text.
- Existing panel builders in [UI](../src/ui/): Town, places, pets, statistics/gear/skills/combat, appearance surfaces, achievements, classes, Rifts, Road, abilities, Journal, Codex, Wastes and leaderboard offline copy.
- [Tests](../test/): presentation/art assertions, isolated browser fixtures, 20 gameplay flow groups and dependency-free native-Chromium layout/capture tooling.
- [Art and validation records](./runebound-art/): original manifest/handoff/hotspots, shipping audit, browser/gameplay/production results and screenshot gallery.

No changes were made to Runebound's `src/core/`, `src/systems/` or `src/data/`, save keys/schema, gameplay IDs, balance tables or timers. No dependency/package, API, shared infrastructure, other-game source or other-game entry file changed. The unrelated original checkout was not edited, stashed, reset or committed.

## Save compatibility

The Runebound key remains `runebound-save-v1`; Blackroot's `orc-village-v1` is untouched. No new save fields or migration are required. Navigation is URL/UI state, not a schema change.

An isolated browser loaded a version-1 save missing newer optional systems, then saved and reloaded it. Exact checks preserved 123,456 gold, 12,345 Woodcutting XP, 501 Oak Logs, two Bronze Blades, owned/placed furniture, the incubator egg ID and original timestamps, and quest/Codex records. The same production-build smoke preserved old-save gold, XP and quantities. No player profile or real save was used.

The existing corruption, quota failure, cross-tab protection and cloud recovery/failure tests passed. Existing resets still ask for confirmation. The browser suite confirmed canceling Ascension leaves progress intact, and confirming it applies the existing reset while preserving the house.

Two pre-existing copy discrepancies were corrected without changing mechanics:

- Path/Ascension prose said talent points/ranks survive, while the reset code and persistence list reset them and retain Masteries. The UI now describes the actual rules.
- The Town's availability banner said every parcel was owned when all parcels were merely unlocked. It now says every parcel is available.

## Verification results

| Check | Result |
|---|---|
| `npm run typecheck:orc` | Passed |
| `npm run typecheck:ale` | Passed |
| `npm run build` | Passed; existing chunk-size and static/dynamic visiting import warnings remain |
| `npm run test:content` | Passed, 0 problems |
| `npm run test:skills` | Passed, 9 skills / 9 hirelings / 0 problems |
| `npm run test:reach` | Passed, 0 unreachable / 0 undiscoverable |
| New presentation/art tests + existing Runebound save/cloud tests | 12 passed, 0 failed |
| Other-game Node suites: Ale, God's Pit, Guild, Hub, Lineage | 70 passed, 0 failed |
| Blackroot unified-save, viewport-mode and village-production regressions | All three suites passed |
| Deep, Road, boss, prestige, cycle and casino simulations | All six exited successfully; informational simulations, not a new balance approval |
| Changed JavaScript syntax checks and `git diff --check` | Passed |
| Isolated gameplay browser suite | [20 groups passed, 0 page errors](./runebound-art/gameplay-validation.json) |
| Native headless Chromium | [292 checks passed, 0 overflow/broken-image/duplicate-ID/runtime failures](./runebound-art/browser-validation.json) |
| Screenshots | [93 real native-Chromium captures](./runebound-art/SCREENSHOTS.md) |
| Production preview | [Five hubs, old-save reload and all six unrelated entry pages passed](./runebound-art/production-smoke.json) |
| Lint | No repository lint command configured; not reported as passed |

The gameplay suite exercises business purchase/build/upgrade/staff assignment, furnishings/house extension, equipment/enchanting/sales, appearance/stat allocation, all nine skill actions, improvements/hirelings/task selection, live ledger XP, Path/talents, real-timer combat, tome auto-equip, Road/Rift entry, incubation/hatching/care/breeding/hatchery, Journal/Codex, history/dialog keyboard handling, Ascension, expeditions, casino, resident conversation/gifts, Ledger/Descent/Vigil, unstable-Rift countdown/abandonment and salvage/repossession actions.

Some fixture tests advance a stored deadline or invoke an existing engine tick; they are not claims that a multi-hour expedition or incubation was waited out in real time. The suite also uses the real combat/action timers where noted. Original progression code remains unchanged.

Native viewport coverage: 1440×1000, 1024×900, 768×1024, 430×900, 390×844, 360×800, 320×740 and 844×390, resized within the same session without reload. Ten additional active subviews were checked at desktop/mobile. Native touch dispatch opened Skills successfully. Keyboard item dialogs, Codex, card activation, modal Tab containment and Escape were exercised.

The native pass found and fixed a populated Menagerie-card overflow at 320–390px. It supersedes the earlier integrated-pane layout/screenshot checks. The integrated screenshot adapter kept its pane-sized compositor despite emulated DOM metrics; those invalid captures were replaced, not counted as device evidence.

## Artwork inventory and remaining art gaps

[Machine-readable audit](./runebound-art/asset-audit.json): **87 of 192 candidates are mapped and shipped**. The other 105 candidates were removed from the public shipping directory. The original package remains intact outside the application. High-resolution masters, preview sheets and reference mockups are not copied into the application bundle; the 93 screenshots live under documentation, not public runtime assets.

Explicit mappings use existing IDs. Generic tome/reward symbols are category illustrations, not new items or achievements. Unknown entities retain their original icons/art.

Optional art gaps: higher-tier/unique gear; many higher-tier resources and meals; rats, bats, Cinder Orc/Basalt Golem/wyverns/dragons and Syndicate creatures; Hollowdeep/Cindershard/Dragonspire/Wastes-specific landscapes. The package's quarry/marsh/crystal-golem candidates are not mislabeled as those entities. Existing parametric hero/pet portraits and unmatched NPC identities are retained rather than assigning unrelated supplied portraits. None of these fallbacks removes a playable system or blocks branch review.

## Limitations and release gates

- Physical iOS/Android/tablet/foldable hardware and WebKit/Firefox were not available and were not tested. Chromium emulation, native touch dispatch, portrait/landscape and resize coverage are recorded accurately.
- This local Vite/preview environment has no live backend. OAuth, production cloud-sync interoperability, cross-player visiting/gifting and live leaderboard posting were not exercised against real services. Existing mocked cloud recovery/failure tests passed; the offline/loading paths and unrelated page boots were checked. No real account actions were attempted.
- Legacy Playwright scripts with hard-coded Linux browser paths/old sidebar navigation were not reported as passed. Equivalent current UI flows are covered by the new exported flow suite, alongside the existing non-browser regressions above.
- Automated visual/layout checks are not creative sign-off. Review the gallery against the supplied references before changing the production release status.
- No merge, production deploy, live-save reset or shared release-branch changes are authorized by this report.

## Reproduction and manual review

From this feature worktree:

```text
npm run dev -- --host 127.0.0.1 --port 4188 --strictPort --open false
node --test test/runebound-reimagined.test.mjs test/runebound-save.test.mjs test/runebound-cloud-recovery.test.mjs test/runebound-cloud-failure.test.mjs
node test/runebound-reimagined.cdp.mjs
```

The CDP test uses Node 22+ and an installed Chromium-family browser; this run used Node 24 and Chrome 159. Set `RB_BROWSER` to another browser executable and `RB_BASE_URL` to another Vite origin if necessary. It creates a new temporary profile, closes only that browser and regenerates the layout report/gallery PNGs. No new repository dependency is needed. The exported [flow suite](../test/runebound-reimagined.flows.mjs) accepts a host-provided Playwright Page in a fresh isolated context; its static-import [fixture](../test/runebound-reimagined.harness.mjs) avoids Vite HMR creating a second renderer instance.

Manual acceptance:

1. Open `http://127.0.0.1:4188/runebound.html` in an isolated profile and import a **copy** of an existing save through Settings. Keep its original export unchanged.
2. Visit every primary hub and contextual route; train, equip/enchant/unequip, manage one business, furnish a room, care for a pet and fight/retreat. Check titles, Codex and keyboard navigation, then reload and compare progress.
3. Repeat on physical phone/tablet portrait and landscape. Verify backend-dependent account/visiting/leaderboard flows in a review environment with the real integration before any production GO.

Final milestone commit title: `test(runebound): verify reimagined screens saves and responsive flows`.

Description: complete responsive/accessibility polish, audit and prune candidate artwork, record isolated gameplay/save/production regressions and export the complete screen gallery; preserve gameplay, saves and unrelated games.
