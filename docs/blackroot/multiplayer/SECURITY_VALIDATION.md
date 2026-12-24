# Staging security validation

Local checks support implementation confidence, not a claim of complete security. No hosted penetration test, Internet TLS/proxy verification or public beta occurred.

| Boundary | Evidence / safeguard |
| --- | --- |
| Origin | Exact configured Origin on socket and ticket issuer; untrusted Origin rejected |
| Identity | Existing signed cookie + DB lookup; one-use 60s audience/environment ticket; browser cannot choose authoritative account |
| Tester access | Allowlist checked independently on issuer/socket, including resume and active messages |
| Session | Hashed rotating opaque tokens, bounded reauthorization, same-account renewal, expiry/logout/new-login invalidation |
| Races | Authentication serialized; queued mutations from closed/evicted sockets ignored; one DB writer |
| Private rooms | High-entropy code, authenticated membership, capacity and owner-only code access |
| Movement | Server clock/speed/bounds/collision, finite vectors, sequence and extra-field/teleport rejection |
| Payload/traffic | 4KiB message cap, bounded queue, wire/action/renewal limits, unauth timeout, heartbeat, global connection ceiling |
| Chat/XSS | Server stamps identity; length/control/rate limits; DOM text rendering; chat can be disabled |
| Database | Version/checksum migrations, private schema, parameterized values, uniqueness/FKs, transaction rollback and fail-closed outage |
| Moderation | Separate operator keys, no browser-Origin admin requests, no player admin messages, actor-stamped decisions/sanctions/reversals |
| Local saves | No import/authority; copied save bytes unchanged online; old-save regressions pass |
| Logs/secrets | Short sanitized lifecycle/error codes, no auth payloads/DB URLs/chat bodies; startup/fatal handler avoids raw configuration errors |

Tests include valid-but-uninvited/wrong-scope/expired credentials, forged cookies, replay, access-denied admin attempts, malformed/oversized/unknown messages, spoofed state, concurrent login, room/chat limits, SQL-injection-looking evidence retained as literal data, DB constraint violations, real DB shutdown and recovery behavior, moderation reversals and retention. A localhost HTTPS fixture exercises real browser cookies → ticket → WSS → PostgreSQL and restart; its self-signed certificate exception is guarded to loopback test mode only, not production configuration.

## Remaining limitations / launch gates

- No Google OAuth consent/token exchange, Railway/Vercel deployment, provider certificate/edge/backup test, long soak, independent audit or physical-device run. Those must be performed in the approved environment.
- Existing root Vite/esbuild/source-map-js development-tool advisories remain inherited; do not publish the Vite dev server. Staging serves a static production build plus the independent server. The server package audit is clean; this is not a whole-platform audit.
- The legacy account cookie is stateless; removal of a browser cookie does not immediately revoke an already-authorized socket. Fresh verification is bounded by the configured authorization interval. Online logout/suspension revokes multiplayer access.
- Provider edge protection must rate-limit ticket issuance/handshakes and protect upstream billing. Local per-socket/IP controls are not DDoS protection. Railway may present a shared proxy IP, so the conservative 120 handshakes/minute direct-peer bucket can throttle legitimate reconnect storms; do not trust arbitrary forwarded IP headers to bypass it.
- One authoritative writer/replica only. PostgreSQL lock/drain is intentional; overlapping deployment without handoff fails readiness. Restarts lose ephemeral rooms, not persistent identity/preferences.
- Operator keys grant moderation authority; securely distribute/rotate them and staff reports. No ordinary account has admin access. A CLI is not a staffed moderation service or appeals policy.
- Private authenticated testing does not authorize a public release, paid provisioning or production configuration change.

See [validation](STAGING_VALIDATION_REPORT.md), [moderation](MODERATION_OPERATIONS.md) and [operations/setup](RAILWAY_SETUP.md). Do not label skipped/unavailable hosted checks as passed.
