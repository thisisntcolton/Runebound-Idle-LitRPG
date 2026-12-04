# Blackroot Culinary Update

Work on `feature/blackroot-culinary-expansion`, based on desktop checkpoint `76d8205`. The first culinary implementation is `4c396dd`. Check the remote branch tip for the latest verification and handoff.

## Play the update

Restore Blackroot’s campfire and approach it. Select Cookbook from the campfire interaction, or open it through Crafting. The Great Hall interior also supports cooking. The Character overview and Inventory provide access to packed meals, and Chronicle links to the collection and shows its completion count. Meals can be eaten away from the hearth outside combat, fishing, and recovery.

The cookbook contains 200 recipes across all 13 requested categories. The rarity split is 70 Common, 50 Uncommon, 40 Rare, 25 Epic, 10 Legendary, and 5 Mythical. Search matches names, ingredients, categories, and rarities. The selected recipe displays the discovery condition, current ingredients against the next batch cost, servings, restoration, and effects.

### Ingredient sources

| Ingredient | Acquisition |
| --- | --- |
| Generic provisions, stored firewood, carried water | Existing gathering, hauling, water collection and production systems. Cooking reads carried food and water and uses stored wood as fuel. |
| Woodland berries and wild herbs | Gathering existing food nodes grants culinary forage alongside generic food. Fixed worker-farm patches grant potatoes and herbs. |
| Farm crops | A successful farm-plot harvest adds one ingredient matching the planted crop. Generic food yield, the granary destination, grow time and Farming XP follow the existing harvest path. |
| Rabbit meat | Normal Hunter’s Glade rabbit victories award one meat alongside their regular food and pelt. |
| Boar meat | Uses the existing Wild Boar combat loot. |
| Named fish | Uses the existing species bag. Cooking spends the fish and leaves its Angler’s Journal discovery intact. |

Recipes unlock from Cooking level, successful experiments, meeting named residents, merchant folios, recorded regions, campaign progress, combat loot, or fish discoveries. Merchant folios use carried gold and are sold in the existing shops. Combat recipes use recorded victories over the indicated loot source, including rare Wild Boar and Black Bear encounters. Records from existing saves count toward eligible discoveries. Prepared meals, ingredient stacks, folio purchases, and legacy rewards are saved in the existing `orc-village-v1` record.

### Progression and food effects

Cooking uses the existing 1–99 XP curve. Preparing a batch gives its listed XP. Eating ordinary carried food retains its existing Cooking XP and survival recovery. The cookbook shows the next milestone.

| Cooking level | Milestone |
| ---: | --- |
| 20 | Every fifth batch of a Common or Uncommon recipe packs an extra serving. |
| 40 | Recipes costing at least two stored wood use one less wood. |
| 60 | Recipes costing at least two generic provisions use one fewer provision. |
| 80 | Every fourth batch of a Rare, Epic or Legendary recipe packs an extra serving. |
| 99 | The five Mythical recipes become cookable when their discovery and ingredient conditions are met. |

Epic farm recipes provide a repeatable route to level 99 alongside rarer fish dishes. A prepared meal restores the listed vitals and can apply one temporary effect. A new buff meal replaces the previous buff. Meals without a buff leave the current effect running. The three-second serving cooldown and buff expiry use absolute timestamps and persist through reload. Death clears the active meal effect. Each Mythical recipe has a separate first-serving reward of one point of maximum health or stamina. Across all five recipes the permanent total is +3 health and +2 stamina. Permanent rewards and packed ingredients survive the normal death flow.

## Verification and continuation

The recipe catalog is in `src/orcvillage/data-cooking.ts`, the rule and save-validation functions are in `systems/Cooking.ts`, and the shared cookbook panel is in `ui/Cookbook.ts`. Those latter paths are relative to `src/orcvillage`. `MainScene.ts` connects the existing action handlers and persists each culinary transaction as a single save.

```powershell
git fetch origin
git switch feature/blackroot-culinary-expansion
git pull --ff-only
npm ci
npm run typecheck:orc
npm run build
Get-ChildItem test/orc-*.test.cjs | ForEach-Object { node $_.FullName; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE } }
```

`test/orc-cooking.test.cjs` validates all recipes and their ingredient sources, discovery predicates and purchase, mastery thresholds, cooldown and buff replacement, expiry, permanent reward receipts, and legacy save loading. For local Chromium verification, follow the browser setup in the [desktop handoff](DESKTOP-UI-HANDOFF.md) and run `node test/orc-desktop.browser.mjs`. The browser suite exercises cookbook controls on desktop and mobile, a recipe experiment, eating and reloading, Chronicle, a Riverhaven folio purchase, and cooking and eating two Mythical servings for a single permanent reward. Typecheck, production build, all 29 Blackroot regression scripts, the responsive layout suite, and the Chromium suite passed. For extended manual testing, progress a new save through farming, fishing and hunting, and compare the high-level recipe effort with the desired campaign pace. Physical-device testing is still pending.

[Desktop cookbook](culinary-screenshots/shot-culinary-cookbook.png) · [Mobile packed meals](culinary-screenshots/shot-culinary-mobile.png) · [Active meal on the HUD](culinary-screenshots/shot-culinary-hud.png)

## Artwork production

The cookbook uses the desktop window artwork, existing mobile frames, and Blackroot’s Cooking, bag, fish and water illustrations. Dedicated culinary illustrations can be added independently.

| Priority / asset | Destination and exact filenames | Dimensions, transparency and scaling | Visual reference |
| --- | --- | --- | --- |
| P1 / Cookbook navigation icon | `public/assets/blackroot/ui/icon-cookbook.png` | 128×128 RGBA PNG, 12 px clear around the silhouette. Display at 24–48 CSS px. No nine-slice. | Grease-stained leather folio with a bronze clasp and a wooden spoon. Match `icon-story.png`. |
| P2 / Dish-category illustrations | Directory `public/assets/blackroot/ui/cooking/categories/`. Files `breakfasts.png`, `soups.png`, `stews.png`, `grilled-meats.png`, `fish-dishes.png`, `vegetable-dishes.png`, `breads.png`, `desserts.png`, `beverages.png`, `regional-specialties.png`, `tribal-feasts.png`, `legendary-meals.png`, `mythical-meals.png`. | Each 256×192 RGBA PNG with at least 16 px transparent padding. Fit within 108×82 CSS px on desktop and 52×40 on mobile. No nine-slice. | Match the angled perspective and warm highlights of `icon-food.png` and `menus/skill-cooking.png`. Use distinctly readable shapes for a bowl, skewer, loaf, cup and platter. |
| P2 / Ingredient icons | Directory `public/assets/blackroot/ui/cooking/ingredients/`. Files `wild-herbs.png`, `woodland-berries.png`, `rabbit-meat.png`, `boar-meat.png`, `potato.png`, `carrot.png`, `turnip.png`, `wheat.png`, `cabbage.png`, `pumpkin.png`. | Each 128×128 RGBA PNG with 10 px transparent padding. Display at 24–36 CSS px. No nine-slice. | Use the existing farm sprite palette and resource icon treatment. Fish already use the species atlas. |
| P3 / Active meal emblem | `public/assets/blackroot/ui/cooking/icon-active-meal.png` | 96×96 RGBA PNG. Keep the key silhouette readable at 16–24 CSS px. No nine-slice. | Small meal dish and rising steam. Match the warm gold HUD treatment of `icon-eat.png`. |
