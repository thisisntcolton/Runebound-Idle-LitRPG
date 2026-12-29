// Two devices, one account, one reset — in a real browser against the real
// API handlers and a real (throwaway) Postgres. Never point it at production:
// it refuses any database that is not on this machine.
//
//   npm run build
//   DATABASE_URL=postgres://…@127.0.0.1:5439/… SESSION_SECRET=… NODE_ENV=development \
//     PORT=4180 node --import ./test/register.mjs test/dev-server.mjs
//   (same variables) CDP_PORT=9224 node --import ./test/register.mjs test/runebound-reset.cdp.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { neon, closePool } from './neon-shim.mjs';
import { sessionCookie } from '../api/_lib/session.js';
import { ensureSchema } from '../api/_lib/db.js';
import { defaultState } from '../src/core/state.js';

const HOST = new URL(process.env.DATABASE_URL).hostname;
assert.ok(['127.0.0.1', 'localhost'].includes(HOST), 'local throwaway database only');
const BASE = process.env.RUNEBOUND_BASE || 'http://localhost:4180';
const SHOTS = process.env.SHOTS;
const USER = 'github:reset-e2e';
const sql = neon(process.env.DATABASE_URL);
await ensureSchema();
await sql`DELETE FROM users WHERE id = ${USER}`;
await sql`INSERT INTO users (id, provider, provider_id, display_name) VALUES (${USER}, 'github', 'x', 'Tester')`;

const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${process.env.CDP_PORT || 9224}/json/version`)).json();
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = m => {
  const d = JSON.parse(m.data);
  if (d.id) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.j(new Error(d.error.message)) : p.r(d.result); }
  else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
};
const send = (method, params = {}, sessionId) => new Promise((r, j) => { pending.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function device({ width, height, mobile = false, signedIn = true }) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable'); await s('Network.enable');
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await s('Emulation.setFocusEmulationEnabled', { enabled: true });
  if (signedIn) {
    const [name, value] = sessionCookie({ id: USER }).split(';')[0].split('=');
    await s('Network.setCookie', { name, value, url: BASE });
  }
  const ev = async expression => {
    const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expression, what = expression) => {
    for (let i = 0; i < 100; i++) { try { if (await ev(expression)) return; } catch { /* navigating */ } await sleep(100); }
    throw new Error(`timed out: ${what}`);
  };
  return {
    s, ev, until, close: () => send('Target.disposeBrowserContext', { browserContextId }),
    /** Seed the local save before the game's own code runs, then open it. */
    async open(save) {
      await s('Page.navigate', { url: `${BASE}/favicon.svg` }); await sleep(300);
      await ev(`localStorage.setItem('other-game','mine')${save ? `;localStorage.setItem('runebound-save-v1',${JSON.stringify(JSON.stringify(save))})` : ''}`);
      await s('Page.navigate', { url: `${BASE}/runebound.html` });
      await until(`document.querySelector('#main-panel')?.textContent.length > 50`);
      await sleep(1200);
    },
    local: () => ev(`JSON.parse(localStorage.getItem('runebound-save-v1'))`),
    modal: () => ev(`document.getElementById('modal-overlay').classList.contains('hidden') ? '' : document.getElementById('modal-window').innerText`),
    click: act => ev(`(()=>{const b=document.querySelector('#modal-overlay:not(.hidden) [data-act="${act}"]')||document.querySelector('[data-act="${act}"]');b.click()})()`),
    async type(text) { await ev(`document.getElementById('reset-phrase').focus()`); await s('Input.insertText', { text }); },
    async key(key, code) { for (const type of ['keyDown', 'keyUp']) await s('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: code }); },
    async shot(name) {
      if (!SHOTS) return;
      fs.mkdirSync(SHOTS, { recursive: true });
      const { data } = await s('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      fs.writeFileSync(`${SHOTS}/${name}.jpg`, Buffer.from(data, 'base64'));
    },
    /** Dismiss whatever the story has queued. */
    async quiet() { for (let i = 0; i < 12 && await this.modal(); i++) await this.click('close-modal').catch(() => {}); },
    async settings() { await ev(`location.hash='settings'`); await until(`document.querySelector('[data-act="reset-open"]')`); },
  };
}

const veteran = defaultState();
Object.assign(veteran, { gold: 91234, lifetimeGold: 9e6, shards: 40, ascensions: 2, lastSeen: Date.now() });
for (const s of Object.values(veteran.skills)) s.xp = 300000;
veteran.classId = 'rogue';
veteran.quests.completed = { status_awake: true };

let passed = 0;
const step = async (name, fn) => { await fn(); passed++; console.log(`  ok  ${name}`); };
const cloudSave = async () => (await sql`SELECT data FROM saves WHERE user_id = ${USER}`)[0]?.data;
const open = [];
try {
  const pc = await device({ width: 1440, height: 900 }); open.push(pc);
  const phone = await device({ width: 390, height: 844, mobile: true }); open.push(phone);

  await step('a signed-in device uploads its character', async () => {
    await pc.open(veteran);
    await pc.until(`document.body.innerText.length > 0`);
    for (let i = 0; i < 50 && !(await cloudSave()); i++) await sleep(100);
    assert.ok((await cloudSave()).shards >= 40);
    await pc.quiet();
  });
  await step('a second device picks the same character up', async () => {
    await phone.open(null);
    await phone.until(`JSON.parse(localStorage.getItem('runebound-save-v1')||'{}').shards >= 40`);
    await phone.quiet();
  });
  await step('the dialog cancels by Escape, by clicking away and by its button, and only arms on the phrase', async () => {
    await pc.settings();
    for (const leave of [() => pc.key('Escape', 27), () => pc.ev(`document.getElementById('modal-overlay').click()`), () => pc.click('close-modal')]) {
      await pc.click('reset-open');
      assert.match(await pc.modal(), /Reset Runebound progress/);
      await leave();
      assert.equal(await pc.modal(), '');
    }
    await pc.click('reset-open');
    assert.match(await pc.modal(), /resets your account/);
    assert.equal(await pc.ev(`document.getElementById('reset-go').disabled`), true);
    await pc.type('RESET'); assert.equal(await pc.ev(`document.getElementById('reset-go').disabled`), true);
    await pc.type(' RUNEBOUND'); assert.equal(await pc.ev(`document.getElementById('reset-go').disabled`), false);
    await pc.shot('reset-dialog-desktop');
    assert.ok((await cloudSave()).shards >= 40, 'nothing has happened yet');
  });
  await step('with the network down it reports failure and keeps everything', async () => {
    await pc.s('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await pc.click('reset-confirm');
    await pc.until(`/still has your progress/.test(document.getElementById('reset-error').textContent)`);
    assert.ok((await pc.local()).shards >= 40);
    assert.ok((await cloudSave()).shards >= 40);
    await pc.s('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  });
  await step('online again, the reset goes through and the game starts over', async () => {
    await pc.s('Page.reload'); await sleep(2500);
    assert.doesNotMatch(await pc.modal(), /Two Timelines/, 'reloading is not a save conflict');
    await pc.quiet();
    await pc.settings(); await pc.click('reset-open'); await pc.type('reset runebound');
    await pc.ev(`window.__old = true`);
    await pc.click('reset-confirm');
    await pc.until(`!window.__old && document.querySelector('#main-panel')?.textContent.length > 50`, 'a fresh page');
    await sleep(1500);
    const save = await pc.local();
    assert.equal(save.gold, 0); assert.equal(save.shards, 0); assert.equal(save.ascensions, 0);
    assert.equal(save.skills.mining.xp, 0); assert.equal(save.town.plots.length, 9);
    assert.ok(save.log.some(l => /Welcome, Adventurer/.test(l.text)), 'greeted as a new player');
    assert.equal(await pc.ev(`localStorage.getItem('other-game')`), 'mine');
    assert.equal((await cloudSave()).shards, 0);
    assert.equal((await sql`SELECT 1 FROM leaderboard WHERE user_id = ${USER} AND shards > 0`).length, 0);
    await pc.shot('fresh-game-after-reset');
  });
  await step('reloading stays fresh', async () => {
    await pc.s('Page.reload'); await sleep(2500);
    assert.equal((await pc.local()).shards, 0);
  });
  await step('the other device cannot put the old character back', async () => {
    assert.ok((await phone.local()).shards >= 40);
    await phone.s('Page.reload');
    await phone.until(`/You started over/.test(document.getElementById('modal-window').innerText)`);
    await phone.shot('stale-device-phone');
    assert.equal((await cloudSave()).shards, 0);
    await phone.click('cloud-use-remote');
    await sleep(500);
    assert.equal((await phone.local()).shards, 0);
    assert.equal((await cloudSave()).shards, 0);
  });
  await step('the dialog fits a phone', async () => {
    await phone.quiet(); await phone.settings(); await phone.click('reset-open');
    const fit = await phone.ev(`(()=>{const w=document.getElementById('modal-window'),r=w.getBoundingClientRect(),b=document.getElementById('reset-go');b.scrollIntoView();const q=b.getBoundingClientRect();return {left:r.left,right:r.right,inner:innerWidth,overflow:w.scrollWidth-w.clientWidth,reach:q.bottom<=innerHeight+1&&q.top>=0}})()`);
    assert.ok(fit.left >= 0 && fit.right <= fit.inner && fit.overflow <= 1 && fit.reach, JSON.stringify(fit));
    await phone.ev(`document.getElementById('modal-window').scrollTop=0`);
    await phone.shot('reset-dialog-phone');
  });
  await step('signed out, only this device is reset', async () => {
    const guest = await device({ width: 1024, height: 768, signedIn: false }); open.push(guest);
    await guest.open(veteran); await guest.quiet(); await guest.settings(); await guest.click('reset-open');
    assert.match(await guest.modal(), /this device only/);
    await guest.type('RESET RUNEBOUND'); await guest.ev(`window.__old = true`); await guest.click('reset-confirm');
    await guest.until(`!window.__old && document.querySelector('#main-panel')?.textContent.length > 50`);
    await sleep(800);
    assert.equal((await guest.local()).shards, 0);
  });
  await step('no page errors', async () => assert.deepEqual(errors, []));
  console.log(`\n${passed}/10 passed`);
} catch (e) { console.error(`\nFAILED after ${passed} steps:`, e, errors); process.exitCode = 1; }
finally {
  for (const d of open) await d.close().catch(() => {});
  await sql`DELETE FROM users WHERE id = ${USER}`;
  await closePool(); ws.close();
}
