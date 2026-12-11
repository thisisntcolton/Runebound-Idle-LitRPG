/** Simulation is authoritative; rendering may never mutate it. All time is in fixed ticks. */
export const TICK_MS = 100;
export const MAX_TICKS = 600;
export type ClassId = 'knight' | 'berserker';
export type Stance = 'aggressive' | 'balanced' | 'defensive';
export type Side = 'player' | 'enemy';
export type FighterSpec = {
    name: string;
    classId: ClassId;
    level: number;
    weapon: number;
    armor: number;
    stance: Stance;
};
export type Fighter = FighterSpec & {
    side: Side;
    x: number;
    hp: number;
    maxHp: number;
    damage: number;
    defense: number;
    cooldown: number;
    energy: number;
    guard: number;
    skillCooldown: number;
    attacks: number;
};
export type EventKind = 'attack' | 'critical' | 'block' | 'skill' | 'death' | 'finish';
export type DuelEvent = {
    tick: number;
    kind: EventKind;
    side: Side;
    target?: Side;
    amount?: number;
    label: string;
};
export type Outcome = Side | 'draw';
export type Snapshot = {
    tick: number;
    player: Fighter;
    enemy: Fighter;
    outcome: Outcome | null;
    events: DuelEvent[];
};
export const CLASSES = {
    knight: { title: 'Human Knight', hp: 160, damage: 19, defense: 24, speed: 1.55, attackTicks: 10, range: 1.55, abilities: ['Shield Bash', 'Guard', 'Resolute Strike'] },
    berserker: { title: 'Orc Berserker', hp: 148, damage: 24, defense: 12, speed: 1.8, attackTicks: 11, range: 1.75, abilities: ['Heavy Cleave', 'Frenzy', 'Execution'] }
} as const;
export function seeded(seed: number) {
    let s = seed >>> 0;
    return () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let t = Math.imul(s ^ (s >>> 15), s | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
function make(spec: FighterSpec, side: Side): Fighter {
    const c = CLASSES[spec.classId];
    const maxHp = c.hp + (spec.level - 1) * 12 + spec.armor * 4;
    return { ...spec, side, x: side === 'player' ? -3.8 : 3.8, hp: maxHp, maxHp, damage: c.damage + (spec.level - 1) * 2 + spec.weapon * 3, defense: c.defense + spec.armor * 5, cooldown: 0, energy: 0, guard: 0, skillCooldown: 0, attacks: 0 };
}
/** Exactly two fighters. Intents are evaluated from the same pre-tick state; damage lands simultaneously. */
export class Duel {
    private player: Fighter;
    private enemy: Fighter;
    private tick = 0;
    private outcome: Outcome | null = null;
    private rng: () => number;
    private events: DuelEvent[] = [];
    constructor(player: FighterSpec, enemy: FighterSpec, seed: number) {
        this.player = make(player, 'player');
        this.enemy = make(enemy, 'enemy');
        this.rng = seeded(seed);
    }
    snapshot(): Snapshot {
        return { tick: this.tick, player: { ...this.player }, enemy: { ...this.enemy }, outcome: this.outcome, events: this.events.map(e => ({ ...e })) };
    }
    step(): Snapshot {
        if (this.outcome)
            return this.snapshot();
        this.tick++;
        this.events = [];
        const p = this.player, e = this.enemy;
        for (const f of [p, e]) {
            f.cooldown = Math.max(0, f.cooldown - 1);
            f.skillCooldown = Math.max(0, f.skillCooldown - 1);
            f.guard = Math.max(0, f.guard - 1);
        }
        const gap = e.x - p.x;
        const pm = gap > CLASSES[p.classId].range ? CLASSES[p.classId].speed * TICK_MS / 1000 : 0;
        const em = gap > CLASSES[e.classId].range ? CLASSES[e.classId].speed * TICK_MS / 1000 : 0;
        const scale = pm + em > 0 ? Math.min(1, Math.max(0, gap - 1.25) / (pm + em)) : 0;
        p.x = Math.round((p.x + pm * scale) * 10000) / 10000;
        e.x = Math.round((e.x - em * scale) * 10000) / 10000;
        // A paired random draw gives equal distributions to both sides; no first-hit kill advantage.
        const pr = this.rng(), er = this.rng(), pb = this.rng(), eb = this.rng();
        const pd = this.intent(p, e, pr, eb);
        const ed = this.intent(e, p, er, pb);
        p.hp = clamp(p.hp - ed, 0, p.maxHp);
        e.hp = clamp(e.hp - pd, 0, e.maxHp);
        for (const f of [p, e])
            if (f.hp === 0)
                this.events.push({ tick: this.tick, kind: 'death', side: f.side, label: `${f.name} falls` });
        if (p.hp === 0 || e.hp === 0 || this.tick >= MAX_TICKS) {
            const a = p.hp / p.maxHp, b = e.hp / e.maxHp;
            this.outcome = a === b ? 'draw' : a > b ? 'player' : 'enemy';
            this.events.push({ tick: this.tick, kind: 'finish', side: this.outcome === 'enemy' ? 'enemy' : 'player', label: this.outcome === 'draw' ? 'Draw' : `${this.outcome === 'player' ? p.name : e.name} wins` });
        }
        return this.snapshot();
    }
    private intent(f: Fighter, t: Fighter, roll: number, blockRoll: number): number {
        const c = CLASSES[f.classId];
        if (f.cooldown > 0 || Math.abs(f.x - t.x) > c.range + 0.0001)
            return 0;
        f.attacks++;
        f.energy = Math.min(100, f.energy + 25);
        const low = f.hp / f.maxHp <= 0.35;
        const frenzy = f.classId === 'berserker' && f.hp / f.maxHp <= 0.5;
        f.cooldown = Math.max(4, Math.round(c.attackTicks * (frenzy ? 0.73 : 1)));
        let multiplier = f.stance === 'aggressive' ? 1.15 : f.stance === 'defensive' ? 0.85 : 1;
        let label = f.classId === 'knight' ? 'Sword strike' : 'Axe swing';
        let kind: EventKind = 'attack';
        if (f.energy >= 100 && f.skillCooldown === 0) {
            f.energy = 0;
            f.skillCooldown = 25;
            kind = 'skill';
            if (f.classId === 'knight') {
                label = low ? 'Resolute Strike' : 'Shield Bash';
                multiplier *= low ? 1.9 : 1.55;
            }
            else {
                label = t.hp / t.maxHp < 0.3 ? 'Execution' : 'Heavy Cleave';
                multiplier *= label === 'Execution' ? 2.15 : 1.65;
            }
        }
        else if (roll < 0.1) {
            kind = 'critical';
            multiplier *= 1.5;
            label = 'Critical ' + label.toLowerCase();
        }
        // Guard is derived from pre-hit HP and stance, not the order of intent evaluation.
        const guardChance = (t.classId === 'knight' ? 0.13 : 0.04) + (t.stance === 'defensive' ? 0.17 : 0) + (t.classId === 'knight' && t.hp / t.maxHp < 0.5 ? 0.08 : 0);
        const blocked = blockRoll < guardChance;
        const defense = t.defense + (t.stance === 'defensive' ? 10 : 0);
        const damage = Math.max(1, Math.round(f.damage * multiplier * 100 / (100 + defense) * (blocked ? 0.45 : 1)));
        this.events.push({ tick: this.tick, kind, side: f.side, target: t.side, amount: damage, label });
        if (blocked)
            this.events.push({ tick: this.tick, kind: 'block', side: t.side, target: f.side, label: 'Guard' });
        return damage;
    }
    run(): Snapshot {
        while (!this.outcome)
            this.step();
        return this.snapshot();
    }
}
