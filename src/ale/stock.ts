import type { ItemId } from './art/registry.ts';
import { drinkIds, ingredientIds, ingredients, productIds, products } from './catalog.ts';
import { capacity, filled, mugCapacity, offered, onHand, owns, pantryRoom, type Save } from './business.ts';

export type StockSlot = { item: ItemId; name: string; count: number; capacity?: number };

/** The only link between gameplay quantities and item art. Artwork without a row here is not playable. */
export function stockSlots(s: Save): StockSlot[] {
  const shown = (id: typeof productIds[number]) => offered(s, id) || onHand(s, id) > 0;
  return [
    ...productIds.filter(shown).map((id): StockSlot => ({ item: products[id].kind === 'drink' ? products[id].packIcon : products[id].icon,
      name: products[id].name + (products[id].kind === 'drink' ? ' in barrels' : ''), count: s.stock[id].units, capacity: capacity(s, id) })),
    ...drinkIds.filter(shown).map((id): StockSlot => ({ item: products[id].icon, name: 'Poured ' + products[id].one, count: filled(s, id), capacity: mugCapacity(s) })),
    { item: 'items.containers_supply.empty_pewter_mug', name: 'Clean mugs', count: Math.max(0, mugCapacity(s) - s.mugs.length), capacity: mugCapacity(s) },
    ...(owns(s, 'brewery') ? ingredientIds.map((id): StockSlot => ({ item: ingredients[id].icon, name: ingredients[id].name, count: s.pantry[id].units, capacity: pantryRoom(s) })) : []),
    { item: 'items.inventory_utility.coin_stack', name: 'Gold at the till', count: s.till },
    { item: 'items.inventory_utility.coin_purse', name: 'Gold in purse', count: s.gold },
  ];
}
