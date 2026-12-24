# Moderation operations and emergency controls

Private chat defaults **off** in hosted configuration. Enable `BLACKROOT_CHAT_ENABLED=true` only after an operator is assigned and the owner approves the test population. Account/tester checks are always server-side.

## Restricted operator identity

Railway `BLACKROOT_ADMIN_KEYS` is a secret JSON map, e.g. `{"owner":"<random >=32-character key>"}`. Each key must be unique; its configured map key is the audit actor. No browser/player role can grant this access. The CLI sends a bearer key from `BLACKROOT_ADMIN_TOKEN`, not a command argument. Endpoints reject ordinary credentials and requests carrying a browser Origin, even with a valid operator token. Use HTTPS, or loopback through approved provider access; never use remote plain HTTP.

Build the server, set `BLACKROOT_ADMIN_URL` and `BLACKROOT_ADMIN_TOKEN` securely in the operator terminal, then run from `server/blackroot`:

```text
npm run admin -- reports
npm run admin -- reports all
npm run admin -- audit
npm run admin -- account CHARACTER_ID
npm run admin -- metrics
npm run admin -- restrict ACCOUNT_ID 3600 Reason for restriction
npm run admin -- suspend ACCOUNT_ID 86400 Reason for suspension
npm run admin -- ban ACCOUNT_ID Reason for account ban
npm run admin -- revoke ACCOUNT_ID ACTION_ID Reason for reversal
npm run admin -- resolve REPORT_ID Reviewed evidence and recorded decision
npm run admin -- chat-off
npm run admin -- online-off
npm run admin -- online-on
npm run admin -- chat-on
npm run admin -- drain
```

Targets are authenticated account IDs, not a guessed display name. UUIDs/action IDs come from restricted report/audit output. Temporary restrictions require a positive duration up to 365 days. Ban remains until reversed; suspension closes active sockets and denies reconnection. Chat restrictions deny sending. Reversal appends a new actor-stamped action and never edits the original sanction. Player mute/block remains separate.

## Procedure

1. Check the report and at most ten captured target messages; avoid collecting unrelated conversation or personal information.
2. Resolve the report's character UUID with `npm run admin -- account CHARACTER_ID`. Do not infer ownership from names. Account IDs are intentionally not exposed to ordinary players.
3. Apply the minimum justified temporary action, record reason, and resolve the report with a decision. Repeated resolutions retain the latest 50 actor/time-stamped decisions per report.
4. Verify action acknowledgement and relevant denial/reversal behavior. Escalate severe or repeated abuse to the project owner.
5. Check outstanding reports during each test window. With no operator, keep chat off or disable multiplayer entirely.

Reports/evidence/decisions expire after 30 days, capped at 10,000 reports; room history is memory-only, latest 50 lines. Sanction audit retains one year, plus active bans/restrictions and the reversal records needed to avoid resurrecting old sanctions. Retention runs during service maintenance; database records are deleted transactionally. Account identity/preferences remain persistent for the online character lifecycle. Logs do not store bearer keys, cookies, passwords or chat bodies.

`online-off` is durable across restart and affects multiplayer only; `/live` remains healthy while `/ready` is unavailable. `online-on` cannot bypass an environment-level disabled flag. Chat has the same configuration ceiling. `drain` is a deployment handoff: disconnect, flush, release writer ownership and remain unready; it does not change the durable enabled flag. Restart is required after a drain or database fault.

No moderator console, automatic punishment, account deletion, appeals portal or staffed service is implied. Owner staffing/contact/appeal policy and secure operator-key distribution are still required before private beta. Administrative actions/decisions were tested locally, including real PostgreSQL restart persistence; no live tester moderation occurred.
