import { DuelV3 } from './duel-v3.ts';
import { Duel } from './duel.ts';
import { DuelV2 } from './duel-v2.ts';
import { ENGINE_VERSION, supportedEngine, validStrategicPending, type PendingDuel } from './progression.ts';

export function resumeDuel(match: PendingDuel) {
    if (match.engineVersion === 3) {
        if (!validStrategicPending(match)) throw new Error('Unsupported or invalid strategic duel');
        return new DuelV3(match.player, match.enemy, match.seed);
    }
    const { player, enemy, seed, engineVersion } = match;
    if (!supportedEngine(engineVersion)) throw new Error('Unsupported duel engine version');
    return engineVersion === ENGINE_VERSION ? new DuelV2(player, enemy, seed) : new Duel(player, enemy, seed);
}
