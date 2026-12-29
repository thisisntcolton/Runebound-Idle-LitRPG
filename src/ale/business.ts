import { batch, craft, drinkIds, foodIds, highest, ingredientIds, ingredients, jobs, market, orderLimit, productIds, products, recipeIds, recipes, skills, stages, trade, upgrades,
  type IngredientId, type JobId, type ProductId, type RecipeId, type Skill, type Stage, type Upgrade } from './catalog.ts';

export type Point = { x: number; y: number };
export const startPosition: Point = { x: 296, y: 196 };

/** Money is in integer hundredths of a gold coin. `served`, `missed` and `short` count people and units. */
export type Ledger = {
  revenue: number; goods: number; wages: number;
  /** One-off investments: upgrades, the Tiki Bar and hiring fees. Never part of operating profit. */
  capital: number;
  /** Cash spent on stock. It becomes a cost only when the goods are sold. */
  purchases: number;
  served: number;
  /** Interested customers who left without buying. */
  missed: number;
  /** Units people asked for while that product was sold out. */
  short: number;
  /** Units taken out of the brewing barrel. */
  brewed: number;
};
/** Position of the business when the day ended. Days recorded before v0.3 do not have it. */
export type Closing = { inventory: number; units: Record<ProductId, number>; till: number; gold: number };
export type Journal = Ledger & { day: number; closing?: Closing };
export type Lines = Partial<Record<ProductId, number>>;
export type Order = { id: number; lines: Lines; satisfaction: number; tips: boolean };
/** Units on hand and what they cost altogether. */
export type Holding = { units: number; value: number };
/** A filled mug on the counter, and what the drink in it cost. */
export type Mug = { product: ProductId; cost: number };
/** Beer in the brewing barrel. `value` is what its ingredients cost; `left` counts down to nought. */
export type Batch = { recipe: RecipeId; units: number; value: number; left: number; total: number };
export type Employee = { job: JobId; rota: boolean; paidDay: number };
export type Save = {
  version: 3; position: Point; stage: Stage; day: number; time: number; open: boolean;
  gold: number; stock: Record<ProductId, Holding>; menu: Record<ProductId, boolean>; mugs: Mug[]; till: number;
  pantry: Record<IngredientId, Holding>; batches: Batch[];
  reputation: number; xp: Record<Skill, number>; upgrades: Upgrade[]; staff: Employee[];
  lifetime: Ledger; today: Ledger; history: Journal[]; lastOrder: number;
  tutorial: number; intro: boolean; reducedMotion: boolean; lastSeen: number;
};
export type Command =
  | { type: 'collect' | 'expand' | 'toggle' | 'intro' | 'approach' | 'motion' | 'aid' }
  | { type: 'pour'; product?: ProductId }
  | { type: 'unpour'; product: ProductId }
  | { type: 'supply'; ingredient: IngredientId }
  | { type: 'provision' | 'brew'; recipe: RecipeId }
  | { type: 'tap' }
  | { type: 'buy' | 'menu'; product: ProductId }
  | { type: 'serve'; order: Order }
  | { type: 'upgrade'; id: Upgrade }
  | { type: 'hire' | 'rota' | 'shift'; job: JobId }
  | { type: 'missed'; short?: number };

export const emptyLedger = (): Ledger => ({ revenue: 0, goods: 0, wages: 0, capital: 0, purchases: 0, served: 0, missed: 0, short: 0, brewed: 0 });
export const perProduct = <T>(value: (id: ProductId) => T) =>
  Object.fromEntries(productIds.map(id => [id, value(id)])) as Record<ProductId, T>;
export const emptyPantry = () => Object.fromEntries(ingredientIds.map(id => [id, { units: 0, value: 0 }])) as Record<IngredientId, Holding>;
export function fresh(): Save {
  return { version: 3, position: { ...startPosition }, stage: 'stand', day: 1, time: 0, open: true,
    gold: market.startingGold, stock: perProduct(id => id === 'ale' ? { units: market.startingBeer, value: 1500 } : { units: 0, value: 0 }),
    menu: perProduct(() => true), mugs: [], till: 0, pantry: emptyPantry(), batches: [],
    reputation: 0, xp: { Hospitality: 0, Commerce: 0, Brewing: 0, Management: 0 }, upgrades: [], staff: [],
    lifetime: emptyLedger(), today: emptyLedger(), history: [], lastOrder: 0, tutorial: 0, intro: false,
    reducedMotion: false, lastSeen: 0 };
}
export const owns = (s: Pick<Save, 'upgrades'>, id: Upgrade) => s.upgrades.includes(id);
export const mugCapacity = (s: Pick<Save, 'upgrades' | 'stage'>) => trade[s.stage].mugs + (owns(s, 'mugs') ? 2 : 0);
export const capacity = (s: Pick<Save, 'upgrades' | 'stage'>, id: ProductId) =>
  trade[s.stage].storage[products[id].kind] + (owns(s, 'storage') ? products[id].kind === 'drink' ? 20 : 10 : 0);
export const level = (xp: number, top = 5) => Math.min(top, 1 + Math.floor(xp / 35));
export const skillLevel = (s: Pick<Save, 'xp'>, skill: Skill) => level(s.xp[skill], highest[skill]);
/** On sale here in principle: bought goods always, brewed ones once their recipe can be made. */
export const offered = (s: Pick<Save, 'upgrades' | 'xp'>, id: ProductId) => !('brewed' in products[id]) ||
  owns(s, 'brewery') && recipeIds.some(recipe => recipes[recipe].product === id && skillLevel(s, 'Brewing') >= recipes[recipe].level);
export const onMenu = (s: Save, id: ProductId) => s.menu[id] && offered(s, id);
export const price = (s: Pick<Save, 'stage'>, id: ProductId = 'ale') => products[id].price + (trade[s.stage].premium[id] ?? 0);
export const openNow = (s: Save) => s.open && s.time < market.closing;
export const patience = (s: Save) => (level(s.xp.Hospitality) - 1) * 1.5 + (owns(s, 'seating') ? 8 : 0);
export const queueCapacity = (s: Save) => Math.min(4, trade[s.stage].queue + Number(owns(s, 'counter')) + Number(level(s.xp.Management) >= 3));
/** Seconds to pour one drink. The base is unhurried because a whole order now runs from one press. */
export const pourTime = (s: Save) => 1.5 * (owns(s, 'efficiency') ? .65 : 1) * (1 - .06 * (level(s.xp.Brewing) - 1)) * trade[s.stage].pour;
export const plateTime = .8;
/** Filled mugs holding one product. */
export const filled = (s: Pick<Save, 'mugs'>, id: ProductId) => s.mugs.reduce((sum, mug) => sum + Number(mug.product === id), 0);
/** Units that can still be sold, wherever they are kept. */
export const onHand = (s: Save, id: ProductId) => s.stock[id].units + filled(s, id);
/** Everything owned and not yet sold, at cost: goods, poured mugs, ingredients and beer still brewing. */
export const inventoryValue = (s: Save) => productIds.reduce((sum, id) => sum + s.stock[id].value, 0) + s.mugs.reduce((sum, mug) => sum + mug.cost, 0) +
  ingredientIds.reduce((sum, id) => sum + s.pantry[id].value, 0) + s.batches.reduce((sum, item) => sum + item.value, 0);
export const operatingProfit = (l: Ledger) => l.revenue - l.goods - l.wages;
export const emergency = (s: Save) => productIds.every(id => onHand(s, id) === 0) && s.till === 0 && !s.batches.length && s.gold < products.ale.packPrice;
export const employee = (s: Save, job: JobId) => s.staff.find(person => person.job === job);
/** Paid for today, still wanted, and trading hours have not ended. */
export const onShift = (s: Save, job: JobId) => {
  const person = employee(s, job);
  return Boolean(person?.rota && person.paidDay === s.day && s.time < market.closing);
};
export const gold = (cents: number) => (cents / 100).toFixed(2);
export const units = (lines: Lines) => productIds.reduce((sum, id) => sum + (lines[id] ?? 0), 0);
export function describe(lines: Lines) {
  const parts = productIds.flatMap(id => lines[id] ? [lines[id] + ' ' + (lines[id] === 1 ? products[id].one : products[id].many)] : []);
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] ?? '';
}
export function period(s: Save) {
  return s.time >= market.closing ? 'Night' : s.time >= market.evening ? 'Evening' : s.time >= market.afternoon ? 'Afternoon' : 'Morning';
}
export function advance(s: Save, seconds: number): boolean {
  if (!Number.isFinite(seconds) || seconds <= 0) return false;
  s.time += Math.min(seconds, 1);
  for (const item of s.batches) item.left = Math.max(0, item.left - Math.min(seconds, 1));
  if (s.time < market.dayLength) return false;
  s.history = [...s.history, { day: s.day, ...s.today, closing: { inventory: inventoryValue(s), units: perProduct(id => onHand(s, id)), till: s.till, gold: s.gold } }].slice(-14);
  s.today = emptyLedger();
  s.day++;
  s.time -= market.dayLength;
  return true;
}
/** Later tutorial steps may be reached early, so a step also closes the ones before it. */
function progress(s: Save, reached: number) {
  if (s.tutorial <= reached) s.tutorial = reached + 1;
}
/** Everyday work teaches up to 175 points; only finished batches teach the rest of Brewing. Never takes points away. */
function xp(s: Save, skill: Skill, points: number, limit = 175) {
  s.xp[skill] = Math.max(s.xp[skill], Math.min(limit, s.xp[skill] + points));
}
function record(s: Save, key: keyof Ledger, amount: number) {
  s.today[key] += amount;
  s.lifetime[key] += amount;
}
/**
 * Takes units out of a holding at average cost. Fractions round up, so what remains never costs more
 * per unit than it did, and the last unit clears the value exactly.
 */
function take(holding: Holding, count: number) {
  const cost = count === holding.units ? holding.value : Math.ceil(holding.value * count / holding.units);
  holding.units -= count;
  holding.value -= cost;
  return cost;
}

const rank = (stage: Stage) => stages.findIndex(item => item.id === stage);
function stockUp(s: Save, id: IngredientId, packs: number) {
  const { packPrice, packSize } = ingredients[id];
  s.gold -= packs * packPrice;
  s.pantry[id].units += packs * packSize;
  s.pantry[id].value += packs * packPrice * 100;
  record(s, 'purchases', packs * packPrice * 100);
}

/** The establishment after this one, if it can be built yet. */
export function nextStage(s: Pick<Save, 'stage'>) {
  const next = stages[rank(s.stage) + 1];
  return next?.playable ? next : undefined;
}
export function eligibility(s: Save, id: Upgrade | 'expand'): string | undefined {
  if (id !== 'expand' && owns(s, id)) return 'Already built';
  const item = id === 'expand' ? nextStage(s) : upgrades[id];
  if (!item) return 'Not open yet';
  if ('stage' in item && rank(s.stage) < rank(item.stage)) return 'Requires the ' + stages[rank(item.stage)]!.name;
  if (s.reputation < item.reputation) return 'Requires ' + item.reputation + ' reputation';
  if (s.gold < item.price) return 'Requires ' + item.price + ' gold';
}
export function hiring(s: Save, job: JobId): string | undefined {
  if (employee(s, job)) return 'Already hired';
  if (s.lifetime.served < jobs[job].served) return 'Serve ' + jobs[job].served + ' customers first (' + s.lifetime.served + ' so far)';
  if (s.gold < jobs[job].hire) return 'Requires ' + jobs[job].hire + ' gold';
}
export function restock(s: Save, id: ProductId): string | undefined {
  if ('brewed' in products[id]) return 'Only brewed here';
  if (s.stock[id].units + products[id].packSize > capacity(s, id)) return 'No room in storage';
  if (s.gold < products[id].packPrice) return 'Requires ' + products[id].packPrice + ' gold';
}

// ---------------- Brewing ----------------

/** What one batch takes and gives at the owner's present skill. */
export function terms(s: Save, id: RecipeId) {
  const recipe = recipes[id], skill = skillLevel(s, 'Brewing'), size: number = skill >= craft.large.level ? craft.large.units : batch.units;
  const share = skill >= craft.thrifty.level ? craft.thrifty.percent : 100;
  const uses = Object.fromEntries(ingredientIds.map(item => [item, Math.ceil(recipe.uses[item] * size * share / (batch.units * 100))])) as Record<IngredientId, number>;
  return { units: size, uses, seconds: recipe.seconds * (skill >= craft.quick.level ? craft.quick.percent : 100) / 100 };
}
/** Packs still to buy before a batch can start. */
export function shopping(s: Save, id: RecipeId) {
  const { uses } = terms(s, id), packs = ingredientIds.map(item => ({ item, packs: Math.ceil(Math.max(0, uses[item] - s.pantry[item].units) / ingredients[item].packSize) })).filter(row => row.packs);
  return { packs, price: packs.reduce((sum, row) => sum + row.packs * ingredients[row.item].packPrice, 0) };
}
/** Hundredths of gold for the ingredients of a batch, at the supplier's prices. */
export const batchCost = (s: Save, id: RecipeId) => { const { uses } = terms(s, id);
  return Math.round(ingredientIds.reduce((sum, item) => sum + uses[item] * ingredients[item].packPrice * 100 / ingredients[item].packSize, 0)); };
export const pantryRoom = (s: Pick<Save, 'stage'>) => trade[s.stage].storage.ingredient;
export function supplying(s: Save, id: IngredientId, packs = 1): string | undefined {
  const item = ingredients[id];
  if (!owns(s, 'brewery')) return 'Needs a brewing station';
  if (s.pantry[id].units + packs * item.packSize > pantryRoom(s)) return 'No room for more ' + item.short;
  if (s.gold < packs * item.packPrice) return 'Requires ' + packs * item.packPrice + ' gold';
}
const taught = (s: Save, id: RecipeId) => skillLevel(s, 'Brewing') >= recipes[id].level ? undefined : 'Requires Brewing level ' + recipes[id].level;
export function provisioning(s: Save, id: RecipeId): string | undefined {
  const list = shopping(s, id);
  if (!owns(s, 'brewery')) return 'Needs a brewing station';
  if (!list.packs.length) return taught(s, id) ?? 'You have everything';
  return taught(s, id) ?? list.packs.map(row => supplying({ ...s, gold: Infinity }, row.item, row.packs)).find(Boolean) ?? (s.gold < list.price ? 'Requires ' + list.price + ' gold' : undefined);
}
export function brewing(s: Save, id: RecipeId): string | undefined {
  if (!owns(s, 'brewery')) return 'Needs a brewing station';
  const { uses } = terms(s, id), lacking = ingredientIds.filter(item => s.pantry[item].units < uses[item]);
  return taught(s, id) ?? (s.batches.length >= trade[s.stage].vessels ? 'The barrel is in use'
    : lacking.length ? 'Short of ' + lacking.map(item => uses[item] - s.pantry[item].units + ' ' + ingredients[item].short).join(', ') : undefined);
}
export const finished = (s: Pick<Save, 'batches'>) => s.batches.find(item => item.left <= 0);
/** Units of the finished batch that storage can take now. The rest waits in the barrel. */
export const collectable = (s: Save) => { const done = finished(s); if (!done) return 0;
  const { product } = recipes[done.recipe]; return Math.max(0, Math.min(done.units, capacity(s, product) - s.stock[product].units)); };

const validOrder = (o: Order) => Number.isSafeInteger(o.id) && Number.isFinite(o.satisfaction) && units(o.lines) > 0 &&
  Object.entries(o.lines).every(([id, n]) => Object.prototype.hasOwnProperty.call(products, id) && Number.isInteger(n) && n >= 0 && n <= orderLimit);

export function transact(s: Save, command: Command): Save {
  // Small bounded save; cloning gives each transaction a detached commit candidate.
  const n = structuredClone(s);
  switch (command.type) {
    case 'intro':
      if (s.intro) return s;
      n.intro = true;
      break;
    case 'approach':
      if (s.tutorial !== 0) return s;
      progress(n, 0);
      break;
    case 'motion': n.reducedMotion = !s.reducedMotion; break;
    case 'toggle':
      n.open = !s.open;
      break;
    case 'menu':
      n.menu[command.product] = !s.menu[command.product];
      break;
    case 'pour': {
      const product = command.product ?? drinkIds[0]!;
      if (!drinkIds.includes(product) || !s.stock[product].units || s.mugs.length >= mugCapacity(s)) return s;
      n.mugs.push({ product, cost: take(n.stock[product], 1) });
      xp(n, 'Brewing', 2);
      progress(n, 1);
      break;
    }
    case 'unpour': {
      // Back into the barrel at what it cost, to free the mug for another drink.
      const at = s.mugs.findIndex(mug => mug.product === command.product);
      if (at < 0) return s;
      n.stock[command.product].units++;
      n.stock[command.product].value += n.mugs.splice(at, 1)[0]!.cost;
      break;
    }
    case 'serve': {
      // Orders are accepted only while trading, and an accepted order may still be finished after closing.
      const o = command.order;
      if (!validOrder(o) || o.id <= s.lastOrder || drinkIds.some(id => (o.lines[id] ?? 0) > filled(s, id)) || foodIds.some(id => (o.lines[id] ?? 0) > s.stock[id].units)) return s;
      const pleased = o.satisfaction >= .50, delighted = o.satisfaction >= .72;
      const cost = drinkIds.reduce((sum, id) => {
        for (let i = o.lines[id] ?? 0; i > 0; i--) sum += n.mugs.splice(n.mugs.findIndex(mug => mug.product === id), 1)[0]!.cost;
        return sum;
      }, 0) +
        foodIds.reduce((sum, id) => sum + (o.lines[id] ? take(n.stock[id], o.lines[id]) : 0), 0);
      const payment = productIds.reduce((sum, id) => sum + (o.lines[id] ?? 0) * price(s, id), 0) +
        Number(o.tips && o.satisfaction >= .60 - .035 * (level(s.xp.Commerce) - 1)) +
        (o.lines.amber && pleased && skillLevel(s, 'Brewing') >= craft.master.level ? craft.master.tip : 0);
      n.till += payment;
      n.lastOrder = o.id;
      n.reputation = Math.min(9999, s.reputation + 1 + Number(delighted) + Number(pleased && owns(s, 'awning')));
      record(n, 'revenue', payment * 100);
      record(n, 'goods', cost);
      record(n, 'served', 1);
      xp(n, 'Hospitality', 4);
      progress(n, 2);
      break;
    }
    case 'missed':
      if (command.short) record(n, 'short', command.short); else record(n, 'missed', 1);
      break;
    case 'collect':
      if (!s.till) return s;
      n.gold += s.till;
      n.till = 0;
      xp(n, 'Commerce', 3);
      progress(n, 3);
      break;
    case 'aid':
      if (!emergency(s)) return s;
      n.stock.ale.units = 3;
      break;
    case 'buy': {
      const id = command.product, item = products[id];
      if (restock(s, id)) return s;
      n.gold -= item.packPrice;
      n.stock[id].units += item.packSize;
      n.stock[id].value += item.packPrice * 100;
      record(n, 'purchases', item.packPrice * 100);
      progress(n, 4);
      break;
    }
    case 'supply':
      if (supplying(s, command.ingredient)) return s;
      stockUp(n, command.ingredient, 1);
      break;
    case 'provision':
      if (provisioning(s, command.recipe)) return s;
      for (const row of shopping(s, command.recipe).packs) stockUp(n, row.item, row.packs);
      break;
    case 'brew': {
      if (brewing(s, command.recipe)) return s;
      const { units: size, uses, seconds } = terms(s, command.recipe);
      const value = ingredientIds.reduce((sum, id) => sum + (uses[id] ? take(n.pantry[id], uses[id]) : 0), 0);
      n.batches.push({ recipe: command.recipe, units: size, value, left: seconds, total: seconds });
      break;
    }
    case 'tap': {
      const count = collectable(s), done = finished(n);
      if (!done || !count) return s;
      const { product } = recipes[done.recipe];
      n.stock[product].value += take(done, count);
      n.stock[product].units += count;
      record(n, 'brewed', count);
      if (!done.units) { n.batches.splice(n.batches.indexOf(done), 1); xp(n, 'Brewing', batch.xp, 35 * (highest.Brewing - 1)); }
      break;
    }
    case 'hire':
      if (hiring(s, command.job)) return s;
      n.gold -= jobs[command.job].hire;
      n.staff.push({ job: command.job, rota: true, paidDay: 0 });
      record(n, 'capital', jobs[command.job].hire * 100);
      xp(n, 'Management', 10);
      break;
    case 'rota': {
      const person = employee(n, command.job);
      if (!person) return s;
      person.rota = !person.rota;
      break;
    }
    case 'shift': {
      // The one place a wage is charged: once per employee per day, at the start of a shift.
      const person = employee(n, command.job), { wage } = jobs[command.job];
      if (!person?.rota || person.paidDay === s.day || !openNow(s) || s.gold < wage) return s;
      person.paidDay = s.day;
      n.gold -= wage;
      record(n, 'wages', wage * 100);
      break;
    }
    case 'expand':
    case 'upgrade': {
      const id = command.type === 'upgrade' ? command.id : 'expand', next = nextStage(s);
      if (eligibility(s, id)) return s;
      const item = id === 'expand' ? next! : upgrades[id];
      n.gold -= item.price;
      record(n, 'capital', item.price * 100);
      if (id === 'expand') n.stage = next!.id;
      else n.upgrades.push(id);
      xp(n, 'Management', id === 'expand' ? 28 : 16);
      progress(n, 5);
    }
  }
  return n;
}
