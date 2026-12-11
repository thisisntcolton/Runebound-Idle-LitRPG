import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { twoHandGrip, transform } from '../src/godspit/grip.js';
import { worldMatrices, createPose, validateAsset, ASSET_IDS } from '../src/godspit/character-assets.js';
import { makePresentation, presentEvent, poseAt, interpolate } from '../src/godspit/presentation.js';
import { arenaParts, TORCHES } from '../src/godspit/arena.js';
import { project, Effects } from '../src/godspit/effects.js';
import { DuelV2 } from '../src/godspit/duel-v2.ts';
const asset = id => JSON.parse(fs.readFileSync(new URL(`../public/assets/godspit/gp001/${id}.json`, import.meta.url)));
const a = { name: 'A', classId: 'knight', level: 1, weapon: 0, armor: 0, stance: 'balanced' }, b = { ...a, classId: 'berserker', name: 'B' };
test('all 10 GP-001 mesh inputs validate', () => {
    for (const id of ASSET_IDS)
        assert.equal(validateAsset(asset(id)).id, id);
});
test('two-hand grip sockets stay on shaft and preserve bone lengths over 101 poses', () => {
    const orc = asset('orc-berserker');
    for (let i = 0; i <= 100; i++) {
        const m = worldMatrices(orc, createPose('berserker', { time: i / 100, moving: true }));
        const w = twoHandGrip(orc, m, { active: true, phase: i / 100, guard: i % 2 === 0 });
        assert.ok(w);
        for (const [side, y] of [['R', 0], ['L', -.44]]) {
            const pos = n => transform(m[n + '.' + side], [0, 0, 0]);
            const gap = (a, b) => Math.hypot(...a.map((v, j) => v - b[j]));
            assert.ok(gap(transform(w, [0, y, 0]), pos('socket.hand')) < 1e-7);
            assert.ok(Math.abs(gap(pos('upperArm'), pos('forearm')) - .30) < 1e-6);
            assert.ok(Math.abs(gap(pos('forearm'), pos('hand')) - .28) < 1e-6);
        }
    }
});
test('presentation windup and impact use deterministic event clock and never mutate snapshot', () => {
    const d = new DuelV2(a, b, 32), state = makePresentation();
    for (let i = 0; i < 200; i++) {
        const s = d.step();
        for (const ev of s.events)
            presentEvent(state, ev);
        const before = JSON.stringify(s);
        for (const f of [s.player, s.enemy]) {
            const pose = poseAt(state, f, s, s.tick / 10);
            assert.ok(pose.root.rotation.every(Number.isFinite));
            assert.ok(Number.isFinite(pose.grip.phase));
        }
        assert.equal(JSON.stringify(s), before);
        if (s.outcome)
            break;
    }
});
test('2D interpolation preserves endpoint values and faces opponent', () => {
    const d = new DuelV2(a, b, 42), a0 = d.snapshot(), a1 = d.step(), m = interpolate(a0, a1, .5);
    assert.equal(m.player.x, (a0.player.x + a1.player.x) / 2);
    assert.ok(Math.abs(m.player.heading - Math.PI / 2) < .001);
    assert.equal(interpolate(a0, a1, 1).enemy.x, a1.enemy.x);
});
test('arena parts are finite and static and have eight torch locations', () => {
    const a = arenaParts();
    assert.deepEqual(a, arenaParts());
    assert.ok(a.length > 100);
    for (const p of a) {
        assert.ok([p.x, p.y, p.z, p.w, p.h, p.d, p.yaw].every(Number.isFinite));
        assert.ok(p.w > 0 && p.h > 0 && p.d > 0);
        assert.match(p.color, /^[0-9a-f]{6}$/);
    }
    assert.equal(TORCHES.length, 8);
});
test('bounded effects and screen projection', () => {
    const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
    assert.deepEqual(project(matrix, [0, 0, 0], 800, 400), [400, 200]);
    const f = new Effects({ getContext: () => null });
    for (let i = 0; i < 100; i++) {
        f.event({ tick: i, kind: 'attack', amount: 3, side: 'player', position: { x: 0, z: 0 } });
        f.sample('player', [1, 2, 3], i, true);
    }
    assert.equal(f.items.length, 32);
    assert.equal(f.trails.player.length, 9);
    f.reset();
    assert.equal(f.items.length, 0);
});
test('eight original WAV assets have valid PCM headers and nonempty data', () => {
    for (const name of ['slash', 'heavy', 'block', 'dodge', 'fall', 'frenzy', 'victory', 'step']) {
        const b = fs.readFileSync(new URL(`../public/assets/godspit/audio/gp002/${name}.wav`, import.meta.url));
        assert.equal(b.subarray(0, 4).toString(), 'RIFF');
        assert.equal(b.subarray(8, 12).toString(), 'WAVE');
        assert.equal(b.readUInt16LE(22), 1);
        assert.equal(b.readUInt32LE(24), 22050);
        assert.equal(b.readUInt16LE(34), 16);
        assert.ok(b.length > 1000);
    }
});
