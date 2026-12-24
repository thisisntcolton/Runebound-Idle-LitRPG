# BR-MP-001 architecture and repository audit

Historical foundation architecture. For current relational persistence, private staging controls and deployment gates, see [staging infrastructure](STAGING_INFRASTRUCTURE.md).

## Selected baseline (2026-12-24)

`origin/main` and the live `/api/version` both report `195ba3f` (Runebound production merge). This branch starts there, not from an unrelated working directory or the branch with the highest version number. Root checkout `feature/idlehub-solana-genesis` has unrelated modifications and untracked work; these were neither copied nor changed.

Production contains Blackroot v0.16 Blood and Borders. `feature/blackroot-v017-age-of-adventure` has three independent commits through `8e524a3`, based on `86edccc`: adventure movement, interaction and presentation changes. They are not imported. The remote `feature/blackroot-art-of-war` tip `41daff2` is already in production ancestry and its documentation calls itself v0.13; this does **not** establish that the independently developed v0.18 Q/W/E/R overhaul exists remotely. Multiplayer does not edit Player, MainScene, combat, equipment, save or world simulation modules. The only offline entry change selects a separate scene when explicitly enabled and requested.

The historical README/roadmap mentions v0.8.8a/v0.8.9; those are historical intent, not the current source baseline. Future v0.17/v0.18 integration must reconcile actual code rather than those version labels.

## Infrastructure inventory

- Vite multi-entry frontend, Phaser 3 / TypeScript Blackroot. `main.ts`, `MainScene`, `Player`, `Joystick`, terrain/art and animation loaders are existing integration boundaries.
- Offline save is `orc-village-v1`; SaveSystem migrations, inventory, equipment, timers and progression remain unchanged. No online module imports SaveSystem.
- Legacy Idle Realms Google authentication uses signed HttpOnly `rb_session`, `/api/auth/*`, `/api/me`, Neon users and private Runebound cloud saves. Neon credentials remain on Vercel.
- Connected Worlds branch `3c73d74` adds separate Supabase account infrastructure and planned cloud-save boundaries, but no authoritative room server. It is unmerged. No safe automatic identity mapping exists between that UUID system and legacy accounts. Do not merge its hub/UI/auth changes merely to make this feature work.
- No existing Blackroot WebSocket, multiplayer room, movement replication or online progression implementation was found in these branches.
- Vercel functions remain ticket issuers, not persistent socket hosts. Existing other-game entry points, package lock and build configuration are untouched. The sole shared deployment-config change disables automatic deployments for this exact feature branch, preventing the authorized push from publishing a preview. Main/other branches are not disabled.

## Decision

Independent Node >=22 TypeScript service, `ws` transport, shared typed protocol and collision/movement functions. Existing Phaser character artwork and walk frames render online peers. A separate social instance reuses the existing village ground painter and tree artwork/positions with explicit immutable collision footprints. It is an isolated Ironwood meeting clearing, not a claim that the entire village/wilderness has become networked.

Colyseus is appropriate for larger room lifecycle/schema needs and was evaluated against its [server and Phaser guidance](https://docs.colyseus.io/server). For this intentionally small state (16 positions plus social events), `ws` keeps the server independently deployable with two runtime dependencies and explicit contracts. This trades framework support for owning room lifecycle, validation, interpolation, rate limiting and tests. Revisit Colyseus before authoritative shared enemies or multiple server processes; do not grow a distributed room framework here.

Alternatives: polling cannot meet movement requirements efficiently; WebRTC peer authority would not satisfy server-owned state; Socket.IO adds another protocol/runtime without a current need. No Redis, Kubernetes, cross-process matchmaking or microservices are introduced.

## Runtime boundaries

```text
Vercel Google session -> same-origin short-lived ticket -> independent WSS host
                                                      -> room simulation (20 Hz)
Phaser inputs (20 Hz) -> validate intent -> collision -> snapshots (10 Hz)
                                                      -> separate durable store
```

The production ticket uses server-only HMAC secret, 60-second audience and one-time identifier, validated and persisted as consumed before welcome. The socket sends credentials as its first message, never URL query parameters. Reconnection uses rotated, random opaque tokens stored as hashes server-side and sessionStorage client-side. Local development login is loopback-only, explicitly configured and never allowed in production.

The service owns position, speed, direction, facing, room membership and chat permissions. Clients cannot submit XP, inventory, damage, village state, absolute positions or unsupported combat events. Rooms are ephemeral; durable identity, moderation and expiring reconnect sessions survive restarts. On restart a client safely returns to the lobby; it can join a new room. No online economy exists in this milestone.

Production persistence uses an isolated PostgreSQL singleton row and advisory single-writer lock. This is deliberately limited to one authoritative process, not horizontal scaling. Local development uses an atomic-renamed JSON file. Neither mode uses player local saves or the existing Runebound save tables. There is no verified Supabase/legacy account linking in this branch.

## Initial limits

16 players per room (configurable downward), 64 rooms, 1024 socket ceiling, 4 KiB messages, 128 KiB slow-consumer ceiling, bounded pending dispatch, input watchdog, 5-second unauthenticated timeout, heartbeat, stale-session and empty-room cleanup. Maximum-room/socket values are safeguards, not demonstrated capacity. Production host, authenticated deployment and physical devices require separate acceptance.
