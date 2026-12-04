# Blackroot desktop UI handoff

## Branch and continuation

Work on `feature/blackroot-desktop-ui`. The desktop work started at `32d9cbd`, which already contained the mobile presentation and placeholder village interiors and defenses. The first desktop checkpoint is `a5545e2`. Run `git log -1 --oneline origin/feature/blackroot-desktop-ui` after fetching to identify the latest checkpoint.

```powershell
git fetch origin
git switch feature/blackroot-desktop-ui
git pull --ff-only origin feature/blackroot-desktop-ui
npm ci
npm run dev -- --host 127.0.0.1
```

Open `http://127.0.0.1:5173/orcvillage.html`. The desktop dock provides the main routes. `E` opens the last village management page in Blackroot, `F` eats carried food, `Space` interacts in the world and `Escape` closes the active window where game state permits. Use Settings → Display layout to compare Desktop and Mobile with the same save.

## Where to work

| Area | Source and behavior |
| --- | --- |
| Gameplay HUD | `ui/DesktopHud.ts` and `desktop.css`. Region, day and time, carried resources with stored totals on hover, Gruk and vitals, contextual prompts, survival actions, quest tracker and eight navigation destinations. |
| Character, equipment and skills | The scene supplies live progression, equipment rules, comparisons, skill XP and bonuses. The shared window renderer uses Gruk's full-body artwork and the existing illustrated skill icons. |
| Inventory | `ui/DesktopInventory.ts` displays carried supplies, loot, equipment, tools and fish. Selection, filters and sort operate on presentation data. Equipment and Angler's Journal link to the existing actions. |
| Crafting, construction and village | `ui/DesktopWindows.ts` adds recipe and plan selection over the existing action buttons. Village retains its management tabs, workshops, workers and recruitment paths. |
| Quest journal and Chronicle | The desktop journal shows campaign entries, side-quest objectives and the story archive. Campaign claims, NPC dialogue, discovery records and Chronicle collections use the existing handlers. |
| Other windows | `ui/ResponsiveUIManager.ts` provides the window shell for merchants, NPCs, workshop and fishing dialogs, loot, and smaller confirmations. Settings, the intro/reset dialog, world notifications and the death card use the desktop theme. |
| Mobile | `mobile.css` and the mobile rendering paths remain the source for touch HUD, safe areas, touch settings and window placement. |

Source paths in the table are relative to `src/orcvillage`. Keep village geography, placement, collision and saves out of this UI branch. The old `UI-UX.md` description of Mobile First as unimplemented predates the mobile code in the baseline.

## Artwork inventory and production

The checkout includes Gruk's portrait and full-body illustration, resource and interaction icons, navigation states, ten illustrated skill icons, menu textures and ornate borders, NPC and fish atlases, and low-resolution world building and leather gear sprites. The production list below covers gaps in the desktop presentation. The interface uses existing art or textual identification where a dedicated asset is unavailable.

| Priority / asset | Exact filename and destination | Dimensions and scaling | Production notes and references |
| --- | --- | --- | --- |
| P1 / Chronicle dock icon | `public/assets/blackroot/ui/icon-chronicle.png` | 128×128 transparent PNG. Display at 29–42 CSS px. No nine-slice. | Leather-bound record with bronze clasp and a quill. Match the silhouette contrast of `icon-story.png` so the two destinations are distinct. Current art is the farming skill icon. |
| P1 / Weapon and shield item icons | `public/assets/blackroot/ui/items/crude-club.png`, `iron-sword.png`, `iron-battle-axe.png`, `wooden-shield.png`, `ironwood-sword.png`, `ironwood-round-shield.png`, `ancient-sword.png` | One 128×128 transparent PNG per item. Center in the slot and display at 32–44 CSS px. No nine-slice. | Readable individual silhouettes and finishes. Use `icon-attack.png`, the leather gear sprites and `menus/slot-normal.png` as references. Retain UI-generated rarity colors. |
| P2 / Materials and tools | `public/assets/blackroot/ui/items/rabbit-pelt.png`, `leather.png`, `iron-bucket.png`, `fishing-net.png` | One 128×128 transparent PNG per item. Display at 32–44 CSS px. No nine-slice. | Use the established resource lighting and muted colors in `icon-wood.png`, `icon-food.png`, and `icon-fish.png`. |
| P2 / Resident occupation icons | `public/assets/blackroot/ui/residents/lumberjack.png`, `miner.png`, `smith.png`, `farmer.png` | One 128×128 transparent PNG per occupation. Display at 32–48 CSS px. No nine-slice. | Depict a recognizable tool or trade emblem. Match `icon-tribe.png` and avoid assigning a named NPC portrait to generated residents. |
| P3 / Construction previews | `public/assets/blackroot/ui/buildings/lumber-yard.png`, `lumber-mill.png`, `quarry.png`, `smith.png`, `farm.png`, `market.png`, `tower.png`, `barracks.png`, `fortress.png` | One 320×256 transparent PNG per building. Fit within 130×128 CSS px. No nine-slice. | Paint desktop menu previews using the existing world sprites as references. Keep the existing terrain, placement and gameplay art contracts independent. |

## Verification and remaining playtests

Run `npm run typecheck:orc`, `npm run build`, and the Blackroot regression scripts as described in [Development handoff](DEVELOPMENT-HANDOFF.md). The browser suite uses an isolated Chromium context and a version 1 fixture. It verifies equipment and crafting persistence, inventory filtering, ten skills, village navigation, story, merchant transactions, mouse input through the dock and Escape handling. Desktop checks cover 1280×720, 1366×768, 1600×900, 1920×1080, 2560×1440, 3840×2160 and ultrawide 3440×1440. Mobile checks cover 390×844 and 844×390 in emulation and the return to desktop in the same session.

With Vite running, launch Chromium with an isolated profile and run the suite from a second terminal. Adjust the Chrome path for your installation.

```powershell
$blackrootChromeProfile = Join-Path $env:TEMP 'blackroot-desktop-ui-chrome'
Start-Process -FilePath 'C:/Program Files/Google/Chrome/Application/chrome.exe' -ArgumentList '--headless=new','--disable-gpu','--remote-debugging-port=9224',('"--user-data-dir=' + $blackrootChromeProfile + '"'),'about:blank' -WindowStyle Hidden
$env:BLACKROOT_SCREENSHOTS = 'docs/blackroot/desktop-ui-screenshots'
node test/orc-desktop.browser.mjs
```

Desktop screenshots

- [Gameplay HUD](desktop-ui-screenshots/shot-hud.png), [Character and equipment](desktop-ui-screenshots/shot-character.png), [Inventory](desktop-ui-screenshots/shot-inventory.png), [Skills](desktop-ui-screenshots/shot-skills.png)
- [Crafting](desktop-ui-screenshots/shot-crafting.png), [Construction](desktop-ui-screenshots/shot-construction.png), [Village workers](desktop-ui-screenshots/shot-village.png), [Chronicle](desktop-ui-screenshots/shot-chronicle.png), [Merchant](desktop-ui-screenshots/shot-merchant.png)
- [Mobile inventory](desktop-ui-screenshots/shot-mobile-inventory.png), [Mobile landscape](desktop-ui-screenshots/shot-mobile-landscape.png)

For a manual smoke test, move with WASD and gather or enter a building with Space. Open the dock over an interactive building and verify that only the selected window opens. Equip an item, craft a recipe and verify the updated amounts after closing and reloading. In Riverhaven, make a small trade and compare the merchant's stock and Gruk's gold. On a touch device, switch between portrait and landscape while a menu is open, then verify joystick and handedness settings.

Continue with physical touch and fold/unfold testing, extended playthroughs of rare quests and fishing/death states, and art replacement as assets become available. Desktop uses responsive type and spacing. It has no separate persisted UI scale. Existing equipment slots have no general accessory slot, and the current checkout has no standalone pause menu beyond settings and the existing modal pause behavior.
