# Owner physical-device and hosted connectivity checklist

**Unrun on physical hardware.** Local Chrome desktop/touch emulation and localhost HTTPS/WSS do not establish hosted Internet or device acceptance. Execute only after approved staging is configured; use synthetic/copied saves, never reset personal progression.

Record commit, frontend/backend URLs, database/schema version, browser/OS/device, network, time, RTT, defects and screenshot/log references. Do not capture cookies, signing keys, OAuth codes or DB URLs in screenshots/logs.

## Browser/device matrix

| Browser | Hardware/network | Status |
| --- | --- | --- |
| Desktop Chrome | PC home Wi-Fi; second client independent profile/device | Local emulation passed; hosted physical run unrun |
| Desktop Firefox | PC home Wi-Fi, separate profile | Unrun |
| Mobile Safari | Physical iPhone/iPad on Wi-Fi and cellular | Unrun |
| Mobile Chrome | Physical Android on Wi-Fi and cellular | Unrun |
| Two separate networks | PC Wi-Fi + phone cellular; then two different remote networks | Unrun |

## Required sequence per supported combination

1. Confirm production remains unchanged. Load staging Single-player with multiplayer host unavailable; verify controls and copied existing inventory/progression.
2. Sign in through the real staging Google flow on two independent clients. Uninvited account must be rejected even when directly calling the socket endpoint.
3. Join a public room; verify distinct stable names, positions, facing and actual animations from both directions. Exercise keyboard and touch, fixed/floating joystick and actor selection.
4. Create a private room; share a code through an approved private channel. Verify invalid code, full room and unauthorized code retrieval behavior.
5. With a moderator present, send chat both ways; open/close mobile chat, use the software keyboard and move without unintended actions. Verify safe literal text, mute/block and report acknowledgement. Keep chat disabled otherwise.
6. Rotate portrait/landscape, resize desktop/tablet, and fold/unfold supported devices without reload. Check clipped buttons, safe areas, joystick visibility, focus and reserved combat HUD space.
7. Background/reopen the browser. Disable/re-enable Wi-Fi/data, temporarily lose Internet, and switch Wi-Fi ↔ cellular. Verify no stuck movement, safe reconnect and duplicate-session policy.
8. Restart/drain the server under operator supervision. Stable identities/preferences must survive PostgreSQL reload; ephemeral rooms may disappear, with a clear lobby/rejoin path.
9. Test cookie expiry, bounded session renewal, online logout, temporary suspension/ban and reversal. Verify ordinary clients cannot view reports/admin metrics/actions.
10. Return to Single-player and compare copied save/progression. Multiplayer must never import local gold/XP/items or overwrite offline saves.
11. Check operator metrics/provider errors/DB query latency, reports and cost usage. Capture visible screens without secrets. Obtain owner approval before admitting more testers.

Use separate checkboxes/results for passed, failed, blocked and unrun. Block Level C on critical regressions, missing moderation coverage, real authentication/WSS failures or save corruption. There is no permission here to release publicly or merge gameplay/combat branches.
