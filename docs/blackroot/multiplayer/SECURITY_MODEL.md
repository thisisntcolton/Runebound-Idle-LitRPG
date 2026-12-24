# Security and moderation model

## Trust boundaries

Single-player saves are unverified and are never online authority. Production authenticates the existing Idle Realms session on Vercel, looks up that user server-side and issues a scoped one-use ticket. A server-only secret signs it; the socket host receives neither browser cookies nor database credentials for the legacy account service. The ticket expires after 60 seconds. Consumed IDs are durable. Identity, display name and character ID are never supplied by a movement/chat message.

Local development login requires an explicitly set test password, valid test name and exact allowed Origin. It binds only to loopback and refuses non-loopback host/origin configuration. Production startup refuses development login and requires HTTPS frontend origin plus dedicated PostgreSQL. It must sit behind a WSS/TLS endpoint. A test password committed in automated test fixtures is not a production credential and is not a default.

Opaque reconnect tokens are random, hashed at rest, short-lived (24h default), rotated on authentication and revoked on logout/fresh login. Parallel authentication is serialized across sockets. The newest account connection evicts the prior one; no user can have two active actors. The client clears expired identity and presents login rather than trapping the player in an inaccessible lobby. Use short room reconnection grace; the server still validates the session on every mutation.

## Validation and limits

Exact WebSocket/HTTP Origin, bounded HTTP bodies and timeouts, 5s auth timeout, 4KiB WebSocket payload limit, binary rejection, bounded dispatch queue, wire/message/per-action rate limits, heartbeat and slow-consumer disconnect. IP keys use the socket remote address, not untrusted forwarded headers. A shared reverse proxy can therefore hit the conservative per-IP limit; configure provider edge limits and trusted proxy IP handling deliberately before larger deployment. Do not simply trust arbitrary `X-Forwarded-For`.

Increasing sequence, finite bounded vector, no absolute positions or extra input fields, server speed/clock/bounds/obstacles, stale-input watchdog, capacity, active membership, private-room code/owner checks. Unsupported combat, inventory, trading and world-state claims are rejected. Errors expose short codes, not stack traces or provider failures. Admin/moderation APIs are not exposed to players.

Chat is rendered through DOM `textContent`; HTML-like input remains literal text. Maximum 240 characters; at least 750ms between sends, ten per 15s. Mute/block preferences are server-persisted and filter subsequent messages from those players. They are not a promise to hide world actors or erase prior visible conversation. Reports require a present peer and a bounded reason, capture up to ten of that peer's recent lines and persist before acknowledgement. Three reports/minute, 30-day age limit and 10,000 retained-record cap.

Ordinary chat history is bounded to the latest 50 lines in memory per active room and is not replayed to new joiners. Report evidence alone is durable. Logs contain service lifecycle and generated actor IDs, not email, passwords, bearer tokens or message contents. No voice chat, analytics identity harvesting or automatic punishment is introduced.

## Demonstrated checks

Real-socket tests cover origin refusal, authentication/version/signature/replay refusal, membership/capacity/private permissions, diagonal/boundary/collision behavior, teleport/extra-field rejection, chat limits, mute/block/report persistence, malformed/oversized/unknown messages, flooding, duplicate sessions, expired resume, restart recovery, mode disable and fail-closed persistence. Independent browser tests demonstrate safe text rendering, actual movement/chat and unchanged local saves. This is not a penetration test or production security certification.

## Remaining limitations / release gates

- No public deployment authorized or performed. Existing root Vite/esbuild/source-map-js dev-tool advisories were observed unchanged by this branch, including a critical network-exposed dev-server advisory. Keep development servers loopback-only; do not publish Vite for multiplayer testing. Dependency upgrades require a separately scoped shared-build review.
- Dedicated PostgreSQL adapter/container and real production Google ticket exchange are not integration-tested in this environment. Mocked identity tests do not substitute for a test account in an authorized staging deployment.
- No automated moderator console or staffed response process exists. Operators must securely inspect the private report store; publish a reporting/contact/retention policy before a public beta. This foundation is not ready for unattended public chat.
- No external DDoS/bot defense, multi-region capacity guarantee, production load soak, TLS/proxy deployment test or independent audit. Add provider edge controls and secret rotation/revocation operations before launch.
- File persistence is local/single-process; PostgreSQL uses one advisory-locked writer and singleton JSONB. Do not run replicas or route private-room membership across independent instances.
- Future combat/economy needs new authoritative rules, transactional ownership and tests. Current cosmetic `gruk` is the only supported appearance; no client equipment ownership claims are accepted.
