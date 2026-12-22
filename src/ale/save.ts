import { SAVE_KEY, skills, upgrades } from './catalog.ts';
import { beerCapacity, mugCapacity, type Ledger, type Save } from './business.ts';

const integer = (n: unknown, max = 1e9): n is number => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0 && n <= max;
const finite = (n: unknown, max: number): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= max;
const ledger = (l: Ledger | undefined) => !!l && integer(l.revenue) && integer(l.goods) && integer(l.expenses) && integer(l.served);

export function decode(raw: string | null): Save | null {
  try {
    const s = JSON.parse(raw ?? 'null') as Save | null;
    if (!s || s.version !== 1 || (s.stage !== 'stand' && s.stage !== 'tiki') ||
      !Array.isArray(s.upgrades) || s.upgrades.some(id => !Object.prototype.hasOwnProperty.call(upgrades, id)) ||
      new Set(s.upgrades).size !== s.upgrades.length || !integer(s.day) || !s.day || !finite(s.time, 180) ||
      !finite(s.position?.x, 832) || !finite(s.position?.y, 512) || !integer(s.gold) ||
      !integer(s.beer, beerCapacity(s)) || !integer(s.beerValue, s.beer * 75) ||
      !Array.isArray(s.mugs) || s.mugs.length > mugCapacity(s) || s.mugs.some(cost => !integer(cost, 75)) ||
      !integer(s.till) || !integer(s.reputation, 9999) || !integer(s.lastOrder) ||
      !skills.every(skill => integer(s.xp?.[skill], 175)) || !integer(s.tutorial, 6) ||
      typeof s.open !== 'boolean' || typeof s.intro !== 'boolean' || typeof s.reducedMotion !== 'boolean' ||
      !integer(s.lastSeen, Number.MAX_SAFE_INTEGER) || !ledger(s.lifetime) || !ledger(s.today) ||
      !Array.isArray(s.history) || s.history.length > 14 || s.history.some(row => !ledger(row) || !integer(row.day))) return null;
    return s;
  } catch { return null; }
}

export class BusinessStore {
  private previous: string | null = null;
  status: 'ready' | 'corrupt' | 'unavailable' | 'conflict' = 'ready';

  private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

  constructor(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) { this.storage = storage; }

  load() {
    try {
      this.previous = this.storage.getItem(SAVE_KEY);
      const saved = decode(this.previous);
      if (this.previous !== null && !saved) this.status = 'corrupt';
      return saved;
    } catch { this.status = 'unavailable'; return null; }
  }

  write(save: Save) {
    if (this.status === 'corrupt' || this.status === 'conflict') return false;
    try {
      if (this.storage.getItem(SAVE_KEY) !== this.previous) { this.status = 'conflict'; return false; }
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
      this.previous = null;
      this.status = 'ready';
      return true;
    } catch { this.status = 'unavailable'; return false; }
  }
}
