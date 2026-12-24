import { weapons, armors, restoreLoadout, type Loadout } from './strategy.ts';
import type { Save } from './progression.ts';

export const trials = ['mortalTrial', 'gladiatorTrial', 'championTrial'] as const;
export type TrialId = typeof trials[number];
export const isTrial = (id: unknown): id is TrialId => trials.includes(id as TrialId);
export type Item = { id: string; name: string; slot: 'weapon' | 'armor'; profile: string; rank: number };
export const items: Item[] = [
  ...Object.entries(weapons).map(([profile, w]) => ({ id: `victor-${profile}`, name: `Victor's ${w.name}`, slot: 'weapon' as const, profile, rank: 2 })),
  ...Object.entries(armors).map(([profile, a]) => ({ id: `victor-${profile}`, name: `Victor's ${a.name}`, slot: 'armor' as const, profile, rank: 2 })),
];
export const itemById = (id: unknown) => items.find(item => item.id === id);
export type Road = { version: 1; rank: number; divinity: number; owned: string[]; equipped: { weapon: string | null; armor: string | null }; completed: TrialId[]; lastLoot: string | null };
export const freshRoad = (): Road => ({ version: 1, rank: 0, divinity: 0, owned: [], equipped: { weapon: null, armor: null }, completed: [], lastLoot: null });
export function validRoad(value: unknown): value is Road {
  const r = value as Road | undefined;
  return !!r && r.version === 1 && Number.isInteger(r.rank) && r.rank >= 0 && r.rank <= 3 &&
    Number.isInteger(r.divinity) && r.divinity >= 0 && r.divinity <= 1e9 &&
    Array.isArray(r.owned) && r.owned.length <= items.length && new Set(r.owned).size === r.owned.length && r.owned.every(id => !!itemById(id)) &&
    !!r.equipped && (['weapon', 'armor'] as const).every(slot => r.equipped[slot] === null || (r.owned.includes(r.equipped[slot]!) && itemById(r.equipped[slot])?.slot === slot)) &&
    Array.isArray(r.completed) && r.completed.length <= 3 && new Set(r.completed).size === r.completed.length && r.completed.every(isTrial) &&
    (r.lastLoot === null || r.owned.includes(r.lastLoot));
}
export const ranks = ['Mortal', 'Gladiator', 'Arena Champion', 'Legendary Warrior', 'Ascendant', 'Demigod', 'Lesser Deity', 'Greater Deity', 'Primordial', 'Eternal God'] as const;
export function ascensionRequirements(s: Save) {
  const r = s.road ?? freshRoad();
  const next = r.rank + 1;
  const trial = trials[r.rank];
  return { next: ranks[next]!, playable: next <= 3,
    checks: [
      { label: `Level ${next * 2}`, met: s.champion.level >= next * 2 },
      { label: `${next * 3} arena victories`, met: s.wins >= next * 3 },
      { label: `Complete ${['Trial of the Mortal', "Gladiator's Challenge", "Champion's Trial"][r.rank] ?? 'future divine content'}`, met: !!trial && r.completed.includes(trial) },
      { label: `${next} Divinity (retained)`, met: r.divinity >= next },
      { label: 'Own acquired equipment', met: r.owned.length > 0 },
    ] };
}
export function ascend(s: Save): Save {
  const requirements = ascensionRequirements(s);
  if (s.pending || !requirements.playable || requirements.checks.some(check => !check.met)) return s;
  return { ...s, road: { ...(s.road ?? freshRoad()), rank: (s.road?.rank ?? 0) + 1 } };
}
export function equip(s: Save, id: string | null, slot: 'weapon' | 'armor'): Save {
  if (s.pending) return s;
  const r = s.road ?? freshRoad(), item = itemById(id);
  if (id !== null && (!item || item.slot !== slot || !r.owned.includes(id))) return s;
  const kit = restoreLoadout(s.champion, s.kit);
  if (item) {
    if (slot === 'weapon') kit.weaponId = item.profile as Loadout['weaponId'];
    else kit.armorId = item.profile as Loadout['armorId'];
  }
  return { ...s, kit, road: { ...r, equipped: { ...r.equipped, [slot]: id } } };
}
// Freeze ordinary combat inputs, not a second simulation. Historical v1-v3 replays remain unchanged.
export function equippedChampion(s: Save, kit = restoreLoadout(s.champion, s.kit)) {
  const champion = { ...s.champion };
  for (const slot of ['weapon', 'armor'] as const) {
    const item = itemById(s.road?.equipped[slot]);
    const profile = slot === 'weapon' ? kit.weaponId : kit.armorId;
    if (item?.profile === profile && s.road?.owned.includes(item.id)) champion[slot] = Math.min(20, champion[slot] + item.rank);
  }
  return champion;
}
export type RoadAward = { version: 1; item: string | null; trial: TrialId | null };
export function rollAward(s: Save, rival: string, seed: number): RoadAward {
  const r = s.road ?? freshRoad();
  const trial = isTrial(rival) && !r.completed.includes(rival) ? rival : null;
  const pool = items.filter(item => !r.owned.includes(item.id));
  const drop = pool.length && (trial || seed % 4 === 0) ? pool[(seed >>> 2) % pool.length]!.id : null;
  return { version: 1, item: drop, trial };
}
export function validAward(value: unknown): value is RoadAward {
  const a = value as RoadAward | undefined;
  return !!a && a.version === 1 && (a.item === null || !!itemById(a.item)) && (a.trial === null || isTrial(a.trial));
}
export function applyAward(r: Road, award: RoadAward, victory: boolean): Road {
  if (!victory) return { ...r, lastLoot: null };
  const first = award.trial && !r.completed.includes(award.trial);
  const item = award.item && !r.owned.includes(award.item) ? award.item : null;
  return { ...r, owned: item ? [...r.owned, item] : r.owned, lastLoot: item,
    completed: first ? [...r.completed, award.trial!] : r.completed, divinity: r.divinity + (first ? 1 : 0) };
}
