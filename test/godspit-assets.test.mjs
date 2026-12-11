import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ASSET_IDS, CharacterAssets, axeGrip, createAnimationState,
  createPose, loadAssets, poseForFighter, recordEvent, validateAsset, worldMatrices
} from '../src/godspit/character-assets.js';

const assets = Object.fromEntries(ASSET_IDS.map(id => [
  id, JSON.parse(readFileSync(new URL(`../public/assets/godspit/gp001/${id}.json`, import.meta.url)))
]));

test('GP-001 runtime assets validate and loading rejects HTTP and identity errors', async () => {
  const loaded = await loadAssets('/gp001/', async path => ({
    ok: true, json: async () => assets[path.split('/').at(-1).slice(0, -5)]
  }));
  assert.deepEqual(loaded, assets);
  await assert.rejects(loadAssets('/gp001/', async () => ({ ok: false, status: 404 })), /404/);
  await assert.rejects(loadAssets('/gp001/', async () => ({
    ok: true, json: async () => assets['human-knight']
  })), /Asset ID mismatch/);
  const broken = structuredClone(assets['human-knight']);
  broken.nodes.root.parent = 'head';
  assert.throws(() => validateAsset(broken), /Cyclic joint/);
});

test('both classes draw on either side, with mirrored matchups and rank-driven attachments', () => {
  let allocated = 0;
  const deleted = [];
  const gl = {
    NO_ERROR: 0, getError: () => 0,
    createBuffer: () => ++allocated, deleteBuffer: id => deleted.push(id),
    bindBuffer() {}, bufferData() {}
  };
  const renderer = new CharacterAssets(gl, assets);
  const draws = [];
  renderer.drawAsset = (id, matrices) => {
    assert.ok(Object.values(matrices).every(matrix => matrix.every(Number.isFinite)));
    draws.push(id);
  };
  for (const classId of ['knight', 'berserker']) {
    for (const side of ['player', 'enemy']) {
      for (const rank of [0, 3]) {
        const fighter = { classId, side, x: 0, weapon: rank, armor: rank };
        const orc = classId === 'berserker';
        renderer.drawFighter(fighter, createPose(classId), {});
        assert.deepEqual(draws.splice(0), [
          orc ? 'orc-berserker' : 'human-knight',
          ...(rank ? [orc ? 'orc-armor-tier2' : 'knight-armor-tier2'] : []),
          (orc ? 'axe' : 'sword') + (rank ? '-tier2' : '-tier1'),
          ...(orc ? [] : [rank ? 'shield-tier2' : 'shield-tier1'])
        ]);
      }
    }
  }
  assert.equal(allocated, 2 * ASSET_IDS.length);
  renderer.dispose();
  renderer.dispose();
  assert.equal(new Set(deleted).size, allocated);
  assert.equal(deleted.length, allocated);
  gl.getError = () => 1285; // OUT_OF_MEMORY
  assert.throws(() => new CharacterAssets(gl, assets), /GPU upload failed/);
  assert.equal(deleted.length, allocated);
});

test('axe haft passes through both grip sockets throughout a swing', () => {
  for (let time = 0; time <= .65; time += .025) {
    const pose = createPose('berserker', { time, attack: 0, attackKind: 'skill', skillLabel: 'Heavy Cleave' });
    const matrices = worldMatrices(assets['orc-berserker'], pose);
    const hands = [matrices['socket.hand.R'], matrices['socket.hand.L']];
    const grip = axeGrip(...hands, matrices.chest);
    for (const hand of hands) {
      const delta = hand.slice(12, 15).map((n, i) => n - grip[12 + i]);
      const along = delta.reduce((total, n, i) => total + n * grip[4 + i], 0);
      assert.ok(Math.hypot(...delta.map((n, i) => n - along * grip[4 + i])) < 1e-6);
      assert.ok(along >= -.48 && along <= .4, 'Hand stays on the shaft below the blade');
    }
  }
});

test('combat clocks are independent and the fall persists until reset', () => {
  const clocks = createAnimationState();
  const winner = Object.freeze({ classId: 'knight', side: 'player', hp: 32 });
  const loser = Object.freeze({ classId: 'berserker', side: 'enemy', hp: 0 });
  const result = Object.freeze({ player: winner, enemy: loser, outcome: 'player' });
  recordEvent(clocks, { kind: 'skill', label: 'Shield Bash', side: 'player', target: 'enemy', amount: 10 }, 1);
  recordEvent(clocks, { kind: 'block', side: 'enemy' }, 1);
  recordEvent(clocks, { kind: 'death', side: 'enemy' }, 1);
  assert.equal(clocks.enemy.hit, clocks.enemy.block);
  assert.equal(clocks.enemy.attack, undefined);
  assert.equal(poseForFighter(clocks, loser, result, 1, false).root.rotation[0], 0);
  poseForFighter(clocks, winner, result, 1, false);
  assert.equal(poseForFighter(clocks, loser, result, 4, false).root.rotation[0], -1.5);
  assert.notDeepEqual(poseForFighter(clocks, winner, result, 2, false), createPose('knight', { time: 2 }));
  assert.equal(poseForFighter(createAnimationState(), { ...loser, hp: 100 }, {}, 4, false).root.rotation[0], 0);
});
