import { createPose } from './character-assets.js';
export const makePresentation = () => ({ player: {}, enemy: {} });
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** v2 uses windup as the animation trigger, impact is a separate cue. */
export function presentEvent(state, event) {
    const a = state[event.side];
    if (!a)
        return;
    const t = event.tick / 10;
    if (event.kind === 'windup') {
        a.start = t;
        a.impact = event.impactTick / 10;
        a.kind = event.actionKind;
        a.label = event.label;
    }
    if (event.kind === 'block' || event.kind === 'parry')
        a.block = t;
    if (event.kind === 'dodge')
        a.dodge = t;
    if (event.kind === 'stagger')
        a.stagger = t;
    if (['attack', 'skill', 'critical'].includes(event.kind) && event.amount > 0 && event.target) {
        state[event.target].hit = t;
        if (a.start === undefined) {
            a.start = t - .2;
            a.impact = t;
            a.kind = event.kind;
            a.label = event.label;
        }
    }
    if (event.kind === 'death')
        a.death = t;
}
export function poseAt(state, f, s, time) {
    const a = state[f.side], alive = f.hp > 0, active = alive && !s.outcome;
    const start = a.start ?? -Infinity;
    const impact = a.impact ?? -Infinity, span = impact - start, age = time - start, phase = Number.isFinite(span) ? (time <= impact ? .55 * clamp(age / Math.max(.001, span)) : .55 + .45 * clamp((time - impact) / .24)) : 0;
    const swinging = Number.isFinite(start) && age >= 0 && time < impact + .24;
    const kind = a.kind === 'skill' ? 'skill' : 'attack', duration = kind === 'skill' ? .65 : .46;
    const attack = swinging ? time - phase * duration : -Infinity;
    if (s.outcome === f.side && a.victory === undefined)
        a.victory = time + .32;
    if (!alive && a.death === undefined)
        a.death = time;
    const moving = active && ['advance', 'strafe', 'retreat'].includes(f.motion);
    const pose = createPose(f.classId, { time, moving, attack, attackKind: kind, skillLabel: a.label ?? '', block: a.block, hit: a.hit, death: a.death, victory: a.victory });
    // Distinguish retreat and strafe gait; keep both feet grounded as a low-poly approximation.
    if (moving) {
        const walk = Math.sin(time * 10) * (f.motion === 'retreat' ? -1 : 1);
        for (const [side, sign] of [['L', -1], ['R', 1]]) {
            pose['upperLeg.' + side].rotation = [sign * walk * (f.motion === 'strafe' ? .19 : .35), 0, f.motion === 'strafe' ? sign * walk * .16 : 0];
            pose['shin.' + side].rotation = [Math.max(0, -sign * walk) * .38, 0, 0];
        }
    }
    const dodge = 1 - clamp((time - (a.dodge ?? -Infinity)) / .25);
    if (dodge > 0 && alive) {
        const lean = Math.sin(Math.PI * dodge);
        pose.chest.rotation[2] += .35 * lean;
        pose.root.translation[0] -= .19 * lean;
    }
    const staggerAge = time - (a.stagger ?? -Infinity);
    const stagger = Math.sin(Math.PI * clamp(staggerAge / .30));
    pose.chest.rotation[0] -= .26 * stagger;
    pose.root.translation[2] -= .12 * stagger;
    const guardAge = time - (a.block ?? -Infinity);
    pose.grip = {
        phase, active: swinging, guard: guardAge >= 0 && guardAge < .25,
        celebrate: clamp((time - (a.victory ?? Infinity)) / .45)
    };
    return pose;
}
export function interpolate(previous, current, alpha) {
    const out = { ...current };
    alpha = clamp(alpha);
    for (const side of ['player', 'enemy']) {
        const a = previous[side], b = current[side];
        out[side] = { ...b, x: a.x + (b.x - a.x) * alpha, z: (a.z ?? 0) + ((b.z ?? 0) - (a.z ?? 0)) * alpha };
    }
    const p = out.player, e = out.enemy;
    if (current.player.kit) {
        for (const side of ['player', 'enemy']) {
            const a = previous[side].heading, b = current[side].heading;
            out[side].heading = a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * alpha;
        }
        return out;
    }
    p.heading = Math.atan2(e.x - p.x, e.z - p.z);
    e.heading = Math.atan2(p.x - e.x, p.z - e.z);
    return out;
}
