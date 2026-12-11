import { Duel } from './duel.ts';
import { DuelV2 } from './duel-v2.ts';
import { ENGINE_VERSION, supportedEngine, type PendingDuel } from './progression.ts';

export function resumeDuel({ player, enemy, seed, engineVersion }: PendingDuel) {
    if (!supportedEngine(engineVersion)) throw new Error('Unsupported duel engine version');
    return engineVersion === ENGINE_VERSION ? new DuelV2(player, enemy, seed) : new Duel(player, enemy, seed);
}
