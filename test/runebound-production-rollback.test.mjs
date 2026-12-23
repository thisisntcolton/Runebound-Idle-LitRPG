// Bidirectional rollback check against the recorded previous production tree.
// Only an in-memory localStorage is used; no browser profile or backend is touched.
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { state, defaultState } from '../src/core/state.js';
import * as currentSave from '../src/core/save.js';
import { SKILLS } from '../src/data/skills.js';

test('previous production and reimagined saves round-trip in both directions', async () => {
  assert.ok(process.env.RB_ROLLBACK_ROOT, 'Set RB_ROLLBACK_ROOT to the previous production checkout');
  const root = resolve(process.env.RB_ROLLBACK_ROOT);
  const oldState = await import(pathToFileURL(resolve(root, 'src/core/state.js')).href);
  const oldSave = await import(pathToFileURL(resolve(root, 'src/core/save.js')).href);
  const memory = new Map();
  globalThis.localStorage = {
    getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, String(value)),
    removeItem: key => memory.delete(key),
  };
  const fixture = defaultState();
  const now = Date.now();
  fixture.gold = 123456;
  fixture.lifetimeGold = 654321;
  fixture.skills.woodcutting.xp = 12345;
  fixture.inventory = {oak_log:501,bronze_weapon:2,rune_shard:10};
  fixture.equipment.weapon = 'bronze_weapon';
  fixture.enchants.bronze_weapon = 1;
  fixture.activity = {type:'skill',skillId:'woodcutting',actionId:SKILLS.woodcutting.actions[0].id,progress:1250};
  fixture.home = {level:2,owned:{plain_chair:2},placed:{hearth:['plain_chair']},visits:3};
  fixture.pets.incubator = [{id:'rollback-egg',species:'dog',startedAt:now,readyAt:now+3600000}];
  fixture.codex.seen.w_meadow = now;
  fixture.quests.completed.status_awake = now;
  fixture.masteries.artisan = 2;
  fixture.lastSeen = now;
  const important = s => structuredClone({
    version:s.version,gold:s.gold,lifetimeGold:s.lifetimeGold,skills:s.skills,
    inventory:s.inventory,equipment:s.equipment,enchants:s.enchants,activity:s.activity,
    home:s.home,pets:s.pets,codex:s.codex,quests:s.quests,masteries:s.masteries,
    town:s.town,legacy:s.legacy,lives:s.lives,expedition:s.expedition,
    deep:s.deep,worldBoss:s.worldBoss,salvage:s.salvage,repo:s.repo,ledger:s.ledger,
  });
  oldState.replaceState(structuredClone(fixture));
  assert.equal(oldSave.save(),true);
  assert.equal(currentSave.load(),true);
  assert.deepEqual(important(state),important(fixture),'old -> new');
  state.gold += 9;
  state.inventory.oak_log += 5;
  state.skills.woodcutting.xp += 50;
  const advanced = important(state);
  assert.equal(currentSave.save(),true);
  assert.equal(oldSave.load(),true);
  assert.deepEqual(important(oldState.state),advanced,'new progress -> previous production');
  assert.equal(oldSave.save(),true);
  assert.equal(currentSave.load(),true);
  assert.deepEqual(important(state),advanced,'rollback -> redeploy');
  assert.ok(memory.has('runebound-save-v1'));
});
