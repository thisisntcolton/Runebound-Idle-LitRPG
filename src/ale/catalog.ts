export const SAVE_KEY = 'idle-realms:ale-to-empire:v1';
export const skills = ['Hospitality', 'Commerce', 'Brewing', 'Management'] as const;
export type Skill = typeof skills[number];
export const market = {
  startingGold: 25, startingBeer: 20, price: 2, barrelPrice: 15, barrelSize: 20,
  morning: 0, afternoon: 60, evening: 120, closing: 165, dayLength: 180
} as const;
export const upgrades = {
  storage: { name: 'Extra barrel rack', price: 22, reputation: 3, benefit: '+20 beer storage', art: 'service.triple_barrel_rack' },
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
  { name: 'Human Knight', art: 'characters.knight', patience: 25, second: .40, tip: true },
  { name: 'Dwarven Miner', art: 'characters.dwarf_miner', patience: 28, second: .62, tip: false },
  { name: 'Elven Archer', art: 'characters.elf_archer', patience: 23, second: .18, tip: true },
  { name: 'Orc Mercenary', art: 'characters.orc_mercenary', patience: 22, second: .56, tip: false },
  { name: 'Goblin Merchant', art: 'characters.goblin_trader', patience: 25, second: .14, tip: false },
  { name: 'Wizard', art: 'characters.wizard', patience: 34, second: .22, tip: true },
  { name: 'Ranger', art: 'characters.ranger', patience: 26, second: .40, tip: false },
] as const;
