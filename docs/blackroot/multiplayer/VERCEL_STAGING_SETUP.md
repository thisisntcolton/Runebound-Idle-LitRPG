# Separate Vercel frontend and account setup

Existing production/main `195ba3f` is unchanged. The feature's Git deployment guard disables automatic previews for **both** Connected Tribes branches. Do not remove it or publish a deployment without owner authorization. No Vercel project/settings were changed by this task.

## Service/account requirements

| Service | Official account URL | Tier/cost assumption |
| --- | --- | --- |
| Vercel | [Sign up](https://vercel.com/signup) | Reuse existing account; create a separate staging project. Confirm plan eligibility/protection features; no paid upgrade authorized |
| Neon | [Console/signup](https://console.neon.tech) | Reuse compatible account with an isolated schema-only branch/new empty staging database; Free only if its actual quotas fit, otherwise price/approve before provisioning |
| Google Cloud OAuth | [Cloud console](https://console.cloud.google.com) | Separate staging Web OAuth client/project; basic sign-in does not require enabling unrelated billable APIs. No billing account activation authorized |

## Owner configuration sequence

1. Choose a stable staging HTTPS frontend origin and a separate Vercel project, e.g. `blackroot-multiplayer-staging`. Do not link the workspace/CLI to the existing production project. Do not click a final deploy/publish action until approved.
2. Import this repository at `feature/blackroot-multiplayer-staging`, Vite build `npm run build`, output `dist`. Configure only the separate project's selected staging/preview environment. The branch guard prevents Git auto-publication; explicit manual deployment requires approval and confirming the target project ID. A staging project's stable alias is not permission to alter the existing Idle Realms production environment.
3. Set deployment protection/private tester access as supported by the chosen plan; review [Vercel protection](https://vercel.com/docs/deployment-protection). Server-side tester enforcement remains mandatory even if protection is unavailable or bypassed. Do not publish bypass tokens or assume a hidden frontend button secures the socket host.
4. Create/select a **schema-only or empty** Neon staging branch/database; do not copy production users/saves unnecessarily. Keep identity and online state separated by schema in this isolated database. Existing Vercel auth uses Neon HTTP, so a plain Railway PostgreSQL URL is not a drop-in identity backend. [Neon branch management](https://neon.com/docs/manage/branches).
5. Configure an independent staging Google Web OAuth client, consent/testing users and exact callback `<staging-origin>/api/auth/callback`. Do not add redirect URIs to the production client or modify production consent settings. Follow [Google's server-side OAuth setup](https://developers.google.com/identity/protocols/oauth2/web-server).
6. Add server-only secrets and build-time public variables below through Vercel's secure UI, not committed files/chat. Redeploy **only staging** after build-time endpoint changes.
7. After authorized deployment, sign in with an approved test account, inspect your own `/api/me` identity, and configure verified IDs privately on both hosts. Test POST ticket success, uninvited rejection, WSS join and expiry/renewal. Provider redirects/consent are still unrun until these accounts exist.

## Variable placement

| Vercel variable | Value / visibility |
| --- | --- |
| `APP_URL` | Exact staging HTTPS origin — public config |
| `DATABASE_URL` | Compatible isolated staging Neon identity connection — **secret**, not production |
| `SESSION_SECRET` | New staging-only random signing secret — **secret** |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Separate staging OAuth Web credentials — server-only; secret remains private |
| `BLACKROOT_ENV` | `staging` |
| `BLACKROOT_ONLINE_ENABLED` | `true` only after approved staging setup |
| `BLACKROOT_TESTER_IDS` | Verified staging account IDs, match server — private access config |
| `BLACKROOT_TICKET_SECRET` | Match staging socket host only — **secret** |
| `BLACKROOT_TICKET_SCOPE` | `blackroot-private-staging-v1`, match server |
| `VITE_BLACKROOT_ENV` | `staging` — bundled public value |
| `VITE_BLACKROOT_ONLINE_ENABLED` | `true` for approved staging build; false keeps offline-only entrance |
| `VITE_BLACKROOT_SERVER_URL` | Approved HTTPS socket-service origin — bundled public URL |
| `VITE_BLACKROOT_DEV_LOGIN` | Omit/false; staging code also refuses this development UI mode |

The browser never receives DB URLs, cookie/ticket signing keys, OAuth secrets or operator tokens. Railway does not receive the Google client secret or Idle Realms session secret. Offline saves are not uploaded through tickets. Existing local gameplay and other entry pages remain buildable; server downtime must not block Single-player.

Verify correct deployment commit/endpoint, provider callback, new staging cookie scope and production `/api/version` unchanged. Leave other Vercel projects, branches, integrations, production domains and release branches untouched. Owner credentials should be entered only in provider settings or local secure environment configuration.
