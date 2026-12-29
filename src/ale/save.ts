import { ingredientIds, ingredients, jobs, productIds, products, recipes, SAVE_KEY, skills, stages, trade, upgrades } from './catalog.ts';
import { emptyLedger, emptyPantry, fresh, perProduct, type Journal, type Ledger, type Save } from './business.ts';

// How saves survive new versions
//
// - Adding a product, upgrade, job, skill or ledger line needs nothing here: what an older save lacks starts empty.
// - Adding a whole field: give it a value in `fresh()` and list it in `later`. Saves without it get that value.
// - Changing the meaning of something already saved: raise the version, freeze today's rules in `first` style
//   below, and add one step to `steps`. Steps run one after another, so every old save takes the same road.
// - A save with something this build has never heard of was written by a newer one. It is left alone, never repaired.

export const VERSION = 3;
type Loose = Record<string, unknown>;
const integer = (n: unknown, max = 1e9): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max;
const finite = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const own = (o: object, key: unknown): key is string => typeof key === 'string' && Object.prototype.hasOwnProperty.call(o, key);
const object = (o: unknown): o is Loose => typeof o === 'object' && o !== null && !Array.isArray(o);

/** Thrown for a save that is whole but newer than this build. */
class Newer extends Error {}
/** Every key must be known here. Missing ones are the caller's to fill in. */
function known(value: Loose, names: object) { for (const key of Object.keys(value)) if (!own(names, key)) throw new Newer(key); }

// ---------------- Today's rules ----------------

/** Fields added since version 3 began, which older version 3 saves do not have. */
const later: (keyof Save)[] = ['pantry', 'batches'];
const books = (l: unknown): l is Ledger => object(l) && Object.keys(emptyLedger()).every(key => integer(l[key]));
const holding = (h: unknown) => object(h) && integer(h.units) && integer(h.value) && (h.units > 0 || h.value === 0);
const flags = (s: Save) => [s.open, s.intro, s.reducedMotion].every(flag => typeof flag === 'boolean');

function read(raw: Loose): Save | null {
  const blank = fresh(), s = structuredClone(raw) as unknown as Save;
  for (const key of later) if (!own(raw, key)) Object.assign(s, { [key]: blank[key] });
  if (![s.stock, s.menu, s.xp, s.lifetime, s.today, s.pantry].every(object) || ![s.mugs, s.batches, s.upgrades, s.staff, s.history].every(Array.isArray)) return null;
  if (!s.history.every(object) || !s.staff.every(object) || !s.mugs.every(object) || !s.batches.every(object)) return null;
  // Written by a newer build: a product, upgrade, job, skill or establishment that does not exist yet here.
  const listed = (ids: unknown[], names: object) => { for (const id of ids) if (typeof id === 'string' && !own(names, id)) throw new Newer(id); };
  known(s.stock, products); known(s.menu, products);
  known(s.xp, blank.xp); known(s.pantry, ingredients);
  listed(s.batches.map(item => item.recipe), recipes);
  listed(s.mugs.map(mug => mug.product), products); listed(s.upgrades, upgrades); listed(s.staff.map(person => person.job), jobs);
  const stage = stages.find(item => item.id === s.stage);
  if (typeof s.stage === 'string' && !stage?.playable) throw new Newer(s.stage);
  // Written before something was added.
  s.stock = { ...perProduct(() => ({ units: 0, value: 0 })), ...s.stock };
  s.pantry = { ...emptyPantry(), ...s.pantry };
  s.menu = { ...blank.menu, ...s.menu };
  s.xp = { ...blank.xp, ...s.xp };
  const ledger = <T extends Ledger>(l: T): T => ({ ...emptyLedger(), ...l });
  s.lifetime = ledger(s.lifetime); s.today = ledger(s.today);
  s.history = s.history.map(row => ({ ...ledger(row), ...(object(row.closing) ? { closing: { ...row.closing, units: { ...perProduct(() => 0), ...row.closing.units } } } : {}) }));
  return valid(s) ? s : null;
}

/** Shape and arithmetic only. Prices and capacities change with balance, and must never turn a good save into a bad one. */
function valid(s: Save) {
  return s.version === VERSION && own(trade, s.stage) && integer(s.day) && s.day > 0 && finite(s.time, 180) && object(s.position) && finite(s.position.x, 1e4) && finite(s.position.y, 1e4) &&
    [s.gold, s.till, s.reputation, s.lastOrder, s.tutorial].every(n => integer(n)) && integer(s.lastSeen, Number.MAX_SAFE_INTEGER) && flags(s) &&
    skills.every(skill => integer(s.xp[skill])) &&
    productIds.every(id => holding(s.stock[id]) && typeof s.menu[id] === 'boolean') && ingredientIds.every(id => holding(s.pantry[id])) &&
    s.batches.length <= 100 && s.batches.every(item => own(recipes, item.recipe) && integer(item.units) && item.units > 0 && integer(item.value) && finite(item.total, 1e6) && finite(item.left, item.total)) &&
    s.mugs.length <= 1000 && s.mugs.every(mug => own(products, mug.product) && products[mug.product].kind === 'drink' && integer(mug.cost)) &&
    s.upgrades.every(id => own(upgrades, id)) && new Set(s.upgrades).size === s.upgrades.length &&
    new Set(s.staff.map(person => person.job)).size === s.staff.length &&
    s.staff.every(person => own(jobs, person.job) && typeof person.rota === 'boolean' && integer(person.paidDay, s.day)) &&
    books(s.lifetime) && books(s.today) && s.history.length <= 1000 && s.history.every((row: Journal) => books(row) && integer(row.day) &&
      (row.closing === undefined || [row.closing.inventory, row.closing.till, row.closing.gold, ...productIds.map(id => row.closing!.units[id])].every(n => integer(n))));
}

// ---------------- Rules of released versions ----------------
//
// Frozen: what v0.1 to v0.3 could write. Never edit these when the catalog changes.

const first = {
  /** Dearest a unit could be, and room for it at the stand and the Tiki Bar, without and with the barrel rack. */
  stock: { ale: { unit: 75, room: { stand: 40, tiki: 60 }, rack: 20 }, rolls: { unit: 50, room: { stand: 20, tiki: 40 }, rack: 10 }, pretzel: { unit: 80, room: { stand: 20, tiki: 40 }, rack: 10 } },
  upgrades: { storage: 1, counter: 1, mugs: 1, signs: 1, seating: 1, efficiency: 1, awning: 1 },
  skills: ['Hospitality', 'Commerce', 'Brewing', 'Management'], books: ['revenue', 'goods', 'wages', 'capital', 'purchases', 'served', 'missed', 'short'],
} as const;
type FirstProduct = keyof typeof first.stock;
const firstProducts = Object.keys(first.stock) as FirstProduct[];
type Second = Omit<Save, 'version' | 'mugs' | 'stock'> & { version: 2; mugs: number[]; stock: Record<FirstProduct, { units: number; value: number }> };
/** v0.1 and v0.2 wrote one product and put all investments under "expenses". */
type FirstLedger = { revenue: number; goods: number; expenses: number; served: number };
type First = Omit<Second, 'version' | 'stock' | 'menu' | 'staff' | 'lifetime' | 'today' | 'history'> & {
  version: 1; beer: number; beerValue: number; lifetime: FirstLedger; today: FirstLedger; history: (FirstLedger & { day: number })[];
};
const room = (s: First | Second, id: FirstProduct) => first.stock[id].room[s.stage] + (s.upgrades.includes('storage') ? first.stock[id].rack : 0);

function released(s: First | Second) {
  return (s.stage === 'stand' || s.stage === 'tiki') &&
    Array.isArray(s.upgrades) && s.upgrades.every(id => own(first.upgrades, id)) && new Set(s.upgrades).size === s.upgrades.length &&
    integer(s.day) && s.day > 0 && finite(s.time, 180) && finite(s.position?.x, 832) && finite(s.position?.y, 512) && integer(s.gold) &&
    Array.isArray(s.mugs) && s.mugs.length <= 2 + (s.upgrades.includes('mugs') ? 2 : 0) + (s.stage === 'tiki' ? 2 : 0) && s.mugs.every(cost => integer(cost, first.stock.ale.unit)) &&
    integer(s.till) && integer(s.reputation, 9999) && integer(s.lastOrder) && first.skills.every(skill => integer(s.xp?.[skill], 175)) &&
    integer(s.tutorial, 6) && typeof s.open === 'boolean' && typeof s.intro === 'boolean' && typeof s.reducedMotion === 'boolean' &&
    integer(s.lastSeen, Number.MAX_SAFE_INTEGER) && Array.isArray(s.history) && s.history.length <= 14;
}

/** v0.1, v0.2 -> v0.3 */
function second(old: First): Second | null {
  const kept = (l: FirstLedger | undefined) => !!l && integer(l.revenue) && integer(l.goods) && integer(l.expenses) && integer(l.served);
  if (!released(old) || !integer(old.beer, room(old, 'ale')) || !integer(old.beerValue, old.beer * first.stock.ale.unit) ||
    !kept(old.lifetime) || !kept(old.today) || !old.history.every(row => kept(row) && integer(row.day))) return null;
  const { beer, beerValue, lifetime, today, history, ...rest } = old;
  // Everything "expenses" ever recorded was an upgrade or the Tiki Bar.
  const split = (l: FirstLedger): Ledger => ({ revenue: l.revenue, goods: l.goods, wages: 0, capital: l.expenses, purchases: 0, served: l.served, missed: 0, short: 0, brewed: 0 });
  const next: Second = { ...rest, version: 2, menu: { ale: true, rolls: true, pretzel: true } as Save['menu'], staff: [],
    stock: { ale: { units: beer, value: beerValue }, rolls: { units: 0, value: 0 }, pretzel: { units: 0, value: 0 } },
    lifetime: split(lifetime), today: split(today), history: history.map(row => ({ ...split(row), day: row.day })) };
  // Stock purchases were not recorded, but follow from what was sold and what is left of the first barrel.
  next.lifetime.purchases = Math.max(0, lifetime.goods + beerValue + old.mugs.reduce((sum, cost) => sum + cost, 0) - 1500);
  return next;
}

/** v0.3 -> v0.4: a filled mug remembers which drink is in it. */
function third(old: Second): Loose | null {
  const ledger = (l: unknown) => object(l) && first.books.every(key => integer(l[key]));
  const row = (r: Journal) => ledger(r) && integer(r.day) && (r.closing === undefined || (integer(r.closing?.inventory) &&
    integer(r.closing.till) && integer(r.closing.gold) && firstProducts.every(id => integer(r.closing!.units?.[id]))));
  if (!released(old) || !firstProducts.every(id => integer(old.stock?.[id]?.units, room(old, id)) &&
      integer(old.stock[id].value, old.stock[id].units * first.stock[id].unit) && typeof old.menu?.[id] === 'boolean') ||
    !Array.isArray(old.staff) || old.staff.length > 1 || !old.staff.every(person => person?.job === 'bartender' && typeof person.rota === 'boolean' && integer(person.paidDay, old.day)) ||
    !ledger(old.lifetime) || !ledger(old.today) || !old.history.every(row)) return null;
  return { ...old, version: 3, mugs: old.mugs.map(cost => ({ product: 'ale', cost })) };
}

const steps: Record<number, (old: never) => unknown> = { 1: second, 2: third };

// ---------------- Reading and writing ----------------

const parse = (raw: string | null): unknown => { try { return JSON.parse(raw ?? 'null'); } catch { return null; } };
type Reading = { save: Save | null; newer: boolean };
export function open(raw: string | null): Reading {
  let s = parse(raw);
  try {
    if (!object(s) || !integer(s.version)) return { save: null, newer: false };
    if (s.version > VERSION) return { save: null, newer: true };
    while (object(s) && s.version !== VERSION) s = steps[s.version as number]?.(s as never) ?? null;
    return { save: object(s) ? read(s) : null, newer: false };
  } catch (error) { return { save: null, newer: error instanceof Newer }; }
}
/** Reads any supported save. Returns null for damaged data and for saves this build is too old to know. */
export const decode = (raw: string | null) => open(raw).save;
/** The last save written by an older format, kept untouched until a new game is started. */
export const backups: Record<number, string> = { 1: SAVE_KEY + ':before-v03', 2: SAVE_KEY + ':before-v04' };

export class BusinessStore {
  private previous: string | null = null;
  status: 'ready' | 'corrupt' | 'newer' | 'unavailable' | 'conflict' = 'ready';

  private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

  constructor(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) { this.storage = storage; }

  load() {
    try {
      this.previous = this.storage.getItem(SAVE_KEY);
      const { save, newer } = open(this.previous);
      if (this.previous !== null && !save) this.status = newer ? 'newer' : 'corrupt';
      return save;
    } catch { this.status = 'unavailable'; return null; }
  }

  write(save: Save) {
    if (this.status === 'corrupt' || this.status === 'newer' || this.status === 'conflict') return false;
    try {
      if (this.storage.getItem(SAVE_KEY) !== this.previous) { this.status = 'conflict'; return false; }
      const before = parse(this.previous), backup = object(before) ? backups[before.version as number] : undefined;
      if (backup) this.storage.setItem(backup, this.previous!);
      const raw = JSON.stringify({ ...save, lastSeen: Date.now() });
      this.storage.setItem(SAVE_KEY, raw);
      this.previous = raw;
      this.status = 'ready';
    } catch { this.status = 'unavailable'; }
    // Allow the current session to continue if storage is disabled or full.
    return true;
  }

  reset() {
    try {
      if (this.storage.getItem(SAVE_KEY) !== this.previous) { this.status = 'conflict'; return false; }
      this.storage.removeItem(SAVE_KEY);
      for (const key of Object.values(backups)) this.storage.removeItem(key);
      this.previous = null;
      this.status = 'ready';
      return true;
    } catch { this.status = 'unavailable'; return false; }
  }
}
