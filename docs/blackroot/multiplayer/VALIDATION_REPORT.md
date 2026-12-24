# BR-MP-001 delivery and validation — 2026-12-24

## Outcome and baseline

**Locally functional multiplayer foundation demonstrated. Not production-ready or deployed.**

Feature branch `feature/blackroot-connected-tribes`, isolated sibling worktree `blackroot-connected-tribes`, baseline production/main `195ba3f`. Intermediate commits: `09f371d` authoritative service and audit; `df6fc6f` optional client/social UI and session hardening. Final delivery commit/hash and confirmed remote push are supplied in the session response, avoiding self-referential commit metadata.

The [audit](MULTIPLAYER_ARCHITECTURE.md) records existing Vite/Phaser, Neon/legacy Google auth and unmerged Supabase Connected Worlds infrastructure. No compatible real-time server existed. Production v0.16 is the integration baseline, not the highest-named branch. v0.17 (`8e524a3`), independently pending v0.18, Solana, Runebound and other game work were not merged/overwritten. Historical v0.8 documentation and old v0.13 Art of War text are explicitly distinguished from current branch evidence.

## Implemented

Independent TypeScript Node/`ws` authoritative service; shared pure movement/collision protocol; optional Phaser online scene using existing artwork/joystick; public/private rooms with 16-seat configurable capacity and ownership; identity initialization/nameplates; validated input; prediction/reconciliation/interpolation; room/system chat; public profile selection; owner invitation code; persistent mute/block/report; token rotation, duplicate eviction, reconnect and restart handling; limits/health/logging/graceful shutdown/flags; local file persistence and PostgreSQL adapter; type-only future combat/visitation contracts. No shared combat, rewards, gathering, online economy, arbitrary equipment claims or offline save imports.

## Passed checks

| Check | Result / evidence |
| --- | --- |
| Server TypeScript + real-socket tests | `cd server/blackroot; npm test`: 14 tests pass (including nested foundation cases); no mocks for actual room/movement/chat transport |
| Ticket issuer | Two dedicated tests pass: identity lookup/signature/expiry/sanitization; origin, unauthenticated, unavailable/disabled boundaries |
| Existing Blackroot | All **48** `test/orc-*.test.cjs` files completed successfully: saves/migrations, progression, village, inventory/equipment, survival, combat, narrative, fishing, farming, mobile and related systems |
| Shared/other games | Combined **56** tests pass for Blackroot ticket, Runebound save/presentation, hub adapters, Ale, Guild, God's Pit and Lineage seasons (includes the two ticket tests; do not add them twice) |
| Frontend typecheck | `npm run typecheck:orc` passes |
| Production builds | Default flags off and explicit online-enabled build both pass; existing dynamic-import/chunk-size warnings remain |
| Default-disabled compiled browser | Blackroot starts its real offline HUD even with `?online=1`; no online entry/UI; homepage and all five other game entries return 200 and correct titles, no page errors |
| Actual independent browsers | Two separate Chrome processes/profiles on desktop and mobile emulation; server-backed private world, both named actors, bidirectional movement, chat, disconnect/reconnect and offline return all pass |
| Copied saves | Online preserves copied `orc-village-v1` JSON byte-for-byte; returning offline loads existing inventory (wood 1234); v1/v2 migration fixtures pass separately |
| Responsive | 1440×1000 desktop; 390×844 touch; resize/orientation without reload through 844×390, 768×1024, 1024×768 and back; fixed/floating joystick both move; no horizontal document overflow |
| Safety rendering | HTML-like chat is literal text, no injected image/script handler executes; normal DOM text rendering |
| Dependencies | New independent server package audit: zero vulnerabilities. Existing root package: 3 unchanged advisories (Vite critical, source-map-js high, esbuild moderate); no root dependency upgrade in this scope |

Expected malformed-save/storage-failure diagnostics in existing Runebound tests are deliberate fixtures; their assertions pass. Initial browser automation selector/capture issues were corrected; a real floating-joystick missing safe-area anchor was fixed in the online scene without modifying offline systems. Final dev and compiled browser runs both pass with no page exceptions. Browser UI controls use DOM activation; movement uses real CDP keyboard and touch events.

## Mandatory two-client demonstration

Performed twice (development and compiled online-enabled build), each on desktop and touch emulation:

1. Alice signs in with loopback test identity, creates private world and retrieves invitation.
2. Independent Bob signs in and joins by code.
3. Both receive/render two named actors.
4. Alice moves using keyboard or touch joystick; Bob receives changed authoritative position/facing/movement.
5. Bob moves independently; Alice observes it.
6. Room chat messages are sent from each UI and observed by both.
7. Alice's actual socket closes; client reconnects with rotated session and rejoins the same world.
8. Both continue receiving two-player snapshots; offline save bytes remain unchanged.
9. Resizing, alternate joystick mode and single-player return preserve the existing inventory.

Identity/private/public permission/capacity, moderation persistence and backend attack rejection have additional real-socket automated coverage. Synthetic load alone is **not** the basis for claiming multiplayer functional.

## Browser evidence

- [Development browser results](browser-validation.json), [compiled browser results](compiled-browser-validation.json).
- [Desktop players](screenshots/compiled-desktop-two-players.png), [desktop chat](screenshots/compiled-desktop-chat.png).
- [Mobile players](screenshots/compiled-mobile-two-players.png), [mobile chat](screenshots/compiled-mobile-chat.png).
- [Reproducible browser driver](../../../test/blackroot-multiplayer.cdp.mjs).

Nameplates belong only to online players; NPC behavior/art is untouched. Mobile chat collapses to preserve movement space. Screenshot text/identities are synthetic test fixtures, not real accounts.

## Performance and network evidence

Windows, Node 24.22.1, one local authoritative process, three-second samples, synthetic real WebSocket clients. CPU samples are coarse Windows process-time measurements and include the test driver in the same process; a printed zero is timer granularity, not zero CPU work. This is a short local sample, **not a soak test or production host benchmark**.

| Connections | Rooms | Approx RSS MiB | Outbound bytes/player/s | Max measured simulation ms |
| ---: | ---: | ---: | ---: | ---: |
| 2 | 1 | 63.70 | 5,057 | 0.14 |
| 4 | 1 | 65.90 | 7,723 | 0.22 |
| 8 | 1 | 62.94 | 13,354 | 0.11 |
| 16 | 1 | 68.38 | 25,525 | 0.13 |
| 32 | 2 | 78.81 | 24,888 | 0.17 |
| 64 | 4 | 97.05 | 25,798 | 0.25 |

At 64 connections this local process measured ~14% of one CPU core, ~31ms average connection/join and ~17 inbound intents/player/s; requested input cadence was 20Hz, affected by Windows scheduling. Snapshot counts include warm-up; use the recorded raw sample and do not infer exact simulation frequency from those totals. Browser frame callbacks measured approximately 60–61fps in headless emulation; this is not a mobile hardware FPS claim.

Artificial two-way relay delays of 50/100/200ms RTT, ±10ms per-direction jitter and one dropped **application snapshot** in 25 demonstrated observed movement and successful reconnect. Recorded room round trips were approximately 63–110ms, 122–140ms and 204–247ms respectively. This is not true TCP packet-loss emulation or an Internet test. No claim of production scalability follows.

[Raw load/network results](performance-validation.json), [measurement driver](../../../server/blackroot/test/load.mjs).

## Unrun / incomplete / blocked external acceptance

- Real PostgreSQL adapter integration, backup/restore, schema permission checks and Docker build/start: no Docker, psql or dedicated test DB available. Local file persistence, graceful restart and failure tests pass; PostgreSQL is typechecked only.
- Real Google-authenticated ticket exchange and public WSS/TLS/proxy environment: no staging deployment authorized/provisioned. Ticket tests use injected identity fixtures, while browsers use an explicitly loopback-only dev login. No production credentials used.
- Physical devices, cross-network clients, keyboard occlusion/foldables, real Internet packet loss, extended soak, production capacity/security audit: unrun. See [physical-device checklist](HOSTING_AND_DEPLOYMENT.md#physical-device-checklist-unrun).
- Moderation report storage exists, but a staffed moderation process/console/contact policy is not supplied. Public chat must not launch unattended.
- Read-only village demonstration is deliberately deferred to BR-MP-002, requiring authoritative villages. Future gameplay/combat/economy is contract-only and excluded by scope.

## Delivery instructions, costs, assets and next milestone

[Hosting and setup](HOSTING_AND_DEPLOYMENT.md) contains exact two-terminal commands, every environment variable, optional PostgreSQL/Docker templates, WSS and Vercel separation, provider comparison and rollback. Planning estimate: $5–25/month initial compute plus database, backups and bandwidth, subject to actual host quote; nothing purchased. Prefer an existing compatible host or a small always-on managed Node host after explicit authorization. No root package/build or other-game runtime was changed. The sole deployment-config change disables automatic Vercel deployment for this exact feature branch, leaving main/other branches unchanged and preventing an unauthorized public preview on push.

No new artwork is necessary; [asset contract](ASSET_REQUESTS.md) documents existing Gruk dimensions/frames/anchors and deferred cosmetic requests. The [combat contract](COMBAT_INTEGRATION_CONTRACTS.md) preserves v0.18 integration without replacing its engine. [Security](SECURITY_MODEL.md) covers authority, retention, remaining limitations and release gates.

Recommended next development milestone is **BR-MP-002 Village Visitation**, after local foundation acceptance. Before a public beta, complete the explicit staging/database/auth/moderation/physical-device gates. No main merge or production deployment is part of this delivery.
