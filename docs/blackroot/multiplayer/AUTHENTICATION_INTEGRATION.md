# Authentication integration

Reuse the existing Idle Realms Google OAuth flow and signed HttpOnly `rb_session` cookie. No new identity provider or Supabase branch merge. Staging gets a separate app origin, cookie-signing secret and Google OAuth client; do not alter production OAuth settings or reuse production secrets.

1. Browser signs in through staging `/api/auth/login?provider=google` and the existing callback/account lookup.
2. Same-origin POST `/api/blackroot-ticket` validates Origin, the signed cookie and database identity. Both configured tester allowlist and staging ticket scope are required.
3. Issuer returns a 60-second audience/scoped one-use ticket. Only the shared server-side ticket key signs it; no signing secrets enter `VITE_` variables.
4. Browser sends that ticket as its first WSS message, not a URL parameter. Socket host verifies signature/scope/expiry/replay and independently enforces tester access and sanctions.
5. Stable online character ID, appearance and preferences come from authoritative PostgreSQL, not the browser save or client account ID.
6. Rotating random resume tokens are hashed at rest. Staging authorization lasts 900s by default (configurable 120–86400s); reconnect cannot extend that authorization deadline. The client obtains a fresh verified HTTP ticket before expiry and renews, rotating its token. Only the same account may renew; renewal is rate-limited.
7. Online logout revokes the multiplayer session, not the owner's separate Google account. Existing Idle Realms global logout remains available through its existing UI. Loss of that cookie prevents renewal; an already-authorized socket can remain valid until its bounded authorization deadline.

Newest login evicts the prior connection. Closed/evicted peers cannot process queued state mutations. Expired, uninvited or suspended identities fail closed. Account-level mute/block survives restart independently from offline progression. No session key or user-provided ID grants moderator permissions.

## Tested versus external gate

Actual existing cookie signing/verification, tampering/expiry, allowlist/scope, account lookup, WSS ticket establishment, PostgreSQL persistence and restart were tested with isolated local fixtures. Browser fixtures create signed test cookies after seeding synthetic identity rows; they do **not** perform Google consent/token exchange. Production-like configuration disables development login, and the browser tests assert no password-bypass input appears.

Real Google OAuth consent/callback on the approved staging URL, provider/account expiry, Vercel deployment protection interactions and Internet WSS remain Level B acceptance tasks. The inherited legacy cookie architecture is stateless; immediate global cookie revocation is not introduced here. Moderation suspension/ban and online token revocation are available on the authoritative service.

## Owner setup

In a separate staging Google Cloud project/client, configure OAuth Web application, the **exact** staging HTTPS callback `<staging-origin>/api/auth/callback`, and approved test users. Put its client ID/secret and a new `SESSION_SECRET` in the separate Vercel staging project. Keep `APP_URL` fixed. Use an isolated compatible Neon identity database; the existing Neon HTTP adapter is not a direct Railway-PostgreSQL client.

`BLACKROOT_TESTER_IDS` contains actual authenticated IDs from the staging account service, not display names/emails. The owner can inspect their own staging `/api/me` response after login and configure those IDs privately on both hosts. Never send credentials or session cookies in chat. Rotate ticket/admin/session keys independently; ticket-key rotation requires fresh online authorization, while session-key rotation signs staging users out.
