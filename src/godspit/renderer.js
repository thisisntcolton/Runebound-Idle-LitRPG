// Procedural WebGL meshes; the renderer never changes simulation state.
import { CharacterAssets, createAnimationState, poseForFighter, recordEvent } from './character-assets.js';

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
    constructor(canvas) {
        this.canvas = canvas;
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
        const fragment = shader(gl.FRAGMENT_SHADER, 'precision mediump float;uniform vec3 uColor;varying vec3 n;void main(){float light=max(0.,dot(normalize(n),normalize(vec3(-.4,.9,.6))));gl_FragColor=vec4(uColor*(.42+.58*light),1.);}');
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
    }
    setCharacterAssets(assets) {
        this.characters = new CharacterAssets(this.gl, assets);
    }
    dispose() {
        this.characters?.dispose();
        for (const mesh of Object.values(this.mesh))
            this.gl.deleteBuffer(mesh.buf);
        this.gl.deleteProgram(this.program);
    }
    reset() {
        this.characterAnim = createAnimationState();
        for (const a of Object.values(this.anim))
            for (const k of Object.keys(a))
                a[k] = -9;
    }
    event(ev, t) {
        recordEvent(this.characterAnim, ev, t);
        const a = this.anim[ev.side];
        if (['attack', 'critical', 'skill'].includes(ev.kind)) {
            a.attack = t;
            if (ev.target)
                this.anim[ev.target].hit = t;
        }
        if (ev.kind === 'block')
            a.block = t;
        if (ev.kind === 'death')
            a.death = t;
    }
    draw(kind, m, color) {
        const gl = this.gl, mesh = this.mesh[kind], l = this.loc;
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
        const gap = Math.abs(snapshot.player.x - snapshot.enemy.x);
        const approach = Math.min(1, Math.max(0, (gap - 1.25) / 6.35));
        const hh = Math.max(2.95 + .65 * approach, (4.1 + 1.55 * approach) / aspect);
        const camera = chain(ortho(hh * aspect, hh), view([2.5, 7.8, 15]), T(0, -.45, 0));
        gl.uniformMatrix4fv(this.loc.vp, false, camera);
        const p = (...args) => this.part(I(), ...args);
        p('cylinder', '29252c', 0, -.25, 0, 12.8, .5, 10.5);
        p('cylinder', '8b7254', 0, .005, 0, 11.2, .12, 9);
        p('cylinder', '54454a', 0, .075, 0, 10.6, .1, 8.4);
        p('cylinder', 'a2865c', 0, .14, 0, 2.45, .035, 2.45);
        p('cylinder', '6d584a', 0, .16, 0, 2.15, .035, 2.15);
        for (let j = 0; j < 16; j++) {
            const a = j * Math.PI / 8, x = Math.cos(a) * 5.65, z = Math.sin(a) * 4.6;
            p('box', '50434c', x, .28, z, .52, .55, .52, Y(-a));
            if (j === 9 || j === 11 || j === 13 || j === 15) {
                p('box', '30272e', x, 1.05, z, .56, 1.95, .56);
                p('box', '763132', x, 1.28, z + .31, .56, 1.1, .065);
                p('box', 'b88e55', x, 1.38, z + .36, .16, .16, .035, Z(Math.PI / 4));
            }
            if (j % 4 === 0) {
                p('cylinder', '69533c', x, .78, z, .35, 1.05, .35);
                p('sphere', 'ffad47', x, 1.4, z, .35, .48 + Math.sin(t * 7 + j) * .07, .35);
            }
        }
        for (const f of [snapshot.player, snapshot.enemy])
            this.fighter(f, t, snapshot);
    }
    fighter(f, t, s) {
        if (this.characters) {
            const pose = poseForFighter(this.characterAnim, f, s, t, f.moving);
            const target = f.side === 'player' ? s.enemy : s.player;
            const facing = Math.atan2(target.x - f.x, 0);
            const celebration = Math.min(1, Math.max(0, (t - (this.characterAnim[f.side].victory ?? Infinity)) / .6));
            const yaw = facing * (1 - .8 * celebration);
            this.characters.drawFighter(f, pose, this.loc, { yaw });
            return;
        }
        const orc = f.classId === 'berserker', a = this.anim[f.side], skin = orc ? '709154' : 'c9a080', metal = orc ? '4b4e52' : 'a0adbb', trim = orc ? 'a86b38' : 'd7ab58', cloth = orc ? '8a3838' : '355e86', facing = f.side === 'player' ? Math.PI / 2 : -Math.PI / 2;
        const moving = f.moving && f.hp > 0;
        const walk = moving ? Math.sin(t * 11) * .48 : 0;
        const swing = Math.max(0, 1 - (t - a.attack) / .45), hit = Math.max(0, 1 - (t - a.hit) / .18), block = Math.max(0, 1 - (t - a.block) / .3), fall = f.hp <= 0 ? Math.min(1, Math.max(0, (t - a.death) / .6)) : 0;
        const root = chain(T(f.x, .17, 0), Y(facing), T(0, Math.sin(t * 3) * .018 * (1 - fall), -hit * .12), X(-fall * 1.45));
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
                if (orc) {
                    this.part(weapon, 'box', metal, .05, 0, .51, .48, .12, .32);
                    this.part(weapon, 'box', trim, -.19, 0, .51, .12, .16, .35);
                }
                else {
                    this.part(weapon, 'box', 'c9d0d7', 0, 0, .61, .15, .08, 1.0);
                    this.part(weapon, 'box', trim, 0, 0, .13, .4, .13, .1);
                }
            }
            else if (!orc) {
                this.part(arm, 'box', trim, 0, -.31, .25, .64, .68, .15);
                this.part(arm, 'box', cloth, 0, -.31, .34, .52, .56, .08);
                this.part(arm, 'sphere', metal, 0, -.31, .4, .2, .2, .14);
            }
        }
    }
}
