# From Ale to Empire v0.3: The Business of Brewing

The clicking game is now a small business. Customers arrive every 12 to 30 seconds, one press serves a whole order, and the owner decides what to stock, what to sell, when to open and whether to pay for help. Prices, upgrade costs and the Tiki Bar requirement (85 gold, 20 reputation) are unchanged.

## What changed

### Menus and the road

- **Menus.** The menu trap came from a modal dialog that disabled the buttons behind it. Menus now close from their own button, the cross, Escape or a press outside, and switch directly. The press that closes a menu does nothing else. Only the reset confirmation still blocks the page.
- **Walking.** People walk both ways in separate lanes, at their own speed and height, and step around each other. Walking frames follow the distance covered, so feet do not slide. All seven travelers appear.
- **Passers-by and customers are separate.** The road stays busy when nobody wants anything, including when the stand is closed.
- **Phones.** Long orders no longer push the page past the screen, and in landscape the merchant is no longer hidden behind the counters.

### Service

- One press takes the order, pours, plates and serves. A second press collects the till. Walking away puts the order back: nothing is lost or charged.
- The stand can be opened and closed from the counter. Closing finishes the line and lets nobody new join.
- Pausing, menus and hidden tabs stop everything. No customers or wages build up.

### Food

| Product | Buy | Sell | Profit each |
| --- | --- | --- | --- |
| Pale ale | 20 for 15 gold | 2 (Tiki Bar 3) | 1.25 (2.25) |
| Bread rolls | 10 for 5 gold | 1 | 0.50 |
| Pretzels | 10 for 8 gold | 2 | 1.20 |

Travelers have tastes and may order two different things. They only order what is on the menu and in stock. A sold-out item is counted in the ledger and never charged. Food shows on the counter, in the customer's hand and as empty plates when it runs out.

### Bartender

Hire for 20 gold after serving 10 customers; the wage is 5 gold per working day. The bartender takes orders, pours, plates and serves about 1.3 times slower than the owner. Collecting and restocking stay the owner's job. The wage is paid when the shift starts, never while paused or away, and only if at least 45 seconds of trading remain. If the purse is short, nobody comes and nothing is owed. The end-of-day report appears before the next wage, so a day off can be given in time.

### Ledger

Revenue, less cost of goods sold, less wages, gives operating profit. Upgrades and hiring are listed as investment, and stock purchases as stock. The report also shows closing stock and its value, customers served and lost, sold-out requests, till and purse.

## Measurements

Simulated owner, 20 random seeds, using the game's own rules with one second of reaction time. The v0.2 row uses the same kind of player on the old code.

| Stand to Tiki Bar | Minutes (range) | Presses per order | Presses per minute | Median gap between arrivals | Longest line |
| --- | --- | --- | --- | --- | --- |
| v0.2 | 2.1 | 3.3 | 47.6 | 3.3 s | 3 |
| v0.3, ale only | 13.5 (12.3–16.3) | 2.0 | 5.5 | 20.2 s | 2 |
| v0.3, with food | 12.8 (11.5–15.4) | 2.0 | 5.6 | 19.7 s | 2 |
| v0.3, bartender hired early | 20.0 (17.3–22.9) | 1.2 | 3.3 | 20.0 s | 2 |

First sale comes after 5 to 8 seconds and the first upgrade after 6 to 9. An ale-only owner first needs to restock after about 3.6 minutes; a food seller walks to the cart at once, because the stand starts without food. All 60 runs reached the Tiki Bar.

Two full playthroughs of the rendered page also reached it, in 11.3 and 12.1 game minutes with 34 and 35 further orders, two presses each, and books that balanced to the coin. Those runs used the real page on a 12-times clock after a first sale and restock at normal speed.

Operating profit per day, in gold. "Half" and "mostly away" describe how much of the day the owner is at the counter.

| Owner | Stand alone | Stand with bartender | Tiki Bar alone | Tiki Bar with bartender |
| --- | --- | --- | --- | --- |
| Always there | 20.7 | 15.2 | 46.8 | 40.4 |
| Half | 19.1 | 15.2 | 43.3 | 41.4 |
| Mostly away | 7.0 | 14.6 | 16.8 | 38.1 |

The bartender buys free time, not extra income. They pay off when the owner is often away, and cost money when the owner would have served everyone anyway.

## Saves

The save key is the same. A v0.2 save is converted when it opens: gold, reputation, stage, upgrades, skills, stock, till and history carry over, and an untouched copy stays in `idle-realms:ale-to-empire:v1:before-v03` until a reset. Old "expenses" become investment, because v0.2 recorded nothing else there. Damaged saves, and saves from a newer version, are never overwritten. **A converted save does not open in v0.2**; the copy does.

## Test results

| Check | Result |
| --- | --- |
| Ale unit tests (rules, art, business) | 40 of 40 passed |
| Ale rendered scenes, desktop and emulated phone | 14 of 14 passed |
| Hub to Tiki Bar playthrough, rollover, reset, Continue card | passed |
| Save made by the v0.2 rules code | converted correctly |
| Frame time, desktop and emulated phone | 16.7 ms median, 17.3 ms worst |
| Ale and Blackroot typechecks, production build, seven pages | passed |
| Unit tests: hub, Runebound, God's Pit, Adventurer's Guild | 59 of 59 passed |
| Unit tests: Blackroot | 67 of 67 passed |
| God's Pit browser test | passed |
| Blackroot desktop browser test | **failed** at a door-sound check. The same failure occurs on the commit this work started from, and the built Blackroot file is identical. |
| Physical phones, Safari, Firefox | not tested |

## Recommended balance changes (not made)

1. **The first upgrade is almost instant.** Starting gold already covers the 14-gold counter. Consider asking for 5 reputation.
2. **Hiring early delays the Tiki Bar by about 7 minutes.** That is a fair trade for fewer presses, but the Staff page could say so.
3. **At the Tiki Bar, 5 gold is a small wage.** Consider 8 there, or a second role.
4. **Almost no customers are lost while the owner is present.** Shorter patience at the Tiki Bar would give the mug and counter upgrades more value.
5. **Bread rolls earn little.** They matter mainly for mixed orders. Selling at 1 and buying 12 for 5 would help.

## Art still needed

No new art was made. These are the stand-ins:

- **Bartender:** the merchant's sheet recoloured while the game runs. Needs a character sheet of their own with idle, walk, pour, plate, serve and wait.
- **Eating:** customers hold food beside a standing pose. Needs an eating pose for all seven.
- **Serving food:** uses the ale hand-over. Needs plating and carry-plate poses.
- **Single bread roll:** a bread loaf at half size is shown in the hand.
- **Walking with a mug or plate, and sitting on benches:** no poses exist.
- **Staff menu icon:** borrows the serving-tray image.

## Recommended for v0.4

1. Decide the five balance points after real play on a phone.
2. Brewing: barley, hops and a brew kettle, as a cheaper but slower source of ale. The ingredient art is ready.
3. A second ale with its own price and followers.
4. Sound: pouring, coins, footsteps and a crowd. The game is still silent.
5. The hub card still says version 0.1. That file is shared by every game and was left alone.

## Screenshots

- Desktop: [first order](./screenshots/v03/first-order-desktop.png), [bartender](./screenshots/v03/bartender-desktop.png), [supplier](./screenshots/v03/supplier-desktop.png), [end of day](./screenshots/v03/day-report-desktop.png), [Tiki Bar](./screenshots/v03/tiki-upgraded-desktop.png)
- Phone: [Tiki Bar](./screenshots/v03/tiki-mobile.png), [landscape](./screenshots/v03/tiki-landscape.png), [staff](./screenshots/v03/staff-mobile.png), [ledger](./screenshots/v03/books-mobile.png)
