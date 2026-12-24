# BR-MP-001.1 — staging implementation delivery

Date: 2026-12-24. Branch: `feature/blackroot-multiplayer-staging`. Verified source checkpoint: `e0b17ce5aa39fa6a8b8ffa409f3b6b0dc7ec7a5c`; production/main baseline: `195ba3f`. Original Connected Tribes branch, pending combat, Solana and unrelated work remain separate. Final commit/push hash is reported in the session delivery message; no main merge or provider deployment is part of this report.

## Readiness levels

| Level | Status |
| --- | --- |
| A — infrastructure implementation | Independent implementation and local checks delivered, including **real PostgreSQL**, signed-cookie/ticket integration, moderation and HTTPS/WSS browsers. Formal deployment sign-off remains conditional on the unrun Docker image smoke and actual provider OAuth/environment checks; do not read this as unconditional readiness |
| B — hosted staging operational | **Not achieved.** No Railway/Vercel staging resources, provider credentials or Internet-connected environment were configured/deployed |
| C — private beta ready | **Not achieved.** Physical devices, separate networks, staffed moderation validation and owner beta approval remain outstanding |

The external blocker did not stop local implementation. Real PostgreSQL was made available through portable temporary binaries rather than deferring all database work. Docker, a hosting account/project and real Google staging credentials remain unavailable. No private credentials were requested in chat or production credentials used for tests.

## Architecture and completed objectives

Railway is the preferred persistent Node host; existing Vercel frontend/auth architecture stays intact. Reuse an isolated compatible Neon staging database for identity and separate online schema when possible, avoiding duplicate databases and a new auth provider. A Railway PostgreSQL online database is optional, not automatically provisioned. The existing Neon HTTP identity adapter cannot accept an ordinary Railway PostgreSQL endpoint unchanged.

- Versioned/checksummed relational migrations, parameterized transactional delta writes, identity/session/social/report/moderation constraints, pool, writer ownership, restart recovery and fail-closed database health.
- Scoped one-use tickets, issuer/socket tester enforcement, real existing signed-cookie verification, bounded authorization with renewal and rotated reconnect tokens, closed/evicted peer guards and hosted dev-bypass refusal.
- Operator-only CLI/API: report/evidence review, account lookup, decisions/history, temporary chat restrictions/suspensions, bans, reversals and retention/audit. Chat defaults off unless configured and staffed.
- Emergency durable disable, deployment drain, liveness/readiness, connection caps, sanitized logs, CPU/memory/simulation/message/auth/DB/reconnect metrics.
- Independent Docker image/config, current Railway IaC template, separate Vercel/Google/Neon setup instructions, secret placement, backup/recovery/rollback and cost/device test plans.
- Existing online social gameplay/artwork/controls retained. No shared combat, trading, gathering rewards, blockchain, offline imports or pending combat merge.

## Verification performed

| Category | Actual result |
| --- | --- |
| Server tests | **25 passed**: foundation plus staging access, configuration, admin denials, sanctions/reversals, renewal, limits, retention and emergency state |
| Real PostgreSQL integration | **10 passed** using actual PostgreSQL **17.7**: migrations/privacy, writer conflict, relational persistence, constraints, rollback, restart, decisions/sanctions/preferences and stopped-database readiness failure |
| Shared/game regression | **57 passed**, including three ticket tests and existing Runebound/hub/Ale/Guild/God's Pit/Lineage tests; deliberate corrupt-save/quota diagnostics are expected passing fixtures |
| Blackroot regression | All **48** existing `test/orc-*.test.cjs` files completed successfully, including v1/v2 saves and gameplay systems |
| TypeScript/builds | Server build and frontend `typecheck:orc` pass; default-disabled and explicit staging-enabled production builds pass; inherited Vite chunk/static-dynamic-import warnings remain |
| Dependency audit | Independent server runtime audit has zero reported vulnerabilities. Root's existing dev-tool advisories remain unchanged; never expose its Vite dev server |
| Railway template | Typechecked against SDK **3.26.0**, no diagnostics. No cloud plan/apply or provisioning performed |
| Browser integration | Two independent Chrome profiles/processes, desktop and mobile emulation: actual signed fixture cookies → ticket → **WSS** → PostgreSQL, both players' movement/chat, private invitation, disconnect/reconnect, server restart, stable IDs/preferences and offline save preservation |
| Responsive/save checks | 1440×1000 and 390×844, resize through landscape/tablet without reload, fixed/floating joystick, chat safe text, copied save byte equality, return to offline inventory |
| Synthetic capacity | 2/4/8/16/32/64/**100** connections, up to seven rooms, PostgreSQL-backed private staging configuration; no recorded auth/DB failures, reconnect succeeded in each sample |

No failed/skipped hosted tests are marked passed. Early test-only syntax/selector issues were fixed before final runs. The browser HTTPS fixture uses a temporary self-signed loopback certificate exception; production code does not disable certificate validation. Fixture identity rows/cookies are synthetic, so Google consent/token exchange remains unrun.

## Evidence and performance

[Browser results](staging-evidence/compiled-browser-validation.json), [PostgreSQL load measurements](staging-evidence/postgres-load.json), [desktop players](staging-evidence/screenshots/compiled-desktop-two-players.png), [desktop chat](staging-evidence/screenshots/compiled-desktop-chat.png), [mobile players](staging-evidence/screenshots/compiled-mobile-two-players.png), [mobile chat](staging-evidence/screenshots/compiled-mobile-chat.png).

Synthetic four-second samples on Windows/Node 24.22.1; Node CPU includes the test driver, not the separate PostgreSQL process. This is neither a production host benchmark nor a soak test.

| Connections | Rooms | Node RSS MiB | DB connections | Mean query ms | Max simulation ms | Outbound bytes/player/s |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2 | 1 | 62.56 | 2 | 1.637 | 0.155 | 5,006 |
| 4 | 1 | 63.72 | 2 | 0.320 | 0.124 | 7,683 |
| 8 | 1 | 66.14 | 2 | 0.285 | 0.092 | 13,355 |
| 16 | 1 | 71.69 | 2 | 0.304 | 0.119 | 25,360 |
| 32 | 2 | 82.07 | 2 | 0.259 | 0.158 | 24,722 |
| 64 | 4 | 109.77 | 2 | 0.242 | 0.201 | 25,447 |
| 100 | 7 | 144.21 | 2 | 0.271 | 0.232 | 24,059 |

100-client sample: ~12.48% of one CPU core in the combined Node driver/server process, ~32ms average connect/join, zero recorded auth/database failures and successful reconnect. Windows timing is coarse; browser callback rates around 60–61fps are headless/emulated measurements, not phone hardware claims. Artificial latency/drop tests from the previous milestone remain historical evidence, not a new hosted-network result.

## Reproduce without hosting

From `server/blackroot`: `npm ci --ignore-scripts`, `npm test`, and `npm run test:postgres` with `BLACKROOT_PG_BIN` set to real local PostgreSQL binaries. `node test/staging-load.mjs` measures the real-database synthetic cases. No production URL is consumed by those fixtures.

The local HTTPS fixture is `server/blackroot/test/https-staging-fixture.mjs`: compile a frontend with staging flags, public endpoint `https://127.0.0.1:4198`, dev login false, and a disposable output directory. Set `BR_STAGING_BUILD` to that directory and start the fixture from the server directory. It reports only its loopback URL and private fixture-file path, not credential values. Then, from root, set `BR_BASE_URL`, `BR_COMPILED=true`, `BR_STAGING=true`, `BR_FIXTURE_FILE` to that private file, and run `node test/blackroot-multiplayer.cdp.mjs`. The driver refuses to inject fixture cookies anywhere except loopback HTTPS. Stop the fixture gracefully and verify its temporary PostgreSQL cluster closes. This is local testing, not a deploy command.

## Remaining blockers and owner setup

1. Approve a spending envelope and private staging publication; no purchase, account activation, billable resource creation or public release is authorized by this implementation delivery.
2. Configure approved Railway project/service, isolated compatible PostgreSQL/Neon identity storage, separate Vercel frontend and staging Google Web OAuth client. Enter secrets only in provider settings/secure environment, never chat.
3. Build/run the Docker image, configure real TLS/WSS/domain/readiness/edge/budgets/backups, and verify real Google sign-in, ticket/renewal, provider restart and backup restore.
4. Execute Chrome/Firefox/mobile Safari/mobile Chrome and physical cross-network matrix, staff moderation, validate procedures and obtain owner beta acceptance.

Exact account URLs/tiers, step-by-step settings and environment placement: [Railway](RAILWAY_SETUP.md), [Vercel/Google/Neon](VERCEL_STAGING_SETUP.md), [authentication](AUTHENTICATION_INTEGRATION.md), [PostgreSQL/backup](POSTGRESQL_INTEGRATION.md). No credentials or paid resources exist merely because templates are present.

[Hosting cost estimates](HOSTING_COST_ESTIMATES.md) distinguish private testing/10/50/100 peaks from continuous concurrency. Bandwidth can dominate: the illustrative 100-player continuous case is hundreds of dollars/month, not the old compute-only estimate. Monitor actual provider usage before raising capacity.

## Combat and next milestone

The [existing combat contracts](COMBAT_INTEGRATION_CONTRACTS.md) remain type-only and cover the intended basic/Q/W/E/R intentions, targeting and event boundaries. Actual v0.18 rules/loadouts/cooldowns/resources/AI are not assumed remotely complete. Later: agree the real combat resolver → extract server-executable rules → version precise cooldown/resource/projectile/area/status/damage/reward payloads → validate intentions and idempotent rewards → bind presentation → co-op tests. No competing ability engine or shared combat is enabled now.

**Next milestone: complete authorized hosted staging and Level B/C acceptance, not expand gameplay yet.** See [security limitations](SECURITY_VALIDATION.md), [moderation operations](MODERATION_OPERATIONS.md) and [physical-device test plan](PHYSICAL_DEVICE_TEST_PLAN.md). Production and unrelated game branches must remain unchanged.
