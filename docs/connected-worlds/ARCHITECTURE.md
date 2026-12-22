# Idle Realms Connected Worlds | IR-CW-001

## Repository and baseline

The feature branch starts from GitHub main at `86edccc`. Vite builds a static hub and independent browser entry points. The Vercel project serves those entry points and Node API routes. Hub adapters in `src/hub/saves.js` and `games.js` read browser saves to show Continue links. A missing Connected Worlds account does not interfere with the hub or games.

| Game | Entry and runtime | Existing persistence |
| --- | --- | --- |
| Runebound | `runebound.html`, `src/main.js` and JS systems | `runebound-save-v1`, existing optional Neon cloud save via `/api/save`; legacy rankings and town visits |
| Lineage | `lifesim.html`, `src/lifesim/` JS | `lifesim-save-v1` |
| Adventurer’s Guild | `adventurersguild.html`, `src/adventurersguild/` | `adventurersguild-save-v1` |
| Blackroot | `orcvillage.html`, `src/orcvillage/`, Phaser and TypeScript | `orc-village-v1`, existing migrations in the game runtime |
| God's Pit | `godspit.html`, `src/godspit/` | `idle-realms:gods-pit:v1` |
| From Ale to Empire | `ale-to-empire.html`, `src/ale/` | `idle-realms:ale-to-empire:v1` |

Main already merges Blackroot v0.16 Blood and Borders (`842d742`, feature tip `2b75a7e`). The separate War of the Tribes content-pack tip `2fbdf7e` is outside main's ancestry. v0.11–v0.15 branches and historical mobile, UI and asset checkpoints are preserved on GitHub. Treat runtime behavior and Git ancestry as authoritative. The hub's static Blackroot card and design handoff still contain historical v0.8 labels. Before multiplayer implementation, reconcile any divergence with the Blackroot owner and identify which mechanics can be extracted unchanged.

The existing `/api/auth/*`, `/api/me`, `/api/save`, `/api/leaderboard` and town APIs rely on Neon and the legacy signed `rb_session`. There is no safe automatic mapping from legacy provider identifier or display name to a new user. Future linking must prove control of both accounts before creating an audited mapping. Current standalone game save imports and legacy login remain available through their existing entry points.

The independent IH-SOL-002 Lab uses its own local packages, Helius RPC/DAS, ignored wallets and receipts, and Metaplex Bubblegum V2. It is outside the Connected Worlds worktree and remains Devnet-only. A future optional wallet link would attach to the internal account UUID after a verified, expiring ownership challenge. A public wallet address has no account authority by itself.

## Decisions

- **Vercel and Vite** remain the Hub deployment and build boundary. The Hub calls same-origin `/api/account`. No account API is a prerequisite for loading the Hub or launching games. The former Hub account label queried the Runebound session. The Hub account control now reflects the new account service.
- **Supabase Auth and PostgreSQL** supply identity, password policy, email verification, recovery, Google OAuth, JWT and refresh-token management, and database row-level security. The web handler uses the provider Auth and Data APIs from Node, with a publishable key and player-scoped bearer tokens. Dedicated server-side HTTP integration keeps provider tokens out of browser storage and adds no runtime npm dependency.
- **Neon** stays the authority for legacy Runebound data. There is no runtime database migration between systems in IH-AUTH-001.
- **Colyseus** is the candidate authoritative WebSocket room layer. Prototype it after identity and save contracts are accepted. It synchronizes live state and reserves room seats. PostgreSQL will hold durable villages and characters. Use the current Phaser client and isolate the mode behind a separate entrance. [Colyseus state synchronization](https://docs.colyseus.io/state) · [Matchmaking](https://docs.colyseus.io/matchmaker)

## Identity and security model

The persistent account ID is Supabase `auth.users.id`. The transactional profile migration creates one `ir_account_profiles` row for each account and backfills existing Supabase users. The row has the account ID, creation time, nullable avatar URL, and a nullable username until first claim. Usernames are normalized lowercase by the API and enforced as 3–24 ASCII letters, digits or underscores plus a unique index. The RLS update policy allows a one-time claim. Authenticated grants allow users to select their own row and update only `username`. Anonymous clients cannot read profiles or write them. Profile IDs, names, and dates are returned through the API without exposing provider tokens or email. Delete cascades are limited to this profile table today. Future profile extensions should have dedicated typed tables and access rules.

The handler checks the explicit app origin on POSTs, limits JSON size, rejects non-JSON bodies, uses provider timeouts, and restricts redirects to the configured app or provider. Production cookies use host-only `__Host-` names, Secure, HttpOnly and SameSite=Lax. Access and refresh cookies are distinct from the short-lived OAuth verifier and password-recovery cookie. The handler asks Supabase for current identity before profile access, and refreshes expired sessions through Supabase. Local sign-out clears the browser cookies and asks the provider to revoke that session. Recovery signs out provider sessions where supported and reports revocation failure separately. Use short provider JWT expiry since access tokens can remain valid until expiry after revocation. Google uses a one-time PKCE authorization code. Email links carry token hashes in a fragment, scrub the fragment from history, and require explicit confirmation before exchange. Supabase enforces its provider limits and a production edge rule must protect the app proxy by IP. Provider responses are mapped to short user-facing errors. [Sessions](https://supabase.com/docs/guides/auth/sessions) · [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Auth limits](https://supabase.com/docs/guides/auth/rate-limits)

## Planned persistence and rankings

- Cloud saves require a verified account and explicit per-game opt-in. Key by account UUID, registered game ID, slot, and mode. Store schema version, monotonic revision, server timestamp, and validated payload. Keep bounded revision history. Use compare-and-swap with the expected revision, idempotency keys for retries, and report conflicts without replacing either copy. Show local and cloud metadata and present a deliberate choice or a separate revision before replacing either. Run validated, idempotent migrations from each game adapter and preserve browser keys. Legacy Runebound imports require explicit account linking and separate review.
- Keep multiplayer in separate server-owned tables keyed by village ID and account ID. Cloud single-player save endpoints cannot mutate those rows. Characters, villages, and accounts cannot exchange items, XP, currency or world-specific achievements across modes. Add foreign keys with composite village/account identity and membership RLS where applicable.
- Verified leaderboard entries come from authoritative server events. Validate ownership, event idempotency, category, game, mode, season, metric bounds and order server-side. The hub reads a restricted public ranking projection with username and score, supports cursor pagination with stable tie-breaking, and queries authenticated personal rank and personal best separately. Start with all-time records and reserve a season ID. Legacy and local statistics remain outside verified rankings. Parameterize Blackroot skill levels, prosperity, gathered resources, kills, bosses and conquests and God's Pit arena wins, ascension, level, streak and tier. Future account achievement score uses server-awarded events.

## Planned United Tribes service

Use authenticated one-time room admission verified by a dedicated service. Village membership persists in PostgreSQL and authorized members can reopen a village if the owner is offline. Cap membership at five with a transaction locking the village. Give each member a separate character name and reserve one of green, red, blue, yellow and purple with a village-scoped unique constraint. Use the existing Gruk animations and equipment with palette variants in multiplayer only. The owner can manage membership and invitations. Active four-digit invitation codes are text with leading zeros, expire, regenerate atomically, enforce uniqueness among active codes, and require authenticated membership join authorization. Limit attempts by account and IP. Code redemption creates durable membership. Presence comes from the room connection.

Run durable rooms on a dedicated Node host with WebSocket support. One authoritative writer or leased epoch per village owns simulation. Validate input sequences and server simulation ticks, send state deltas and replay-safe acknowledgements, and restore snapshots after reconnect or process loss. Clients model local movement for responsiveness and reconcile to server state. Validate action range, terrain, node availability, equipment, cooldowns, resource ownership, and command ordering at the server. Keep personal skills, XP, gear, inventory, survival resources, currency, mastery, milestones and stats separate by member. Allow all roles to train all skills.

Persist shared buildings, upgrades, residents, jobs, storage, production, defenses, reputation, conquest, raids and world events in village records. Mutations use transaction locks and idempotency keys with a resource ledger and activity log. Trade must be atomic across both authorized characters and only inside one village. Add scoped chat, message limits, mute/report/block controls and a moderation audit plan before public testing.

Expose Continue and New Single Player, Continue/Create/Join Multiplayer, Leaderboards and Settings once the corresponding features ship. Use separate saves and progression from single-player. Benchmark one to five players against gathering, construction, boss, defense, faction and food costs before selecting multiplayer-only balance. Keep villagers and automation supplemental.

## Operations and cost

A private development project can start on Supabase Free and the existing Vercel plan. Supabase lists Free at $0 with 500 MB database and 50,000 Auth monthly active users, and Pro starting at $25/month before usage. The hosted default mailer is for team testing and public onboarding needs approved SMTP, sender-domain setup and rate limits. Existing Vercel and Neon costs are outside the new work. Allow a planning estimate of $5–25/month for a small dedicated Node beta host, plus email and database costs when selected. Validate actual quotes and load before commitment. No services are provisioned by this branch. [Supabase pricing](https://supabase.com/pricing) · [SMTP restrictions](https://supabase.com/docs/guides/auth/auth-smtp)

See [setup and acceptance](SETUP.md) and the [milestone tracker](ROADMAP.md).
