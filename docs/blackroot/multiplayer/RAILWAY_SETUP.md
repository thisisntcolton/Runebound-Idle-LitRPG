# Railway setup — owner actions, not yet applied

Preferred Node host: Railway. No account, subscription, service, database or domain was created. Obtain explicit owner authorization for the spend envelope and private staging publication first. Do not use production credentials or deploy this branch to the existing production frontend.

## Provider comparison

| Provider | Evaluation |
| --- | --- |
| Railway | Persistent Node/Docker, HTTPS/WSS ingress, provider logs/metrics and PostgreSQL available. Use an always-on service with sleeping/serverless disabled, one replica and a region close to testers/database. Best initial operational fit. Usage and backups require deliberate budgets/settings |
| Existing compatible host | Prefer reuse if it supplies persistent Node, private DB networking, TLS/WSS, logs, backups and an owner; none configured in this environment |
| Fly.io | Small always-on Machines and regional control; requires more explicit operational/network/database setup. Compare [current resource rates](https://docs.fly.io/about/pricing) before purchase |
| Render | Supports [persistent WebSocket services](https://render.com/docs/websocket), Git/Docker and managed databases. Avoid sleeping/free instances for live worlds; review [plan and regional costs](https://render.com/pricing) |

## Exact account/project sequence

1. Sign up/login at [Railway](https://railway.com/login). Hobby is the proposed minimum always-on personal testing tier; do not activate it until approved. Pro may be needed for team/backup features. See [cost model](HOSTING_COST_ESTIMATES.md).
2. Create/select an approved **separate** `blackroot-multiplayer-staging` project and `staging` environment, not the production project. Creation can be billable: this is an owner authorization gate.
3. Reuse a compatible isolated Neon staging database where possible (identity + online schema), following [PostgreSQL](POSTGRESQL_INTEGRATION.md) and [Vercel](VERCEL_STAGING_SETUP.md). Do not automatically create a second Railway database. If specifically approved, provision independent Railway PostgreSQL for online state and configure backups; it does not replace the Neon HTTP identity adapter by changing a URL.
4. Connect only this repository/feature branch to the server service. Repository root is the Docker context; Dockerfile is `server/blackroot/Dockerfile`. The image copies only server files, runs as non-root and includes compiled migrations. Build locally, when Docker is available, with `docker build -f server/blackroot/Dockerfile -t blackroot-staging .`.
5. Set one replica; start command `node dist/server/blackroot/index.js`; pre-deploy command `npm run migrate`; readiness `/ready`, timeout 90s; disable sleeping/serverless. Set a modest resource envelope/budget alert, no autoscaling. Do not start overlapping writers without the drain procedure below.

   Treat `/ready` as admission/deployment readiness, not process liveness: emergency-off and drain intentionally return 503. Configure uptime alerts against `/live` and ensure provider continuous-health actions do not automatically restart a deliberately drained/disabled writer. If the provider combines these policies, use manual restart during initial private testing and validate the exact policy before admission.
6. Configure the environment table below securely. Railway supplies `PORT`; listen on `0.0.0.0`. No server filesystem volume is required. Keep database access private/provider-TLS secured.
7. After authorization, generate an HTTPS domain in Networking and use its HTTPS origin for `VITE_BLACKROOT_SERVER_URL`; browser upgrades to WSS `/ws`. Verify trusted certificates and upgrade passthrough. Do not expose the Node port directly over plain Internet HTTP.
8. Configure frontend exact Origin and tester IDs, then verify `/live` 200, `/ready` 200, unauthorized Origin/tickets rejected, dev-login 404 and operator metrics require a separate key. Complete the [device/connectivity matrix](PHYSICAL_DEVICE_TEST_PLAN.md).

## Server variables

| Variable | Value / classification |
| --- | --- |
| `NODE_ENV`, `BLACKROOT_ENV` | `production`, `staging` — public configuration |
| `BLACKROOT_APP_ORIGIN` | Exact approved HTTPS frontend origin, no trailing path — public |
| `BLACKROOT_DATABASE_URL` | Dedicated staging PostgreSQL connection — **secret** |
| `BLACKROOT_TICKET_SECRET` | Random >=32 chars, same only on staging Vercel issuer — **secret** |
| `BLACKROOT_TICKET_SCOPE` | `blackroot-private-staging-v1` on both hosts — public config |
| `BLACKROOT_TESTER_IDS` | Comma-separated verified account IDs, match Vercel — private access-control configuration |
| `BLACKROOT_ADMIN_KEYS` | Unique operator-name → random >=32-char key JSON map — **secret** |
| `BLACKROOT_ONLINE_ENABLED` | `true` only for authorized staging; false is the configuration ceiling |
| `BLACKROOT_CHAT_ENABLED` | Initially `false`; true only with approved moderator coverage |
| `BLACKROOT_ROOM_CAPACITY`, `BLACKROOT_MAX_CONNECTIONS`, `BLACKROOT_MAX_ROOMS` | Initial 16, 128, 16; lower global cap for first testers |
| `BLACKROOT_REAUTHORIZE_SECONDS` | Default 900, valid 120–86400 |
| `BLACKROOT_SIMULATION_HZ`, `BLACKROOT_SNAPSHOT_HZ` | Initial 20/10; do not tune without measurements |
| `HOST`, `PORT` | `0.0.0.0`, provider-injected dynamic port |

Never set `BLACKROOT_DEV_PASSWORD` or `BLACKROOT_DATA_FILE` on staging. Never put secrets under `VITE_`. Templates have blank secret values and are not active configuration. Use a secure password manager/provider secret UI; do not paste private credentials into chat.

## Current IaC template

[`.railway/railway.ts`](../../../.railway/railway.ts) is typechecked against Railway SDK **3.26.0**; it has not been planned/applied against an account. It declares a named service-only partial, one replica, Docker path, migration command, branch and readiness. Variables stay provider-managed; no database/domain is automatically requested.

For an owner-managed CLI workflow, copy this template to an isolated operations directory, install the pinned SDK there, install/login with the official Railway CLI, link the approved `staging` environment, and run `railway config plan --file .railway/railway.ts`. Review the concrete plan before authorizing apply. Do not use `--show-values`, include secrets in exported config or apply changes to other services. See [current IaC workflow](https://docs.railway.com/infrastructure-as-code). Old `railway.toml`/`railway.json` were not added: the docs deprecate those for new services and specify a 2027-01-01 cutoff.

## Deploy/restart/rollback operations

- **Redeploy:** back up → authenticated `admin drain` on old instance → verify unready → deploy new image/commit → pre-deploy migration → new readiness → authorized two-client check. Advisory locking intentionally rejects unattended overlap. Keep source auto-deployment disabled until this handoff is operationally controlled.
- **Restart same version:** owner-approved provider restart; identities/preferences survive, ephemeral rooms do not. Clients reconnect to the lobby and rejoin.
- **Disable:** `admin online-off` persists across restart, or set environment flag false. Single-player/frontend stays available. Use chat-off if only moderation coverage is missing.
- **Investigate:** operator metrics + provider logs, check Origin/scope/tester IDs, TLS, DB readiness and resource limits. Never print keys/cookies/database URLs.
- **Rollback:** disable online, retain backups, drain, deploy prior compatible server/frontend to staging only. Schema downgrade needs a tested isolated restore, not dropping tables. Never roll back or reset offline saves.

No provider deployment, container execution, Internet WSS, provider backups or real Google callback has been tested here. Docker is unavailable locally; equivalent TypeScript/build and real-PostgreSQL service tests are not a substitute for the first image smoke test.
