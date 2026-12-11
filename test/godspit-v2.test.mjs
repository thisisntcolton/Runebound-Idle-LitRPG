import test from 'node:test';
import assert from 'node:assert/strict';
import { DuelV2, MAX_TICKS, ARENA_RADIUS, MIN_GAP, distance } from '../src/godspit/duel-v2.ts';
import { resumeDuel } from '../src/godspit/versioned-duel.ts';
import { Duel as Legacy } from '../src/godspit/duel.ts';
import { fresh, begin, settle, decode, SAVE_KEY } from '../src/godspit/progression.ts';
const a = { ...fresh('knight').champion, name: 'Aldric' }, b = { ...fresh('berserker').champion, name: 'Grash' };
test('v2 seeded replay is identical including windups, movement and statistics', () => {
    const d = new DuelV2(a, b, 24), r = new DuelV2(a, b, 24);
    for (let i = 0; i < MAX_TICKS; i++) {
        const s = d.step();
        assert.deepEqual(s, r.step());
        if (s.outcome)
            break;
    }
});
test('new versioned pending is detached; missing engine version uses exact legacy rules', () => {
    const p = { ...begin(fresh()).pending, seed: 42, player: { ...a }, enemy: { ...b } };
    assert.equal(p.engineVersion, 2);
    assert.notEqual(p.player, a);
    assert.deepEqual(resumeDuel({ seed: 42, player: a, enemy: b }).run(), new Legacy(a, b, 42).run());
    assert.deepEqual(resumeDuel(JSON.parse(JSON.stringify(p))).run(), new DuelV2(a, b, 42).run());
    assert.throws(() => resumeDuel({ ...p, engineVersion: 3 }), /Unsupported/);
    assert.equal(decode(JSON.stringify({ ...fresh(), pending: { ...p, engineVersion: 3 } })), null);
    assert.deepEqual(resumeDuel({ ...p, engineVersion: 1 }).run(), new Legacy(a, b, 42).run());
});
test('detached deep snapshots cannot corrupt internal actions, events, stats', () => {
    const d = new DuelV2(a, b, 7);
    let s;
    while (!(s = d.step()).player.action && !s.outcome) {
    }
    assert.ok(s.player.action);
    s.player.action.label = 'bad';
    s.stats.player.hits = 999;
    s.events.length = 0;
    s.player.hp = -1;
    assert.notEqual(d.snapshot().player.action.label, 'bad');
    assert.notEqual(d.snapshot().stats.player.hits, 999);
    assert.ok(d.snapshot().player.hp > 0);
});
test('1,080 duels across classes, stances, and levels respect arena, HP, range, and termination', () => {
    let moved = 0, seen = new Set();
    for (const cls of ['knight', 'berserker'])
        for (const stance of ['balanced', 'aggressive', 'defensive'])
            for (const opp of ['balanced', 'aggressive', 'defensive'])
                for (const level of [1, 12, 50])
                    for (let seed = 0; seed < 20; seed++) {
                        const p = { ...a, classId: cls, stance, level, weapon: Math.min(20, level - 1), armor: Math.min(20, level - 1) }, e = { ...b, classId: cls === 'knight' ? 'berserker' : 'knight', stance: opp, level, weapon: p.weapon, armor: p.armor };
                        const d = new DuelV2(p, e, seed);
                        let s;
                        for (let i = 0; i < MAX_TICKS; i++) {
                            s = d.step();
                            for (const f of [s.player, s.enemy]) {
                                assert.ok(Math.hypot(f.x, f.z) <= ARENA_RADIUS + .001);
                                assert.ok(f.hp >= 0 && f.hp <= f.maxHp);
                                assert.ok(f.energy >= 0 && f.energy <= 100);
                                if (Math.abs(f.z) > .1)
                                    moved++;
                            }
                            assert.ok(distance(s.player, s.enemy) >= MIN_GAP - .001);
                            for (const ev of s.events) {
                                seen.add(ev.kind);
                                if (ev.amount !== undefined)
                                    assert.ok(distance(s.player, s.enemy) < 2.0);
                            }
                            if (s.outcome)
                                break;
                        }
                        assert.ok(s.outcome);
                        assert.deepEqual(d.step(), s);
                        for (const side of ['player', 'enemy']) {
                            const f = s[side], opp = side === 'player' ? 'enemy' : 'player';
                            assert.equal(s.stats[side].damageReceived, f.maxHp - f.hp);
                            assert.equal(s.stats[opp].damageDealt, s.stats[side].damageReceived);
                            assert.equal(s.stats[side].attempts, s.stats[side].hits + s.stats[side].misses + s.stats[opp].dodges + s.stats[opp].parries);
                        }
                    }
    assert.ok(moved > 0);
    for (const k of ['windup', 'attack', 'skill', 'critical', 'dodge', 'parry', 'block', 'miss', 'death', 'buff', 'stagger', 'finish'])
        assert.ok(seen.has(k), k);
});
test('each damage event matches an earlier windup; mutual lethal strikes can resolve on same tick', () => {
    let simultaneous = 0;
    for (let seed = 0; seed < 100; seed++) {
        const d = new DuelV2({ ...b, weapon: 20 }, { ...b, weapon: 20 }, seed);
        const pending = {};
        for (let i = 0; i < MAX_TICKS; i++) {
            const s = d.step();
            const hits = s.events.filter(e => e.amount !== undefined);
            for (const ev of hits) {
                assert.equal(pending[ev.side]?.impactTick, ev.tick);
                assert.ok(pending[ev.side].tick < ev.tick);
            }
            if (hits.length === 2)
                simultaneous++;
            for (const ev of s.events)
                if (ev.kind === 'windup')
                    pending[ev.side] = ev;
            if (s.outcome)
                break;
        }
    }
    assert.ok(simultaneous > 0);
});
test('v1 save decode and settlement preserved; v2 pending JSON replay pays once in the integrated save', () => {
    assert.equal(SAVE_KEY, 'idle-realms:gods-pit:v1');
    const s = begin(fresh());
    const p = s.pending;
    const recovered = decode(JSON.stringify({ ...s, pending: p }));
    assert.equal(recovered.pending.engineVersion, 2);
    const result = resumeDuel(recovered.pending).run(), settled = settle(recovered, p.seed, result.outcome);
    assert.equal(settled.nextMatch, 2);
    assert.equal(settled.pending, null);
    assert.equal(settle(settled, p.seed, result.outcome), settled);
});
