// Small bounded canvas overlay. No GPU resources allocated per particle.
export function project(vp, p, width, height) {
    const [x, y, z] = p, w = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (!w)
        return null;
    return [(1 + (vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / w) * width / 2, (1 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / w) * height / 2];
}
export class Effects {
    constructor(canvas, { reduced = false } = {}) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.reduced = reduced;
        this.items = [];
        this.trails = { player: [], enemy: [] };
    }
    reset() {
        this.items = [];
        this.trails = { player: [], enemy: [] };
    }
    event(e) {
        if (!e.position || !['attack', 'critical', 'skill', 'block', 'parry', 'dodge', 'miss', 'buff', 'stagger'].includes(e.kind))
            return;
        const t = e.tick / 10, color = e.kind === 'block' || e.kind === 'parry' ? '#9cdfff' : e.kind === 'buff' ? '#ff7c48' : e.kind === 'critical' || e.kind === 'skill' ? '#ffce75' : '#f4d1a0';
        const label = e.amount !== undefined ? `−${e.amount}` : e.label;
        const height = e.kind === 'block' || e.kind === 'stagger' ? 2.38 : 1.76;
        this.items.push({ t, pos: [e.position.x, height, e.position.z], color, label, seed: e.tick * 97 + (e.side === 'player' ? 13 : 29), burst: !['miss', 'dodge', 'buff', 'stagger', 'block'].includes(e.kind) });
        if (this.items.length > 32)
            this.items.shift();
    }
    sample(side, tip, time, active) {
        const a = this.trails[side];
        if (!active || this.reduced) {
            a.length = 0;
            return;
        }
        if (a.length && a.at(-1).t === time)
            return;
        a.push({ p: tip, t: time });
        while (a.length > 9)
            a.shift();
    }
    render(vp, time, w, h) {
        const c = this.canvas, ctx = this.ctx;
        if (!ctx)
            return;
        if (c.width !== w || c.height !== h) {
            c.width = w;
            c.height = h;
        }
        ctx.clearRect(0, 0, w, h);
        this.items = this.items.filter(i => time - i.t < .85);
        for (const a of Object.values(this.trails)) {
            const v = a.filter(p => time - p.t < .18).map(p => project(vp, p.p, w, h));
            if (v.length > 1) {
                ctx.strokeStyle = 'rgba(255,218,155,.66)';
                ctx.lineWidth = Math.max(2, w / 260);
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(...v[0]);
                for (const p of v.slice(1))
                    ctx.lineTo(...p);
                ctx.stroke();
            }
        }
        for (const i of this.items) {
            const age = time - i.t;
            if (age < 0)
                continue;
            const pos = project(vp, i.pos, w, h);
            if (!pos)
                continue;
            const [x, y] = pos;
            ctx.globalAlpha = Math.max(0, 1 - age / .85);
            ctx.fillStyle = i.color;
            ctx.textAlign = 'center';
            ctx.font = `bold ${Math.max(13, Math.min(25, w / 40))}px system-ui`;
            ctx.strokeStyle = '#221611';
            ctx.lineWidth = 3;
            const rise = this.reduced ? 0 : age * 44;
            ctx.strokeText(i.label, x, y - rise);
            ctx.fillText(i.label, x, y - rise);
            if (i.burst && !this.reduced && age < .35) {
                for (let j = 0; j < 8; j++) {
                    const a = (i.seed + j * 137.5) * Math.PI / 180, r = age * (60 + j * 8);
                    ctx.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r + age * age * 45, 2.5, 2.5);
                }
            }
        }
        ctx.globalAlpha = 1;
    }
}
