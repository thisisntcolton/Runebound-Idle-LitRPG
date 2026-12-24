# Production checkpoint — infrastructure only

Owner authorized deployment on 2026-12-24 after staging implementation delivery. Merge only verified `feature/blackroot-multiplayer-staging` checkpoint `d8ad63d`; no unrelated or pending combat branches.

Previous production/main: `195ba3ff77e15528f22d906b8b9d9913f7fac69b`; previous Vercel deployment `dpl_AtDh4CfJoNn4xpaixFVp3mKtoJtB`.

This publishes the repository/infrastructure checkpoint, **not hosted multiplayer**. On Vercel production/main, Vite forces multiplayer/development-login off and the ticket route returns 503 before identity/database access, even if enable variables are set. Other build inputs and game entry points remain unchanged. Staging branches retain their separate configuration and Git deployment guards.

No Railway resources, billable services, hosted multiplayer database, schema migration, real Google staging setup or physical-device testing is performed. Existing Blackroot single-player presentation/gameplay remains the same; v0.17/v0.18 branches are not included. Multiplayer setup remains the owner's next task; see [staging report](STAGING_VALIDATION_REPORT.md).

Save rollback safety: no changes to offline save keys, migrations, progression or existing game systems; no production DB writes/migrations from the disabled ticket route. Promote the previous Vercel deployment or use a normal `git revert -m 1 <release-merge>` and redeploy, without resetting player saves or force-pushing main.

Final commit, production deployment and live smoke results are recorded in the session delivery response. Existing staging test evidence remains in its reports; release verification reruns the build, typecheck and relevant regressions. Main-release guard is the only behavior change beyond the verified feature checkpoint.
