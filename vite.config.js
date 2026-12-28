import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// Vercel exposes the commit it is building from; locally there is none, and
// "local" is a more honest answer than a stale SHA.
const commit = (process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7) || 'local';
// Ship infrastructure without exposing multiplayer on the live main release.
const blackrootOfflineRelease = process.env.VERCEL_ENV === 'production' && process.env.VERCEL_GIT_COMMIT_REF === 'main';
// Keep shelved games available to development and protected previews only.
const previewGamesEnabled = process.env.VERCEL_ENV
  ? ['preview', 'development'].includes(process.env.VERCEL_ENV)
  : !process.env.VERCEL;

export default defineConfig({
  base: './',
  define: {
    ...(blackrootOfflineRelease ? {
      'import.meta.env.VITE_BLACKROOT_ONLINE_ENABLED': JSON.stringify('false'),
      'import.meta.env.VITE_BLACKROOT_DEV_LOGIN': JSON.stringify('false'),
    } : {}),
    __APP_VERSION__: JSON.stringify(pkg.version),
    __GODS_PIT_PREVIEW__: JSON.stringify(previewGamesEnabled),
    __PREVIEW_GAMES__: JSON.stringify(previewGamesEnabled),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __BUILD_COMMIT__: JSON.stringify(commit),
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      input: {
        orcvillage: resolve(__dirname, 'orcvillage.html'),
        ale: resolve(__dirname, 'ale-to-empire.html'),
        hub: resolve(__dirname, 'index.html'),
        runebound: resolve(__dirname, 'runebound.html'),
        ...(previewGamesEnabled ? {
          godspit: resolve(__dirname, 'godspit.html'),
          lifesim: resolve(__dirname, 'lifesim.html'),
          adventurersguild: resolve(__dirname, 'adventurersguild.html'),
        } : {}),
      },
    },
  },
  server: {
    port: 5173,
    open: true,
  },
});
