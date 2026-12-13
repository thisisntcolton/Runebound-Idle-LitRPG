import { CLASSES, type ClassId, type FighterSpec, type Outcome, type Stance } from './duel.ts';
export const SAVE_KEY = 'idle-realms:gods-pit:v1';
export const ENGINE_VERSION = 2;
export type PendingDuel = {
    seed: number;
    player: FighterSpec;
    enemy: FighterSpec;
    engineVersion?: 1 | typeof ENGINE_VERSION;
};

export function supportedEngine(version: unknown): version is PendingDuel['engineVersion'] {
    return version === undefined || version === 1 || version === ENGINE_VERSION;
}
export const REWARDS = {
    player: { xp: 35, gold: 25 },
    enemy: { xp: 12, gold: 8 },
    draw: { xp: 20, gold: 12 }
} satisfies Record<Outcome, {
    xp: number;
    gold: number;
}>;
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
    lastDuelNarration?: { id: string; event: string; outcome: string; text: string; eventId?: string };
    pending: PendingDuel | null;
};
export const fresh = (classId: ClassId = 'berserker'): Save => ({ version: 1, champion: { name: CLASSES[classId].title, classId, level: 1, weapon: 0, armor: 0, stance: 'balanced' }, xp: 0, gold: 0, wins: 0, losses: 0, draws: 0, nextMatch: 1, pending: null });
const integer = (x: unknown, min = 0, max = 1e9): x is number => typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max;
function fighter(x: unknown): x is FighterSpec {
    if (!x || typeof x !== 'object')
        return false;
    const f = x as Partial<FighterSpec>;
    return typeof f.name === 'string' && f.name.length <= 60 && (f.classId === 'knight' || f.classId === 'berserker') && integer(f.level, 1, 100) && integer(f.weapon, 0, 20) && integer(f.armor, 0, 20) && ['aggressive', 'balanced', 'defensive'].includes(f.stance ?? '');
}
export function decode(raw: string | null): Save | null {
    try {
        const s = JSON.parse(raw ?? 'null');
        if (!s || s.version !== 1 || !fighter(s.champion) || !['xp', 'gold', 'wins', 'losses', 'draws'].every(k => integer(s[k])) || !integer(s.nextMatch, 1) || !(s.pending === null || (integer(s.pending?.seed, 0, 0xffffffff) && fighter(s.pending.player) && fighter(s.pending.enemy) && supportedEngine(s.pending.engineVersion))))
            return null;
        return s as Save;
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
export function settle(s: Save, seed: number, outcome: Outcome): Save {
    if (!s.pending || s.pending.seed !== seed)
        return s;
    const win = outcome === 'player';
    const reward = REWARDS[outcome];
    const xp = s.xp + reward.xp;
    let level = s.champion.level, remainder = xp;
    while (level < 100 && remainder >= level * 60) {
        remainder -= level * 60;
        level++;
    }
    return { ...s, pending: null, nextMatch: s.nextMatch + 1, champion: { ...s.champion, level }, xp: remainder, gold: s.gold + reward.gold, wins: s.wins + Number(win), losses: s.losses + Number(outcome === 'enemy'), draws: s.draws + Number(outcome === 'draw') };
}
export function upgrade(s: Save, slot: 'weapon' | 'armor'): Save {
    const rank = s.champion[slot], cost = 25 + rank * 20;
    if (s.pending || rank >= 20 || s.gold < cost)
        return s;
    return { ...s, gold: s.gold - cost, champion: { ...s.champion, [slot]: rank + 1 } };
}
