// What the save-conflict message says about two towns.
import test from 'node:test';
import assert from 'node:assert/strict';
import { townFacts, townLine, onlyIn } from '../src/core/town-summary.js';
import { defaultState } from '../src/core/state.js';

const lot = (building, level = 1) => ({ owned: true, building, level });
const small = { town: { plots: [lot('inn', 5), { owned: false, building: null, level: 0 }] } };
const big = { town: { plots: [lot('inn', 3), ...Array(8).fill({ owned: true, building: null, level: 0 }), lot('pr_town_hall'), lot('pr_warehouse'), lot('cafe')],
  projects: { freehold_charter: { doneAt: 1 }, cinderworks_gate: { doneAt: 1 }, great_warehouse: { given: { gold: 5 }, doneAt: null } } } };

test('the bigger town is named by what the other lacks', () => {
  assert.equal(townLine(townFacts(big)), '4 buildings on 12 parcels · 6 building levels');
  assert.deepEqual(onlyIn(townFacts(big), townFacts(small)), ['The Merchant Quarter', 'the Town Hall', 'the Warehouse', 'The Cinderworks Gate', '11 more parcels', '3 more buildings', '1 more building level']);
  assert.deepEqual(onlyIn(townFacts(small), townFacts(big)), []);
});
test('each side can have something the other does not', () => {
  const upgraded = { town: { plots: [lot('inn', 5), lot('cafe', 5)] } };
  assert.deepEqual(onlyIn(townFacts(upgraded), townFacts(big)), ['4 more building levels']);
});
test('equal, empty and old saves', () => {
  assert.deepEqual(onlyIn(townFacts(big), townFacts(structuredClone(big))), []);
  for (const s of [defaultState(), {}, null, { town: null }, { town: { plots: 'x' } }, { town: { plots: [null, 7] } }]) assert.equal(townLine(townFacts(s)), 'no town yet');
});
test('nothing written inside a save reaches the page', () => {
  const bad = '<img src=x onerror=alert(1)>';
  const facts = townFacts({ town: { plots: [{ owned: true, building: bad, level: bad }], projects: { [bad]: { doneAt: 1 } } } });
  assert.ok(!(townLine(facts) + onlyIn(facts, townFacts({}))).includes('<'));
});
