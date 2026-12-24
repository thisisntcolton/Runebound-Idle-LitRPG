import { jobs, productIds, products, SAVE_KEY, skills, upgrades } from './catalog.ts';
import { capacity, inventoryValue, mugCapacity, perProduct, type Journal, type Ledger, type Save } from './business.ts';

const integer = (n: unknown, max = 1e9): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max;
const finite = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const own = (o: object, key: unknown) => typeof key === 'string' && Object.prototype.hasOwnProperty.call(o, key);
/** Dearest a unit can be, in hundredths of gold. */
const unitCost = (id: keyof typeof products) => products[id].packPrice * 100 / products[id].packSize;

/** Fields shared by every version, checked before anything is converted. */
function common(s: Save) {
  return (s.stage === 'stand' || s.stage === 'tiki') &&
    Array.isArray(s.upgrades) && s.upgrades.every(id => own(upgrades, id)) && new Set(s.upgrades).size === s.upgrades.length &&
    integer(s.day) && s.day > 0 && finite(s.time, 180) && finite(s.position?.x, 832) && finite(s.position?.y, 512) && integer(s.gold) &&
    Array.isArray(s.mugs) && s.mugs.length <= mugCapacity(s) && s.mugs.every(cost => integer(cost, unitCost('ale'))) &&
    integer(s.till) && integer(s.reputation, 9999) && integer(s.lastOrder) && skills.every(skill => integer(s.xp?.[skill], 175)) &&
    integer(s.tutorial, 6) && typeof s.open === 'boolean' && typeof s.intro === 'boolean' && typeof s.reducedMotion === 'boolean' &&
    integer(s.lastSeen, Number.MAX_SAFE_INTEGER) && Array.isArray(s.history) && s.history.length <= 14;
}
const ledger = (l: Ledger | undefined) => !!l && [l.revenue, l.goods, l.wages, l.capital, l.purchases, l.served, l.missed, l.short].every(n => integer(n));
const journal = (row: Journal) => ledger(row) && integer(row.day) && (row.closing === undefined || (integer(row.closing?.inventory) &&
  integer(row.closing.till) && integer(row.closing.gold) && productIds.every(id => integer(row.closing!.units?.[id]))));

function current(s: Save) {
  return common(s) && productIds.every(id => integer(s.stock?.[id]?.units, capacity(s, id)) &&
      integer(s.stock[id].value, s.stock[id].units * unitCost(id)) && typeof s.menu?.[id] === 'boolean') &&
    Array.isArray(s.staff) && new Set(s.staff.map(person => person?.job)).size === s.staff.length &&
    s.staff.every(person => own(jobs, person?.job) && typeof person.rota === 'boolean' && integer(person.paidDay, s.day)) &&
    ledger(s.lifetime) && ledger(s.today) && s.history.every(journal);
}

/** v0.1 and v0.2 wrote the same shape, with one product and all investments under "expenses". */
type FirstLedger = { revenue: number; goods: number; expenses: number; served: number };
type First = Omit<Save, 'version' | 'stock' | 'menu' | 'staff' | 'lifetime' | 'today' | 'history'> & {
  version: 1; beer: number; beerValue: number; lifetime: FirstLedger; today: FirstLedger; history: (FirstLedger & { day: number })[];
};
function migrate(old: First): Save | null {
  const known = (l: FirstLedger | undefined) => !!l && integer(l.revenue) && integer(l.goods) && integer(l.expenses) && integer(l.served);
  if (!common(old as unknown as Save) || !integer(old.beer, capacity(old, 'ale')) || !integer(old.beerValue, old.beer * unitCost('ale')) ||
    !known(old.lifetime) || !known(old.today) || !old.history.every(row => known(row) && integer(row.day))) return null;
  const { beer, beerValue, lifetime, today, history, ...kept } = old;
  // Everything "expenses" ever recorded was an upgrade or the Tiki Bar.
  const books = (l: FirstLedger): Ledger => ({ revenue: l.revenue, goods: l.goods, wages: 0, capital: l.expenses, purchases: 0, served: l.served, missed: 0, short: 0 });
  const next: Save = { ...kept, version: 2, menu: perProduct(() => true), staff: [],
    stock: perProduct(id => id === 'ale' ? { units: beer, value: beerValue } : { units: 0, value: 0 }),
    lifetime: books(lifetime), today: books(today), history: history.map(row => ({ ...books(row), day: row.day })) };
  // Stock purchases were not recorded, but follow from what was sold and what is left of the first barrel.
  next.lifetime.purchases = Math.max(0, lifetime.goods + inventoryValue(next) - 1500);
  return next;
}

const parse = (raw: string | null) => { try { return JSON.parse(raw ?? 'null') as { version?: unknown } | null; } catch { return null; } };
/** Reads any supported save. Returns null for damaged data and for versions this build does not know. */
export function decode(raw: string | null): Save | null {
  const s = parse(raw);
  try {
    if (s?.version === 1) return migrate(s as First);
    return s?.version === 2 && current(s as Save) ? s as Save : null;
  } catch { return null; }
}
const fromFuture = (raw: string | null) => { const version = parse(raw)?.version; return typeof version === 'number' && version > 2; };
/** The last save written before v0.3, kept untouched until a new game is started. */
export const BACKUP_KEY = SAVE_KEY + ':before-v03';

export class BusinessStore {
  private previous: string | null = null;
  status: 'ready' | 'corrupt' | 'newer' | 'unavailable' | 'conflict' = 'ready';

  private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

  constructor(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) { this.storage = storage; }

  load() {
    try {
      this.previous = this.storage.getItem(SAVE_KEY);
      const saved = decode(this.previous);
      if (this.previous !== null && !saved) this.status = fromFuture(this.previous) ? 'newer' : 'corrupt';
      return saved;
    } catch { this.status = 'unavailable'; return null; }
  }

  write(save: Save) {
    if (this.status === 'corrupt' || this.status === 'newer' || this.status === 'conflict') return false;
    try {
      if (this.storage.getItem(SAVE_KEY) !== this.previous) { this.status = 'conflict'; return false; }
      if (parse(this.previous)?.version === 1) this.storage.setItem(BACKUP_KEY, this.previous!);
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
      this.storage.removeItem(BACKUP_KEY);
      this.previous = null;
      this.status = 'ready';
      return true;
    } catch { this.status = 'unavailable'; return false; }
  }
}
