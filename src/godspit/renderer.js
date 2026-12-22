// Procedural WebGL meshes; the renderer never changes simulation state.
import { CharacterAssets, createAnimationState, poseForFighter, recordEvent } from './character-assets.js';
import { arenaParts, TORCHES } from './arena.js';
import { Effects } from './effects.js';
import { transform } from './grip.js';
import { makePresentation, poseAt, presentEvent } from './presentation.js';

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
const S = (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const X = a => [1, 0, 0, 0, 0, Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1];
const Y = a => [Math.cos(a), 0, -Math.sin(a), 0, 0, 1, 0, 0, Math.sin(a), 0, Math.cos(a), 0, 0, 0, 0, 1];
const Z = a => [Math.cos(a), Math.sin(a), 0, 0, -Math.sin(a), Math.cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const chain = (...m) => m.reduce(mul, I());
const norm = v => {
    const l = Math.hypot(...v) || 1;
    return v.map(x => x / l);
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
function view(eye) {
    const z = norm(eye), x = norm(cross([0, 1, 0], z)), y = cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
}
const ortho = (w, h) => [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / 60, 0, 0, 0, -1, 1];
function geometry(kind) {
    const out = [];
    function tri(a, b, c, na, nb, nc) {
        const n = norm(cross(b.map((x, i) => x - a[i]), c.map((x, i) => x - a[i])));
        out.push(...a, ...(na || n), ...b, ...(nb || n), ...c, ...(nc || n));
    }
    if (kind === 'box') {
        const p = [[-.5, -.5, -.5], [.5, -.5, -.5], [.5, .5, -.5], [-.5, .5, -.5], [-.5, -.5, .5], [.5, -.5, .5], [.5, .5, .5], [-.5, .5, .5]];
        for (const [a, b, c, d] of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [3, 7, 6, 2], [0, 1, 5, 4]]) {
            tri(p[a], p[b], p[c]);
            tri(p[a], p[c], p[d]);
        }
    }
    else if (kind === 'sphere') {
        const point = (i, j) => {
            let a = i * Math.PI / 10, b = j * Math.PI * 2 / 16;
            return [.5 * Math.sin(a) * Math.cos(b), .5 * Math.cos(a), .5 * Math.sin(a) * Math.sin(b)];
        };
        for (let i = 0; i < 10; i++)
            for (let j = 0; j < 16; j++) {
                const a = point(i, j), b = point(i + 1, j), c = point(i + 1, j + 1), d = point(i, j + 1);
                tri(a, b, c, norm(a), norm(b), norm(c));
                tri(a, c, d, norm(a), norm(c), norm(d));
            }
    }
    else {
        for (let i = 0; i < 32; i++) {
            const a = i * Math.PI / 16, b = (i + 1) * Math.PI / 16, p = [Math.cos(a) * .5, -.5, Math.sin(a) * .5], q = [Math.cos(b) * .5, -.5, Math.sin(b) * .5], r = [q[0], .5, q[2]], s = [p[0], .5, p[2]];
            tri(p, s, r);
            tri(p, r, q);
            tri([0, .5, 0], r, s);
            tri([0, -.5, 0], p, q);
        }
    }
    return new Float32Array(out);
}
const rgb = h => [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
export class ArenaRenderer {
    constructor(canvas, overlay) {
        this.canvas = canvas;
        this.effects = new Effects(overlay, { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches });
        const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
        if (!gl)
            throw new Error('WebGL unavailable');
        this.gl = gl;
        const shader = (type, src) => {
            const s = gl.createShader(type);
            gl.shaderSource(s, src);
            gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
                throw Error(gl.getShaderInfoLog(s));
            return s;
        };
        const p = gl.createProgram();
        const vertex = shader(gl.VERTEX_SHADER, 'attribute vec3 aPos;attribute vec3 aNormal;uniform mat4 uM;uniform mat4 uVP;varying vec3 n;void main(){gl_Position=uVP*uM*vec4(aPos,1.);vec3 x=uM[0].xyz,y=uM[1].xyz,z=uM[2].xyz;n=normalize(x*aNormal.x/dot(x,x)+y*aNormal.y/dot(y,y)+z*aNormal.z/dot(z,z));}');
        const fragment = shader(gl.FRAGMENT_SHADER, `
            precision mediump float;
            uniform vec3 uColor;
            varying vec3 n;
            void main() {
                vec3 normal = normalize(n);
                float key = max(0., dot(normal, normalize(vec3(-.55,.85,.4))));
                float rim = max(0., dot(normal, normalize(vec3(.6,.4,-.7))));
                vec3 color = uColor * (vec3(.43,.42,.46) + key*vec3(.70,.56,.41) + rim*vec3(.20,.28,.38));
                gl_FragColor = vec4(min(color, vec3(1.)), 1.);
            }`);
        gl.attachShader(p, vertex);
        gl.attachShader(p, fragment);
        gl.linkProgram(p);
        gl.deleteShader(vertex);
        gl.deleteShader(fragment);
        this.program = p;
        if (!gl.getProgramParameter(p, gl.LINK_STATUS))
            throw Error(gl.getProgramInfoLog(p));
        gl.useProgram(p);
        this.loc = { pos: gl.getAttribLocation(p, 'aPos'), n: gl.getAttribLocation(p, 'aNormal'), m: gl.getUniformLocation(p, 'uM'), vp: gl.getUniformLocation(p, 'uVP'), color: gl.getUniformLocation(p, 'uColor') };
        this.mesh = {};
        for (const k of ['box', 'sphere', 'cylinder']) {
            const data = geometry(k), buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            this.mesh[k] = { buf, count: data.length / 6 };
        }
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(.055, .052, .065, 1);
        this.anim = { player: { attack: -9, hit: -9, block: -9, death: -9 }, enemy: { attack: -9, hit: -9, block: -9, death: -9 } };
        this.characterAnim = createAnimationState();
        this.presentation = makePresentation();
        this.arena = this.buildArena();
    }
    buildArena() {
        const groups = new Map();
        const shapes = new Map();
        for (const { kind, color, x, y, z, w, h, d, yaw } of arenaParts()) {
            if (!shapes.has(kind)) shapes.set(kind, geometry(kind));
            if (!groups.has(color)) groups.set(color, []);
            const vertices = shapes.get(kind);
            const batch = groups.get(color);
            const model = chain(T(x, y, z), Y(yaw), S(w, h, d));
            const rotation = Y(yaw);
            for (let i = 0; i < vertices.length; i += 6) {
                const point = transform(model, [vertices[i], vertices[i + 1], vertices[i + 2]]);
                const normal = norm(transform(rotation, [vertices[i + 3] / w, vertices[i + 4] / h, vertices[i + 5] / d]));
                batch.push(...point, ...normal);
            }
        }
        const gl = this.gl;
        return Array.from(groups, ([color, vertices]) => {
            const buf = gl.createBuffer();
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
            return { color, buf, count: vertices.length / 6 };
        });
    }
    setCharacterAssets(assets) {
        this.characters = new CharacterAssets(this.gl, assets);
    }
    dispose() {
        this.characters?.dispose();
        this.effects.reset();
        for (const batch of this.arena) this.gl.deleteBuffer(batch.buf);
        for (const mesh of Object.values(this.mesh))
            this.gl.deleteBuffer(mesh.buf);
        this.gl.deleteProgram(this.program);
    }
    reset() {
        this.characterAnim = createAnimationState();
        this.presentation = makePresentation();
        this.effects.reset();
        for (const a of Object.values(this.anim))
            for (const k of Object.keys(a))
                a[k] = -9;
    }
    event(ev, t, version) {
        if (version >= 2) {
            presentEvent(this.presentation, ev);
            this.effects.event(ev);
            if (ev.kind === 'windup') this.anim[ev.side].attack = ev.impactTick / 10 - .19;
        } else {
            recordEvent(this.characterAnim, ev, t);
        }
        const a = this.anim[ev.side];
        if (['attack', 'critical', 'skill'].includes(ev.kind)) {
            if (version < 2) a.attack = t;
            if (ev.target)
                this.anim[ev.target].hit = t;
        }
        if (ev.kind === 'block')
            a.block = t;
        if (ev.kind === 'death')
            a.death = t;
    }
    draw(kind, m, color) {
        this.drawMesh(this.mesh[kind], m, color);
    }
    drawMesh(mesh, m, color) {
        const gl = this.gl, l = this.loc;
        gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
        gl.enableVertexAttribArray(l.pos);
        gl.vertexAttribPointer(l.pos, 3, gl.FLOAT, false, 24, 0);
        gl.enableVertexAttribArray(l.n);
        gl.vertexAttribPointer(l.n, 3, gl.FLOAT, false, 24, 12);
        gl.uniformMatrix4fv(l.m, false, m);
        gl.uniform3fv(l.color, rgb(color));
        gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }
    part(parent, kind, color, x, y, z, w, h, d, rot = I()) {
        this.draw(kind, chain(parent, T(x, y, z), rot, S(w, h, d)), color);
    }
    render(snapshot, t) {
        const gl = this.gl, c = this.canvas;
        const dpr = Math.min(devicePixelRatio || 1, 1.5), w = Math.max(1, Math.round(c.clientWidth * dpr)), h = Math.max(1, Math.round(c.clientHeight * dpr));
        if (c.width !== w || c.height !== h) {
            c.width = w;
            c.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const aspect = w / h;
        const gap = Math.hypot(snapshot.player.x - snapshot.enemy.x, snapshot.player.z - snapshot.enemy.z);
        const approach = this.effects.reduced ? 1 : Math.min(1, Math.max(0, (gap - 1.25) / 5.25));
        const centerX = (snapshot.player.x + snapshot.enemy.x) / 2;
        const centerZ = (snapshot.player.z + snapshot.enemy.z) / 2;
        const hh = Math.max(3.15 + 1.50 * approach, (4.6 + 2.25 * approach) / aspect);
        const camera = chain(ortho(hh * aspect, hh), view([2.5, 8.5, 15]),
            T(-centerX * .72, -.50, -centerZ * .72));
        gl.uniformMatrix4fv(this.loc.vp, false, camera);
        const identity = I();
        for (const batch of this.arena) this.drawMesh(batch, identity, batch.color);
        for (const [index, torch] of TORCHES.entries()) {
            const pulse = this.effects.reduced ? 0 : Math.sin(t * 8 + index) * .055;
            this.part(identity, 'sphere', 'fd953e', torch.x, torch.y, torch.z, .34, .43 + pulse, .34);
            this.part(identity, 'sphere', 'ffda8a', torch.x, torch.y + .035, torch.z, .19, .30 + pulse, .19);
        }
        for (const fighter of [snapshot.player, snapshot.enemy]) {
            this.part(identity, 'cylinder', '3c302a', fighter.x, .201, fighter.z, fighter.hp > 0 ? .98 : 1.5, .006, .69);
            this.fighter(fighter, t, snapshot);
        }
        this.effects.render(camera, t, w, h);
    }
    profileWeapon(profile, root, offhand, rank) {
        const bright = rank ? 'eee3c5' : 'a9afb9', shaft = rank ? '886444' : '594133';
        const bar = (m, color, x, y, w, h, d) => this.part(m, 'box', color, x, y, 0, w, h, d);
        if (profile === 'daggers') {
            for (const hand of [root, offhand]) if (hand) {
                bar(hand, shaft, 0, -.04, .08, .15, .08);
                bar(hand, bright, 0, .19, .105, .32, .053);
                bar(hand, 'ad8650', 0, .04, .20, .04, .07);
            }
        } else if (profile === 'spear') {
            bar(root, shaft, 0, .28, .075, 1.62, .075);
            this.part(root, 'box', bright, 0, 1.13, 0, .138, .25, .055, Z(.28));
        } else if (profile === 'hammer') {
            bar(root, shaft, 0, .18, .09, 1.10, .09);
            bar(root, bright, 0, .70, .56, .26, .22);
            bar(root, '685f54', 0, .70, .39, .29, .24);
        } else if (profile === 'greatsword') {
            bar(root, shaft, 0, -.17, .09, .36, .09);
            bar(root, 'ad8650', 0, .08, .44, .065, .08);
            bar(root, bright, 0, .65, .22, 1.10, .061);
        }
    }
    fighter(f, t, s) {
        if (this.characters) {
            const versioned = s.engineVersion >= 2;
            const pose = versioned ? poseAt(this.presentation, f, s, t) : poseForFighter(this.characterAnim, f, s, t, f.moving);
            const facing = f.heading;
            const celebration = Math.min(1, Math.max(0, (t - ((versioned ? this.presentation : this.characterAnim)[f.side].victory ?? Infinity)) / .6));
            const yaw = facing * (1 - .8 * celebration);
            this.characters.drawFighter(f, pose, this.loc, { yaw, z: f.z, floor: .205 });
            const weapon = this.characters.weaponRoots[f.side];
            const profile = f.kit?.weaponId;
            if (weapon && profile) this.profileWeapon(profile, weapon, this.characters.offhandRoots[f.side], f.weapon);
            const grip = pose.grip;
            const bash = this.presentation[f.side].label === 'Shield Bash';
            if (weapon && grip) {
                const elevation = profile === 'spear' ? 1.23 : profile === 'daggers' ? .35 : profile === 'greatsword' ? 1.18 : .90;
                const tip = transform(weapon, (profile ?? (f.classId === 'berserker' ? 'axe' : 'sword')) === 'axe' ? [.37, .65, .04] : [0, elevation, 0]);
                this.effects.sample(f.side, tip, t, grip.active && !bash && grip.phase > .32 && grip.phase < .84);
            }
            return;
        }
        const orc = f.classId === 'berserker', a = this.anim[f.side], skin = orc ? '709154' : 'c9a080', metal = orc ? '4b4e52' : 'a0adbb', trim = orc ? 'a86b38' : 'd7ab58', cloth = orc ? '8a3838' : '355e86', facing = f.heading;
        const moving = f.moving && f.hp > 0;
        const walk = moving ? Math.sin(t * 11) * .48 : 0;
        const swing = Math.max(0, Math.min(1, 1 - (t - a.attack) / .45)), hit = Math.max(0, 1 - (t - a.hit) / .18), block = Math.max(0, 1 - (t - a.block) / .3), fall = f.hp <= 0 ? Math.min(1, Math.max(0, (t - a.death) / .6)) : 0;
        const root = chain(T(f.x, .205, f.z), Y(facing), T(0, Math.sin(t * 3) * .018 * (1 - fall), -hit * .12), X(-fall * 1.45));
        const p = (...args) => this.part(root, ...args);
        p('box', cloth, 0, .84, 0, .72, .33, .43);
        p('box', metal, 0, 1.24, 0, orc ? .91 : .76, .66, .48);
        p('box', trim, 0, .98, .25, .77, .12, .08);
        p('sphere', skin, 0, 1.82, 0, orc ? .61 : .52, .58, .51);
        if (!orc) {
            p('box', metal, 0, 1.99, 0, .61, .26, .59);
            p('box', '424b58', 0, 1.78, .27, .45, .13, .12);
            p('box', trim, 0, 1.77, .34, .05, .24, .035);
        }
        else {
            for (const v of [-1, 1]) {
                p('sphere', skin, v * .31, 1.82, 0, .25, .18, .19);
                p('box', 'e5d9af', v * .17, 1.63, .24, .09, .18, .09, Z(v * .2));
            }
            p('box', '30342c', 0, 1.99, 0, .35, .16, .43);
        }
        for (const side of [-1, 1]) {
            const leg = chain(root, T(side * .22, .72, 0), X(side * walk));
            this.part(leg, 'box', cloth, 0, -.18, 0, .25, .42, .28);
            this.part(leg, 'box', metal, 0, -.47, .03, .28, .3, .35);
            this.part(leg, 'box', '302d2d', 0, -.61, .11, .31, .18, .45);
            const arm = chain(root, T(side * (orc ? .55 : .48), 1.48, 0), X(side === 1 ? -0.35 - 2.5 * Math.sin(swing * Math.PI) : -block * 1.35), Z(side * .14));
            this.part(arm, 'sphere', trim, 0, 0, 0, .4, .35, .42);
            this.part(arm, 'box', orc ? skin : metal, 0, -.26, 0, .28, .46, .29);
            this.part(arm, 'sphere', skin, 0, -.53, 0, .25, .25, .25);
            if (side === 1) {
                const weapon = chain(arm, T(0, -.53, .06), X(-.8));
                this.part(weapon, 'box', '4d3425', 0, 0, .04, .095, .095, .92);
                if (f.kit && !['axe', 'sword'].includes(f.kit.weaponId)) {
                    this.profileWeapon(f.kit.weaponId, chain(weapon, X(Math.PI/2)), null, f.weapon);
                } else if ((f.kit?.weaponId ?? (orc ? 'axe' : 'sword')) === 'axe') {
                    this.part(weapon, 'box', metal, .05, 0, .51, .48, .12, .32);
                    this.part(weapon, 'box', trim, -.19, 0, .51, .12, .16, .35);
                }
                else {
                    this.part(weapon, 'box', 'c9d0d7', 0, 0, .61, .15, .08, 1.0);
                    this.part(weapon, 'box', trim, 0, 0, .13, .4, .13, .1);
                }
            }
            else if (f.kit?.weaponId === 'daggers') {
                this.profileWeapon('daggers', chain(arm, T(0, -.53, .06), X(.77)), null, f.weapon);
            }
            else if ((f.kit?.weaponId ?? (orc ? 'axe' : 'sword')) === 'sword') {
                this.part(arm, 'box', trim, 0, -.31, .25, .64, .68, .15);
                this.part(arm, 'box', cloth, 0, -.31, .34, .52, .56, .08);
                this.part(arm, 'sphere', metal, 0, -.31, .4, .2, .2, .14);
            }
        }
    }
}
