import test from 'node:test';
import assert from 'node:assert/strict';
import { Duel, MAX_TICKS } from '../src/godspit/duel.ts';
import { fresh, begin, settle, decode, upgrade } from '../src/godspit/progression.ts';
const a = fresh('berserker').champion, b = fresh('knight').champion;
test('seeded replay is identical tick by tick', () => {
    const d = new Duel(a, b, 99), e = new Duel(a, b, 99);
    for (let i = 0; i < MAX_TICKS; i++) {
        const x = d.step();
        assert.deepEqual(x, e.step());
        if (x.outcome)
            break;
    }
});
test('fighters approach independently and trade damage', () => {
    const d = new Duel(a, b, 14);
    const s = d.step();
    assert.ok(s.player.x > -3.8 && s.enemy.x < 3.8);
    let both = false;
    for (let i = 0; i < MAX_TICKS; i++) {
        const r = d.step();
        if (r.player.hp < r.player.maxHp && r.enemy.hp < r.enemy.maxHp)
            both = true;
        if (r.outcome)
            break;
    }
    assert.ok(both);
});
test('100 seeds terminate with bounded HP and no crossover; final state is immutable', () => {
    for (let seed = 0; seed < 100; seed++) {
        const d = new Duel(a, b, seed);
        let r;
        for (let i = 0; i < MAX_TICKS; i++) {
            r = d.step();
            assert.ok(r.player.x < r.enemy.x);
            for (const f of [r.player, r.enemy])
                assert.ok(f.hp >= 0 && f.hp <= f.maxHp);
            if (r.outcome)
                break;
        }
        assert.ok(r.outcome);
        assert.deepEqual(r, d.step());
    }
});
test('snapshots are detached', () => {
    const d = new Duel(a, b, 5), s = d.snapshot();
    s.player.hp = 0;
    assert.ok(d.snapshot().player.hp > 0);
});
test('identical fighters trade simultaneously even when a hit is lethal', () => {
    const d = new Duel({ ...a, weapon: 20 }, { ...a, weapon: 20 }, 42);
    let found = false;
    for (let i = 0; i < MAX_TICKS; i++) {
        const r = d.step();
        if (r.outcome) {
            const strikes = r.events.filter(e => ['attack', 'skill', 'critical'].includes(e.kind));
            assert.equal(strikes.length, 2);
            found = true;
            break;
        }
    }
    assert.ok(found);
});
test('pending duel persists and payout is once only', () => {
    let s = begin(fresh());
    const seed = s.pending.seed;
    s = decode(JSON.stringify(s));
    assert.equal(s.pending.seed, seed);
    const result = new Duel(s.pending.player, s.pending.enemy, seed).run();
    const settled = settle(s, seed, result.outcome);
    assert.equal(settled.nextMatch, 2);
    assert.equal(settled.pending, null);
    assert.equal(settle(settled, seed, result.outcome), settled);
});
test('upgrade economy and corrupted save validation', () => {
    const s = fresh();
    assert.equal(upgrade(s, 'weapon'), s);
    const funded = { ...s, gold: 50 };
    const u = upgrade(funded, 'weapon');
    assert.equal(u.gold, 25);
    assert.equal(u.champion.weapon, 1);
    assert.equal(upgrade(begin(u), 'armor').champion.armor, 0);
    assert.equal(decode('{'), null);
    assert.equal(decode(JSON.stringify({ ...s, champion: { ...s.champion, classId: 'bad' } })), null);
});
