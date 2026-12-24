# Online persistence and offline save compatibility

Historical foundation note: the singleton PostgreSQL description below belongs to BR-MP-001. This branch replaces it with tested relational/versioned persistence; see [current PostgreSQL integration](POSTGRESQL_INTEGRATION.md). Offline-save separation remains unchanged.

Offline `orc-village-v1` and every migration in SaveSystem remain unchanged. Online scene construction never instantiates MainScene, SaveSystem, economy, combat, rewards, survival or offline workers. Enter/exit uses an explicit page navigation so the two loops cannot run concurrently. Online transport does not read or send the browser save. Browser tests compare a copied v2 save byte-for-byte during online play, then use the existing loader after returning to single-player. Existing v1/v2 regression fixtures run separately.

## Durable authoritative fields

- Accounts: opaque authenticated account ID, stable generated character UUID, sanitized display name, supported `gruk` appearance contract, muted/blocked character IDs (500 each maximum).
- Sessions: hash of a random 256-bit resume token, account ID, absolute expiry (24h by default), optional ephemeral room hint. Only the bearer token goes to that authenticated browser's sessionStorage. It is never a local save.
- Consumed signed-ticket identifiers: prevent reuse during their 60s validity, including after restart.
- Reports: server-generated ID, reporter/target UUIDs, reason/time, room ID and up to ten recent target chat lines. Reports are retained up to 30 days with an overall 10,000-record cap; this is not an unlimited moderation archive.

No inventory, XP, currency, offline equipment ownership, enemy rewards or villages are persisted online. Local usernames are explicitly prefixed development accounts and are forbidden by production configuration. Production accounts use the existing legacy Idle Realms authenticated provider identity. The unmerged Supabase foundation is not implicitly linked.

## Local storage

Default `server/blackroot/data/online.json` is ignored. Writes are queued snapshots to a mode-0600 temporary file, then atomically renamed. Invalid existing JSON is a startup error, not an instruction to reset identity data. This file store is for a single local development process only. Keep backups if local test identities matter. Abrupt host power failure and filesystem semantics are not proven by the graceful-restart test.

## PostgreSQL adapter

Production requires `BLACKROOT_DATABASE_URL`, a dedicated private database, and the [schema](../../../server/blackroot/schema.sql). Runtime can initialize the same table idempotently; use an owner/service database role, never an anonymous browser role. The adapter parameterizes JSON writes and acquires a singleton advisory lock, deliberately preventing multiple service processes from concurrently owning this store. It uses at most two pooled connections. Storage failures fail health checks and reject authentication/state mutation; no welcome is sent before persistence succeeds.

The singleton JSONB store is intentionally small-scale. Before persistent economies or horizontal replicas, migrate to normalized accounts/characters/sessions/rooms/reports with transactional room ownership and retained schema-versioned backups. That is not implemented here.

Real PostgreSQL integration and container startup could not be executed in this environment: neither Docker nor psql nor a dedicated test database is available. The adapter is typechecked but **not integration-verified**. Do not use production credentials to fill this testing gap.

## Backup/recovery and rollback

Use managed PostgreSQL backups/PITR or `pg_dump` on this dedicated database. Restore to a separate database first and validate identity, session expiry, ticket consumption and report access before enabling the host. Expired sessions require fresh login; do not restore a player's offline save to repair online state. Room state is intentionally ephemeral after restart.

Feature rollback: disable the server and Vite flags, roll frontend/server independently back to a known compatible protocol, and retain the online database. Never reset `orc-village-v1`, drop existing Idle Realms tables or migrate online values into local saves. A protocol mismatch requires a client refresh/sign-in; it never falls back to trusting local progression.
