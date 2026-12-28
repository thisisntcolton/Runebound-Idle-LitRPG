import { test } from 'node:test';
import assert from 'node:assert/strict';

// Re-read the Vite configuration for each environment; no user saves or
// production services are touched.
const cases = [
  ['production', { VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'main' }, false],
  ['production from another branch', { VERCEL: '1', VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'feature/test' }, false],
  ['preview', { VERCEL: '1', VERCEL_ENV: 'preview' }, true],
  ['Vercel development', { VERCEL: '1', VERCEL_ENV: 'development' }, true],
  ['unknown hosted environment', { VERCEL: '1' }, false],
  ['local', {}, true],
];
const keys = ['VERCEL', 'VERCEL_ENV', 'VERCEL_GIT_COMMIT_REF'];

for (const [name, env, enabled] of cases) {
  test(`Hub release gate: ${name}`, async () => {
    const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
    try {
      for (const key of keys) {
        if (env[key] === undefined) delete process.env[key];
        else process.env[key] = env[key];
      }
      const { default: config } = await import(`../vite.config.js?release=${encodeURIComponent(name)}`);
      assert.equal(config.define.__GODS_PIT_PREVIEW__, JSON.stringify(enabled));
      assert.equal(config.define.__PREVIEW_GAMES__, JSON.stringify(enabled));
      const inputs = config.build.rollupOptions.input;
      for (const game of ['godspit', 'lifesim', 'adventurersguild']) {
        assert.equal(Object.hasOwn(inputs, game), enabled, `Shelved game entry: ${game}`);
      }
      for (const game of ['hub', 'orcvillage', 'ale', 'runebound']) {
        assert.ok(inputs[game], `Existing entry retained: ${game}`);
      }
    } finally {
      for (const key of keys) {
        if (previous[key] === undefined) delete process.env[key];
        else process.env[key] = previous[key];
      }
    }
  });
}
