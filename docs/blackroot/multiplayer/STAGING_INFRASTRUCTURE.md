# BR-MP-001.1 — infrastructure inventory and checklist

Verified source: `e0b17ce` on `feature/blackroot-connected-tribes`; production/main: `195ba3f`. New isolated branch/worktree: `feature/blackroot-multiplayer-staging` / `blackroot-multiplayer-staging`. No v0.17/v0.18 combat, Solana, other-game or uncommitted root work is imported. The original foundation report remains historical; this report supersedes its untested-PostgreSQL/operator-tool limitations.

## Architecture selection

Existing Vercel/Vite frontend and Idle Realms Google account flow → same-origin scoped ticket → one persistent Railway Node service → private PostgreSQL schema. No new auth provider, Redis, distributed room framework or gameplay expansion.

**Prefer reuse of an isolated Neon staging branch for both legacy identity tables and `br_online` schema.** Existing Vercel identity code uses the Neon HTTP driver, which cannot simply be pointed at Railway's ordinary PostgreSQL socket. The multiplayer service uses standard `pg` and can connect to that same isolated Neon branch. This avoids an unnecessary second database and changes to unrelated authentication consumers. An independent Railway PostgreSQL database remains an option for online state if co-location is worth the extra database; legacy identity still needs its compatible staging database unless separately adapted.

| Component | Inventory / suitability |
| --- | --- |
| Phaser scene/protocol | Existing social clearing, movement, prediction and room state retained; no shared combat/rewards |
| Authentication | Existing signed HttpOnly Idle Realms cookie + database user lookup; staging ticket scope and tester allowlist on issuer **and** socket host |
| Persistence | Prototype singleton row superseded by versioned private relational tables, atomic parameterized delta commits, writer lock and bounded pool |
| Local file store | Development only; staging/production startup cannot use it |
| Dev login | Loopback development only; hosted configuration rejects it; staging frontend omits it |
| Moderation | Restricted CLI/API, report decisions/history, sanctions/reversals/audit and retention implemented |
| Monitoring | `/live`, `/ready`, operator-only metrics, sanitized lifecycle/error logs, provider monitoring runbook |
| Deployment | Docker, current Railway IaC template and separate Vercel setup; no resources applied/deployed |
| Credentials | No Railway/Vercel/Google/staging DB credentials configured in this session; no private values requested in chat |
| Tooling | Real isolated PostgreSQL 17.7 ran from temporary portable binaries; Node 24.22.1. Docker and physical hardware unavailable |

## Checklist

| Requirement | Implementation / outstanding acceptance |
| --- | --- |
| BR-STG-001 audit | Complete; baseline/account/database/deployment boundaries verified |
| 002 architecture | Railway preferred for Node; reuse Neon staging where appropriate; priced assumptions documented |
| 003 PostgreSQL | Real database integration passes; backup/hosted restore drill still required |
| 004 authentication | Actual signed-cookie verifier, ticket and renewal tested locally; real Google consent/callback hosted test unrun |
| 005 deployment | Docker/IaC/env/readiness/migrations/shutdown supplied; IaC typechecked; Docker build unrun |
| 006 Vercel | Separate staging setup and endpoint flags supplied; no project created or production settings changed |
| 007 security | Local protocol/auth/moderation/DB checks pass; not a security certification or provider-edge test |
| 008 moderation | CLI, sanctions, reversals, decisions and retention implemented; operator staffing approval required |
| 009 operations | Metrics/health/drain/disable/logs/runbooks supplied; hosted alerts unconfigured |
| 010 private access | Server-enforced testers, 16 seats/room, configurable global cap; public beta remains disabled |
| 011 connectivity | Local HTTPS/WSS browsers and restart verified; Internet/physical/cross-browser matrix unrun |
| 012 load/cost | Real-PostgreSQL synthetic 2/4/8/16/32/64/100 connections measured; no production capacity claim |
| 013 combat | Existing type contracts preserved, integration sequence documented; no combat branch merge |
| 014 regression | See [validation report](STAGING_VALIDATION_REPORT.md) for exact results and unrun categories |

All provider creation, billable resources, production changes, main merge and multiplayer publication still require the owner's explicit authorization. Feature-branch Git deployments are disabled to avoid publishing on push.
