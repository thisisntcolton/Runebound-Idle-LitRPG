# Blackroot — Connected Tribes (BR-MP-001)

Branch: `feature/blackroot-connected-tribes`. Production baseline: `195ba3f`.

An optional, separate online social clearing. Single-player remains the default and does not depend on authentication or a server. No local economy or save is imported online. **Not production deployed.**

See [architecture/audit](MULTIPLAYER_ARCHITECTURE.md), [protocol](NETWORK_PROTOCOL.md), [persistence](ONLINE_PERSISTENCE.md), [combat contracts](COMBAT_INTEGRATION_CONTRACTS.md), [security](SECURITY_MODEL.md), [hosting/setup](HOSTING_AND_DEPLOYMENT.md), [roadmap](MULTIPLAYER_ROADMAP.md), [assets](ASSET_REQUESTS.md), and [validation](VALIDATION_REPORT.md).

## Implementation checklist

| Requirement | State |
| --- | --- |
| 001.1 architecture | Audited and selected; no pending branches imported |
| 001.2 authority | Implemented; real WebSocket automated checks pass |
| 001.3 modes | Separate online scene; offline save untouched; browser validation pending |
| 001.4 entrance | Implemented behind build flag; browser validation pending |
| 001.5 rooms | Public/private, capacity, ownership, cleanup implemented |
| 001.6 synchronization | Prediction/reconciliation/interpolation implemented; browser validation pending |
| 001.7 identity | Legacy-account ticket adapter and durable online character; local development accounts |
| 001.8 interactions | Profile, owner invitation, mute/block/report implemented |
| 001.9 chat | Room/system chat, server validation and retained reports implemented |
| 001.10 persistence | File local store; PostgreSQL adapter; restart/session tests pass; real DB validation pending |
| 001.11 combat | Contracts only; no shared combat or competing ability engine |
| 001.12 visits | Contract only; read-only demonstration deferred to BR-MP-002 |
| 001.13 responsive | Existing joystick reused; independent browser validation pending |
| 001.14 security | Origin/ticket/session/message/permission boundaries implemented; hardening tests ongoing |
| 001.15 performance | Load and latency measurements pending |
| 001.16 hosting | Independent Node service, local config; deployment documentation pending |
| 001.17 artwork | Existing Gruk/tree/ground assets reused; no replacements |
| 001.18 validation | Server regression passes; browser, full game regressions and delivery pending |
