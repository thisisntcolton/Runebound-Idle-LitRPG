// ============================================================
// WHAT THE TOWN CAN LAY ITS HANDS ON
//
// Workshops, parties and commercial orders are paid for all at once or not
// at all. They take from your bags and, once the Caravan Depot stands, from
// the Warehouse as well: only what is above the amount kept back there.
// ============================================================
import { state } from '../core/state.js';
import { itemCount, removeItem, spendGold } from './inventory.js';
import { hasBuilding } from './projects.js';
import { hasWarehouse, spare, takeFromShelves, warehouseShut } from './warehouse.js';

const shelvesOpen = () => hasBuilding('pr_caravan_depot') && hasWarehouse() && !warehouseShut();
export const onHand = id => itemCount(id) + (shelvesOpen() ? spare(id) : 0);
export const canPay = ({ gold = 0, items = {} }) => state.gold >= gold && Object.entries(items).every(([id, n]) => onHand(id) >= n);

/** Take the whole price, or nothing. Bags first, then the shelves. */
export function pay(price) {
  if (!canPay(price) || !spendGold(price.gold || 0)) return false;
  for (const [id, n] of Object.entries(price.items || {})) {
    const bags = Math.min(n, itemCount(id));
    if (bags) removeItem(id, bags);
    if (n > bags) takeFromShelves(id, n - bags);
  }
  return true;
}
/** Add several piles of goods together. */
export function sum(...piles) {
  const all = {};
  for (const pile of piles) for (const [id, n] of Object.entries(pile || {})) all[id] = (all[id] || 0) + n;
  return all;
}
