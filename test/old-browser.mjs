// Runs the fourteen Playwright suites written before the redesign, without
// making Playwright a dependency of this repository. Install it anywhere else:
//
//   mkdir ../pw && npm install --prefix ../pw playwright
//   npm run build && npx vite preview --port 4173
//   PLAYWRIGHT=../pw node test/old-browser.mjs http://localhost:4173 [http://other-build] [--only=deep,v17]
//
// It uses the Chrome already on the machine (RB_CHROME to choose another).
// Many of their checks describe screens and rules that have since changed, so
// they fail on every current build. Give two addresses, this build and
// production: what matters is whether the two differ. Exit code 1 if they do.
import { spawn } from 'node:child_process';
import { registerHooks } from 'node:module';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const here = fileURLToPath(import.meta.url);
if (process.env.OLD_SUITE_BASE) {
  // Inside a suite: hand it a Playwright that opens this machine's Chrome at the right address.
  const base = process.env.OLD_SUITE_BASE, entry = pathToFileURL(resolve(process.env.PLAYWRIGHT, 'node_modules/playwright/index.mjs')).href;
  const chrome = process.env.RB_CHROME || (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined);
  const source = `import { chromium as real } from ${JSON.stringify(entry)};
    const at = u => u.replace(/^http:\\/\\/localhost:4173\\/?$/, ${JSON.stringify(base + '/runebound.html')}).replace('http://localhost:4173', ${JSON.stringify(base)});
    const page = p => { const go = p.goto.bind(p); p.goto = (u, o) => go(at(u), o); return p; };
    const pages = x => { const make = x.newPage.bind(x); x.newPage = async (...a) => page(await make(...a)); return x; };
    export const chromium = { async launch() { const b = await real.launch({ headless: true, executablePath: ${JSON.stringify(chrome)} }), make = b.newContext.bind(b); pages(b); b.newContext = async (...a) => pages(await make(...a)); return b; } };`;
  registerHooks({ resolve: (s, c, next) => s === 'playwright' ? { url: 'data:text/javascript,' + encodeURIComponent(source), shortCircuit: true } : next(s, c) });
} else {
  const args = process.argv.slice(2), urls = args.filter(a => a.startsWith('http')).map(u => u.replace(/\/$/, '')), only = args.find(a => a.startsWith('--only='))?.slice(7).split(',');
  if (!urls.length || !existsSync(resolve(process.env.PLAYWRIGHT || '', 'node_modules/playwright'))) { console.error('Usage is at the top of this file: PLAYWRIGHT=<folder> and at least one address.'); process.exit(2); }
  const suites = ['era1', 'era2', 'ascension', 'townlife', 'boss', 'classes', 'regression', 'deep', 'road', 'gaps', 'v17', 'v20', 'bugrun', 'pets'].filter(s => !only || only.includes(s));
  const run = (suite, base) => new Promise(done => {
    let text = ''; const child = spawn(process.execPath, ['--import', pathToFileURL(here).href, resolve(here, '..', `${suite}.browser.mjs`)], { env: { ...process.env, PLAYWRIGHT: resolve(process.env.PLAYWRIGHT), OLD_SUITE_BASE: base } });
    const timer = setTimeout(() => child.kill(), 150_000);
    for (const s of [child.stdout, child.stderr]) s.on('data', d => { text += d; });
    child.on('close', () => { clearTimeout(timer); const lines = text.split('\n').map(l => l.trim());
      done({ passed: lines.filter(l => /^✓/.test(l)).length, failed: lines.filter(l => /^✗/.test(l)).map(l => l.replace(/[\d.,]+/g, '#')), stopped: lines.find(l => /Timeout \d+ms|strict mode|^\w*Error:/.test(l))?.slice(0, 90) || '' }); });
  });
  let differ = 0; const queue = [...suites];
  await Promise.all(Array.from({ length: 4 }, async () => { for (let s; (s = queue.shift());) {
    const [a, b] = await Promise.all(urls.slice(0, 2).map(u => run(s, u))), say = r => `${r.passed} pass, ${r.failed.length} fail${r.stopped ? `, stops at "${r.stopped}"` : ''}`;
    const same = !b || JSON.stringify(a) === JSON.stringify(b); if (!same) differ++;
    console.log(`${same ? b ? 'same     ' : '         ' : 'DIFFERENT'} ${s.padEnd(11)} ${say(a)}${same ? '' : `\n          against     ${say(b)}`}`);
  } }));
  process.exit(differ ? 1 : 0);
}
