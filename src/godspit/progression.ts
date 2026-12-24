import { freshRoad, validRoad, equippedChampion, rollAward, validAward, applyAward, type Road, type RoadAward } from './road.ts';
import { existenceTiers, restoreLoadout, isArmor, isWeapon, isStance, type Loadout, type ExistenceTier, type StrategicFighter } from './strategy.ts';
import { isRival, rivalOffer, type RivalId, type RewardTable } from './rivals.ts';
import type { DuelV3 } from './duel-v3.ts';
import { CLASSES, type ClassId, type FighterSpec, type Outcome, type Stance } from './duel.ts';
export const SAVE_KEY = 'idle-realms:gods-pit:v1';
export const ENGINE_VERSION = 2;
export type LegacyPending = {
    seed: number;
    player: FighterSpec;
    enemy: FighterSpec;
    engineVersion?: 1 | typeof ENGINE_VERSION;
};

export type StrategicPending = {
    engineVersion: 3;
    seed: number;
    player: StrategicFighter;
    enemy: StrategicFighter;
    rival: RivalId;
    rewards: RewardTable;
    award?: RoadAward;
};
export type PendingDuel = LegacyPending | StrategicPending;

export function supportedEngine(version: unknown): version is PendingDuel['engineVersion'] {
    return version === undefined || version === 1 || version === ENGINE_VERSION || version === 3;
}
export const REWARDS = {
    player: { xp: 35, gold: 25 },
    enemy: { xp: 12, gold: 8 },
    draw: { xp: 20, gold: 12 }
} satisfies Record<Outcome, {
    xp: number;
    gold: number;
}>;
type Match = ReturnType<DuelV3['snapshot']>;
export type BattleReport = {
    rival: string;
    outcome: Outcome;
    ticks: number;
    xp: number;
    gold: number;
    stats: Match['stats'];
    strategy: Loadout;
};

export type Save = {
    version: 1;
    champion: FighterSpec;
    xp: number;
    gold: number;
    wins: number;
    losses: number;
    draws: number;
    nextMatch: number;
    lastSeen?: number;
    pending: PendingDuel | null;
    strategyVersion?: 1;
    kit?: Loadout;
    selectedRival?: RivalId;
    existenceTier?: ExistenceTier;
    report?: BattleReport;
    road?: Road;
};
export const fresh = (classId: ClassId = 'berserker'): Save => ({ version: 1, champion: { name: CLASSES[classId].title, classId, level: 1, weapon: 0, armor: 0, stance: 'balanced' }, xp: 0, gold: 0, wins: 0, losses: 0, draws: 0, nextMatch: 1, pending: null });
const integer = (x: unknown, min = 0, max = 1e9): x is number => typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
function fighter(x: unknown): x is FighterSpec {
    if (!x || typeof x !== 'object')
        return false;
    const f = x as Partial<FighterSpec>;
    return typeof f.name === 'string' && f.name.length <= 60 && (f.classId === 'knight' || f.classId === 'berserker') && integer(f.level, 1, 100) && integer(f.weapon, 0, 20) && integer(f.armor, 0, 20) && ['aggressive', 'balanced', 'defensive'].includes(f.stance ?? '');
}
const sides = ['player', 'enemy', 'draw'] as const;
const rewardFields = ['xp', 'gold'] as const;
const statFields = ['attempts','hits','misses','dodges','blocks','parries','criticalHits','skills',
    'damageDealt','damageReceived','damagePrevented','staminaSpent','heavyAttacks','counters','bleedDamage'] as const;

function validKit(value: unknown): value is Loadout {
    const kit = value as Partial<Loadout> | undefined;
    const t = kit?.tactics;
    return !!t && isWeapon(kit?.weaponId) && isArmor(kit?.armorId) && isStance(t.stance) &&
        [t.aggression, t.defense, t.conservation].every(n => typeof n === 'number' && n >= 0 && n <= 1) &&
        ['close', 'reach'].includes(t.distance) && ['frequent', 'opportunity', 'hold'].includes(t.ability);
}

export function validStrategicPending(value: StrategicPending) {
    return (value.award === undefined || (validAward(value.award) && (value.award.trial === null || value.award.trial === value.rival))) && isRival(value.rival) && validKit(value.player.kit) && validKit(value.enemy.kit) &&
        sides.every(side => rewardFields.every(field => integer(value.rewards?.[side]?.[field], 0, 100)));
}

function validReport(value: BattleReport | undefined) {
    return !!value && typeof value.rival === 'string' && value.rival.length <= 60 &&
        sides.includes(value.outcome) && integer(value.ticks, 1, 600) && validKit(value.strategy) &&
        rewardFields.every(field => integer(value[field], 0, 100)) &&
        (['player', 'enemy'] as const).every(side => statFields.every(field => integer(value.stats?.[side]?.[field], 0, 1e7)));
}

export function prepareSave(save: Save): Save {
    return { ...save, road: save.road ?? freshRoad(), strategyVersion: 1, kit: restoreLoadout(save.champion, save.kit),
        selectedRival: isRival(save.selectedRival) ? save.selectedRival : 'practice',
        existenceTier: existenceTiers.includes(save.existenceTier!) ? save.existenceTier : 'mortal',
        report: validReport(save.report) ? save.report : undefined };
}

export function decode(raw: string | null): Save | null {
    try {
        const s = JSON.parse(raw ?? 'null');
        if (!s || s.version !== 1 || !fighter(s.champion) || !['xp', 'gold', 'wins', 'losses', 'draws'].every(k => integer(s[k])) || !integer(s.nextMatch, 1) || !(s.pending === null || (integer(s.pending?.seed, 0, 0xffffffff) && fighter(s.pending.player) && fighter(s.pending.enemy) && supportedEngine(s.pending.engineVersion))))
            return null;
        if (s.pending?.engineVersion === 3 && !validStrategicPending(s.pending)) return null;
        if (s.road !== undefined && !validRoad(s.road)) return null;
        if (s.strategyVersion !== undefined && s.strategyVersion !== 1) return null;
        return s.strategyVersion === 1 ? prepareSave(s) : s as Save;
    }
    catch {
        return null;
    }
}
export function opponent(s: Save): FighterSpec {
    const classId = s.champion.classId === 'knight' ? 'berserker' : 'knight';
    const tier = Math.min(100, 1 + Math.floor(s.wins / 2));
    return { name: CLASSES[classId].title, classId, level: tier, weapon: Math.min(20, Math.floor(s.wins / 4)), armor: Math.min(20, Math.floor(s.wins / 5)), stance: (['balanced', 'aggressive', 'defensive'] as Stance[])[(s.nextMatch - 1) % 3]! };
}
export function begin(s: Save): Save {
    if (s.pending)
        return s;
    return { ...s, pending: { engineVersion: ENGINE_VERSION, seed: Math.imul(s.nextMatch, 2654435761) >>> 0, player: { ...s.champion }, enemy: opponent(s) } };
}
export function beginStrategic(s: Save, id: RivalId): Save {
    if (s.pending || !isRival(id)) return s;
    const offer = rivalOffer(id, s);
    if (!offer.available) return s;
    const next = prepareSave(s);
    const seed = Math.imul(s.nextMatch, 2654435761) >>> 0;
    const award = rollAward(next, id, seed);
    if (offer.rewards.player.xp === 0 && !award.trial) award.item = null;
    return { ...next, selectedRival: id, pending: {
        seed, engineVersion: 3, rival: id,
        player: { ...equippedChampion(next), kit: restoreLoadout(next.champion, next.kit) },
        enemy: offer.fighter, rewards: offer.rewards, award
    } };
}

export function settle(s: Save, seed: number, outcome: Outcome, match?: Match): Save {
    if (!s.pending || s.pending.seed !== seed)
        return s;
    const win = outcome === 'player';
    const pending = s.pending;
    if (pending.engineVersion === 3 && (!match || match.outcome !== outcome)) return s;
    const reward = pending.engineVersion === 3 ? pending.rewards[outcome] : REWARDS[outcome];
    const report = pending.engineVersion === 3 && match ? { rival: pending.enemy.name, outcome,
        ticks: match.tick, ...reward, stats: match.stats, strategy: pending.player.kit } : undefined;
    const xp = s.xp + reward.xp;
    let level = s.champion.level, remainder = xp;
    while (level < 100 && remainder >= level * 60) {
        remainder -= level * 60;
        level++;
    }
    return { ...s, ...(pending.engineVersion === 3 && pending.award && { road: applyAward(s.road ?? freshRoad(), pending.award, win) }), ...(report && { report }), pending: null, nextMatch: s.nextMatch + 1, champion: { ...s.champion, level }, xp: remainder, gold: s.gold + reward.gold, wins: s.wins + Number(win), losses: s.losses + Number(outcome === 'enemy'), draws: s.draws + Number(outcome === 'draw') };
}
export function upgrade(s: Save, slot: 'weapon' | 'armor'): Save {
    const rank = s.champion[slot], cost = 25 + rank * 20;
    if (s.pending || rank >= 20 || s.gold < cost)
        return s;
    return { ...s, gold: s.gold - cost, champion: { ...s.champion, [slot]: rank + 1 } };
}
