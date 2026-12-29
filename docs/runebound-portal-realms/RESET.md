# Reset Runebound progress

Settings → Save management → **Reset Runebound progress**. It replaces the old hard reset.

## What the player sees

A list of what is erased and what is kept, a backup download, and a box where they must type `RESET RUNEBOUND`. Cancel, Escape and clicking outside all close it with nothing changed.

- **Erased:** the character and everything it earned, Hearthwick, house, pets, quests, achievements, the leaderboard entry and the public town.
- **Kept:** the account, sign-in, display settings and every other Idle Realms game.

## How it works

1. Each save carries `resetEpoch`, a timestamp of the last full reset. Saves without one count as 0.
2. **Signed in:** the server checks the session, phrase and save revision. In one database statement it writes a fresh save with a newer epoch and deletes the leaderboard and town rows. The device clears itself only after the server confirms. On any failure nothing changes and the player is told.
3. **Signed out:** only this device resets. If the player later signs in to an account with an older character, they choose which to keep.
4. **Old devices, old tabs and requests already on their way** carry an older epoch. The server refuses their saves and town updates with `save_reset`, and the device explains why and offers the new game. Game versions from before this change send no epoch, so they are refused too.
5. **Importing a backup on purpose** still works. It takes the current epoch, so it can sync.
6. **Ascension** keeps the epoch.

No database column was added: the marker lives inside the save.

## Tested

All on a throwaway local database. No real player save was touched.

| Situation | Result |
|---|---|
| Cancel by button, Escape and outside click; wrong phrase does nothing | pass |
| Network down during a reset: progress kept, failure shown | pass |
| Reset, then reload: still fresh | pass |
| Second device tries to upload the old character: refused | pass |
| Late save or town update from before the reset: refused | pass |
| Signed-out reset affects this device only; other games' data untouched | pass |
| Backup, import, then sync | pass |
| Ascending after a reset: still syncs | pass |
| Leaderboard and public town removed | pass |

## Limits

- Not run against staging or production, or through a real sign-in provider.
- **Order matters on release:** the server and game ship in one deployment. If that deployment is rolled back, the old server does not check epochs, so an old device could upload a character from before a reset. Saves themselves stay readable by the older version.
- A device with an old tab open keeps playing its old character locally until it next tries to sync.
