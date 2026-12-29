import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ITEMS } from '../src/data/items.js';
import { FURNITURE } from '../src/data/home.js';
import { ZONES } from '../src/data/monsters.js';
import { ABILITIES } from '../src/data/abilities.js';
import { itemArt, furnitureArt, monsterArt, abilityArt, itemIcon, escapeHtml } from '../src/ui/realm-art.js';
import { usedArt } from './runebound-art-usage.mjs';
import { state, defaultState, replaceState } from '../src/core/state.js';
import { masterSkillsPanel, inventoryPanel, equipmentPanel, skillPanel } from '../src/ui/panels.js';
import { heroStage } from '../src/ui/hero-sheet.js';
import { TRAINABLE_SKILLS } from '../src/data/skills.js';

test('art mappings refer only to existing gameplay IDs and shipped pack assets', () => {
  for (const id of Object.keys(itemArt)) assert.ok(ITEMS[id], id);
  for (const id of Object.keys(furnitureArt)) assert.ok(FURNITURE.some(f => f.id === id), id);
  for (const id of Object.keys(monsterArt)) assert.ok(id === 'the_vigil' || ZONES.some(z => z.monsters.some(m => m.id === id)), id);
  for (const id of Object.keys(abilityArt)) assert.ok(ABILITIES[id], id);
  const assets = ['runebound-art', 'runebound-portal-realms'].flatMap(d => JSON.parse(readFileSync(new URL(`../docs/${d}/asset-manifest.json`, import.meta.url))).assets);
  for (const file of usedArt) {
    assert.ok(assets.some(a => a.file === 'runtime/' + file), file);
    assert.ok(existsSync(new URL('../public/assets/runebound/runtime/' + file, import.meta.url)), file);
  }
  // Nothing from the realm packs ships unless something draws it, and what ships is what was recorded.
  for (const a of JSON.parse(readFileSync(new URL('../docs/runebound-portal-realms/asset-manifest.json', import.meta.url))).assets) {
    assert.ok(usedArt.has(a.file.replace('runtime/', '')), `${a.file} is shipped but never drawn`);
    const bytes = readFileSync(new URL('../public/assets/runebound/' + a.file, import.meta.url));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), a.sha256, a.file);
  }
});

test('unknown artwork retains actual icon and rendering never draws gameplay randomness', () => {
  const random = Math.random;
  Math.random = () => assert.fail('presentation consumed gameplay RNG');
  try {
    assert.equal(itemIcon({ id:'not-in-pack', icon:'original' }), 'original');
    replaceState(defaultState());
    const before = JSON.stringify(state);
    const ledger = masterSkillsPanel();
    for (const id of TRAINABLE_SKILLS) assert.ok(ledger.includes(`data-view="skill:${id}"`), id);
    assert.equal(JSON.stringify(state), before);
  } finally { Math.random = random; }
});

test('old/default inventory and equipment render without fabricating owned gear', () => {
  replaceState(defaultState());
  const before = JSON.stringify(state);
  assert.ok(inventoryPanel().includes('Empty.'));
  const gear = heroStage() + equipmentPanel();
  assert.equal((gear.match(/class="rb-slot[^"]*empty/g) || []).length, 7);
  assert.ok(!gear.includes('data-act="hero-unequip"'));
  assert.equal(JSON.stringify(state), before);
  state.inventory.bronze_weapon = 2;
  const bag = inventoryPanel();
  assert.ok(bag.includes('Owned: 2'));
  assert.ok(bag.includes('gear/bronze-sword.png'));
  assert.ok(bag.includes('<button class="inv-slot'));
});

test('all individual skill interfaces use real action IDs and preserve ceiling gates', () => {
  replaceState(defaultState());
  for (const id of TRAINABLE_SKILLS) {
    const html = skillPanel(id);
    assert.ok(html.includes('rb-skill-workshop'), id);
    assert.ok(html.includes(`skills/${id}.png`), id);
    assert.ok(!html.includes('Requires Lv. 105'), id);
  }
  assert.equal(escapeHtml('<hero "name">'), '&lt;hero &quot;name&quot;&gt;');
});

test('Runebound presentation remains confined to its own entry point', () => {
  for (const entry of ['index','orcvillage','ale-to-empire','lifesim','godspit','adventurersguild']) {
    const html = readFileSync(new URL(`../${entry}.html`, import.meta.url), 'utf8');
    assert.ok(!html.includes('runebound-reimagined.css'), entry);
  }
});
