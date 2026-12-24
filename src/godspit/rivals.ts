import { isTrial, type Road } from './road.ts';
import { CLASSES, type FighterSpec, type Outcome } from './duel.ts';
import { weapons, tacticsFor, type ArmorId, type StrategicFighter, type StrategicStance, type WeaponId } from './strategy.ts';

const rivals = {
  practice: { name: 'Hroth the Rim Hand', classId: 'berserker', role: 'Sparring bruiser', weapon: 'daggers', armor: 'light', stance: 'aggressive', offset: -2, unlock: 0, xp: 28, gold: 19 },
  sentinel: { name: 'Ser Caldus', classId: 'knight', role: 'Shield keeper', weapon: 'sword', armor: 'heavy', stance: 'defensive', offset: 0, unlock: 0, xp: 40, gold: 29 },
  reach: { name: 'Varka Longstep', classId: 'berserker', role: 'Reach duelist', weapon: 'spear', armor: 'light', stance: 'counter', offset: 0, unlock: 0, xp: 40, gold: 29 },
  elite: { name: 'Dame Sable', classId: 'knight', role: 'Named elite', weapon: 'greatsword', armor: 'medium', stance: 'counter', offset: 2, unlock: 1, xp: 60, gold: 45 },
  mortalTrial: { name: 'Iona the Unbowed', classId: 'knight', role: 'Trial of the Mortal · Guardian', weapon: 'sword', armor: 'heavy', stance: 'defensive', offset: 0, unlock: 2, xp: 60, gold: 45 },
  gladiatorTrial: { name: 'Kesh the Red Fang', classId: 'berserker', role: 'Gladiator’s Challenge · Assassin', weapon: 'daggers', armor: 'light', stance: 'aggressive', offset: 0, unlock: 5, xp: 75, gold: 55 },
  championTrial: { name: 'Marshal Orven', classId: 'knight', role: 'Champion’s Trial · Warlord', weapon: 'hammer', armor: 'medium', stance: 'counter', offset: 0, unlock: 8, xp: 90, gold: 70 },
} as const satisfies Record<string, {
  name: string; classId: FighterSpec['classId']; role: string; weapon: WeaponId; armor: ArmorId;
  stance: StrategicStance; offset: number; unlock: number; xp: number; gold: number;
}>;
export type RivalId = keyof typeof rivals;
export const rivalIds = Object.keys(rivals) as RivalId[];
export const isRival = (id: unknown): id is RivalId => typeof id === 'string' && Object.prototype.hasOwnProperty.call(rivals, id);
export type Reward = { xp: number; gold: number };
export type RewardTable = Record<Outcome, Reward>;
export function rivalOffer(id: RivalId, profile: { champion: FighterSpec; wins: number; road?: Road }) {
  const data = rivals[id], champion = profile.champion;
  const ceiling = id === 'practice' ? Math.min(12, 1 + Math.floor(profile.wins / 3)) : 100;
  const trialIndex = ['mortalTrial', 'gladiatorTrial', 'championTrial'].indexOf(id);
  const level = trialIndex >= 0 ? [2, 4, 6][trialIndex]! : Math.max(1, Math.min(ceiling, champion.level + data.offset));
  const rank = Math.min(20, Math.max(0, Math.floor((level - 1) / 3) + Number(id === 'elite')));
  const fighter: StrategicFighter = {
    name: data.name, classId: data.classId, level, weapon: rank, armor: rank,
    stance: data.stance === 'counter' ? 'balanced' : data.stance,
    kit: { weaponId: data.weapon, armorId: data.armor, tactics: tacticsFor(data.stance) },
  };
  const gap = champion.level - level;
  const repeatTrial = isTrial(id) && profile.road?.completed.includes(id);
  const scale = (id === 'practice' || isTrial(id)) && gap >= 5 ? (gap >= 9 ? 0 : .25) : repeatTrial ? .5 : 1;
  const win = { xp: Math.floor(data.xp * scale), gold: Math.floor(data.gold * scale) };
  const requiredLevel = trialIndex >= 0 ? [2, 4, 6][trialIndex]! : 1;
  const previousTrial = trialIndex > 0 ? ['mortalTrial', 'gladiatorTrial'][trialIndex - 1] : null;
  const previousComplete = !previousTrial || !!profile.road?.completed.includes(previousTrial as 'mortalTrial' | 'gladiatorTrial');
  const available = profile.wins >= data.unlock && champion.level >= requiredLevel && previousComplete;
  const unlockText = data.unlock + ' victories, level ' + requiredLevel + (previousTrial ? ', previous championship complete' : '');
  return { id, fighter, available, unlockText, championship: isTrial(id), winsRequired: data.unlock, role: data.role,
    race: CLASSES[data.classId].title.split(' ')[0]!, strength: weapons[data.weapon].strength, weakness: weapons[data.weapon].weakness,
    rewards: { player: win, enemy: { xp: Math.floor(win.xp * .19), gold: 0 },
      draw: { xp: Math.floor(win.xp * .35), gold: Math.floor(win.gold * .25) } } satisfies RewardTable };
}
