# Blackroot — Connected Tribes (BR-MP-001)

Staging successor: [BR-MP-001.1 infrastructure and validation](STAGING_VALIDATION_REPORT.md). The checklist below records the original foundation checkpoint; relational PostgreSQL, authentication renewal and operator capabilities on this branch are documented in the staging reports.

Branch: `feature/blackroot-connected-tribes`. Production baseline: `195ba3f`.

An optional, separate online social clearing. Single-player remains the default and does not depend on authentication or a server. No local economy or save is imported online. **Not production deployed.**

See [architecture/audit](MULTIPLAYER_ARCHITECTURE.md), [protocol](NETWORK_PROTOCOL.md), [persistence](ONLINE_PERSISTENCE.md), [combat contracts](COMBAT_INTEGRATION_CONTRACTS.md), [security](SECURITY_MODEL.md), [hosting/setup](HOSTING_AND_DEPLOYMENT.md), [roadmap](MULTIPLAYER_ROADMAP.md), [assets](ASSET_REQUESTS.md), and [validation](VALIDATION_REPORT.md).

## Implementation checklist

| Requirement | State |
| --- | --- |
| 001.1 architecture | Audited and selected; no pending branches imported |
| 001.2 authority | Implemented; real WebSocket automated checks pass |
| 001.3 modes | Separate online scene; copied save unchanged; return to single-player verified |
| 001.4 entrance | Build flag, account/local login, lobby and explicit offline return verified |
| 001.5 rooms | Public/private, capacity, ownership, cleanup implemented |
| 001.6 synchronization | Prediction/reconciliation/interpolation; independent desktop/mobile browser movement verified |
| 001.7 identity | Legacy-account ticket adapter and durable online character; local development accounts |
| 001.8 interactions | Profile, owner invitation, mute/block/report implemented |
| 001.9 chat | Room/system chat, server validation and retained reports implemented |
| 001.10 persistence | File local store; PostgreSQL adapter; restart/session tests pass; real DB validation pending |
| 001.11 combat | Contracts only; no shared combat or competing ability engine |
| 001.12 visits | Contract only; read-only demonstration deferred to BR-MP-002 |
| 001.13 responsive | Keyboard, fixed/floating joystick, chat, resize/orientation and offline return verified; physical hardware unrun |
| 001.14 security | Automated origin/ticket/session/message/permission/race/storage-failure checks pass; staging/audit still required |
| 001.15 performance | Local 2/4/8/16/32/64 clients and simulated 50/100/200ms RTT measured; not production capacity proof |
| 001.16 hosting | Independent service, config/Docker/database templates, cost comparison and rollback documented; not deployed |
| 001.17 artwork | Existing Gruk/tree/ground assets reused; no replacements |
| 001.18 validation | Server/ticket regressions, 48 existing Blackroot suites, 56 shared/game tests, typechecks/builds and real browsers pass; see explicit unrun gates |

Local implementation is demonstrated, not production approval. Latest delivery hash and push outcome are reported in the session delivery message (a commit cannot record its own hash). No main merge, public deployment or paid services. Baseline and pending combat branches remain preserved.
