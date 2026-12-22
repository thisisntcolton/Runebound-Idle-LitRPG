import type { FighterSpec } from './duel.ts';

export const weapons = {
  sword: { name: 'Sword and shield', damage: 16, range: 1.92, windup: 3, recovery: 6, cost: 10, crit: .08, pierce: .08, stagger: 1, block: .66, type: 'slashing', ability: 'Shield Bash', strength: 'Strong guard and reliable spacing', weakness: 'Limited reach and armor penetration' },
  greatsword: { name: 'Greatsword', damage: 18, range: 2.10, windup: 4, recovery: 7, cost: 13, crit: .09, pierce: .12, stagger: 3, block: .40, type: 'slashing', ability: 'Overhead Break', strength: 'Strong stagger and broad reach', weakness: 'Longer recovery gives openings' },
  daggers: { name: 'Dual daggers', damage: 13, range: 1.67, windup: 2, recovery: 4, cost: 7, crit: .23, pierce: .04, stagger: 0, block: .24, type: 'piercing', ability: 'Twin Strike', strength: 'Quick attacks and frequent criticals', weakness: 'Short reach and poor guard' },
  spear: { name: 'Spear', damage: 15, range: 2.26, windup: 3, recovery: 7, cost: 11, crit: .10, pierce: .15, stagger: 1, block: .36, type: 'piercing', ability: 'Lunging Thrust', strength: 'Can strike before shorter weapons', weakness: 'Less effective when opponents crowd it' },
  hammer: { name: 'Warhammer', damage: 20, range: 1.90, windup: 4, recovery: 7, cost: 16, crit: .07, pierce: .60, stagger: 3, block: .31, type: 'blunt', ability: 'Armor Breaker', strength: 'Ignores 60% of armor protection', weakness: 'Slow and short-ranged' },
  axe: { name: 'Battleaxe', damage: 18, range: 1.92, windup: 4, recovery: 7, cost: 13, crit: .11, pierce: .17, stagger: 2, block: .34, type: 'slashing', ability: 'Rending Cleave', strength: 'Heavy attacks and bleeding pressure', weakness: 'Exposed after heavy swings' },
} as const;
export const armors = {
  light: { name: 'Light armor', protection: 7, speed: 1.22, cost: .86, regen: 1.15 },
  medium: { name: 'Medium armor', protection: 19, speed: 1, cost: 1, regen: 1 },
  heavy: { name: 'Heavy armor', protection: 28, speed: .82, cost: 1.22, regen: .91 },
} as const;
export const stances = {
  aggressive: { aggression: .84, defense: .28, conservation: .24, distance: 'close', ability: 'frequent' },
  balanced: { aggression: .52, defense: .53, conservation: .49, distance: 'reach', ability: 'opportunity' },
  defensive: { aggression: .32, defense: .78, conservation: .64, distance: 'reach', ability: 'opportunity' },
  counter: { aggression: .34, defense: .71, conservation: .55, distance: 'reach', ability: 'opportunity' },
} as const;
export type WeaponId = keyof typeof weapons;
export type ArmorId = keyof typeof armors;
export type StrategicStance = keyof typeof stances;
export type Tactics = {
  stance: StrategicStance;
  aggression: number;
  defense: number;
  conservation: number;
  distance: 'close' | 'reach';
  ability: 'frequent' | 'opportunity' | 'hold';
};
export type Loadout = { weaponId: WeaponId; armorId: ArmorId; tactics: Tactics };
export type StrategicFighter = FighterSpec & { kit: Loadout };
export const existenceTiers = ['mortal', 'champion', 'ascendant', 'demigod', 'god', 'primordial'] as const;
export type ExistenceTier = typeof existenceTiers[number];
export const isWeapon = (id: unknown): id is WeaponId => typeof id === 'string' && Object.prototype.hasOwnProperty.call(weapons, id);
export const isArmor = (id: unknown): id is ArmorId => typeof id === 'string' && Object.prototype.hasOwnProperty.call(armors, id);
export const isStance = (id: unknown): id is StrategicStance => typeof id === 'string' && Object.prototype.hasOwnProperty.call(stances, id);
export const tacticsFor = (stance: StrategicStance): Tactics => ({ stance, ...stances[stance] });

function preference(value: unknown, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : fallback;
}

export function restoreLoadout(fighter: FighterSpec, value?: unknown): Loadout {
  const saved = value as Partial<Loadout> | undefined;
  const t = saved?.tactics;
  const preset = tacticsFor(isStance(t?.stance) ? t.stance : fighter.stance);
  return {
    weaponId: isWeapon(saved?.weaponId) ? saved.weaponId : fighter.classId === 'knight' ? 'sword' : 'axe',
    armorId: isArmor(saved?.armorId) ? saved.armorId : fighter.classId === 'knight' ? 'heavy' : 'medium',
    tactics: {
      ...preset,
      aggression: preference(t?.aggression, preset.aggression),
      defense: preference(t?.defense, preset.defense),
      conservation: preference(t?.conservation, preset.conservation),
      distance: t?.distance === 'close' || t?.distance === 'reach' ? t.distance : preset.distance,
      ability: t?.ability === 'frequent' || t?.ability === 'opportunity' || t?.ability === 'hold' ? t.ability : preset.ability,
    },
  };
}
