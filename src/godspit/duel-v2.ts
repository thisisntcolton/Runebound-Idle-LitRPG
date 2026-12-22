/** GP-002 simulation, version 2. Pure deterministic fixed-tick gameplay. */
import { CLASSES, seeded, type FighterSpec, type Side, type Outcome } from './duel.ts';
export { CLASSES, type FighterSpec, type Side, type Outcome };
export const TICK_MS = 100, MAX_TICKS = 600, ARENA_RADIUS = 4.4, MIN_GAP = 1.26;
type Point = {
    x: number;
    z: number;
};
export type ActionKind = 'attack' | 'skill' | 'critical';
export type Action = {
    kind: 'attack' | 'skill';
    label: string;
    impactTick: number;
    startTick: number;
    multiplier: number;
    range: number;
};
export type Fighter = FighterSpec & Point & {
    side: Side;
    hp: number;
    maxHp: number;
    damage: number;
    defense: number;
    cooldown: number;
    skillCooldown: number;
    energy: number;
    attacks: number;
    action: Action | null;
    frenzy: boolean;
    guard: number;
    stagger: number;
    motion: 'idle' | 'advance' | 'retreat' | 'strafe' | 'windup' | 'stagger';
    heading: number;
};
export type EventKind = ActionKind | 'windup' | 'block' | 'parry' | 'dodge' | 'miss' | 'death' | 'finish' | 'buff' | 'stagger';
export type DuelEvent = {
    tick: number;
    kind: EventKind;
    side: Side;
    target?: Side;
    amount?: number;
    prevented?: number;
    label: string;
    position?: Point;
    impactTick?: number;
    actionKind?: 'attack' | 'skill';
    critical?: boolean;
};
export type CombatStats = {
    attempts: number;
    hits: number;
    misses: number;
    dodges: number;
    blocks: number;
    parries: number;
    criticalHits: number;
    skills: number;
    damageDealt: number;
    damageReceived: number;
    damagePrevented: number;
};
export type Snapshot = {
    tick: number;
    player: Fighter;
    enemy: Fighter;
    outcome: Outcome | null;
    events: DuelEvent[];
    stats: Record<Side, CombatStats>;
};
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const q = (x: number) => Math.round(x * 10000) / 10000;
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const zeroStats = (): CombatStats => ({ attempts: 0, hits: 0, misses: 0, dodges: 0, blocks: 0, parries: 0, criticalHits: 0, skills: 0, damageDealt: 0, damageReceived: 0, damagePrevented: 0 });
function make(s: FighterSpec, side: Side): Fighter {
    const c = CLASSES[s.classId], maxHp = c.hp + (s.level - 1) * 12 + s.armor * 4;
    return { ...s, side, x: side === 'player' ? -3.25 : 3.25, z: 0, hp: maxHp, maxHp, damage: c.damage + (s.level - 1) * 2 + s.weapon * 3, defense: c.defense + s.armor * 5, cooldown: 0, skillCooldown: 0, energy: 0, attacks: 0, action: null, frenzy: false, guard: 0, stagger: 0, motion: 'idle', heading: side === 'player' ? Math.PI / 2 : -Math.PI / 2 };
}
const clone = (f: Fighter): Fighter => ({ ...f, action: f.action ? { ...f.action } : null });
const point = (p: Point): Point => ({ x: p.x, z: p.z });
export const bound = (p: Point): Point => {
    const r = Math.hypot(p.x, p.z), s = r > ARENA_RADIUS ? ARENA_RADIUS / r : 1;
    return { x: q(p.x * s), z: q(p.z * s) };
};
function movement(f: Fighter, t: Fighter, tick: number, turn: number): Point & {
    motion: Fighter['motion'];
} {
    const c = CLASSES[f.classId], d = distance(f, t), ux = (t.x - f.x) / (d || 1), uz = (t.z - f.z) / (d || 1);
    let radial = 0, lateral = 0, motion: Fighter['motion'] = 'idle';
    if (f.action)
        return { ...point(f), motion: 'windup' };
    if (f.stagger > 0)
        return { ...point(f), motion: 'stagger' };
    const preferred = c.range - (f.stance === 'aggressive' ? .24 : .12);
    if (d > preferred + .06) {
        radial = 1;
        motion = 'advance';
    }
    else if (f.cooldown > 2) {
        if (f.stance === 'defensive' && d < preferred - .10) {
            radial = -.40;
            motion = 'retreat';
        }
        else {
            lateral = (f.stance === 'aggressive' ? .48 : .65) * turn;
            radial = d > preferred ? .30 : d < preferred - .18 ? -.20 : 0;
            motion = 'strafe';
        }
    }
    const speed = c.speed * .1 * (f.frenzy ? 1.10 : 1);
    return { ...bound({ x: f.x + (ux * radial - uz * lateral) * speed, z: f.z + (uz * radial + ux * lateral) * speed }), motion };
}
export function separate(p: Point, e: Point, oldP: Point, oldE: Point): [
    Point,
    Point
] {
    const d = distance(p, e);
    if (d >= MIN_GAP)
        return [p, e];
    const dx = d > .0001 ? (e.x - p.x) / d : 1, dz = d > .0001 ? (e.z - p.z) / d : 0, mid = { x: (p.x + e.x) / 2, z: (p.z + e.z) / 2 };
    const a = bound({ x: mid.x - dx * (MIN_GAP + .0004) / 2, z: mid.z - dz * (MIN_GAP + .0004) / 2 }), b = bound({ x: mid.x + dx * (MIN_GAP + .0004) / 2, z: mid.z + dz * (MIN_GAP + .0004) / 2 });
    return distance(a, b) >= MIN_GAP - .001 ? [a, b] : [oldP, oldE];
}
export class DuelV2 {
    private p: Fighter;
    private e: Fighter;
    private tick = 0;
    private outcome: Outcome | null = null;
    private events: DuelEvent[] = [];
    private rng: () => number;
    private stats: Record<Side, CombatStats> = { player: zeroStats(), enemy: zeroStats() };
    private turnP: number;
    private turnE: number;
    constructor(player: FighterSpec, enemy: FighterSpec, seed: number) {
        this.p = make(player, 'player');
        this.e = make(enemy, 'enemy');
        this.rng = seeded(seed);
        this.turnP = this.rng() < .5 ? -1 : 1;
        this.turnE = this.rng() < .5 ? -1 : 1;
    }
    snapshot(): Snapshot {
        return { tick: this.tick, player: clone(this.p), enemy: clone(this.e), outcome: this.outcome, events: this.events.map(e => ({ ...e, ...(e.position ? { position: { ...e.position } } : {}) })), stats: { player: { ...this.stats.player }, enemy: { ...this.stats.enemy } } };
    }
    private emit(kind: EventKind, f: Fighter, label: string, extra: Partial<DuelEvent> = {}) {
        this.events.push({ tick: this.tick, kind, side: f.side, label, ...extra });
    }
    private prepare(f: Fighter, t: Fighter) {
        if (f.action || f.cooldown || f.stagger || distance(f, t) > CLASSES[f.classId].range + .001)
            return;
        const skill = f.energy >= 75 && f.skillCooldown === 0;
        let label = f.classId === 'knight' ? 'Sword strike' : 'Axe swing', multiplier = 1, windup = f.classId === 'knight' ? 3 : 4;
        if (skill) {
            f.energy -= 75;
            f.skillCooldown = 28;
            windup += 1;
            if (f.classId === 'knight') {
                label = f.hp / f.maxHp <= .35 ? 'Resolute Strike' : 'Shield Bash';
                multiplier = label === 'Shield Bash' ? 1.45 : 1.85;
            }
            else {
                label = t.hp / t.maxHp < .3 ? 'Execution' : 'Heavy Cleave';
                multiplier = label === 'Execution' ? 2.05 : 1.65;
            }
        }
        f.action = { kind: skill ? 'skill' : 'attack', label, multiplier, startTick: this.tick, impactTick: this.tick + windup, range: CLASSES[f.classId].range + .20 };
        f.motion = 'windup';
        this.emit('windup', f, label, { target: t.side, impactTick: f.action.impactTick, actionKind: f.action.kind });
    }
    private resolve(f: Fighter, t: Fighter, roll: number, defRoll: number, critRoll: number): {
        damage: number;
        stagger: number;
    } {
        const a = f.action;
        if (!a || a.impactTick !== this.tick)
            return { damage: 0, stagger: 0 };
        f.action = null;
        f.attacks++;
        f.energy = Math.min(100, f.energy + 25);
        f.cooldown = Math.max(3, Math.round((CLASSES[f.classId].attackTicks - (a.impactTick - a.startTick)) * (f.frenzy ? .73 : 1)));
        const fs = this.stats[f.side], ts = this.stats[t.side];
        fs.attempts++;
        if (a.kind === 'skill')
            fs.skills++;
        const at = { target: t.side, position: point(t), actionKind: a.kind };
        if (distance(f, t) > a.range || roll < .045) {
            fs.misses++;
            this.emit('miss', f, distance(f, t) > a.range ? 'Out of reach' : 'Miss', at);
            return { damage: 0, stagger: 0 };
        }
        const dodge = t.stance === 'defensive' ? .085 : .045, parry = t.classId === 'knight' ? .065 : .045, block = (t.classId === 'knight' ? .12 : .045) + (t.stance === 'defensive' ? .11 : 0);
        const crit = critRoll < .10;
        const stance = f.stance === 'aggressive' ? 1.15 : f.stance === 'defensive' ? .87 : 1;
        const raw = Math.max(1, Math.round(f.damage * (f.classId === 'berserker' ? 1.045 : 1) * a.multiplier * stance * (crit ? 1.5 : 1) * 100 / (100 + t.defense + (t.stance === 'defensive' ? 8 : 0))));
        if (defRoll < dodge || defRoll < dodge + parry) {
            const kind = defRoll < dodge ? 'dodge' : 'parry';
            ts[kind === 'dodge' ? 'dodges' : 'parries']++;
            ts.damagePrevented += raw;
            this.emit(kind, t, kind === 'dodge' ? 'Evade' : 'Parry', { target: f.side, prevented: raw, position: point(t) });
            return { damage: 0, stagger: 0 };
        }
        const blocked = defRoll < dodge + parry + block, damage = blocked ? Math.max(1, Math.round(raw * .45)) : raw;
        const applied = Math.min(t.hp, damage);
        fs.hits++;
        if (crit)
            fs.criticalHits++;
        fs.damageDealt += applied;
        ts.damageReceived += applied;
        this.emit(a.kind === 'skill' ? 'skill' : crit ? 'critical' : 'attack', f, a.label, { ...at, amount: applied, critical: crit });
        if (blocked) {
            ts.blocks++;
            ts.damagePrevented += raw - damage;
            this.emit('block', t, 'Guard', { target: f.side, prevented: raw - damage, position: point(t) });
        }
        return { damage: applied, stagger: !blocked && a.label === 'Shield Bash' ? 3 : 0 };
    }
    step(): Snapshot {
        if (this.outcome)
            return this.snapshot();
        this.tick++;
        this.events = [];
        const p = this.p, e = this.e;
        for (const f of [p, e]) {
            f.cooldown = Math.max(0, f.cooldown - 1);
            f.skillCooldown = Math.max(0, f.skillCooldown - 1);
            f.stagger = Math.max(0, f.stagger - 1);
            if (f.classId === 'berserker' && !f.frenzy && f.hp / f.maxHp <= .5) {
                f.frenzy = true;
                this.emit('buff', f, 'Frenzy', { position: point(f) });
            }
        }
        if (this.tick % 45 === 0) {
            this.turnP *= -1;
            this.turnE *= -1;
        }
        const pm = movement(p, e, this.tick, this.turnP), em = movement(e, p, this.tick, this.turnE);
        const [pp, ep] = separate(pm, em, point(p), point(e));
        Object.assign(p, pp, { motion: pm.motion });
        Object.assign(e, ep, { motion: em.motion });
        p.heading = Math.atan2(e.x - p.x, e.z - p.z);
        e.heading = Math.atan2(p.x - e.x, p.z - e.z);
        // Both rolls and intents use the same pre-damage state. Stagger never cancels an already committed strike.
        const r = Array.from({ length: 6 }, () => this.rng());
        const pd = this.resolve(p, e, r[0]!, r[1]!, r[2]!), ed = this.resolve(e, p, r[3]!, r[4]!, r[5]!);
        p.hp = clamp(p.hp - ed.damage, 0, p.maxHp);
        e.hp = clamp(e.hp - pd.damage, 0, e.maxHp);
        for (const [f, st] of [[p, ed.stagger], [e, pd.stagger]] as const)
            if (st && f.hp > 0) {
                f.stagger = Math.max(f.stagger, st + 1);
                this.emit('stagger', f, 'Staggered', { position: point(f) });
            }
        if (p.hp === 0 || e.hp === 0 || this.tick >= MAX_TICKS) {
            for (const f of [p, e])
                if (!f.hp)
                    this.emit('death', f, `${f.name} falls`, { position: point(f) });
            const a = p.hp * e.maxHp, b = e.hp * p.maxHp;
            this.outcome = a === b ? 'draw' : a > b ? 'player' : 'enemy';
            this.emit('finish', this.outcome === 'enemy' ? e : p, this.outcome === 'draw' ? 'Draw' : 'Victory');
        }
        else {
            this.prepare(p, e);
            this.prepare(e, p);
        }
        return this.snapshot();
    }
    run() {
        while (!this.outcome)
            this.step();
        return this.snapshot();
    }
}
