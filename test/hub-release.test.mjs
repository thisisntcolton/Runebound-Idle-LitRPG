import { test } from 'node:test';
import assert from 'node:assert/strict';

// Node 22.13+ can execute the hub's TypeScript save adapters directly.
// On older supported Node versions use Vite's SSR loader instead.
async function loadCatalog(preview) {
  if (process.features.typescript) {
    globalThis.__PREVIEW_GAMES__ = preview;
    try {
      return await import(`../src/hub/games.js?preview=${preview}`);
    } finally {
      delete globalThis.__PREVIEW_GAMES__;
    }
  }
  const { createServer } = await import('vite');
  const server = await createServer({
    configFile: false,
    define: { __PREVIEW_GAMES__: JSON.stringify(preview) },
    server: { middlewareMode: true, watch: null },
    appType: 'custom',
  });
  try {
    return await server.ssrLoadModule('/src/hub/games.js');
  } finally {
    await server.close();
  }
}

test('public hub lists only the three active games and ignores shelved saves', async () => {
  const { games, featuredGame, savesForGames } = await loadCatalog(false);
  assert.deepEqual(games.map(game => game.id), ['runebound', 'blackroot', 'ale']);
  assert.equal(featuredGame.id, 'blackroot');
  assert.deepEqual(games.map(game => game.url), ['./runebound.html', './orcvillage.html', './ale-to-empire.html']);
  const accessed = [];
  const storage = {
    getItem(key) {
      accessed.push(key);
      const records = {
        'runebound-save-v1': { skills: { wood: { xp: 0 } } },
        'orc-village-v1': { version: 1, axeLevel: 3 },
        'lifesim-save-v1': { character: { firstName: 'Ada', age: 20 } },
        'adventurersguild-save-v1': { version: 1, heroes: [{ type: 'Fighter' }], party: [] },
      };
      return JSON.stringify(records[key] ?? null);
    },
    setItem() { assert.fail('Hub must not write or remove saved games'); },
    removeItem() { assert.fail('Hub must not write or remove saved games'); },
  };
  const saves = savesForGames(storage);
  assert.deepEqual(Object.keys(saves), ['runebound', 'blackroot', 'ale']);
  assert.ok(saves.runebound);
  assert.ok(saves.blackroot);
  assert.deepEqual(accessed, ['runebound-save-v1', 'orc-village-v1', 'idle-realms:ale-to-empire:v1']);
});

test('preview hub retains all six existing games and original save keys', async () => {
  const { games, savesForGames } = await loadCatalog(true);
  assert.deepEqual(games.map(game => game.id), ['runebound', 'lineage', 'guild', 'blackroot', 'godspit', 'ale']);
  const saves = savesForGames({
    getItem(key) {
      return JSON.stringify({
        'lifesim-save-v1': { character: { firstName: 'Ada', age: 20 } },
        'adventurersguild-save-v1': { version: 1, heroes: [{ type: 'Fighter' }], party: [] },
      }[key] ?? null);
    },
    setItem() { assert.fail('Hub must not write saves'); },
  });
  assert.ok(saves.lineage);
  assert.ok(saves.guild);
  assert.ok(Object.hasOwn(saves, 'godspit'));
});
