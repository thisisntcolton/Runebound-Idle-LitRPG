# Codex implementation assignment · RB-PR-000 / Milestone 0

Paste this entire instruction into Codex in the Runebound repository.

---

You are the lead engineering agent for **Runebound: Portal Realms**, part of Colton's Idle Realms monorepo. Your goal is to begin implementing an ambitious Era II expansion without destabilizing the existing live game. This assignment is **Milestone 0 ONLY**: stabilization, safe testing/reset, source-grounded progression and economy analysis, and a reviewable implementation contract.

## 1. Workspace and references

Repository: thisisntcolton/Runebound-Idle-LitRPG. First inspect AGENTS.md and all applicable nested instructions, git status, remotes, branches, worktrees and current main. Do not discard existing work or move a dirty branch. If prior feature work is unmerged, report overlap and preserve it. Start a new isolated worktree/branch from the latest agreed main (proposed name feature/runebound-portal-realms-m0), without switching or changing any unrelated worktree. If that branch exists, inspect before choosing a unique suffix; never overwrite it.

The complete Portal Realms design has been saved on the existing art-only branch **art/idle-realms-assets** at:

- art-workspace/runebound/portal-realms/RUNBOOK.md
- art-workspace/runebound/portal-realms/CATALOG.md
- art-workspace/runebound/portal-realms/ART-PRODUCTION.md
- art-workspace/runebound/portal-realms/CODEX-M0.md

Fetch the art ref if needed, e.g. git fetch origin refs/heads/art/idle-realms-assets:refs/remotes/origin/art/idle-realms-assets. Read files with git show origin/art/idle-realms-assets:art-workspace/runebound/portal-realms/RUNBOOK.md (and the other three paths). Do not merge that branch into the gameplay branch. Import only selected approved files if necessary. Read the previous art workspace Runebound runbook (including AUTO-BATTLER-ART, CLASSES-SKILLS and original catalogs) and current main docs/runebound-last-flame/PROGRESSION-CONTRACT.md and EXPANSION-PLAN.md; identify divergence. New Portal Realms plans supersede the previous five linear-region geography, not live gameplay, and retain the net-new budgets: 50 quests, 30 achievements, 200 items, 25 creatures incl bosses, five classes and three skills. If an older feature actually shipped, reconcile its ID and budget, do not duplicate it.

Baseline reviewed by design: main at 1f90d4f506ea03225651b70f37718130db5dfa81; verify actual current revision. Read the actual full game and repository architecture, not just prose. Trace state/XP/Ascension, town/stock/wages, active/offline tick, quests, combat and battle presentation, save import/export/local/cloud/server normalization, leaderboard and public town snapshot. Read current package.json scripts and run available baseline tests. Report existing failures or missing tools/DB accurately.

## 2. Design mission and non-negotiables

Hearthwick is the permanent home; future worlds Emberforge, Verdantia, Mirrorfen, Frostward and Astralis deliver different resource and management loops. One hero, inventory and shared progression. Portal travel will be non-destructive, exactly one active primary activity at a time, with bounded passive outposts and transport. Preserve current campaign, Wastes, Descent, Road, Vigil, Syndicate, housing, pets, achievements, quests, class mechanics, battle stage and Simple View. 1–99 XP thresholds are frozen. Keep earned XP/gold/items/Fate Shards; never confiscate or silently reset existing progress. No level 299. No new offline combat policy, new class/skill, new item or world, portal UI, plot expansion or art integration in Milestone 0. This is the foundation.

The current review identified:
- Era II starts after 4 Ascensions, lifetime Aurelion clear and Break the Cycle, not simply reaching level 99.
- 199 requires 150,447,737 total XP per skill; 99 requires 13,034,431; sparse unlocks 105–130–165, last Runecrafting unlock 182.
- Era II Ascension currently retains land/buildings but downgrades level >1 by one, clears stock, progress and staff; skill XP resets except carry perk. Ascension thresholds plateau at 850. Do not change these during M0.
- Shard factor 1+0.02×unspent shards for XP and gold before multiplies. Retained infrastructure plus shards may accelerate in a feedback loop. Global gold multiplier applies to business revenue. Town-wide staffed duplicate buffs stack.
- Town 9 plots; initializer can replace whole array on length mismatch; public snapshots truncate at 12. Plot prices triple with each index. Plan safe append-only migration for 12→15→18, not implemented in M0.
- Known report: Beastmaster pet killing blow might bypass Attack XP; reproduce from current code first. Prior combat/rift/primed strike/Syndicate/Road XP/salvage/mastery fixes may already be on main; do not reapply them.
- A business currently consumes input stock before checking affordable payroll. Reproduce and fix transaction atomically if confirmed.
- Settings > Save management > Hard reset already exists; local reset is not coordinated with cloud restoration and derived public projections. Make this safe for genuinely fresh testing.

Treat facts as hypotheses to reconcile against latest code. Explain any drift.

## 3. Implement the safe reset first

Replace the existing Hard reset entry with Reset Runebound progress in Settings > Save management. Maintain export/import, keyboard/touch accessibility, cancel/escape/outside click, and clear warning that this affects only Runebound gameplay. List lost character, skill, gear, gold, shards, Era/Ascension, town/home/pets/quests/achievements, leaderboard/public town projection. Preserve account identity, other Idle Realms games and user preferences where selected. Offer backup/export before reset, explicit typed RESET RUNEBOUND confirmation and obvious cancel. Do not execute against the owner's actual progress.

Signed-out: scope local keys to Runebound; clear running activities/old offline cursor; reset to a fresh default and persist; verify reload is truly fresh.

Signed-in: design and implement authenticated Runebound-scoped reset flow with atomic cloud reset/derived projection cleanup and a generation/epoch/revision marker preventing older clients/in-flight writes/tabs from resurrecting the old save. Pause ticks/autosync during operation. Server must acknowledge authoritative fresh state before local completion; on failure preserve current save and show error. Old devices get upgrade/reconciliation instructions instead of overwriting fresh state. No global localStorage.clear(), no account deletion, no shared DB/game data deletion. If real cloud integration cannot be safely implemented or tested in the environment, ship no unsafe false-success path: make local-only explicit, prevent an ambiguous signed-in destructive action, identify and report the missing integration/DB test infrastructure. NEVER connect to production DB or erase real player data.

Test signed-out, signed-in (isolated test database or mock plus real API integration when safe), cancel, backup, import intentional old save, fresh reload, network failure, stale cloud request and second tab/device, offline double-settlement, leaderboard/public town cleanup and cross-game save isolation.

## 4. Fix contained confirmed P0 bugs only

Reproduce Beastmaster pet-kill XP issue via deterministic comparison with current normal weapon kill. If present, route all primary-activity kills through existing canonical reward flow exactly once (weapon, pet, damage-over-time, thorns, bomb etc as applicable); preserve encounter continuity, kill counts/drop rewards and original rates. Add test. Do not invent a new reward formula.

Reproduce town payroll stock-loss bug: a failed pay shift must leave input stock, gold, output and progress appropriately unchanged; verify all inputs/wages before mutation, deterministic value/commission, one atomic commit. Compare actual gold credited and report quoted vs actual net profit; fix misleading display if contained, not balance formulas. Add regressions. Identify other new blockers in report; do not silently expand scope.

## 5. Run actual progression and economy simulations

Build or extend parity-tested deterministic simulators using real production timing, resource costs, RNG, gates, buffs, wages, offline policy, gold/XP routing and XP table. Run existing balance, sim:levels, sim:cycle, sim:prestige, sim:road, sim:deep, sim:boss, and any current equivalents; record commands/results. Baseline and at least two plausible **research-only** candidate models for Era II shard diminishing returns/top-tier economic acceleration. Compare active/idle paths, 0/50/100/250/500/1,000 shards, no/partial/max 9-slot town incl duplicate-buff builds, representative existing classes, home/perks/pets/mastery, banked XP, new vs deeply established Era II, repeated Ascension optimization. Use actual elapsed simulated time (1/8/24h, 7/30/90d; reduce with transparent constraints if needed). Report medians/p10/p90 where stochastic and source-attributed gold, net town revenue, expense, stockouts, XP/hr per skill, time to meaningful unlock, time to purchase district, shards/hr, next-cycle duration and extreme dominant/exploitable loops. Clearly mark projections for new content versus measured existing code.

Research options: maintain 1–99 unchanged; keep balances/purchases; compare linear vs diminishing shard curve; cap duplicate town buff categories; bounded separate business revenue; material+permit district costs. Do NOT actually change economy or Ascension behavior in M0. Test how to retain permanent Era II mastery without immediate 850-threshold re-ascend farming: propose alternative Legacy Expeditions and/or fresh-cycle accomplishment gates. Explicitly evaluate what survives optional Era II reset (town/staff/stock, outposts, shipments, skill XP). No raw XP loss or silent migration. Use first meaningful purchase in ~15–30 active min and first cargo in ~30–90 min of new Era II as provisional design targets, not guarantees. Include 182–199 progression density.

## 6. Deliver the next-stage architecture contract (documentation only)

Create docs/runebound-portal-realms/ with a baseline report, economy simulation report, reset design & test results, and explicit decisions/migration contract for M1 and M2. Document:
- append-only stable district plots, 9→12→15→18, snapshot API limits and compatibility, no overwrite based on length;
- server-first skill registry and new era-aware public totals, new skills excluded from legacy shard/threshold/stat calculations initially; safe old-client writes/version negotiation;
- portal state model, one-hero activity invariant, safe return home, shipment reservation/idempotency, scheduler/offline elapsed cap, outpost/storage/wages, bounded maps, migration/rollback;
- mappings from old expansion plans and current assets, precise missing art IDs only; no substitute art;
- explicit owner decisions in RUNBOOK §13 with measured trade-offs and clear recommendation.

Do not begin M1 even if time remains. No artifacts from this repo mixed into any other game.

## 7. Verification and handoff

Run current unit/registry/reachability/skills and build scripts, relevant balance simulations, selected browser test suites and fresh-start end-to-end smoke at desktop and phone, verify other games start. Run API tests with isolated state only; if no DB/browser available, report exactly what was not run. Document all preexisting versus newly introduced failures. Deterministic save/XP/gold/combat parity except for the deliberate confirmed bug fixes; no new gameplay content or schema beyond safe reset necessities. Provide branch/base SHA, git status, files changed, exact test commands/results, before/after bug reproduction, reset and migration safety, simulation tables, screenshots if browser available, risks/limits, unresolved decisions, and M1 recommendation. Include any not tested or assumptions. Keep changes uncommitted in isolated worktree. **Do not commit, push, merge, deploy, use production credentials, or reset actual player progress.** Stop and request Colton's approval before any larger balance change, district expansion, new skills/worlds or production action.
