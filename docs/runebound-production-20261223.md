# Runebound — A Realm Reimagined production release

## Authorization and scope

The user authorized production deployment of checkpoint `4e96e6fa1efbbda4271325b0eb9d2ee60ec0b35c`, deferring creative acceptance and physical-device testing to live beta feedback. This supersedes the earlier review-only authorization; those historical validation records remain unchanged.

The latest remote main and the live production endpoint both reported `86edcccf5adb6b3996de22cf92778001cc525203`. Main is an ancestor of the checkpoint. An isolated `release/runebound-reimagined-production-20261223` worktree was created from that exact main and merged only checkpoint `4e96e6f`, without conflicts. No pending Guild, Lineage, Blackroot, connected-worlds, Solana or release-integration branch was merged.

The application tree is identical to the verified checkpoint. Release-only additions are this deployment/rollback record and a bidirectional rollback regression. Gameplay, save code/data, APIs, other-game source, dependencies, build settings and Vercel routing are unchanged from the previous production commit.

## Recorded rollback target

- Previous production Git commit: **`86edcccf5adb6b3996de22cf92778001cc525203`**.
- Previous Vercel deployment: **`dpl_6hL7B1RuwXHDSo2iEvy61egkxBbZ`**.
- Previous immutable deployment URL: <https://runebound-idle-lit-ccmrssfjh-thisisntcoltons-projects.vercel.app>.
- GitHub production deployment record: `8749178670`, status `success`.
- Production alias: <https://runebound-idle-lit-rpg.vercel.app>.

The old and new Runebound save key remains `runebound-save-v1`, schema version 1. Other games' loaders and keys are unchanged. The unrelated Lineage v6 development/migration branches are excluded, so their separate rollback restrictions do not enter this release.

The new [rollback test](../test/runebound-production-rollback.test.mjs) loaded an old-production save in the candidate, advanced existing gold/items/XP, reopened it with the exact old production loader, saved again and reopened it in the candidate. Semantic equality checks preserved inventory/equipment/enchants, activity progress, furniture, egg timers, discovery and quest records, Masteries, town/resident/legacy records, expeditions and Era II state. Only an in-memory localStorage was used; no real player or backend data was modified.

If a critical regression appears after promotion, restore the recorded immutable Vercel deployment to the production alias. An alternative Git-based rollback is a normal revert of the production merge using its mainline parent (`git revert -m 1 <production-merge-commit>`), followed by the standard main-branch production deployment. Do not reset, force-push, clear browser storage or roll back database contents. Saves written during this presentation-only release remain readable by the previous loader.

## Final production preflight

| Check | Result |
|---|---|
| Production build | Passed; existing chunk-size/static-dynamic import warnings only |
| Blackroot and Ale typechecks | Both passed |
| Runebound presentation/save/cloud + bidirectional rollback | 13 tests passed |
| Content / skills / reachability audits | Passed; 0 problems/unreachable/undiscoverable |
| Other-game unit regressions | 70 passed |
| Blackroot save, viewport and production regressions | All three suites passed |
| Isolated gameplay browser flows | 20 groups passed; no page errors |
| Native Chromium route/subview checks | 292 passed, native touch passed, 0 failures/errors; regenerated 93 QA captures outside the repository |
| Compiled production preview | All five hubs, old-save reload and all six unrelated entry pages passed |
| Scope comparison | No gameplay/save/API/other-game/dependency/build/routing changes |

Before promotion, live `/api/version` confirmed the previous production commit; `/api/me` returned 200 with Google configured and no error, public leaderboard/database reads returned 200, town/database reads returned 200, and unauthenticated `/api/save` correctly returned 401 `not_signed_in`. These checks do not claim a completed Google login or authenticated cloud-save write; no production account was used.

## Deployment and post-deployment verification

Deployment uses the existing **GitHub main → Vercel Production** integration, not a project/environment reconfiguration. The deployment commit must have mainline parent `86edccc` and feature parent `4e96e6f`. The final reported live Git commit and Vercel deployment ID are read from `/api/version` after Vercel reports successful production deployment.

Post-deployment acceptance checks:

1. Production `/api/version` reports the pushed merge commit, `branch: main`, `target: production`.
2. Homepage and Runebound plus Orc Village, From Ale to Empire, Lineage, God's Pit and Adventurer's Guild entry pages return correctly and boot without uncaught browser errors.
3. Runebound shows the reimagined five-hub interface, loads an isolated copied version-1 save, preserves it across reload and loads its artwork.
4. Session, leaderboard/database, town/database and signed-out save-authorization endpoints retain their expected healthy responses.

The final chat/deployment summary records these live results. Physical-device and creative acceptance are deferred to live beta as explicitly authorized. No live player save, production schema, authentication configuration or backend data was intentionally changed by deployment verification.
