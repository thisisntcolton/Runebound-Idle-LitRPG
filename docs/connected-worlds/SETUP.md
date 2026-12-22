# IH-AUTH-001 setup and acceptance

Use a dedicated Supabase development project. Leave the Runebound Neon and legacy OAuth environment variables in place. Use GitHub for review and run locally until a preview is approved. The branch disables its Vercel Git deployments. [Vercel branch controls](https://vercel.com/docs/project-configuration/git-configuration)

## Supabase

1. On the development project, run [the profile migration](../../supabase/migrations/20261222000000_connected_account_profiles.sql) once in the SQL Editor, or apply it through a linked Supabase migration workflow. This creates the profile table, backfill, trigger, restricted grants and RLS. Run [the policy assertions](../../test/connected-profile-policy.sql) in a disposable project or local Supabase database. The assertions run in a rollback-only transaction.
2. In **Authentication → Sign In / Providers → Email**, enable Email, allow signup, require email confirmation, and set a minimum password length of 12. Configure a short JWT access lifetime, such as 15 minutes. Keep refresh-token rotation enabled. Leave guest game access at the Vercel layer open.
3. In **Authentication → URL Configuration**, set Site URL to the exact app origin. Use `http://localhost:4180` for the local test server. Add `http://localhost:4180/api/account?callback=google` to Additional Redirect URLs. Use the exact HTTPS equivalents in an approved preview. Use separate development and production project settings.
4. In **Authentication → Email Templates**, set **Confirm signup** and **Reset password** links to the following. They carry only a token hash in the fragment and the Hub asks the player to continue before exchange. Use a bare Site URL with no trailing slash. Disable click tracking or rewriting in the auth mailer.

```html
<a href="{{ .SiteURL }}/#account-email=signup&amp;token_hash={{ .TokenHash }}">Verify email</a>
<a href="{{ .SiteURL }}/#account-email=recovery&amp;token_hash={{ .TokenHash }}">Reset password</a>
```

5. Use a Supabase project team address for built-in SMTP testing. For public accounts, approve and configure a custom SMTP provider in **Authentication → SMTP Settings**, verify its sender domain, and tune Supabase Auth rate limits. Keep all SMTP credentials with the provider. [Supabase password auth](https://supabase.com/docs/guides/auth/passwords) · [SMTP configuration](https://supabase.com/docs/guides/auth/auth-smtp)

## Google

1. In Google Cloud configure the OAuth consent screen and add testers while the app is in testing mode.
2. Create an OAuth client of type **Web application**. Use the Supabase project's callback `https://<project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI. Use the exact callback shown in Supabase under the Google provider rather than the app callback. Set the app origin in Google if requested.
3. In **Supabase → Authentication → Sign In / Providers → Google**, enter the Google client ID and client secret. Keep the secret in Supabase. Enable the provider and then set `CW_GOOGLE_ENABLED=true` in the app environment. [Supabase Google OAuth setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)

## Application

Add these values to the ignored `.env.local` during local development. In an approved deployment, configure the same server-side names for the exact deployment environment. Copy the Supabase project URL and its `sb_publishable_` key from the project’s Connect/API Keys page.

```dotenv
CW_APP_ORIGIN=http://localhost:4180
CW_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
CW_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE
CW_GOOGLE_ENABLED=false
```

```powershell
npm ci
npm run build
node --env-file=.env.local --import ./test/register.mjs test/dev-server.mjs
```

Open `http://localhost:4180` using that exact host. Configuration omitted or service offline returns an explicit account error. Demo and guest play remain available.

Before opening public account access, add a Vercel Firewall rate limit on `POST /api/account`, keyed by IP, with a starting limit of 30 requests per 60 seconds and HTTP 429. Test the rule in the selected environment and tune it for shared IPs. Supabase also applies upstream Auth limits, including global mail quotas. The app does not accept user-supplied forwarding headers for IP identity. Review dashboard log redaction and email link behavior before launch. [Vercel rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) · [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits)

## Live acceptance

- Open the Hub signed out. Launch all games and check local Continue entries remain available.
- Register verified email A, test sign-in before confirmation, confirm the link, claim a name, reload, and sign out. Sign in with email B and confirm its account is distinct and a case-variant of A's name is rejected.
- Test password recovery, expired or replayed links, logout after session refresh, and persistence across hub reload. Confirm no provider tokens in browser storage, URL or API response bodies. Check recovery and confirmation mail in desktop and mobile browsers.
- Complete the Google redirect round trip and validate the trusted username claim, with a clean browser for initial signup. Confirm that disabling Google removes the sign-in option.
- Run the policy SQL against the selected Supabase project and test production edge limits before any public release. Supabase and Google live acceptance require owner-provided project configuration.

## Repository regressions

`node --test test/connected-auth.test.mjs` exercises the HTTP contract with an injected Auth/Data API fixture. The policy SQL has also passed on local WebAssembly PostgreSQL using a minimal Supabase schema fixture. It covers profile creation/backfill, grants, account isolation, one-time claims, duplicate usernames, and deletion. These checks do not replace live Supabase or Google acceptance.

For the guest browser check, use an unconfigured local build on port 4188 and a disposable Chrome DevTools profile on port 9343. Run `node test/connected-guest.browser.mjs` under Node 22 or newer. It checks account screens, keyboard focus, guest launch of all six games, and unchanged save entries at three viewport sizes.
