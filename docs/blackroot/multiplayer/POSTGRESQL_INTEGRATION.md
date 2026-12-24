# PostgreSQL integration and recovery

Runtime: [`postgres.ts`](../../../server/blackroot/postgres.ts); migration ledger/checksums and SQL files in [`migrations`](../../../server/blackroot/migrations). Three versioned migrations create relational identity/social/session/report/moderation tables, emergency control state and report-decision history. Checksums normalize line endings; never edit an applied migration. Add the next migration instead.

## Data and constraints

`br_online.accounts` has unique authenticated account and character IDs, sanitized names, fixed supported Gruk appearance and validated chat preference. Social preferences are account-to-account foreign keys. Sessions have one hashed token per account, expiry, authorization deadline and ephemeral room hint. Used-ticket UUIDs prevent replay. Reports reference known characters and retain bounded evidence/decisions. Moderation actions are append-only application records with reversal references. No XP, currency, inventory, village or offline save is imported.

An owner connection holds an advisory writer lock; another service cannot concurrently own the same database. Pool limit is three (two observed in load tests). Commits are queued snapshots applied as relational **deltas** in a transaction. Queries parameterize player text/IDs. A failed statement rolls the whole transaction back; no partial identity/preference/report update commits. Lost writer ownership/DB health fails readiness and disconnects authority; operator restart is required, not silent filesystem fallback.

The historical `blackroot_online_foundation` prototype row is imported only when normalized accounts are empty, within an atomic relational save. The old row is retained for recovery, not overwritten. This is an online-prototype migration, never a local-save migration. Keep a backup before migration; do not downgrade to the old writer on a migrated database and assume new moderation fields will survive.

## Migration workflow

Configure `BLACKROOT_DATABASE_URL` through the secret store. Build, then `npm run migrate` from `server/blackroot`. It acquires writer ownership, applies unapplied migrations transactionally, validates checksums, and closes. Startup performs the same validation. The migration command intentionally fails while another writer owns the store.

For redeployment: use the authenticated operator CLI `drain`, verify old `/ready` is 503 and `/live` remains 200, then run the new deployment/pre-deploy migration. Drain releases ownership but preserves the prior durable enabled setting. The next instance can acquire the lock and become ready. Do not enable multiple replicas or an unattended overlapping deployment that skips drain. Rooms restart empty; players safely return to the lobby with identity/preferences preserved.

Use a dedicated staging Neon branch/database or approved independent PostgreSQL database, never production. Ideally separate deployment-owner migration privileges from future least-privilege runtime roles; this initial single-service owner creates/owns its private schema and must not be granted access to production databases. `PUBLIC` has no schema/table privileges. Provider networking/TLS credentials must follow the selected database's requirements; do not disable certificate validation or publish its port.

## Reproduce actual database tests

Install PostgreSQL locally, or use the existing optional Docker Compose template, then point `BLACKROOT_PG_BIN` to the directory containing `initdb`, `pg_ctl`, and `postgres`. The automated fixture initializes a **new temporary loopback-only cluster**, with a generated password and disposable data, rather than using a supplied production URL:

```powershell
Set-Location server/blackroot
$env:BLACKROOT_PG_BIN='<local PostgreSQL bin directory>'
npm ci --ignore-scripts
npm run test:postgres
```

For this Windows session, `@embedded-postgres/windows-x64@17.7.0-beta.15` supplied actual PostgreSQL 17.7 binaries in a temporary tools directory; the npm wrapper's beta suffix is not a simulated database. No binary/runtime dependency was added to the repository. Missing binaries cause a clear failure, not a silently passed or mocked test.

Tests cover schema privacy, idempotence, competing writer, identity uniqueness, foreign keys, parameterized hostile-looking text, rollback, identity/preferences/session/report/action recovery, actual service moderation over PostgreSQL, and a real stopped database producing readiness failure. See [results](STAGING_VALIDATION_REPORT.md).

## Backup and restoration

Before migration, deploy or bulk moderation operations, take an approved provider backup and record its ID/time/schema version. Configure a backup schedule explicitly: do not assume the selected provider/tier enables one. Use existing secure backup storage where possible; new billable backup resources need approval.

For logical backups, configure libpq's `PGHOST`, `PGPORT`, `PGDATABASE`, `PGUSER` and secret password/TLS settings securely, then use `pg_dump --format=custom --file=<private backup path>` without putting a credential URL in command arguments. Never commit dumps. Restore into a **separate** staging database first using `pg_restore`, apply migrations, verify counts/identities/preferences/audit/session expiry and perform the two-client check. Only then consider an approved recovery switch. No provider snapshot restore or pg_dump restore was exercised here; restart/transaction recovery was.

On DB failure: keep multiplayer disabled, preserve logs/backups, check private networking/TLS/connection limits and storage, restore or repair in isolation, restart one writer, verify `/ready`, then admit testers. Do not reset local player saves, silently drop tables or force-expire/report success for a failed transaction. A pre-migration restore is safer than a blind database downgrade.
