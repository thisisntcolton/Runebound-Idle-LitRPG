# From Ale to Empire: audit and v0.2 integration plan

Audit date: 2026-12-24. Base: `origin/main` at `4c42e59`. Work branch: `feature/ale-to-empire-v002-living-establishment`.

## Authoritative implementation

The game source is byte-identical on `main`, `feature/ale-to-empire-v001-humble-beginnings`, `art/idle-realms-assets` and every other branch that contains it. `main` is used as the base because it also carries the later Vercel route fix (`86edccc`). The art branch adds artwork only, no gameplay.

## What exists

| Area | State in v0.1 | Source |
| --- | --- | --- |
| Economy, stock, ledger, XP | Implemented. Pure `transact()` commands; integer cents; one-time order IDs | `business.ts` |
| Stages | Beer Stand and Tiki Bar playable. Shack, Store, Restaurant, Corporation are catalogue names only | `catalog.ts` |
| Upgrades | Seven, all with real effects | `catalog.ts`, `business.ts` |
| Customers | Seven profiles, bounded FIFO queue, patience, reactions | `traffic.ts` |
| Merchant | Player-controlled. Pour (timed), serve, collect, restock | `main.ts`, `world.ts` |
| Brewing | A skill that speeds pouring. No recipes, ingredients or brewing station | `business.ts` |
| Inventory | One product (beer) in barrels and mugs. No item system | `business.ts` |
| Save | `idle-realms:ale-to-empire:v1`, strict validation, tab-conflict and corruption protection. The hub also decodes this save | `save.ts`, `hub/games.js` |
| UI | HTML controls and dialogs around a Phaser canvas; desktop, portrait, landscape | `main.ts`, `style.css` |
| Tests | 8 unit cases; one rendered acceptance run | `test/ale.*.mjs` |

**Player path, start to current ceiling:** opening, approach the counter, pour, serve, collect the till, restock (15 gold for 20 servings), buy a first upgrade, then reach 85 gold and 20 reputation for the Tiki Bar. After that, the remaining upgrades and an endless service loop. There is no later purchasable stage.

## Gaps and debt found

- Customers are single static front-facing images that slide in every direction, and vanish from the transaction the moment they are served.
- The merchant has a walk cycle only. Pouring and serving have no visual. He walks in place when pushing against a wall.
- The merchant serves from the customers' side of the counter, next to the queue.
- Each building is one flattened exterior image. Upgrades are loose props laid over it.
- Mugs on the counter are drawn at 0.66 scale and the camera zooms at 1.15, 1.25 or 1.55, so logical pixels are uneven.
- Stock on hand is never visible in the world.
- `shopRows` rebuilds asset paths by string replacement.
- `AGENTS.md` describes Blackroot as the current focus and does not mention this game. Its general rules (save safety, no unapproved commits, test real behaviour) are applied here.

## Plan

1. **Import** only runtime atlases plus each pack's manifest, README and validation report. High-resolution masters stay on the art branch. A script derives one compact registry from the manifests, so no sprite coordinate is typed by hand.
2. **Animate** with pure, time-based clip functions. The simulation owns *what* an actor is doing and for how long; the renderer only turns that into a frame. No reward ever depends on an animation event.
3. **Build** both existing stages from modules described as data (`establishment.ts`). Collision comes from the manifest footprints of the same modules.
4. **Show stock**: kegs, filled and empty mugs and the uncollected till are drawn from the save. A Stock panel and every menu icon use the registry.
5. **Verify** with unit tests, an old-versus-new throughput simulation, and rendered play.

## Decisions taken

- **The merchant now works behind the counter.** The supplied counters, shelves and pour/serve poses are drawn for it. The supplier trip gets slightly longer; the effect is measured in the integration report.
- **Payment stays at the moment of serving**, as in v0.1. The customer therefore pays and receives at the counter, steps aside, then drinks and leaves. Drinking has no economic effect.
- **Upgrades map to modules, not to new mechanics.** Prices, requirements, effects and save fields are untouched.
- **Beer is `items.served_drinks.pale_ale`.** The pack's own cross-reference names it as the successor of the existing beer icon. No other drink, food or ingredient becomes playable.
- **Tavern architecture is not placed.** It belongs to stages the design documents do not yet define.

## Save compatibility

No schema change and no migration. A position saved in front of the old counter stays valid if it is clear, and otherwise uses the existing "move to start" fallback.
