# Blackroot village reconstruction handoff

Branch `feature/blackroot-village-completion` starts at verified unified checkpoint `fa7a29c`. That checkpoint includes the desktop UI overhaul at `76d8205`, culinary expansion at `8486bc4`, and expanded village geometry at `6f21cfb`. Implementation checkpoint `421cf6a` introduced the reconstructed terrain, district paths, building layers, differentiated rooms and village life. After fetching, use `git log -1 --oneline origin/feature/blackroot-village-completion` for the latest checkpoint.

## What is implemented

- The 720×890 map now draws a native ground layer with roads tied to the commons, housing, workshops, fields, and four regional approaches. Ash and broken foundations give way to a hide shelter, occupied work areas, paving, and fortified approaches as the existing construction milestones are reached.
- Collision, plotted doors, and wall artwork share a profile. Roofs fade when Gruk is behind an overhang. The existing keyboard action, nearby door click, and mobile action button can enter a building. Clicking building walls still opens nearby management.
- Residential rooms support the existing rest and sleep actions. Industrial rooms connect to their existing management. The Great Hall map table opens village business and its stove opens the existing cookbook. The stockpile room provides its existing storage. Rooms frame the whole walkable area and save the exterior entry position for reload.
- Pale chimney smoke, water ripples, smithy sparks, lantern light, vegetation motion, Urga and local worker loops use existing progression and assignments. One sprite per active occupation is a visual stand-in for the workforce. The existing economy continues to own production and recruitment. Campfire and forge ambience use the existing audio system.
- Existing plot IDs, resource coordinates, crop timers, geographical save version and culinary receipts are retained. Village narrative discovery markers now display at their expanded village coordinates. The existing gates stay open on reload and closed gates span their full regional corridor during play.

## Continue on another computer

```powershell
git fetch origin
git switch feature/blackroot-village-completion
git pull --ff-only
npm ci
npm run typecheck:orc
npm run build
Get-ChildItem test/orc-*.test.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
```

Start Vite locally and use the isolated Chromium configuration from the [desktop handoff](DESKTOP-UI-HANDOFF.md). Run `node test/orc-desktop.browser.mjs` for UI, culinary, and village playtests. Use a separate browser context for manual save migration tests. In a progressed fixture, walk to the Great Hall door, approach the stove, cook and leave by the south threshold. Check both sides of a fortified gate, approach a resident, harvest a ready crop and confirm another plot’s timer survives reload. Confirm the mobile action changes between Enter, Work station and Leave as Gruk moves.

The unified browser failure is covered by waiting for Auto mode to settle after each pointer and viewport change. A separate mobile tap failure came from the character portrait changing height while loading. The portrait now reserves its full height before loading, and DOM controls are isolated from Phaser’s window-level press listener in both layouts.

Typecheck, the production build, all 34 Blackroot regression scripts, and the responsive layout suite passed. The geometry tests check all four corridors with open and closed gates, each building approach, each interior station, and repeated village and culinary save migration. The isolated Chromium suite exercises seven desktop resolutions, portrait and landscape mobile emulation, legacy save loading, the encampment, Great Hall stove, smithy, farming, worker management, gathering, a north gate round trip, and mobile hut entry and exit. It also covers the unified desktop and culinary flows. Vite retains its existing chunk and dynamic import warnings.

## Captures

- [Ruins](village-completion-screenshots/shot-village-ruins.png), [Encampment](village-completion-screenshots/shot-village-encampment.png), [Commons](village-completion-screenshots/shot-village-commons.png)
- [Workshops](village-completion-screenshots/shot-village-workshops.png), [Farmland](village-completion-screenshots/shot-village-farmland.png), [Fortified north gate](village-completion-screenshots/shot-village-fortified-gate.png)
- [Great Hall interior](village-completion-screenshots/shot-village-great-hall.png), [Smithy interior](village-completion-screenshots/shot-village-smithy.png), [Mobile hut](village-completion-screenshots/shot-village-mobile-hut.png)

## Artwork and remaining verification

The [village art manifest](VILLAGE-ART-MANIFEST.md) gives exact filenames, export sizes, pivots, collision contracts and layer rules. The current playable artwork uses procedural stand-ins and existing sprites. Dedicated building and resident illustrations are the remaining art production work. Physical mobile devices, accessibility on physical foldable screens, audio listening, and extended late-game playthroughs remain open.
