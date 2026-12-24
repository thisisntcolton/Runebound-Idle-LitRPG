# v0.2 "Living Establishment": integration report

Branch `feature/ale-to-empire-v002-living-establishment`, based on `main` at `4c42e59`. Art imported from `art/idle-realms-assets` at `2f40ad9`. See [the audit and plan](./AUDIT-AND-PLAN-V02.md) for the starting point.

Prices, requirements, upgrade effects, payments, reputation and the save format are the same as v0.1.

## What each pack does in the game

| Pack | In play |
| --- | --- |
| G6-ART-002 merchant | All 16 clips in one controller. He walks only when he actually moves, faces the tap to pour for exactly the real pour time, hands the mug over facing the customer, then turns back to the counter |
| G6-ART-003 customers | All seven characters. Walk, idle, order, pay, receive and drink are driven by each customer's simulation state |
| G6-ART-004 environments | Both stages are assembled from modules. Each of the seven upgrades changes both buildings. Collision uses the manifest footprints |
| G6-ART-005 consumables | All 128 items are registered. The interface uses the 32x32 icons; barrels and mugs in the world are native-size sprites that follow the save |

### A customer visit

Arrive on the road, join the queue, order at the counter, wait, pay and receive, carry the mug to a free spot (benches first, once Roadside seating is owned), drink one sip more than the mugs ordered, leave. The sale is committed once, before any of the pay-to-leave steps begin.

## Architecture

- `tools/ale-import-art.mjs` copies runtime atlases and pack documents, checks declared checksums and generates `src/ale/art/registry.generated.ts`. For a new pack, add an entry there and run it.
- `art/registry.ts` gives typed access to textures, modules, items and clips.
- `animation.ts` turns state and elapsed time into a frame. It cannot change gameplay.
- `establishment.ts` describes buildings as lists of modules around one anchor. A later stage needs a new list, not new rendering code.
- `stock.ts` is the only link between gameplay quantities and item art.
- `world.ts` draws. The canvas is sized in device pixels and zooms by whole numbers only, so art pixels stay square.
- Adding `?ale-debug` to the address exposes a read-only `aleDebug()` snapshot used by the rendered tests.

High-resolution masters, GIFs and previews were deliberately not imported. They remain on the art branch.

## Behaviour changes to know about

- The merchant works **behind** the counter, entering from the west end. New games start beside it.
- The next customer steps up about 0.3 seconds later, because the previous one is still being handed a mug.
- A Stock button joins the menu bar.

The same automated player, with the same 40 random seeds per setup, gave these averages for one trading day:

| Setup | Served, v0.1 | Served, v0.2 | Revenue, v0.1 | Revenue, v0.2 |
| --- | ---: | ---: | ---: | ---: |
| New stand | 63.1 | 61.9 | 198.5 | 194.7 |
| Stand with counter, mugs, seating, sign | 73.8 | 72.0 | 232.0 | 226.5 |
| Tiki Bar, all upgrades | 74.0 | 73.8 | 333.1 | 332.2 |

This assumes 4.6 seconds per supplier trip instead of 3.6. No price was adjusted to compensate.

## Verification

Run on 2026-12-24, Windows 11, Node 24, headless desktop Chrome, production build.

| Check | Result |
| --- | --- |
| Game unit tests (`ale.test.mjs`, `ale-art.test.mjs`) | 20 of 20 passed |
| Natural playthrough from new game to Tiki Bar, then reload, phone, rollover, reset (`ale.browser.mjs`) | Passed. 25 customers served, 90.00 gold revenue, books reconciled |
| Seven rendered scenes (`ale-living.browser.mjs`) | Passed three times in a row. No missing textures, failed requests, console errors or warnings |
| Save written by the actual v0.1 build, opened in v0.2 | Passed. Every economic field identical |
| Production build; game and Blackroot type checks | Passed |
| Blackroot unit tests | 67 of 67 passed |
| God's Pit unit tests, Runebound unit test, God's Pit and hub browser test | Passed |
| All seven game pages | HTTP 200 |
| Frame rate, phone emulation at 3x density with 4x CPU slowdown | 60 fps, the same as v0.1 |

Two existing tests were updated because the merchant now stands elsewhere: the walking directions in `ale.browser.mjs`, and the service-point and customer-cap assertions in `ale.test.mjs`. Customers enjoying a drink no longer count toward the limit of 11 travelers.

## Screenshots

| | v0.1 | v0.2 |
| --- | --- | --- |
| Beer Stand | [first order](./screenshots/first-order-desktop.png) | [new](./screenshots/v02/stand-desktop.png), [upgraded](./screenshots/v02/stand-upgraded-desktop.png) |
| Tiki Bar | [desktop](./screenshots/tiki-desktop.png) | [desktop](./screenshots/v02/tiki-upgraded-desktop.png) |
| Phone | [portrait](./screenshots/tiki-mobile.png), [landscape](./screenshots/tiki-landscape.png) | [portrait](./screenshots/v02/tiki-mobile.png), [landscape](./screenshots/v02/tiki-landscape.png) |
| Service | no animation | [pouring](./screenshots/v02/pouring-desktop.png), [serving](./screenshots/v02/serving-desktop.png), [drinking](./screenshots/v02/drinking-desktop.png) |
| Menus | [ledger](./screenshots/ledger-desktop.png) | [stock](./screenshots/v02/stock-desktop.png), [upgrades](./screenshots/v02/upgrades-desktop.png), [stock on a phone](./screenshots/v02/stock-mobile.png) |

## Known limitations

- Not tested on physical phones, or in Safari or Firefox. All rendered checks used desktop Chrome, with phone emulation.
- The first visit downloads about 2.7 MB instead of 1.0 MB.
- Customers stand at the benches. The pack has no seated or walk-with-mug poses; a carried mug is a separate sprite placed at the hand.
- The merchant's west pour is a mirrored east pour, and some customer walk cycles are subtle, as the packs' own notes say.
- The game is still silent.
- Night is a flat tint. Lanterns do not cast light.

## Decisions for the owner

1. **Next stage.** The Shack has a name but no price, rules or effects. The tavern walls, roofs, floors and furniture are ready for it once it is designed.
2. **A second product.** The registry can show any drink or meal, but recipes, prices and preferences need a design first.
3. **Retiring v0.1 art.** 24 v0.1 images are no longer loaded. They are kept until this version is approved.
4. **Hub card.** It still says version 0.1. That file is shared by every game, so it was left alone.

## Asset usage

Generated by `node tools/ale-art-usage.mjs`. "Not shown" means registered and tested but without a place in current gameplay: other drinks, food and ingredients have no mechanics, and tavern architecture belongs to later stages.

### G6-ART-004 modules: 36 of 128 shown

| Group | Shown | Registered, not shown |
| --- | --- | --- |
| stand | log_upright, timber_crossbeam, counter_center, olive_canopy, striped_canopy, wood_screen, plank_stoop, tankard_signpost | log_bracket_post, timber_diagonal_brace, counter_left, counter_right, counter_corner, shingle_canopy, olive_valance, side_rail |
| tiki | corner_pillar, thatch_center, thatch_left, thatch_right, thatch_umbrella, burgundy_curtain, counter_center, counter_left, counter_right, bottle_shelf | rope_post, rope_beam, diagonal_brace, thatch_corner, thatch_eave, hanging_vine |
| architecture | none | back_wall_plain, back_wall_window, back_wall_closed_door, back_wall_open_door, wall_left_end, wall_right_end, wall_left_return, wall_right_return, fireplace, chimney_panel, timber_pillar, stone_pillar, divider_horizontal, divider_vertical, stairs_north, stair_landing |
| service | bar_center, bar_left, bar_right, tapped_keg, upright_barrel, double_keg_rack, triple_barrel_rack, tankard_shelf, empty_shelf, brass_tap_stand | bar_corner, bottle_shelf, sideboard, wash_basin, brewing_workbench, cash_desk |
| seating | table_horizontal, bench_horizontal, umbrella_table | table_vertical, table_round, table_square, chair_south, chair_west, chair_east, chair_north, bench_vertical, bar_stool, low_stool, picnic_table, booth_burgundy, booth_green |
| decor | wall_lantern, standing_lantern, stacked_crates, potted_plant | candle, chandelier, tankard_sign, chalkboard, banner_red, banner_olive, grain_sacks, firewood, supply_basket, hanging_plant, rail_fence, fence_gate |
| roof_trim | none | roof_left, roof_center, roof_right, gable_front, eave_trim, ridge_beam, chimney, dormer_window, floor_border_horizontal, floor_border_vertical, floor_border_corner, stone_threshold, rug_burgundy, rug_green, rug_round, straw_mat |
| terrain | deck_planks | oak_planks, walnut_planks, pine_planks, oak_parquet, cobble, sandstone, slate, brick, packed_dirt, grass, sand, gravel, carpet_burgundy, carpet_green, reed_mat |

### G6-ART-005 items: 13 of 128 shown

| Group | Shown | Registered, not shown |
| --- | --- | --- |
| items.served_drinks | pale_ale | amber_ale, dark_ale, stout, wheat_beer, red_ale, honey_mead_horn, apple_cider, red_wine, white_wine, water_glass, hot_tea, herbal_infusion, milk_mug, berry_juice, mulled_wine |
| items.bottled_drinks | none | pale_ale_bottle, amber_ale_bottle, dark_ale_bottle, stout_bottle, cider_bottle, mead_flask, red_wine_bottle, white_wine_bottle, fruit_wine_bottle, spiced_cordial_bottle, herbal_tonic_bottle, spring_water_flask, milk_jug, berry_juice_bottle, sealed_clay_pitcher, ale_growler |
| items.brewing_ingredients | none | barley, wheat, rye, oats, pale_malt, roasted_malt, dark_malt, hops, brewing_yeast, honeycomb, honey_jar, spring_water, raw_sugar, cinnamon, juniper, dried_brewing_fruit |
| items.pantry_ingredients | none | cheese_wedge, butter, eggs, flour_sack, salt_crock, potatoes, carrots, onions, garlic, mushrooms, apples, berries, tomatoes, cabbage, raw_fish, raw_beef |
| items.prepared_meals | none | roast_chicken, beef_stew, tomato_soup, mushroom_soup, grilled_fish, grilled_steak, grilled_sausages, roast_vegetables, cheese_board, bread_and_cheese, charcuterie_platter, rustic_sandwich, meat_pie, baked_fish_fillets, oat_porridge, hearty_breakfast |
| items.bakery_snacks | none | bread_loaf, bread_rolls, pretzel, herb_flatbread, biscuits, crackers, berry_tart, apple_pie, honey_cake, cinnamon_roll, doughnut, jam_jar, fruit_bowl, mixed_nuts, dried_fruit, honey_pudding |
| items.containers_supply | empty_pewter_mug, sealed_ale_cask, upright_sealed_keg, food_crate, grain_sack | empty_wooden_tankard, empty_ceramic_cup, empty_wine_goblet, empty_glass_bottle, empty_clay_jug, water_pitcher, tapped_keg, empty_wicker_basket, empty_wooden_plate, serving_tray, empty_soup_bowl |
| items.inventory_utility | gold_coin, coin_purse, coin_stack, ledger, reputation, hammer, supply_token | recipe_scroll, receipt, key_ring, brewing_paddle, soup_ladle, wooden_mallet, kitchen_knife, weighing_scale, hourglass |

Scene atlases loaded: 9 of 23 (plus merchant and seven customer sheets).
