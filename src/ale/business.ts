import { market, skills, stages, upgrades, type Skill, type Stage, type Upgrade } from './catalog.ts';

export type Point = { x: number; y: number };
export const startPosition: Point = { x: 296, y: 196 };
export type Ledger = { revenue: number; goods: number; expenses: number; served: number };
type Journal = Ledger & { day: number };
export type Order = { id: number; quantity: 1 | 2; satisfaction: number; tips: boolean };
export type Save = {
  version: 1; position: Point; stage: Stage; day: number; time: number; open: boolean;
  gold: number; beer: number; beerValue: number; mugs: number[]; till: number;
  reputation: number; xp: Record<Skill, number>; upgrades: Upgrade[];
  lifetime: Ledger; today: Ledger; history: Journal[]; lastOrder: number;
  tutorial: number; intro: boolean; reducedMotion: boolean; lastSeen: number;
};
type Command =
  | { type: 'pour' | 'collect' | 'buy' | 'tiki' | 'toggle' | 'intro' | 'approach' | 'motion' }
  | { type: 'serve'; order: Order }
  | { type: 'upgrade'; id: Upgrade };

const empty = (): Ledger => ({ revenue: 0, goods: 0, expenses: 0, served: 0 });
export function fresh(): Save {
  return { version: 1, position: { ...startPosition }, stage: 'stand', day: 1, time: 0, open: true,
    gold: market.startingGold, beer: market.startingBeer, beerValue: 1500, mugs: [], till: 0,
    reputation: 0, xp: { Hospitality: 0, Commerce: 0, Brewing: 0, Management: 0 }, upgrades: [],
    lifetime: empty(), today: empty(), history: [], lastOrder: 0, tutorial: 0, intro: false,
    reducedMotion: false, lastSeen: 0 };
}
export const owns = (s: Pick<Save, 'upgrades'>, id: Upgrade) => s.upgrades.includes(id);
export const mugCapacity = (s: Save) => 2 + (owns(s, 'mugs') ? 2 : 0) + (s.stage === 'tiki' ? 2 : 0);
export const beerCapacity = (s: Save) => (s.stage === 'tiki' ? 60 : 40) + (owns(s, 'storage') ? 20 : 0);
export const level = (xp: number) => Math.min(5, 1 + Math.floor(xp / 35));
export const price = (s: Save) => market.price + Number(s.stage === 'tiki');
export const openNow = (s: Save) => s.open && s.time < market.closing;
export const patience = (s: Save) => (level(s.xp.Hospitality) - 1) * 1.5 + (owns(s, 'seating') ? 8 : 0);
export const queueCapacity = (s: Save) => Math.min(4, 2 + Number(owns(s, 'counter')) + Number(s.stage === 'tiki') + Number(level(s.xp.Management) >= 3));
export const pourTime = (s: Save) => .68 * (owns(s, 'efficiency') ? .65 : 1) * (1 - .06 * (level(s.xp.Brewing) - 1)) * (s.stage === 'tiki' ? .9 : 1);
export const inventoryValue = (s: Save) => s.beerValue + s.mugs.reduce((sum, cost) => sum + cost, 0);
export const net = (l: Ledger) => l.revenue - l.goods - l.expenses;
export const emergency = (s: Save) => s.beer === 0 && s.mugs.length === 0 && s.till === 0 && s.gold < market.barrelPrice;
export const gold = (cents: number) => (cents / 100).toFixed(2);
export function period(s: Save) {
  return s.time >= market.closing ? 'Night' : s.time >= market.evening ? 'Evening' : s.time >= market.afternoon ? 'Afternoon' : 'Morning';
}
export function advance(s: Save, seconds: number): boolean {
  if (!Number.isFinite(seconds) || seconds <= 0) return false;
  s.time += Math.min(seconds, 1);
  if (s.time < market.dayLength) return false;
  s.history = [...s.history, { day: s.day, ...s.today }].slice(-14);
  s.today = empty();
  s.day++;
  s.time -= market.dayLength;
  return true;
}
function progress(s: Save, expected: number) {
  if (s.tutorial === expected) s.tutorial++;
}
function xp(s: Save, skill: Skill, points: number) {
  s.xp[skill] = Math.min(175, s.xp[skill] + points);
}
function record(s: Save, key: keyof Ledger, amount: number) {
  s.today[key] += amount;
  s.lifetime[key] += amount;
}

export function eligibility(s: Save, id: Upgrade | 'tiki'): string | undefined {
  if (id === 'tiki' ? s.stage === 'tiki' : owns(s, id)) return 'Already built';
  const item = id === 'tiki' ? stages[1] : upgrades[id];
  if (s.reputation < item.reputation) return 'Requires ' + item.reputation + ' reputation';
  if (s.gold < item.price) return 'Requires ' + item.price + ' gold';
}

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
    case 'pour': {
      if (!s.beer || s.mugs.length >= mugCapacity(s)) return s;
      const cost = Math.floor(s.beerValue / s.beer);
      n.beer--;
      n.beerValue -= cost;
      n.mugs.push(cost);
      xp(n, 'Brewing', 2);
      progress(n, 1);
      break;
    }
    case 'serve': {
      const o = command.order;
      if (!openNow(s) || !Number.isSafeInteger(o.id) || o.id <= s.lastOrder ||
        (o.quantity !== 1 && o.quantity !== 2) || o.quantity > s.mugs.length || !Number.isFinite(o.satisfaction)) return s;
      const pleased = o.satisfaction >= .50, delighted = o.satisfaction >= .72;
      const cost = n.mugs.splice(0, o.quantity).reduce((sum, unit) => sum + unit, 0);
      const payment = o.quantity * price(s) + Number(o.tips && o.satisfaction >= .60 - .035 * (level(s.xp.Commerce) - 1));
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
    case 'collect':
      if (!s.till) return s;
      n.gold += s.till;
      n.till = 0;
      xp(n, 'Commerce', 3);
      progress(n, 3);
      break;
    case 'buy':
      if (emergency(s)) n.beer = 3;
      else {
        if (s.gold < market.barrelPrice || s.beer + market.barrelSize > beerCapacity(s)) return s;
        n.gold -= market.barrelPrice;
        n.beer += market.barrelSize;
        n.beerValue += market.barrelPrice * 100;
      }
      progress(n, 4);
      break;
    case 'tiki':
    case 'upgrade': {
      const id = command.type === 'upgrade' ? command.id : 'tiki';
      if (eligibility(s, id)) return s;
      const item = id === 'tiki' ? stages[1] : upgrades[id];
      n.gold -= item.price;
      record(n, 'expenses', item.price * 100);
      if (id === 'tiki') n.stage = 'tiki';
      else n.upgrades.push(id);
      xp(n, 'Management', id === 'tiki' ? 28 : 16);
      progress(n, 5);
    }
  }
  return n;
}
