// Rigid-joint two-handed pose solver. All transforms are render-only, in chest space.
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), scale = (a, s) => a.map(v => v * s), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = a => scale(a, 1 / (Math.hypot(...a) || 1));
const mat = (x, y, z, p) => [...x, 0, ...y, 0, ...z, 0, ...p, 1];
const identityAt = p => mat([1, 0, 0], [0, 1, 0], [0, 0, 1], p);
export function multiply(a, b) {
    const r = Array(16).fill(0);
    for (let c = 0; c < 4; c++)
        for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++)
                r[c * 4 + i] += a[j * 4 + i] * b[c * 4 + j];
    return r;
}
export function transform(m, p) {
    return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
}
function bone(a, b) {
    const y = norm(sub(a, b)), x = norm(cross(y, Math.abs(y[2]) > .98 ? [1, 0, 0] : [0, 0, 1])), z = cross(x, y);
    return mat(x, y, z, a);
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
function arm(shoulder, grip, sign) {
    const wrist = add(grip, [0, .025, -.025]), delta = sub(wrist, shoulder), d = Math.hypot(...delta), a = .30, b = .28;
    if (d > a + b + .000001 || d < Math.abs(a - b))
        return null;
    const dir = norm(delta), along = (a * a - b * b + d * d) / (2 * d), bend = Math.sqrt(Math.max(0, a * a - along * along)), pole = [sign, -.5, -.6], perp = norm(sub(pole, scale(dir, dot(pole, dir)))), elbow = add(shoulder, add(scale(dir, along), scale(perp, bend)));
    return { upper: bone(shoulder, elbow), forearm: bone(elbow, wrist), hand: identityAt(wrist), socket: identityAt(grip) };
}
/** Axe shaft extends along local Y. Positive axis points toward axe head; hands share the shaft. */
export function twoHandGrip(asset, matrices, { phase = 0, active = false, guard = false, celebrate = 0 } = {}) {
    const chest = matrices.chest;
    if (!chest)
        return null;
    const theta = guard ? .22 : active ? .12 + .58 * Math.sin(2 * Math.PI * phase) : .12 + .22 * celebrate;
    const yaw = active ? Math.sin((clamp(phase, 0, 1) - .35) * Math.PI) * .40 : 0;
    const axis = norm([Math.cos(theta) * Math.cos(yaw), Math.sin(theta), Math.sin(yaw)]);
    let right, left, root;
    for (const factor of [1, .75, .5, .25, 0]) {
        const center = [0, .15 + celebrate * .20, .24 + factor * .08];
        const dir = norm(add(scale([1, 0, 0], 1 - factor), scale(axis, factor)));
        const rg = add(center, scale(dir, .22)), lg = add(center, scale(dir, -.22));
        right = arm(asset.nodes['upperArm.R'].translation, rg, 1);
        left = arm(asset.nodes['upperArm.L'].translation, lg, -1);
        if (!right || !left)
            continue;
        const forward = [0, 0, 1];
        const x = norm(sub(forward, scale(dir, dot(forward, dir))));
        const z = cross(x, dir);
        root = mat(x, dir, z, rg);
        break;
    }
    if (!root || !right || !left)
        return null;
    for (const [s, a] of [['R', right], ['L', left]]) {
        for (const [name, key] of [['upperArm', 'upper'], ['forearm', 'forearm'], ['hand', 'hand'], ['socket.hand', 'socket']])
            matrices[name + '.' + s] = multiply(chest, a[key]);
    }
    return multiply(chest, root);
}
