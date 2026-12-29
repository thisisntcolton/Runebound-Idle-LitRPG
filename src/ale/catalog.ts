export const SAVE_KEY = 'idle-realms:ale-to-empire:v1';
export const skills = ['Hospitality', 'Commerce', 'Brewing', 'Management'] as const;
export type Skill = typeof skills[number];
export const market = {
  startingGold: 25, startingBeer: 20,
  morning: 0, afternoon: 60, evening: 120, closing: 165, dayLength: 180
} as const;
/**
 * Everything the business can sell. Prices are whole gold; `packPrice` buys `packSize` units.
 * `packSize` is also one keg in the yard. A `brewed` product cannot be bought: it comes from a recipe below.
 * A drink is poured into a mug when it is ordered. Food is taken from the shelf.
 * A new product needs a row here, tastes in `customers` and a place on the counter; saves pick it up by themselves.
 */
export const products = {
  ale: { name: 'Pale ale', one: 'pale ale', many: 'pale ales', kind: 'drink', price: 2, packSize: 20, packPrice: 15, pack: 'Barrel',
    icon: 'items.served_drinks.pale_ale', packIcon: 'items.containers_supply.sealed_ale_cask' },
  amber: { name: 'Amber ale', one: 'amber ale', many: 'amber ales', kind: 'drink', price: 3, packSize: 20, packPrice: 0, pack: 'Barrel', brewed: true,
    icon: 'items.served_drinks.amber_ale', packIcon: 'items.containers_supply.sealed_ale_cask' },
  rolls: { name: 'Bread rolls', one: 'bread roll', many: 'bread rolls', kind: 'food', price: 1, packSize: 10, packPrice: 5, pack: 'Basket',
    icon: 'items.bakery_snacks.bread_rolls', packIcon: 'items.bakery_snacks.bread_rolls' },
  pretzel: { name: 'Pretzels', one: 'pretzel', many: 'pretzels', kind: 'food', price: 2, packSize: 10, packPrice: 8, pack: 'Tray',
    icon: 'items.bakery_snacks.pretzel', packIcon: 'items.bakery_snacks.pretzel' },
} as const;
export type ProductId = keyof typeof products;
export const productIds = Object.keys(products) as ProductId[];
export const foodIds = productIds.filter(id => products[id].kind === 'food');
export const drinkIds = productIds.filter(id => products[id].kind === 'drink');
/** What the supplier sells ready to serve. */
export type BoughtId = { [Id in ProductId]: typeof products[Id] extends { brewed: true } ? never : Id }[ProductId];
export const boughtIds = productIds.filter((id): id is BoughtId => !('brewed' in products[id]));

/** What brewing uses up. A new ingredient needs a row here and a place in a recipe; saves pick it up by themselves. */
export const ingredients = {
  malt: { name: 'Malted barley', short: 'malt', packSize: 10, packPrice: 6, pack: 'Sack', icon: 'items.brewing_ingredients.barley' },
  hops: { name: 'Hops', short: 'hops', packSize: 8, packPrice: 5, pack: 'Bag', icon: 'items.brewing_ingredients.hops' },
  water: { name: 'Spring water', short: 'water', packSize: 20, packPrice: 2, pack: 'Barrel', icon: 'items.brewing_ingredients.spring_water' },
  yeast: { name: 'Brewing yeast', short: 'yeast', packSize: 4, packPrice: 3, pack: 'Jar', icon: 'items.brewing_ingredients.brewing_yeast' },
} as const;
export type IngredientId = keyof typeof ingredients;
export const ingredientIds = Object.keys(ingredients) as IngredientId[];
/** Ingredients for a batch of `batch.units`, seconds of open-page time, and the Brewing level that teaches it. */
export const recipes = {
  pale: { product: 'ale', level: 1, seconds: 120, uses: { malt: 10, hops: 4, water: 10, yeast: 2 } },
  amber: { product: 'amber', level: 4, seconds: 165, uses: { malt: 14, hops: 6, water: 10, yeast: 2 } },
} as const satisfies Record<string, { product: ProductId; level: number; seconds: number; uses: Record<IngredientId, number> }>;
export type RecipeId = keyof typeof recipes;
export const recipeIds = Object.keys(recipes) as RecipeId[];
export const batch = { units: 20, xp: 8 } as const;
/** What the Brewing skill adds at the station. Every step happens once, so production never runs away. */
export const craft = {
  quick: { level: 5, percent: 85, text: 'Batches finish 15% sooner' },
  large: { level: 6, units: 30, text: 'Batches of 30 instead of 20' },
  thrifty: { level: 7, percent: 90, text: 'About 10% fewer ingredients' },
  master: { level: 8, tip: 1, text: 'Well-served amber ale earns 1 gold extra per order' },
} as const;
/** Highest level of each skill. */
export const highest = { Hospitality: 5, Commerce: 5, Brewing: 8, Management: 5 } as const satisfies Record<Skill, number>;
/** Largest quantity of one product in a single order. */
export const orderLimit = 2;

/** One role for now. Saves hold a list, so later roles need a row here and a behaviour. */
export const jobs = {
  bartender: { name: 'Bartender', hire: 20, wage: 5, served: 10, minimumShift: 45, slower: 1.3 },
} as const;
export type JobId = keyof typeof jobs;

/** What every establishment shares about arrivals; how often people come is part of the establishment. */
export const demand = { rushGap: [4, 3], lull: .08 } as const;
export const upgrades = {
  storage: { name: 'Extra barrel rack', price: 22, reputation: 3, benefit: '+20 ale and +10 of each food in storage', art: 'service.triple_barrel_rack' },
  counter: { name: 'Oak serving counter', price: 14, reputation: 1, benefit: 'Adds one queue space', art: 'service.bar_center' },
  mugs: { name: 'More pewter mugs', price: 12, reputation: 1, benefit: '+2 mugs', art: 'service.tankard_shelf' },
  signs: { name: 'Painted roadside sign', price: 18, reputation: 3, benefit: 'More travelers stop', art: 'stand.tankard_signpost' },
  seating: { name: 'Roadside seating', price: 24, reputation: 5, benefit: 'Customers wait 8 seconds longer', art: 'seating.bench_horizontal' },
  efficiency: { name: 'Quick-pour tap', price: 25, reputation: 6, benefit: 'Pour 35% faster', art: 'service.brass_tap_stand' },
  awning: { name: 'Covered awning', price: 28, reputation: 8, benefit: 'Favorable service gains +1 reputation', art: 'stand.striped_canopy' },
  brewery: { name: 'Brewing station', price: 30, reputation: 25, benefit: 'Brew your own ale from malt, hops, water and yeast', art: 'service.brewing_workbench', stage: 'tiki' },
} as const;
export type Upgrade = keyof typeof upgrades;
/** The road from a roadside stand to a merchant house, in order. The next one can be built once it is playable. */
export const stages = [
  { id: 'stand', name: 'Beer Stand', art: 'structures.01_beer_stand', price: 0, reputation: 0, playable: true, benefit: '' },
  { id: 'tiki', name: 'Tiki Bar', art: 'tiki.thatch_umbrella', price: 85, reputation: 20, playable: true,
    benefit: 'More storage, +2 mugs, larger queue, more customers, 3 gold per ale' },
  { id: 'shack', name: 'Shack', art: 'structures.03_shack', playable: false },
  { id: 'store', name: 'Store', art: 'structures.04_store', playable: false },
  { id: 'restaurant', name: 'Restaurant', art: 'structures.05_restaurant', playable: false },
  { id: 'corporation', name: 'Merchant Corporation', art: 'structures.06_corporation', playable: false },
] as const;
export type Stage = Extract<typeof stages[number], { playable: true }>['id'];
/** How a playable establishment trades, before upgrades and skills. Its building is a plan in establishment.ts. */
export type Trade = {
  mugs: number; queue: number;
  /** Multiplies pouring time. */
  pour: number;
  storage: Record<'drink' | 'food' | 'ingredient', number>;
  /** Batches that can brew at once, with a brewing station. */
  vessels: number;
  /** Gold added to a product's usual price here. */
  premium: Partial<Record<ProductId, number>>;
  /** Active seconds between interested customers, and the chance of a rush. People who only pass by are not part of this. */
  demand: { shortest: number; longest: number; rush: number };
};
export const trade: Record<Stage, Trade> = {
  stand: { mugs: 2, queue: 2, pour: 1, storage: { drink: 40, food: 20, ingredient: 0 }, vessels: 0, premium: {}, demand: { shortest: 12, longest: 30, rush: .12 } },
  tiki: { mugs: 4, queue: 3, pour: .9, storage: { drink: 60, food: 40, ingredient: 40 }, vessels: 1, premium: { ale: 1, amber: 1 }, demand: { shortest: 8, longest: 20, rush: .18 } },
};
/** `likes` is how often someone wants a thing; `amber` is how often a drinker prefers it to pale ale when it is offered. */
export const customers = [
  { name: 'Human Knight', art: 'characters.knight', amber: 0.45, patience: 25, second: .40, tip: true, likes: { ale: .92, rolls: .16, pretzel: .22 } },
  { name: 'Dwarven Miner', art: 'characters.dwarf_miner', amber: 0.55, patience: 28, second: .62, tip: false, likes: { ale: 1, rolls: .12, pretzel: .30 } },
  { name: 'Elven Archer', art: 'characters.elf_archer', amber: 0.35, patience: 23, second: .18, tip: true, likes: { ale: .66, rolls: .44, pretzel: .10 } },
  { name: 'Orc Mercenary', art: 'characters.orc_mercenary', amber: 0.3, patience: 22, second: .56, tip: false, likes: { ale: .96, rolls: .20, pretzel: .32 } },
  { name: 'Goblin Merchant', art: 'characters.goblin_trader', amber: 0.4, patience: 25, second: .14, tip: false, likes: { ale: .70, rolls: .14, pretzel: .42 } },
  { name: 'Wizard', art: 'characters.wizard', amber: 0.55, patience: 34, second: .22, tip: true, likes: { ale: .72, rolls: .40, pretzel: .20 } },
  { name: 'Ranger', art: 'characters.ranger', amber: 0.45, patience: 26, second: .40, tip: false, likes: { ale: .86, rolls: .38, pretzel: .16 } },
] as const;
