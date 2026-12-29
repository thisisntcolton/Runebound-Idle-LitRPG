# From Ale to Empire

**Current version: v0.3, The Business of Brewing.** One press takes an order; ale, bread rolls and pretzels are on the menu; a bartender can be hired; the ledger separates profit from investment. Read the [v0.3 report](./BUSINESS-REPORT-V03.md) for rules, measurements and open decisions. v0.4 is in development: see the [v0.4 runbook](./V04-SUPPLY-AND-BREWING-RUNBOOK.md). The [v0.2 report](./INTEGRATION-REPORT-V02.md) covers the art and animation. The rest of this page describes v0.1; prices, upgrades and Tiki Bar requirements still hold, but serving, menus, accounting and traffic have changed.

Tests: `node --test test/ale.test.mjs test/ale-art.test.mjs test/ale-business.test.mjs test/ale-service.test.mjs test/ale-save.test.mjs test/ale-brewing.test.mjs`. With the preview server and isolated Chrome described below, run `node test/ale.browser.mjs` and `node test/ale-living.browser.mjs`. `node tools/ale-pacing.mjs` measures pacing and profit.

# G6-001: Humble Beginnings (v0.1)

From Ale to Empire is a playable v0.1 preview on the Idle Realms game directory. A rejected adventurer starts trading from a roadside beer stand. The existing five game routes and save stores are independent; this branch is based on `main` at `1bb0e1e`, without merging other development branches.

## Play the demonstration

Open the Game 6 card, then start or skip the opening. Use WASD or the arrow keys and **E** on desktop; use the directional pad and the visible action button on touch screens. Step behind the counter to pour and serve. Filled mugs are reusable: serving returns the empty cup immediately. Collect the till before bringing gold to the supplier cart south of the road. The menu can show prices from anywhere, but purchasing stock requires standing at the cart and buying upgrades requires being at the stand.

- Start with 25 gold and 20 servings. Stand beer sells for 2 gold; a replacement barrel costs 15 gold for 20 servings. The seven traveler profiles have different group orders, patience, and tipping behavior. They walk along the road, may stop, wait in a bounded FIFO line, then leave with a visible reaction. They use the supplied static art rather than fabricated walk cycles.
- Storage, counter, mugs, advertising, seating, quick-pour tap, and awning all have real effects and place their respective props. The Tiki Bar costs **85 gold and 20 reputation**, replaces the building and its collision footprint, adds capacity, increases traffic, speeds pouring and sells beer for 3 gold. Shack, Store, Restaurant, and Merchant Corporation are catalogued but not purchasable.
- Hospitality extends patience, Commerce improves the tip threshold, Brewing reduces pour time, and Management can increase queue capacity. Confirmed sales build reputation and attract more customers. All skills are bounded in v0.1.
- Morning, afternoon and evening change traffic, followed by a short closed period. A full day takes 180 active seconds. Toggle trading in Settings; menus, the opening and hidden tabs do not advance the economy. No offline sales or catch-up.
- The ledger is accrual-based: fulfillment recognizes revenue and cost of goods, the till holds the payment until collected, barrels add to inventory value, and upgrades are reported under expenses. Currency accounting uses integer hundredths of a gold coin; receipts and spendable gold use whole coins. End-of-day accounting retains 14 daily entries plus lifetime totals. If the stand is dry and cannot afford a barrel, the supplier offers three free recovery servings; this is only available with no beer, filled mugs or money left at the till.

## Architecture

- [catalog.ts](../../src/ale/catalog.ts) defines stages, customers, skills and tunable economy. [business.ts](../../src/ale/business.ts) owns commands, prices, accounting, stock and progression. Pouring moves stock value into reusable mugs. A given order ID can be fulfilled once; collecting atomically clears the outstanding till amount.
- [traffic.ts](../../src/ale/traffic.ts) owns a capped runtime roster, road lanes, queue positions, purchase intent, orders and patience. The initial visitor approaches promptly. Visitors themselves restart on reload, but completed orders, till, inventory and finances persist. Customers do not physically block the merchant.
- [world.ts](../../src/ale/world.ts) uses Phaser 3 with nearest-neighbor Canvas rendering, manifest-scaled sprites, grounded depth sorting, bounded camera tracking and the four-direction merchant atlas. [layout.ts](../../src/ale/layout.ts) keeps solid collision rectangles separate from visible overhangs. Counter and supplier access require proximity; fixed customer lanes avoid wandering through scenery. The plot northeast of the stand is marked for future construction.
- [main.ts](../../src/ale/main.ts) connects the scene to accessible HTML controls and the tutorial. [save.ts](../../src/ale/save.ts) validates the dedicated `idle-realms:ale-to-empire:v1` save, detects competing tab writes, rejects corrupted data without overwriting it, and resets only Game 6 with an explicit second confirmation.

## Artwork

We verified PNG headers, dimensions and chunk checksums for all **160** entries in the supplied pack, then curated **57 runtime PNGs** for this release. The opening uses a 900-pixel derivative of the supplied opening art. The **10 byte-original source sheets** are preserved in [source-art](./source-art/) outside the Vite public directory. The [pack documentation](./art-pack/) includes the original manifest, art direction, validation and handoff. Asset IDs remain stable; only selected runtime art and the opening derivative are in `public/assets/ale-to-empire`.

## Verification

```powershell
node --test test/ale.test.mjs
npm.cmd run typecheck:ale
npm.cmd run build
npm.cmd run preview -- --host 127.0.0.1 --port 4196
```

Run the rendered acceptance from a second terminal with an isolated Chrome instance listening on port 9342:

```powershell
$env:ALE_SCREENSHOTS = 'docs/ale-to-empire/screenshots'
node test/ale.browser.mjs
```

The acceptance goes from the hub to a fresh game, then plays through the first service, replacement barrel, counter upgrade and Tiki Bar in the rendered game. It does not edit the save to reach the milestone. A separately labelled near-midnight save fixture covers day rollover. The isolated Chrome context also checks touch movement, resizing, the Continue card and Game 6-only reset.

The verified natural run served **29 customers**, observed **two waiting customers**, collected **90.00 gold revenue**, and recognized **30.00 gold of goods sold** before charging **99.00 gold** in upgrades. The counter and Tiki Bar purchases are capital outlays displayed under expenses in this demo. The mobile checks used 390 ? 844 portrait, 844 ? 390 landscape, and 768 ? 1024 tablet emulation. Eight Game 6 cases, both Game 6 and Blackroot typechecks, the production build, 24 God's Pit unit cases and the existing God's Pit/hub browser regression passed. All seven HTML entry routes returned 200.

- [First order](./screenshots/first-order-desktop.png)
- [Tiki Bar desktop](./screenshots/tiki-desktop.png)
- [Tiki Bar mobile portrait](./screenshots/tiki-mobile.png) and [landscape](./screenshots/tiki-landscape.png)
- [Ledger](./screenshots/ledger-desktop.png)

## Limitations and v0.2

Physical iOS and Android testing remains outstanding. The demo has one roadside map, one beverage, one supplier, one operating model and static customers. No simulated staff, interiors, later-stage businesses, or offline progress. A saved day records upgrade cash outlay as expenses rather than depreciating it. Prototype balance, traffic and early prices merit more playtesting.

Prioritize customer walk/pour/serve animations and audio, then deepen the Tiki Bar with a second drink, distinct order preferences, and a supplier relationship or delivery schedule. Keep the profitable active service loop intact before adding staff or opening the Shack.
