// Dependency-free WebGL1 asset adapter. Render-only; never modifies simulation snapshots.
import { twoHandGrip } from './grip.js';

const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function mul(a, b) {
    const r = Array(16).fill(0);
    for (let c = 0; c < 4; c++)
        for (let i = 0; i < 4; i++)
            for (let j = 0; j < 4; j++)
                r[c * 4 + i] += a[j * 4 + i] * b[c * 4 + j];
    return r;
}
const T = (x, y, z) => {
    const m = I();
    m[12] = x;
    m[13] = y;
    m[14] = z;
    return m;
};
const X = a => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
const Y = a => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
const Z = a => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const chain = (...m) => m.reduce(mul, I());
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const mix = (a, b, t) => a + (b - a) * t;
export const ASSET_IDS = ['human-knight', 'orc-berserker', 'sword-tier1', 'sword-tier2', 'axe-tier1', 'axe-tier2', 'shield-tier1', 'shield-tier2', 'knight-armor-tier2', 'orc-armor-tier2'];
export const CLIPS = { idle: Infinity, walk: Infinity, attack: .46, critical: .54, skill: .65, block: .35, hit: .23, death: .75, victory: 1.5 };
const CONTACT_PHASE = .55;
const CONTACT_DELAY = .08;
const ease = p => p * p * (3 - 2 * p);
const swing = p => p < .28
    ? mix(0, -.55, ease(p / .28))
    : p < CONTACT_PHASE
        ? mix(-.55, 1.35, ease((p - .28) / (CONTACT_PHASE - .28)))
        : mix(1.35, 0, ease((p - CONTACT_PHASE) / (1 - CONTACT_PHASE)));
export function createPose(classId, { time = 0, moving = false, attack = -Infinity, attackKind = 'attack', skillLabel = '', block = -Infinity, hit = -Infinity, death = -Infinity, victory = -Infinity } = {}) {
    const orc = classId === 'berserker', alive = time < death || death === -Infinity;
    const fall = alive ? 0 : ease(clamp((time - death) / CLIPS.death));
    const walk = moving && alive ? Math.sin(time * 10) : 0;
    const bob = alive ? (moving ? Math.abs(Math.sin(time * 10)) * .035 : Math.sin(time * 3) * .012) : 0;
    const pose = { root: { translation: [0, bob + fall * .14, 0], rotation: [fall ? -fall * 1.50 : 0, 0, 0] }, chest: { rotation: [.04 + Math.abs(walk) * .06, 0, 0] }, head: { rotation: [-.04, 0, 0] } };
    for (const [side, s] of [['L', -1], ['R', 1]]) {
        pose['upperLeg.' + side] = { rotation: [s * walk * .34, 0, 0] };
        pose['shin.' + side] = { rotation: [Math.max(0, -s * walk) * .45, 0, 0] };
        pose['foot.' + side] = { rotation: [-Math.max(0, -s * walk) * .22, 0, 0] };
        pose['upperArm.' + side] = { rotation: [-.30 - s * walk * .12, 0, s * .20] };
        pose['forearm.' + side] = { rotation: [-.58, 0, 0] };
        pose['hand.' + side] = { rotation: [0, 0, 0] };
    }
    if (orc) {
        pose['upperArm.R'].rotation = [-.72, -.48, -.34];
        pose['forearm.R'].rotation = [-.72, 0, 0];
        pose['upperArm.L'].rotation = [-.65, .49, .53];
        pose['forearm.L'].rotation = [-.75, 0, 0];
    }
    const ap = (time - attack) / (CLIPS[attackKind] || CLIPS.attack), bp = (time - block) / CLIPS.block, hp = (time - hit) / CLIPS.hit;
    if (ap >= 0 && ap < 1) {
        const k = swing(ap) * (attackKind === 'critical' || attackKind === 'skill' ? 1.25 : 1), bash = skillLabel === 'Shield Bash' && !orc;
        const power = skillLabel === 'Execution' ? 1.27 : skillLabel === 'Heavy Cleave' ? 1.13 : 1;
        pose.chest.rotation[1] -= k * (orc ? .36 : .23);
        const arm = bash ? 'L' : 'R';
        pose['upperArm.' + arm].rotation[0] += k * (orc ? .51 * power : bash ? -.72 : -.43);
        pose['forearm.' + arm].rotation[0] += k * (orc || bash ? .48 : .78);
        if (!orc && !bash) pose['hand.R'].rotation[0] += k * .68;
        if (bash) pose.root.translation[2] += k * .12;
        if (orc) {
            pose['upperArm.L'].rotation[0] += k * .38 * power;
            pose['forearm.L'].rotation[0] += k * .38;
            pose['upperArm.R'].rotation[2] -= k * .12;
        }
    }
    if (bp >= 0 && bp < 1) {
        const k = Math.sin(Math.PI * bp);
        pose['upperArm.L'].rotation[0] -= k * (orc ? .32 : .85);
        pose['forearm.L'].rotation[0] -= k * (orc ? .20 : .50);
        if (orc)
            pose['upperArm.R'].rotation[0] -= k * .35;
    }
    if (hp >= 0 && hp < 1) {
        const k = Math.sin(Math.PI * hp);
        pose.chest.rotation[0] -= .19 * k;
        pose.head.rotation[0] -= .14 * k;
        pose.root.translation[2] -= .10 * k;
    }
    if (!alive) {
        for (const side of ['L', 'R']) {
            const arm = pose['upperArm.' + side].rotation;
            arm[0] = mix(arm[0], orc ? -.58 : -.12, fall);
            arm[2] = mix(arm[2], orc ? (side === 'L' ? .5 : -.25) : (side === 'L' ? -.45 : .45), fall);
        }
    }
    const vp = (time - victory) / CLIPS.victory;
    if (alive && vp >= 0) {
        const k = ease(clamp(vp * 3)) * (1 - .55 * ease(clamp((vp - .6) / .4)));
        pose['upperArm.R'].rotation[0] -= (orc ? .63 : 2.05) * k;
        if (orc) pose['upperArm.L'].rotation[0] -= .70 * k;
        pose.head.rotation[0] -= .15 * k;
    }
    return pose;
}
export function worldMatrices(asset, pose = {}, root = I()) {
    const result = {}, visiting = new Set();
    function visit(name) {
        if (result[name])
            return result[name];
        if (visiting.has(name))
            throw Error('Cyclic joint: ' + name);
        const n = asset.nodes[name];
        if (!n)
            throw Error('Unknown joint: ' + name);
        visiting.add(name);
        const p = pose[name] || {}, t = n.translation.map((v, i) => v + (p.translation?.[i] || 0)), r = p.rotation || [0, 0, 0];
        result[name] = chain(n.parent === null ? root : visit(n.parent), T(...t), Z(r[2]), Y(r[1]), X(r[0]));
        visiting.delete(name);
        return result[name];
    }
    for (const n of Object.keys(asset.nodes))
        visit(n);
    return result;
}
export function validateAsset(a) {
    if (a.schemaVersion !== 1 || !a.nodes?.root || !a.meshes?.length || !a.materials)
        throw Error('Invalid asset');
    worldMatrices(a);
    for (const m of a.meshes) {
        if (!a.nodes[m.node] || !/^[0-9a-f]{6}$/i.test(a.materials[m.material] || '') || m.vertices.length % 6 || m.indices.length % 3 || m.vertices.length / 6 > 65535 || !m.vertices.every(Number.isFinite) || !m.indices.every(i => Number.isInteger(i) && i >= 0 && i < m.vertices.length / 6))
            throw Error('Invalid mesh: ' + m.node);
    }
    return a;
}
const normalize = v => {
    const length = Math.hypot(...v);
    return v.map(n => n / length);
};
const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
];

export function axeGrip(right, left, chest) {
    // The axe was authored along +Y. Place its shaft through both grip sockets.
    const delta = right.slice(12, 15).map((n, i) => n - left[12 + i]);
    const distance = Math.hypot(...delta);
    if (distance < .001) return right;
    const up = normalize(delta);
    const front = chest.slice(8, 11);
    const edge = cross(up, front);
    const across = normalize(Math.hypot(...edge) > .001 ? edge : cross(up, chest.slice(0, 3)));
    const forward = cross(across, up);
    // Fit the haft to the posed grip span while preserving the authored blade.
    const origin = right.slice(12, 15).map((n, i) => n - up[i] * Math.max(0, distance - .45));
    return [...across, 0, ...up, 0, ...forward, 0, ...origin, 1];
}
export async function loadAssets(base = '/assets/godspit/gp001/', fetcher = fetch) {
    const entries = await Promise.all(ASSET_IDS.map(async (id) => {
        const res = await fetcher(base + id + '.json');
        if (!res.ok)
            throw Error(`Asset ${id}: ${res.status}`);
        const a = validateAsset(await res.json());
        if (a.id !== id)
            throw Error('Asset ID mismatch');
        return [id, a];
    }));
    return Object.fromEntries(entries);
}
// Indexed interleaved vertex + normal buffers. Reuse one GPU allocation for both fighters.
export class CharacterAssets {
    constructor(gl, assets) {
        this.gl = gl;
        this.assets = assets;
        this.gpu = {};
        this.weaponRoots = {};
        this.offhandRoots = {};
        try {
            for (const id of ASSET_IDS) {
                const a = validateAsset(assets[id]);
                const vb = gl.createBuffer(), ib = gl.createBuffer();
                const parts = [];
                this.gpu[id] = { vb, ib, parts };
                if (!vb || !ib) throw Error('GPU allocation failed');
                const vertices = new Float32Array(a.meshes.reduce((total, mesh) => total + mesh.vertices.length, 0));
                const indices = new Uint16Array(a.meshes.reduce((total, mesh) => total + mesh.indices.length, 0));
                if (vertices.length / 6 > 65536) throw Error('Asset exceeds the 16-bit vertex budget');
                let vertexOffset = 0, indexOffset = 0;
                for (const m of a.meshes) {
                    const color = [0, 2, 4].map(i => parseInt(a.materials[m.material].slice(i, i + 2), 16) / 255);
                    parts.push({ count: m.indices.length, offset: indexOffset * Uint16Array.BYTES_PER_ELEMENT, node: m.node, color });
                    vertices.set(m.vertices, vertexOffset);
                    for (const index of m.indices) indices[indexOffset++] = index + vertexOffset / 6;
                    vertexOffset += m.vertices.length;
                }
                gl.bindBuffer(gl.ARRAY_BUFFER, vb);
                gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
                gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
                if (gl.getError() !== gl.NO_ERROR) throw Error('GPU upload failed');
            }
        }
        catch (e) {
            this.dispose();
            throw e;
        }
    }
    dispose() {
        for (const { vb, ib } of Object.values(this.gpu)) {
            if (vb) this.gl.deleteBuffer(vb);
            if (ib) this.gl.deleteBuffer(ib);
        }
        this.gpu = {};
    }
    drawAsset(id, matrices, loc) {
        const gl = this.gl;
        const { vb, ib, parts } = this.gpu[id];
        gl.bindBuffer(gl.ARRAY_BUFFER, vb);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
        gl.enableVertexAttribArray(loc.pos);
        gl.vertexAttribPointer(loc.pos, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(loc.n);
        gl.vertexAttribPointer(loc.n, 3, gl.FLOAT, false, 24, 12);
        for (const p of parts) {
            gl.uniformMatrix4fv(loc.m, false, matrices[p.node]);
            gl.uniform3fv(loc.color, p.color);
            gl.drawElements(gl.TRIANGLES, p.count, gl.UNSIGNED_SHORT, p.offset);
        }
    }
    drawFighter(f, pose, loc, { floor = .17, z = 0, yaw = f.side === 'player' ? Math.PI / 2 : -Math.PI / 2 } = {}) {
        const orc = f.classId === 'berserker', id = orc ? 'orc-berserker' : 'human-knight', root = chain(T(f.x, floor, z), Y(yaw)), m = worldMatrices(this.assets[id], pose, root), tier = f.weapon > 0 ? 2 : 1;
        const profile = f.kit?.weaponId ?? (orc ? 'axe' : 'sword');
        const twoHanded = ['axe','greatsword','hammer','spear'].includes(profile);
        const solvedGrip = twoHanded && pose.grip ? twoHandGrip(this.assets[id], m, pose.grip) : null;
        this.drawAsset(id, m, loc);
        const reinforced = f.kit ? f.kit.armorId === 'heavy' || (f.kit.armorId === 'medium' && f.armor > 0) : f.armor > 0;
        if (reinforced) {
            const armor = (orc ? 'orc' : 'knight') + '-armor-tier2';
            this.drawAsset(armor, worldMatrices(this.assets[armor], {}, m.chest), loc);
        }
        const weaponRoot = twoHanded
            ? solvedGrip ?? axeGrip(m['socket.hand.R'], m['socket.hand.L'], m.chest)
            : chain(m['socket.hand.R'], X(.98));
        this.weaponRoots[f.side] = weaponRoot;
        this.offhandRoots[f.side] = chain(m['socket.hand.L'], X(.98));
        if (profile === 'axe' || profile === 'sword') {
            const weapon = profile + '-tier' + tier;
            this.drawAsset(weapon, worldMatrices(this.assets[weapon], {}, weaponRoot), loc);
        }
        if (profile === 'sword') {
            const shield = 'shield-tier' + (reinforced ? 2 : 1);
            this.drawAsset(shield, worldMatrices(this.assets[shield], {}, m['socket.shield']), loc);
        }
    }
}
// Feed simulation events with the same presentation clock used for pose sampling.
export function createAnimationState() {
    return { player: {}, enemy: {} };
}
export function recordEvent(state, ev, time) {
    const a = state[ev.side];
    if (!a)
        return;
    if (['attack', 'critical', 'skill'].includes(ev.kind)) {
        a.attack = time + CONTACT_DELAY - CLIPS[ev.kind] * CONTACT_PHASE;
        a.attackKind = ev.kind;
        a.skillLabel = ev.label || '';
        if (ev.target && ev.amount > 0)
            state[ev.target].hit = time + CONTACT_DELAY;
    }
    if (ev.kind === 'block')
        a.block = time + CONTACT_DELAY;
    if (ev.kind === 'death')
        a.death = time + CONTACT_DELAY;
}
export function poseForFighter(state, f, snapshot, time, moving) {
    const a = state[f.side];
    if (snapshot.outcome === f.side && a.victory === undefined)
        a.victory = time + .38;
    if (f.hp <= 0 && a.death === undefined)
        a.death = time;
    return createPose(f.classId, { ...a, time, moving: f.hp > 0 && !snapshot.outcome && moving });
}
