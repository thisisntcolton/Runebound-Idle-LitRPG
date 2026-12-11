const assert = require('node:assert/strict');
const load = require('./load-orc-typescript.cjs');
const {CreatureNavigation, creatureFootprint, creaturePath, meleeTerrainClear, nearestCreatureTile}
  = load('src/orcvillage/systems/CreatureNavigation.ts');
const {frontierBlocked} = load('src/orcvillage/data-frontier.ts');

const point = (x, y) => ({x, y});
const empty = () => false;
const creek = creatureFootprint(5, 6, false, empty);
const channel = point(180, 300);
assert.ok(creek(channel.x, channel.y));
assert.ok(!frontierBlocked(5, 151, 300), 'The center alone clears the bank');
assert.ok(creek(151, 300), 'The body still intersects the bank');
const spawn = nearestCreatureTile(channel, creek);
assert.ok(spawn && !creek(spawn.x, spawn.y));
assert.ok(Math.hypot(spawn.x - channel.x, spawn.y - channel.y) <= 34);

function follow(route, start, target, blocked) {
  const trail = [start];
  for (let now = 0; now < 8000; now += 16) {
    const next = route.move(trail.at(-1), target, 1.5, now);
    assert.ok(next && !blocked(next.x, next.y), 'Pursuit must stay on walkable ground');
    trail.push(next);
    if (Math.hypot(next.x - target.x, next.y - target.y) < 1) return trail;
  }
  assert.fail('Creature never reached its target');
}
for (const [start, target, minY, maxY] of [
  [point(126, 227), point(227, 227), 246, 274],
  [point(225, 413), point(126, 413), 373, 397],
]) {
  assert.equal(meleeTerrainClear(5, start, target), false);
  const crossing = follow(new CreatureNavigation(start, creek), start, target, creek)
    .filter(({x}) => x >= 155 && x <= 205);
  assert.ok(crossing.length > 20);
  assert.ok(crossing.every(({y}) => y >= minY + 6 && y <= maxY - 6));
}
assert.ok(meleeTerrainClear(5, point(147, 260), point(211, 260)));
assert.ok(!meleeTerrainClear(5, point(154, 300), point(156, 300)));
assert.ok(!meleeTerrainClear(6, point(223, 333), point(242, 333)));

const divider = (x, y) => creek(x, y) || (x >= 84 && x <= 104);
const home = point(125, 230), away = point(137, 230);
const route = new CreatureNavigation(home, divider);
assert.equal(creaturePath(away, point(59, 230), divider), undefined);
assert.equal(route.move(away, point(59, 230), 1, 100), undefined);
assert.equal(route.canPursue(away, 5000), false, 'Return to home before reacquiring');
let current = away;
for (let time = 5000; time < 5250; time += 16) current = route.move(current, home, 1.5, time, true);
assert.deepEqual(current, home);
assert.equal(route.canPursue(current, 5250), false, 'Give up the blocked target for a cooldown');
assert.equal(route.canPursue(current, 7100), true);
assert.deepEqual(route.recover(channel), spawn);
assert.equal(route.recover(home), undefined);

const bog = creatureFootprint(10, 5, false, empty);
assert.ok(!meleeTerrainClear(10, point(155, 220), point(205, 220)));
const bogCrossing = follow(new CreatureNavigation(point(137, 230), bog), point(137, 230), point(222, 230), bog);
assert.ok(bogCrossing.some(({x, y}) => Math.abs(x - 180) < 8 && Math.abs(y - 260) < 20));
const flies = creatureFootprint(5, 5, true, empty);
assert.deepEqual(creaturePath(point(126, 227), point(227, 227), flies), [point(227, 227)]);
assert.ok(flies(270, 137), 'Flying still respects walls');
console.log('PASS Blackroot creature spawn footprints, bridge pursuit, impassable melee, return and recovery');
