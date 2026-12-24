# Hosting, local startup and deployment preparation

For BR-MP-001.1 use [current staging setup](RAILWAY_SETUP.md), [separate Vercel setup](VERCEL_STAGING_SETUP.md), and [readiness results](STAGING_VALIDATION_REPORT.md). The original foundation notes below are retained as history; no public staging has been deployed.

No public deployment, paid provisioning, main merge or production credential use is authorized by BR-MP-001. This branch supplies local implementation and templates only.

The branch's `vercel.json` sets `git.deploymentEnabled["feature/blackroot-connected-tribes"]` to `false` so the requested feature push does not automatically publish a preview. Main and all other branches keep their existing behavior. This exact-branch safeguard follows [Vercel's Git configuration](https://vercel.com/docs/project-configuration/git-configuration); do not remove it until preview publication is explicitly authorized.

## Exact local startup (PowerShell)

Requirements: Node >=22 (tested Node 24.22.1), npm, existing Chrome for the CDP browser check. From the repository worktree:

```powershell
npm ci --ignore-scripts
Set-Location server/blackroot
npm ci --ignore-scripts
npm run build
$env:BLACKROOT_ONLINE_ENABLED='true'
$env:BLACKROOT_CHAT_ENABLED='true' # Local supervised fixture only; hosted default stays off.
$env:BLACKROOT_APP_ORIGIN='http://127.0.0.1:4195'
$env:BLACKROOT_DEV_PASSWORD='<choose-a-local-test-password>'
npm start
```

Keep that terminal running. In a **second terminal at the repository worktree**:

```powershell
$env:VITE_BLACKROOT_ONLINE_ENABLED='true'
$env:VITE_BLACKROOT_SERVER_URL='http://127.0.0.1:8787'
$env:VITE_BLACKROOT_DEV_LOGIN='true'
npm run dev -- --host 127.0.0.1 --port 4195 --strictPort
```

Open `http://127.0.0.1:4195/orcvillage.html`. Settings → Play Online is the optional entrance. `http://127.0.0.1:4195/orcvillage.html?online=1` opens it directly. Use separate browsers/profiles for Alice/Bob with the chosen local password. Create a private world, Get Invitation under World controls, and enter its code in the second browser. Public worlds need no invitation. Open Room chat or Players for social actions. Continue Single-player returns to the offline game. No local inventory is imported.

The existing auth backend is not needed for this local-only fixture mode. Do not expose the development server/password to the Internet. Local login intentionally refuses LAN/public binding. Physical independent-device testing requires an authorized HTTPS staging frontend plus WSS server and real account tickets; it is not achieved by bypassing that restriction.

### Tests

```powershell
# From server/blackroot
npm test
node test/load.mjs
# From repository root (with both local services running)
node test/blackroot-multiplayer.cdp.mjs
node --test test/blackroot-ticket.test.mjs
npm run typecheck:orc
npm run build
Get-ChildItem test/orc-*.test.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
```

The browser test uses the explicit test-fixture password `local-fixture-password-not-a-credential`, so configure the local server to that value when running that automated test; use arbitrary private local credentials for manual development. It launches new temporary Chrome profiles, uses DOM control activation and CDP keyboard/touch, captures screenshots, and never touches personal browser storage. `BR_BASE_URL` overrides its frontend origin. Server tests create/delete their own temp data and use no production credentials.

Optional local PostgreSQL template: set `BLACKROOT_DATABASE_PASSWORD` and run `docker compose up -d` in the server directory. Set `BLACKROOT_DATABASE_URL` to your local database on port 55432, then restart the service. Neither Docker nor a dedicated database was available for validation here. Do not interpret template presence as a passed database/container test.

## Environment variables

| Location | Variable | Purpose |
| --- | --- | --- |
| Vite build | `VITE_BLACKROOT_ONLINE_ENABLED=true` | Opt-in entry and separate scene; absent/false defaults to offline |
| Vite build | `VITE_BLACKROOT_SERVER_URL` | Approved HTTPS service origin (loopback HTTP for local only) |
| Vite build | `VITE_BLACKROOT_DEV_LOGIN=true` | Local fixture login UI; **omit in public builds** |
| Vercel | `BLACKROOT_ONLINE_ENABLED=true` | Permit ticket issuance |
| Vercel | `APP_URL` | Exact canonical frontend origin, existing OAuth setting |
| Vercel + socket server | `BLACKROOT_TICKET_SECRET` | Same random >=32-character secret, never `VITE_` prefixed |
| Socket server | `BLACKROOT_APP_ORIGIN` | Exact HTTPS frontend origin, or loopback local origin |
| Socket server | `BLACKROOT_ONLINE_ENABLED=true` | Permit new sockets; false makes health unavailable |
| Socket server | `BLACKROOT_DATABASE_URL` | Dedicated private online PostgreSQL, required in production |
| Socket server | `NODE_ENV=production` | Enforce public config constraints |
| Socket server | `HOST=0.0.0.0`, `PORT` | Host-assigned listen interface/port, TLS handled by proxy |
| Socket server | `BLACKROOT_ROOM_CAPACITY`, `BLACKROOT_SIMULATION_HZ`, `BLACKROOT_SNAPSHOT_HZ` | Defaults 16/20/10; capacity 2–16, simulation 5–60Hz, snapshots bounded by simulation |
| Local server only | `BLACKROOT_DEV_PASSWORD` | Explicit loopback-only local test password |
| Local server only | `BLACKROOT_DATA_FILE` | Default ignored `data/online.json`; not a player save |

Identity issuer continues using existing legacy session/Neon configuration; the multiplayer server does not need those credentials. Do not merge the unaccepted Connected Worlds auth branch or map its accounts by display name.

## Production/staging configuration template (not deployed)

Build and host the frontend on existing Vercel. [Vercel's WebSocket guidance](https://vercel.com/docs/functions/websockets) directs persistent connections to an external provider; do not run this service as a Vercel Function.

The [Dockerfile](../../../server/blackroot/Dockerfile) builds an independent Node service with `docker build -f server/blackroot/Dockerfile -t blackroot-connected-tribes .`. Supply the server variables above through the host's secret store, not baked into the image. Route HTTPS/WSS `/ws` to the service with connection upgrade support, no socket response buffering, and a suitable idle timeout. Route `/health` for readiness (200 only when enabled/persistence healthy). Expose no database or administration ports. PostgreSQL must be reachable privately or via provider-required TLS. Run only one service instance with this singleton writer. Exercise graceful SIGTERM and allow at least a few seconds to drain.

Before enabling the frontend, test with two real staging accounts: ticket issuance, private room denial/invitation, capacity, movement, chat, report storage, stale token/session revocation, forced network loss/rejoin, server restart, Google session expiry and blocked database writes. Verify offline play with the socket host down. Establish a moderator/report-response workflow and backup policy. These are outstanding staging acceptance tasks, not passed local checks.

## Hosting options and cost planning

Prices reviewed 2026-12-24; verify the selected quote before authorizing purchase. Estimates exclude bandwidth, tax, SMTP, database, backup and extra regions unless stated. No account/service has been created.

| Option | Cost basis and behavior | Fit |
| --- | --- | --- |
| Railway | [Hobby $5 minimum usage, included credit, usage above that billed separately](https://railway.com/pricing); managed public HTTP/WSS service, Git/Docker workflows and regional choices | Straightforward small always-on beta; configure no sleeping and budget/usage alerts; database billed separately |
| Fly.io | [Published lowest-cost regions: shared 256MB $2.19/30d, 512MB $3.69/30d; prices region-dependent](https://docs.fly.io/about/pricing) | Low entry compute; keep a machine running, choose nearby region, add private/managed PostgreSQL and backup costs; operational setup more explicit |
| Render | [Service/database options and current pricing](https://render.com/pricing), [WebSocket support](https://render.com/docs/websocket) | Git/Docker workflow and health checks. Choose paid always-on service; a sleeping/free instance cannot preserve live room connections. Confirm current regional plan/database quote |
| Existing compatible host | No new provider minimum if suitable spare capacity already exists; still needs WSS, private DB, backups and monitoring | Prefer reuse only after verifying runtime, restart and operational ownership |

A planning allowance of **$5–25/month compute** plus the chosen database/backups/egress is an estimate, not a measured invoice. Local 64-client results do not prove an entry-tier host can sustain 64 real players. Node server regions should be close to players and the online database; frontend Vercel edge hosting does not remove game-server latency. Stateful replicas require future room routing/store architecture, not simply raising replica count.

## Rollback

Disable the frontend flag and ticket/server enable flags, rebuild the frontend, stop the new host gracefully, and restore prior frontend/server artifacts independently. Preserve online database backups and offline player saves. Ephemeral rooms restart empty; clients return to the lobby. If restoring an older online DB snapshot, require fresh sign-in to avoid stale session restoration. Never merge this feature into production merely to test the container.

## Physical-device checklist (unrun)

After staging authorization/configuration, use two independent authenticated devices on supported browsers, both on one Wi-Fi and separate networks. Test public/private joining, tapping names, joystick modes, simultaneous chat/movement, keyboard appearance, rotation/fold/unfold, background/foreground, Wi-Fi/cellular changes, interruption/reconnect, stale sessions, logout and single-player return. Compare progression before/after using copied saves. Capture device/browser versions, screenshots, latency and defects. Browser-emulated mobile results are not physical-device acceptance.
