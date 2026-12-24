# Connected Tribes protocol v1

Source of truth: [`shared/protocol.ts`](../../../server/blackroot/shared/protocol.ts). JSON text messages over `/ws`; binary and >4096-byte messages are rejected. Origin must exactly match the configured frontend. Public production requires WSS at the reverse proxy. No credentials in URL query strings.

| Client message | Contract |
| --- | --- |
| `auth` | First message within 5s; protocol `1`, one-use signed `ticket` OR opaque `resume` |
| `rooms` | Discover public instances only; names, IDs, capacity, active owner |
| `join` | `public` (optional public room ID), `create-private`, or `private` with invitation code |
| `leave` | Remove membership and persisted room hint |
| `input` | Increasing integer `seq`, bounded finite normalized intent `x,y` in [-1,1]; extra fields rejected |
| `chat` | 1–240 characters, no controls; server stamps identity/time/message ID |
| `social` | mute/unmute/block/unblock/report, visible room peer ID; report reason 3–300 chars |
| `invite` | Only active private-room owner may retrieve the invitation code |
| `logout` | Revoke reconnect session and disconnect |

Server messages: `welcome`, `rooms`, `joined`, `left`, `snapshot`, `chat`, `invite`, `social`, structured `error {code,retryable}`. The client maps errors to readable status text. Codes distinguish unavailable service, invalid/expired identity, version mismatch, invalid/full rooms, invalid input, denied invitation, chat flood and persistence failure. Chat is room-local; join/leave announcements use a system identity.

## Movement

20 Hz configurable simulation, 10 Hz configurable snapshots (clamped to simulation rate), client input at 20 Hz target rather than rendering frame rate. Windows timer granularity yielded roughly 16 input messages/s in synthetic measurements; this is measured behavior, not a hidden claim of exact frequency. Rendering stays at normal browser cadence.

Server applies the latest validated direction to its clock, normalizes diagonals, clamps dt and bounds, and resolves immutable tree footprints by axis. Input expires after 350ms without an update. No absolute position, speed, inventory or experience is accepted. A snapshot contains tick, server wall time, room capacity/ownership, and named players with authoritative position, facing, movement, connection state, fixed supported appearance and sequence acknowledgement.

Client predicts using the shared pure movement function, replays unacknowledged intents over authoritative corrections and blends small corrections. Remote samples render approximately 110ms behind arrival with interpolation. It is a foundation, not rollback netcode; long stalls produce correction and the authoritative server wins. Slow consumers over 128KiB queued are disconnected. Browser load/FPS measurements and artificial latency conditions are in the validation report.

## Lifecycle

Private invitation codes contain 96 bits of randomness, never appear in public discovery, and remain valid only for the room lifetime. The owner can share the code; there is no hidden unfinished friends API. Ownership transfers to the next connected member when the owner leaves. Room membership is removed on socket close; its reconnect hint is retained. Empty rooms expire after approximately 30–40s (30s threshold, 10s maintenance). Heartbeats remove dead sockets on the next failed interval. Membership/online `connected` presence is snapshot-driven; stale rendered actors are removed or cleared on close.

Resume tokens rotate on every successful authentication. A new login invalidates older sessions for that account and evicts its previous socket. Authentication serializes across clients to prevent races. On a process restart, identity/moderation/session ownership persists but ephemeral worlds do not: the restored client returns safely to the lobby and rejoins a new instance. No combat/world rewards are recovered or invented.

Unknown/future combat, gathering, trading and save messages are rejected. New gameplay requires a protocol version review, not permissive arbitrary messages.
