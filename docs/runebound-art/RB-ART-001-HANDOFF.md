# RB-UI-001 — Runebound: A Realm Reimagined
## Mission
Execute a major, production-quality **presentation and navigation overhaul** of Runebound in the IdleHub/Idle Realms monorepo, following the supplied artwork pack and the user's approved visual brief. Retain all existing game mechanics and player progression. Deliver a complete, coherent desktop/mobile implementation on a dedicated review branch, not a concept or one-screen demo.

Attach this ZIP to the Codex task. Read README.md, docs/MASTER-DESIGN.md, docs/reference-map.json, docs/asset-manifest.json, theme/runebound-tokens.css, theme/runebound-surfaces.css, all relevant reference-mockups, and previews. The existing repository is the ground truth for mechanics and item/NPC IDs. Artwork is original generated reference/runtime art, not a set of executable features.

## Phase 0 — reconcile and establish baseline
- Read project AGENTS.md, repo docs, build/test scripts, active branch/worktree state, remote refs and production deployment metadata where available. Identify the latest legitimate Runebound baseline; report commit, branch, active in-flight work and any dependencies before changes. Do not blindly merge feature branches.
- Create a dedicated feature branch e.g. `feature/runebound-a-realm-reimagined` from the agreed clean baseline, using an isolated worktree if needed. Preserve uncommitted Blackroot, Solana, Guild, Lineage and all other work. Do not reset, overwrite, discard, stash without authorization, force push, merge into main or deploy.
- Inventory every current Runebound screen, route/tab, subview, player action, dialog, saved preference, keyboard shortcut, deep link, navigation state and gameplay module. Record route-to-new-hub mapping. Capture current desktop/mobile screenshots and baseline build/test status. If a route is missing in the proposed design, explicitly map it rather than removing it.
- Do not assume mockup names/quantities/levels match current contents.

## Phase 1 — visual system and asset integration
- Add scoped Runebound design tokens based on supplied CSS and existing architecture. Use stone/slate beveled frame, wood subnav, parchment content, precise gold/bronze trim, dark ink and ivory text. No global theme changes to other games or main portal.
- Create reusable components (MasterShell, PrimaryNav, ContextNav, ParchmentPanel, StoneButton, Slot, ItemTooltip, StatStrip, ProgressBar, Toast, Modal, QuestCard, SkillCard/ResourceCard, MonsterCard and StatusBadge) compatible with existing stack. One authoritative component per pattern. Ensure native semantic controls and accessibility.
- Import runtime art using stable asset IDs and manifest. Keep 20 user reference mockups and high-resolution source masters out of shipping bundles. Use semantic filenames, no spaces/case inconsistencies; preserve existing actual item IDs and URLs or migration compatibility.
- For textured frames, use verified CSS border-image/nine-slice with correct slice and content insets or CSS bevel fallback. Avoid stretching corners, truncating labels, alpha halos, distorted icons and text baked into UI graphics. Use supplied proposed slice guides as starting values, test and adjust.
- Use actual approved asset mapping for skills/resources/equipment/monster/portrait IDs; keep existing art rather than pretending a new icon is the correct item. No new items/quests/skills/NPC identities, monetization or NFT minting in this work. Report missing artwork for ChatGPT rather than generating unrelated art with code.
- Implement all active/hover/pressed/disabled/focus/locked/error states. Use restrained press feedback, accessible tooltips, parchment notifications, and reduced-motion support. Ensure text remains readable; do not import unapproved font files or remote dependencies without review.

## Phase 2 — Master Shell and navigation
Implement persistent RUNEBOUND header/emblem + real player summary (PLAYER, GOLD, RUNIC SHARDS, LEVEL) and five clear primary hubs:
- TOWN MAP: The Town, Your House, The Square, Long Table, Gate; Menagerie reachable without losing functionality.
- HERO SHEET: Character, equipped gear/totals, enchanting, inventory, appearance, achievements, title selection.
- SKILLS: Master Skills Ledger (default), all existing skill detail views, upgrades/hirelings, Path/Talents and Ascension entry.
- COMBAT: Hunting Grounds, Mystic Rifts, The Road/Adventures, Combat Abilities/Tomes.
- JOURNAL: active/main quests, side quests, Codex, category/entry links.
Use contextual sub-nav and mobile drawer or adaptive tabs; preserve deep links, navigation history, save state and active screen. Do not remove any old feature until new mapping verified. Respect actual existing UI structure if additional features differ from this proposal.

## Phase 3 — implement all screen groups
### Town
Use supplied Hearthwick village diorama, accessible live labels/hotspots for existing locations (not a static screenshot). Calibrate map positioning at every breakpoint; provide keyboard/mobile location list. Retain all existing town navigation, construction, house, shop, NPC/Long Table, gate/Road and Menagerie actions. Use existing world event/System Assessor logic, compact banner only where interaction semantics preserved.
### Hero and gear
Combine stats/equipment/inventory into efficient flow, with functioning equipment, real stats, enchant costs, live slots and tooltip actions. Preserve item quantities, equip rules, actual gear bonuses, title drop-down, achievements and appearance options. Do not invent actions unavailable in code. Touch and keyboard alternative to hover.
### Skills and progression
Master skills grid showing actual unlocked/locked state, levels, XP and progress. On selecting a skill, show existing resource cards, improvements, hirelings and action. Preserve all existing XP/tick/offline mechanics, unlocks, talent/path, ascension eligibility and consequences. Ascension and any destructive action require existing confirmation.
### Combat and excursions
Real current combat stats and HP/drops, existing zone availability, functioning auto-battle/encounter controls, supported monster art, accurate fight chance/kill-time estimates ONLY when existing calculation provides them. Rifts red timer, Road and Abilities/Tomes preserve simulation, timing, RNG, encounter outcomes, narration and rewards. No gameplay RNG consumption for decorative effects.
### Journal
Actual active/side quest conditions, rewards, progress, codex categories and direct links. Enemies/pets can link to their actual codex entry if existing ID maps. Preserve read/unread/discovered state and all current dialogues/journal progression.
### Remaining screens
Implement every unmapped page found in Phase 0, including saved appearance and Menagerie/hatchery/breeding if present. New navigation is complete only when all real features remain reachable and operable.

## Phase 4 — responsive polish
- Desktop target 1440px-wide max and cinematic composition without fixed aspect ratio. Responsive reflow on 1024/768, mobile portrait 320/360/390/430 widths and mobile landscape. No horizontal page scroll, clipped stats, controls falling offscreen, or overflow hidden to conceal problems.
- Use readable text; touch targets about 44px; accessible focus, keyboard navigation, contrast, dialogs, Escape/back behavior, and reduced motion. Make loading/empty/error states and tooltips readable.
- Optimize texture/icon loads, lazy-load nonessential location illustrations, avoid shipping 20 screenshots or full master sheets. Preserve game performance, responsiveness and long-session play.
- Preserve stable save schema and game state. If a schema change is truly necessary, pause and explain before implementing. Do not silently migrate or destroy old saves. Document rollback compatibility and validate against prior builds using isolated browser origins and copied saves, never real user data.

## Phase 5 — verification and release review
1. Unit/regression and snapshot/visual smoke tests for stable IDs, navigation, component states, actual values, actions, saves, deep links and accessibility.
2. Run repo-defined TypeScript/typecheck, lint, all appropriate regression suites, production build and existing game route smoke tests. Record failures honestly; do not mark blocked DB-backed tests passed. Use isolated test databases only.
3. Browser-test full flows: start/load existing hero, gather/skill progress, equip/remove gear, inventory actions, quest/Codex navigation, town locations and purchases, pet/appearance where present, combat/rift/Road, ascension eligibility without unintended reset, saved state reload. Compare pre/post gameplay outputs under fixed seed/state when possible.
4. Test 320, 360, 390, 768, 1024, 1440 widths, landscape and keyboard; capture desktop/mobile screenshots of each major hub plus key subviews.
5. Verify homepage and other game entry pages and behavior remain unaffected. Compare save and mechanical state before/after; no changes to unrelated games, release candidates, Solana, authentication or shared infra.
6. Produce visual comparison report, asset mapping + missing art list, known limitations, precise test output, branch/commit and GO/NO-GO recommendation. Commit and push the dedicated branch if checks pass. Prepare review-ready PR if supported. No merge or deployment.

## Acceptance definition
A real player can move through five visually coherent hubs, access every existing supported Runebound action and see accurate game state with their saved progress intact. All critical flows work on desktop and mobile. No screenshot-as-interface, fake statistics, placeholder panels, dead tabs, duplicate actions, accidental balance changes or unrelated feature merges. All remaining verification limitations are stated explicitly. No production release without approval.
