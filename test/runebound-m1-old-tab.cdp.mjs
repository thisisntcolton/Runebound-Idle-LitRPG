// A page from the release before Milestone 1, left open, sharing an account
// with a page from this one. Real browser, real API code, throwaway database.
//
//   NEW_BASE  this build's test/dev-server.mjs      (default http://localhost:4180)
//   OLD_BASE  the same server run from production   (default http://localhost:4181)
//   plus DATABASE_URL, SESSION_SECRET, CDP_PORT and SHOTS as in runebound-reset.cdp.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { neon, closePool } from './neon-shim.mjs';
import { sessionCookie } from '../api/_lib/session.js';
import { ensureSchema } from '../api/_lib/db.js';
import { defaultState } from '../src/core/state.js';
import { PROJECTS } from '../src/data/districts.js';

assert.ok(['127.0.0.1', 'localhost'].includes(new URL(process.env.DATABASE_URL).hostname), 'local throwaway database only');
const NEW = process.env.NEW_BASE || 'http://localhost:4180', OLD = process.env.OLD_BASE || 'http://localhost:4181';
const USER = 'github:m1-old-tab', SHOTS = process.env.SHOTS, sql = neon(process.env.DATABASE_URL), KEY = 'runebound-save-v1';
await ensureSchema(); await sql`DELETE FROM users WHERE id = ${USER}`;
await sql`INSERT INTO users (id, provider, provider_id, display_name) VALUES (${USER}, 'github', 'y', 'Tester')`;
const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${process.env.CDP_PORT || 9224}/json/version`)).json();
const ws = new WebSocket(webSocketDebuggerUrl); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const pending = new Map(), errors = [];
ws.onmessage = m => { const d = JSON.parse(m.data);
  if (d.id) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.j(new Error(d.error.message)) : p.r(d.result); }
  else if (d.method === 'Runtime.exceptionThrown') errors.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const send = (method, params = {}, sessionId) => new Promise((r, j) => { pending.set(++id, { r, j }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function device(base, width, height) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable'); await s('Network.enable');
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await s('Emulation.setFocusEmulationEnabled', { enabled: true });
  const [name, value] = sessionCookie({ id: USER }).split(';')[0].split('='); await s('Network.setCookie', { name, value, url: base });
  const ev = async expression => { const r = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  const until = async (e, what = e) => { for (let i = 0; i < 100; i++) { try { if (await ev(e)) return; } catch { /* navigating */ } await sleep(100); } throw new Error(`timed out: ${what}`); };
  const d = { ev, until, close: () => send('Target.disposeBrowserContext', { browserContextId }),
    local: () => ev(`JSON.parse(localStorage.getItem('${KEY}'))`),
    modal: () => ev(`document.getElementById('modal-overlay').classList.contains('hidden') ? '' : document.getElementById('modal-window').innerText`),
    async quiet() { for (let i = 0; i < 12 && await d.modal(); i++) await ev(`document.querySelector('#modal-overlay [data-act="close-modal"]')?.click()`); },
    async open(save) {
      await s('Page.navigate', { url: `${base}/favicon.svg` }); await sleep(300);
      if (save) await ev(`localStorage.setItem('${KEY}',${JSON.stringify(JSON.stringify(save))})`);
      await s('Page.navigate', { url: `${base}/runebound.html` }); await until(`document.querySelector('#main-panel')?.textContent.length > 50`); await sleep(1500);
    },
    async reload() { await s('Page.reload'); await sleep(2500); await d.quiet(); },
    async sync() { await d.quiet(); await ev(`location.hash='settings'`); await until(`document.querySelector('[data-act="cloud-sync"]')`); await sleep(5500); await ev(`document.querySelector('[data-act="cloud-sync"]').click()`); await sleep(1500); },
    async shot(n) { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(`${SHOTS}/${n}.jpg`, Buffer.from((await s('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).data, 'base64')); } };
  return d;
}
const cloud = async () => (await sql`SELECT data FROM saves WHERE user_id = ${USER}`)[0]?.data;
const civic = s => [s.town.projects, s.town.warehouse, s.town.plots.map(p => [p.owned, p.building, p.order || null]), ['pr_emberforge_cinder_iron', 'pr_emberforge_ember_steel', 'pr_bridge_caravan_frame'].map(i => s.inventory[i])];
const lot = (building, level = 1, stock = {}) => ({ owned: true, building, level, stock, progress: 0 });

/** Before the update: nine plots. After: the Quarter, with work under way. */
function player(quarter) {
  const s = defaultState();
  Object.assign(s, { era: 2, ending: 'broken', ascensions: 5, shards: 60, gold: 3e7, lifetimeGold: 9e8, classId: 'rogue', lastSeen: Date.now() });
  for (const k of Object.values(s.skills)) k.xp = 2e7;
  s.quests.completed = { status_awake: true }; s.town.unlocked = true; s.repo = { ...s.repo, nextAt: 1e15 };
  s.town.plots = Array.from({ length: quarter ? 12 : 9 }, (_, i) => i ? { owned: i >= 9, building: null, level: 0, stock: {}, progress: 0 } : lot('smithy', 3, { steel_bar: 500 }));
  s.town.staff = { a: { id: 'a', name: 'Worker', icon: '🧑‍🌾', trait: 'charming', skill: 3, wage: 20, assigned: 0 } };
  if (!quarter) { delete s.town.projects; delete s.town.warehouse; return s; }
  s.town.projects = { ...Object.fromEntries(['freehold_charter', 'cinderworks_gate'].map(i => [i, { given: { ...PROJECTS.find(p => p.id === i).needs }, doneAt: 1 }])), great_warehouse: { given: { gold: 777 }, doneAt: null } };
  Object.assign(s.town.plots[0], { order: 'caravan_frame', stock: { pr_emberforge_ember_steel: 400, elder_log: 600, steel_bar: 500 } });
  s.town.plots[9] = lot('pr_town_hall'); s.town.plots[10] = lot('pr_warehouse'); s.town.plots[11] = lot('inn', 2);
  s.town.warehouse = { stock: { coal: 40, pr_emberforge_ember_steel: 25 }, keep: { coal: 5 }, routes: { 1: { on: true, shifts: 100 } }, collect: true };
  Object.assign(s.inventory, { pr_emberforge_cinder_iron: 500, pr_emberforge_ember_steel: 12, pr_bridge_caravan_frame: 7, coal: 30 });
  return s;
}
let passed = 0; const step = async (name, fn) => { await fn(); passed++; console.log(`  ok  ${name}`); };
const open = [];
try {
  const pc = await device(NEW, 1440, 900), old = await device(OLD, 390, 844); open.push(pc, old);
  await step('the old tab syncs an ordinary nine-plot town', async () => {
    await old.open(player(false)); for (let i = 0; i < 50 && !await cloud(); i++) await sleep(100);
    assert.equal((await cloud()).town.plots.length, 9);
  });
  await step('the updated page takes that town over and loses nothing', async () => {
    await pc.open(null); await pc.until(`JSON.parse(localStorage.getItem('${KEY}')||'{}').shards >= 60`);
    const s = await pc.local(); assert.equal(s.town.plots.length, 9); assert.equal(s.town.plots[0].building, 'smithy'); assert.deepEqual(s.town.projects, {}); await pc.quiet();
  });
  let want;
  await step('it builds the Quarter and syncs twelve plots', async () => {
    const s = { ...player(true), resetEpoch: 0 };
    await pc.ev(`(()=>{window.addEventListener('beforeunload',()=>localStorage.setItem('${KEY}',${JSON.stringify(JSON.stringify(s))}))})()`);
    await pc.reload(); await pc.sync(); const c = await cloud(); assert.equal(c.town.plots.length, 12); want = civic(c); assert.equal(want[0].great_warehouse.given.gold, 777);
    await pc.shot('new-page');
  });
  await step('the old tab, still on nine plots, cannot save over it: it must choose', async () => {
    await old.sync(); assert.equal((await cloud()).town.plots.length, 12);
    assert.match(await old.modal(), /Timelines|Two/i); await old.shot('old-tab-asked');
    assert.deepEqual(civic(await cloud()).slice(0, 2), want.slice(0, 2));
  });
  await step('the updated page says what each town has, at every size', async () => {
    for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) {
      const d = await device(NEW, w, h); open.push(d); await d.open(player(false)); await d.until(`/Two Timelines/.test(document.getElementById('modal-window').innerText)`);
      const text = await d.modal(); assert.match(text, /4 buildings on 4 parcels/); assert.match(text, /1 building on 1 parcel/);
      assert.match(text, /Only in this save: The Merchant Quarter, the Town Hall, the Warehouse, The Cinderworks Gate, 3 more parcels, 3 more buildings/); assert.equal(text.match(/Only in this save/g).length, 1);
      const fit = await d.ev(`(()=>{const m=document.getElementById('modal-window'),r=m.getBoundingClientRect(),b=m.querySelector('[data-act="cloud-use-local"]');b.scrollIntoView();const q=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&m.scrollWidth<=m.clientWidth+1&&q.bottom<=innerHeight+1&&q.top>=0})()`);
      assert.ok(fit, `${w}px: both choices can be reached`); await d.ev(`document.getElementById('modal-window').scrollTop=0`); await d.shot(`two-timelines-${w}`); await d.close();
    }
    assert.deepEqual(civic(await cloud()), want, 'asking changed nothing');
  });
  await step('taking the newer town, the old page shows every screen without an error', async () => {
    await old.ev(`document.querySelector('[data-act="cloud-use-remote"]').click()`); await sleep(1500); await old.quiet();
    assert.equal((await old.local()).town.plots.length, 12);
    const views = 'town home square table gate pets casino character equipment inventory look achievements skills class ascension combat rifts road abilities wastes journal codex leaderboard settings skill:mining skill:smithing'.split(' ');
    for (const v of views) { await old.ev(`location.hash=${JSON.stringify(v)}`); await sleep(250); assert.ok(await old.ev(`document.querySelector('#main-panel').textContent.length > 20`), v); }
    await old.ev(`location.hash='town'`); await sleep(300);
    for (const i of [0, 8, 9, 10, 11]) if (await old.ev(`!!document.querySelector('[data-act="select-plot"][data-plot="${i}"]')`)) { await old.ev(`document.querySelector('[data-act="select-plot"][data-plot="${i}"]').click()`); await sleep(200); }
    await old.shot('old-tab-town'); assert.deepEqual(errors, []);
  });
  await step('it plays on, syncs back, and the Quarter is whole', async () => {
    await sleep(3000); await old.sync(); const c = await cloud(); assert.deepEqual(civic(c), want);
    await pc.reload(); if (/Timelines/i.test(await pc.modal())) await pc.ev(`document.querySelector('[data-act="cloud-use-remote"]').click()`);
    await sleep(1500); const s = await pc.local(); assert.deepEqual(civic(s).slice(0, 3), want.slice(0, 3));
  });
  await step('a reset on the updated page is final for the old one', async () => {
    await pc.quiet(); await pc.ev(`location.hash='settings'`); await pc.until(`document.querySelector('[data-act="reset-open"]')`);
    await pc.ev(`document.querySelector('[data-act="reset-open"]').click()`); await pc.ev(`(()=>{const i=document.getElementById('reset-phrase');i.value='RESET RUNEBOUND';i.dispatchEvent(new Event('input',{bubbles:true}));window.__old=1})()`);
    await pc.ev(`document.querySelector('[data-act="reset-confirm"]').click()`); await pc.until(`!window.__old && document.querySelector('#main-panel')?.textContent.length > 50`, 'a fresh page');
    await sleep(1000); assert.ok((await cloud()).town.plots.length <= 9); await old.reload().catch(() => {}); await sleep(800);
    const c = await cloud(); assert.equal(c.shards, 0); assert.ok(c.town.plots.length <= 9); assert.deepEqual(c.town.projects, {});
  });
  await step('no page errors on either', async () => assert.deepEqual(errors, []));
  console.log(`\n${passed}/9 passed`);
} catch (e) { console.error(`\nFAILED after ${passed} steps:`, e, errors); process.exitCode = 1; }
finally { for (const d of open) await d.close().catch(() => {}); await sql`DELETE FROM users WHERE id = ${USER}`; await closePool(); ws.close(); }
