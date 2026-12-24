# Private Blackroot staging template

This manifest is not applied. It intentionally provisions no database or domain,
and cannot be used for production. Owner approval is required before creating
billable resources or publishing a staging frontend/server.

Use the current Railway IaC SDK/CLI in an isolated operations directory. Link
only the approved project/environment (`staging`), then run `railway config plan`
with this file. Do not pass secret values on the command line or commit generated
credentials. Never apply a plan that touches an unrelated service or database.

The named partial manages this service only; variables remain dashboard-managed.
Supply the dedicated staging database, Origin, ticket scope/key, tester allowlist
and operator keys described in the [setup guide](../docs/blackroot/multiplayer/RAILWAY_SETUP.md).

Existing writer must be drained before pre-deploy migrations/redeploy, otherwise
the advisory lock intentionally blocks startup. `admin drain` releases ownership
without changing the persisted emergency-enabled setting. Fresh deploys need no
drain. No replicas or automatic redeployment workflows are enabled here.

`railway.toml`/`railway.json` were deliberately not added: current Railway docs
deprecate Config as Code for new services and specify a 2027-01-01 cutoff. See
[official IaC documentation](https://docs.railway.com/infrastructure-as-code).
