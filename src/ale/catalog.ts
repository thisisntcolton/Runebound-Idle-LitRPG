export const SAVE_KEY = 'idle-realms:ale-to-empire:v1';
export const skills = ['Hospitality', 'Commerce', 'Brewing', 'Management'] as const;
export type Skill = typeof skills[number];
export const market = {
  startingGold: 25, startingBeer: 20,
  morning: 0, afternoon: 60, evening: 120, closing: 165, dayLength: 180
} as const;
/**
 * Everything the business can sell. Prices are whole gold; `packPrice` buys `packSize` units.
 * A drink is poured into a mug when it is ordered. Food is taken from the shelf.
 */
export const products = {
  ale: { name: 'Pale ale', one: 'pale ale', many: 'pale ales', kind: 'drink', price: 2, tikiBonus: 1, packSize: 20, packPrice: 15, pack: 'Barrel',
    capacity: { stand: 40, tiki: 60 }, icon: 'items.served_drinks.pale_ale', packIcon: 'items.containers_supply.sealed_ale_cask' },
  rolls: { name: 'Bread rolls', one: 'bread roll', many: 'bread rolls', kind: 'food', price: 1, tikiBonus: 0, packSize: 10, packPrice: 5, pack: 'Basket',
    capacity: { stand: 20, tiki: 40 }, icon: 'items.bakery_snacks.bread_rolls', packIcon: 'items.bakery_snacks.bread_rolls' },
  pretzel: { name: 'Pretzels', one: 'pretzel', many: 'pretzels', kind: 'food', price: 2, tikiBonus: 0, packSize: 10, packPrice: 8, pack: 'Tray',
    capacity: { stand: 20, tiki: 40 }, icon: 'items.bakery_snacks.pretzel', packIcon: 'items.bakery_snacks.pretzel' },
} as const;
export type ProductId = keyof typeof products;
export const productIds = Object.keys(products) as ProductId[];
export const foodIds = productIds.filter(id => products[id].kind === 'food');
/** Largest quantity of one product in a single order. */
export const orderLimit = 2;

/** One role for now. Saves hold a list, so later roles need a row here and a behaviour. */
export const jobs = {
  bartender: { name: 'Bartender', hire: 20, wage: 5, served: 10, minimumShift: 45, slower: 1.3 },
} as const;
export type JobId = keyof typeof jobs;

/** Active seconds between interested customers. People who only pass by are not part of this. */
export const demand = {
  stand: { shortest: 12, longest: 30, rush: .12 },
  tiki: { shortest: 8, longest: 20, rush: .18 },
  rushGap: [4, 3], lull: .08,
} as const;
export const upgrades = {
  storage: { name: 'Extra barrel rack', price: 22, reputation: 3, benefit: '+20 ale and +10 of each food in storage', art: 'service.triple_barrel_rack' },
  counter: { name: 'Oak serving counter', price: 14, reputation: 1, benefit: 'Adds one queue space', art: 'service.bar_center' },
  mugs: { name: 'More pewter mugs', price: 12, reputation: 1, benefit: '+2 mugs', art: 'service.tankard_shelf' },
  signs: { name: 'Painted roadside sign', price: 18, reputation: 3, benefit: 'More travelers stop', art: 'stand.tankard_signpost' },
  seating: { name: 'Roadside seating', price: 24, reputation: 5, benefit: 'Customers wait 8 seconds longer', art: 'seating.bench_horizontal' },
  efficiency: { name: 'Quick-pour tap', price: 25, reputation: 6, benefit: 'Pour 35% faster', art: 'service.brass_tap_stand' },
  awning: { name: 'Covered awning', price: 28, reputation: 8, benefit: 'Favorable service gains +1 reputation', art: 'stand.striped_canopy' },
} as const;
export type Upgrade = keyof typeof upgrades;
export const stages = [
  { id: 'stand', name: 'Beer Stand', art: 'structures.01_beer_stand', price: 0, reputation: 0, playable: true },
  { id: 'tiki', name: 'Tiki Bar', art: 'tiki.thatch_umbrella', price: 85, reputation: 20, playable: true },
  { id: 'shack', name: 'Shack', art: 'structures.03_shack', playable: false },
  { id: 'store', name: 'Store', art: 'structures.04_store', playable: false },
  { id: 'restaurant', name: 'Restaurant', art: 'structures.05_restaurant', playable: false },
  { id: 'corporation', name: 'Merchant Corporation', art: 'structures.06_corporation', playable: false },
] as const;
export type Stage = 'stand' | 'tiki';
export const customers = [
  { name: 'Human Knight', art: 'characters.knight', patience: 25, second: .40, tip: true, likes: { ale: .92, rolls: .16, pretzel: .22 } },
  { name: 'Dwarven Miner', art: 'characters.dwarf_miner', patience: 28, second: .62, tip: false, likes: { ale: 1, rolls: .12, pretzel: .30 } },
  { name: 'Elven Archer', art: 'characters.elf_archer', patience: 23, second: .18, tip: true, likes: { ale: .66, rolls: .44, pretzel: .10 } },
  { name: 'Orc Mercenary', art: 'characters.orc_mercenary', patience: 22, second: .56, tip: false, likes: { ale: .96, rolls: .20, pretzel: .32 } },
  { name: 'Goblin Merchant', art: 'characters.goblin_trader', patience: 25, second: .14, tip: false, likes: { ale: .70, rolls: .14, pretzel: .42 } },
  { name: 'Wizard', art: 'characters.wizard', patience: 34, second: .22, tip: true, likes: { ale: .72, rolls: .40, pretzel: .20 } },
  { name: 'Ranger', art: 'characters.ranger', patience: 26, second: .40, tip: false, likes: { ale: .86, rolls: .38, pretzel: .16 } },
] as const;
