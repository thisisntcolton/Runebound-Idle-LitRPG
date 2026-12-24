import type { ItemId } from './art/registry.ts';
import { beerCapacity, mugCapacity, type Save } from './business.ts';

export type StockSlot = { item: ItemId; name: string; count: number; capacity?: number };

/** The only link between gameplay quantities and item art. Artwork without a row here is not playable. */
export function stockSlots(s: Save): StockSlot[] {
  return [
    { item: 'items.containers_supply.sealed_ale_cask', name: 'Ale in barrels', count: s.beer, capacity: beerCapacity(s) },
    { item: 'items.served_drinks.pale_ale', name: 'Poured ale', count: s.mugs.length, capacity: mugCapacity(s) },
    { item: 'items.containers_supply.empty_pewter_mug', name: 'Clean mugs', count: mugCapacity(s) - s.mugs.length, capacity: mugCapacity(s) },
    { item: 'items.inventory_utility.coin_stack', name: 'Gold at the till', count: s.till },
    { item: 'items.inventory_utility.coin_purse', name: 'Gold in purse', count: s.gold },
  ];
}
