// Rendered checks for the living establishment. Independent scenes run side by side in their own browser contexts.
// Needs the preview server and an isolated Chrome, exactly like ale.browser.mjs.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { fresh } from '../src/ale/business.ts';
import { upgrades } from '../src/ale/catalog.ts';

const chrome = process.env.ALE_CHROME ?? 'http://127.0.0.1:9342', origin = process.env.ALE_URL ?? 'http://127.0.0.1:4196';
const directory = process.env.ALE_SCREENSHOTS, key = 'idle-realms:ale-to-empire:v1';
const { webSocketDebuggerUrl } = await fetch(chrome + '/json/version').then(r => r.json());
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let request = 0;
const pending = new Map(), faults = new Map();
ws.onmessage = ({ data }) => {
  const p = JSON.parse(data), list = faults.get(p.sessionId);
  if (list && p.method === 'Runtime.exceptionThrown') list.push(p.params.exceptionDetails.exception?.description ?? p.params.exceptionDetails.text);
  if (list && p.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(p.params.type)) list.push(p.params.args.map(a => a.value ?? a.description).join(' '));
  if (list && p.method === 'Network.responseReceived' && p.params.response.status >= 400) list.push(p.params.response.status + ' ' + p.params.response.url);
  const entry = pending.get(p.id);
  if (!entry) return;
  pending.delete(p.id);
  if (p.error) entry.reject(new Error(p.error.message)); else entry.resolve(p.result);
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  pending.set(++request, { resolve, reject });
  ws.send(JSON.stringify({ id: request, method, params, sessionId }));
});

async function scene(name, { width = 1440, height = 900, ratio = 1, mobile = false, save }, run) {
  const { browserContextId } = await send('Target.createBrowserContext');
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const errors = [];
    faults.set(sessionId, errors);
    const cdp = (method, params) => send(method, params, sessionId);
    for (const domain of ['Page', 'Runtime', 'Network']) await cdp(domain + '.enable');
    await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: ratio, mobile });
    if (mobile) await cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 });
    const page = async expression => {
      const r = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
      return r.result.value;
    };
    const wait = async (expression, ms = 12000) => {
      for (const end = Date.now() + ms; Date.now() < end; await delay(30)) if (await page(expression)) return;
      throw new Error(name + ' timed out: ' + expression + '\n' + JSON.stringify(await page('window.aleDebug?.()')) + errors.join('\n'));
    };
    const tools = {
      cdp, page, wait, errors, look: () => page('aleDebug()'), read: () => page(`JSON.parse(localStorage.getItem('${key}'))`),
      click: selector => page(`(()=>{const b=document.querySelector(${JSON.stringify(selector)});if(!b||b.disabled)throw new Error('Unavailable: '+${JSON.stringify(selector)});b.click()})()`),
      ready: text => wait(`!document.querySelector('#interact').disabled&&document.querySelector('#interact').textContent.startsWith('${text}')`),
      open: async () => { await cdp('Page.navigate', { url: origin + '/ale-to-empire.html?ale-debug' });
        await wait('window.aleDebug&&document.querySelector("#loading").hidden'); },
      hold: async (letter, until) => {
        const input = { key: letter.toLowerCase(), code: 'Key' + letter, windowsVirtualKeyCode: letter.charCodeAt(0) };
        await cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...input });
        try { await wait(until, 6000); } finally { await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...input }); }
      },
      shot: async file => {
        if (!directory) return;
        await mkdir(directory, { recursive: true });
        await writeFile(directory + '/' + file + '.png', Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
      },
      // Records every distinct pose at animation-frame rate, so short clips cannot slip between polls.
      record: () => page(`(()=>{window.trace={merchant:[],guests:{}};const step=()=>{const d=aleDebug();
        if(trace.merchant.at(-1)!==d.pose.clip)trace.merchant.push(d.pose.clip);
        for(const g of d.guests){const t=trace.guests[g.key]??=[],e=g.mode+':'+g.clip;if(t.at(-1)!==e)t.push(e);}
        requestAnimationFrame(step)};step()})()`),
    };
    if (save) await cdp('Page.addScriptToEvaluateOnNewDocument', { source:
      `if(location.pathname.includes('ale-to-empire')&&!localStorage.getItem('${key}'))localStorage.setItem('${key}',${JSON.stringify(JSON.stringify(save))})` });
    await tools.open();
    await run(tools);
    assert.equal((await tools.look()).missing, 0);
    assert.deepEqual(errors, [], name);
    console.log('PASS ' + name);
  } finally { await send('Target.disposeBrowserContext', { browserContextId }); }
}

const all = Object.keys(upgrades);
const base = extra => ({ ...fresh(), intro: true, tutorial: 6, position: { x: 400, y: 200 }, time: 5, ...extra });
const inOrder = (trace, steps) => {
  let index = -1;
  for (const step of steps) {
    const next = trace.findIndex((entry, i) => i > index && entry.startsWith(step));
    assert.ok(next > index, step + ' missing from ' + trace.join(' '));
    index = next;
  }
};
const fits = t => t.page('document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+3');

const scenes = [
  scene('new game: walk behind the counter, pour, serve, full customer visit, one payment', {}, async t => {
    await t.wait('document.querySelector("#intro").open');
    await t.click('#start');
    await t.record();
    await t.hold('D', 'aleDebug().position.x>=386');
    await t.ready('Pour');
    await t.click('#interact');
    await t.wait('aleDebug().pose.clip.startsWith("pour-")');
    await t.shot('pouring-desktop');
    assert.equal((await t.read()).mugs.length, 0, 'stock moves only when the pour completes');
    await t.ready('Serve');
    assert.equal((await t.read()).mugs.length, 1);
    await t.click('#interact');
    await t.click('#interact').catch(() => {});
    await t.wait('aleDebug().pose.clip==="serve-south"');
    await t.shot('serving-desktop');
    await t.wait('aleDebug().guests[0].mode==="drinking"');
    await t.shot('drinking-desktop');
    await t.wait('trace.guests[1].at(-1)==="leaving:walk-west"');
    const s = await t.read(), trace = await t.page('trace');
    assert.equal(s.lifetime.served, 1);
    assert.equal(s.lifetime.revenue, (s.gold - 25 + s.till) * 100);
    inOrder(trace.guests[1], ['road:walk-west', 'joining:walk-north', 'queue:order-north', 'serving:pay-north', 'serving:receive-north',
      'stepping:walk', 'drinking:drink-south', 'exit-lane:walk', 'leaving:walk-west']);
    inOrder(trace.merchant, ['walk-east', 'pour-', 'serve-south', 'idle-south']);
  }),
  scene('walls, moving away cancels a pour, reload restores position and stock', { save: base({ mugs: [75], beer: 45, beerValue: 3300, upgrades: ['storage'] }) }, async t => {
    assert.equal((await t.look()).kegs, 3);
    await t.ready('Pour');
    await t.click('#interact');
    await t.hold('A', 'aleDebug().position.x<=300');
    await t.wait('document.querySelector("#message").textContent.includes("canceled")');
    assert.equal((await t.read()).mugs.length, 1);
    await t.hold('D', 'aleDebug().position.x>=400');
    await t.hold('S', 'aleDebug().position.y>=203');
    const input = { key: 's', code: 'KeyS', windowsVirtualKeyCode: 83 };
    await t.cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...input });
    await delay(400);
    const blocked = await t.look();
    await t.cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...input });
    assert.ok(blocked.position.y < 206 && blocked.pose.clip.startsWith('idle'), 'pushing the counter does not walk in place');
    await delay(3200);
    const at = (await t.look()).position;
    await t.open();
    const back = await t.look();
    assert.ok(Math.hypot(back.position.x - at.x, back.position.y - at.y) < 1);
    assert.equal(back.kegs, 3);
  }),
  scene('supplier, Stock panel, upgrade and stage change redraw the establishment', { save: base({ gold: 200, reputation: 40 }) }, async t => {
    await t.shot('stand-desktop');
    await t.click('[data-panel=build]');
    for (const id of all.slice(1)) await t.click(`[data-command="upgrade:${id}"]`);
    await t.shot('upgrades-desktop');
    await t.click('#close');
    await delay(300);
    await t.shot('stand-upgraded-desktop');
    await t.hold('A', 'aleDebug().position.x<=276');
    await t.hold('S', 'aleDebug().position.y>=350');
    await t.ready('Trade');
    await t.click('#interact');
    const before = await t.read();
    await t.shot('supplier-desktop');
    await t.click('[data-command=buy]');
    assert.equal((await t.read()).beer, before.beer + 20);
    await t.click('#close');
    await t.wait('aleDebug().kegs===2');
    await t.click('[data-panel=stock]');
    assert.ok(await t.page('document.querySelectorAll(".slot").length===11&&document.querySelector("#panel-content").innerText.includes("40 / 40")'));
    await t.shot('stock-desktop');
    await t.click('#close');
  }),
  scene('stage purchase keeps the merchant in place', { save: base({ gold: 300, reputation: 60, upgrades: all, mugs: [75, 75, 75], beer: 60, beerValue: 4500 }) }, async t => {
    await t.click('[data-panel=build]');
    await t.click('[data-command=tiki]');
    await t.click('#close');
    assert.ok(Math.abs((await t.look()).position.x - 400) < 1);
    assert.equal((await t.read()).stage, 'tiki');
    // Orders are random, so follow whatever the button offers until two customers are served.
    for (const end = Date.now() + 15000; (await t.read()).lifetime.served < 2 && Date.now() < end; await delay(60))
      await t.page('(()=>{const b=document.querySelector("#interact");if(!b.disabled)b.click()})()');
    assert.ok((await t.read()).lifetime.served >= 2);
    await t.wait('aleDebug().guests.some(g=>g.mode==="drinking")');
    await t.shot('tiki-upgraded-desktop');
  }),
  scene('v0.1 save opens, keeps its books and frees a blocked position', { save: base({ stage: 'tiki', position: { x: 385, y: 224 }, gold: 31, reputation: 57, upgrades: ['counter'] }) }, async t => {
    assert.deepEqual((await t.look()).position, { x: 296, y: 196 });
    const s = await t.read();
    assert.deepEqual([s.gold, s.reputation, s.stage], [31, 57, 'tiki']);
  }),
  scene('portrait phone: touch route, crisp scale, no overflow', { width: 390, height: 844, ratio: 3, mobile: true, save: base({ position: { x: 296, y: 196 }, stage: 'tiki', upgrades: all, beer: 70, beerValue: 5000 }) }, async t => {
    assert.ok(Number.isInteger((await t.look()).zoom));
    const box = await t.page('(()=>{const r=document.querySelector("[data-move=east]").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    await t.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [box] });
    await t.wait('aleDebug().position.x>=390');
    await t.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await t.ready('Pour');
    await t.click('#interact');
    await t.wait('!document.querySelector("#patience").hidden');
    assert.ok(await fits(t), 'portrait overflow');
    await t.shot('tiki-mobile');
    await t.click('[data-panel=stock]');
    await t.shot('stock-mobile');
    assert.ok(await t.page('document.querySelector("#panel").scrollWidth<=document.querySelector("#panel").clientWidth'));
    await t.click('#close');
    // Rotate without reloading.
    await t.cdp('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 3, mobile: true });
    await t.wait('Math.abs(document.querySelector("#world canvas").getBoundingClientRect().width-document.querySelector("#world").clientWidth)<=2');
    assert.ok(Number.isInteger((await t.look()).zoom) && await fits(t));
    await t.shot('tiki-landscape');
  }),
  scene('small phone and closed evening', { width: 360, height: 640, ratio: 2, mobile: true, save: base({ time: 164 }) }, async t => {
    await t.wait('document.querySelector("#hours").textContent==="Closed"');
    assert.ok(await fits(t), 'small phone overflow');
    await t.shot('night-mobile');
  }),
];
const results = await Promise.allSettled(scenes);
ws.close();
const failed = results.filter(r => r.status === 'rejected');
for (const f of failed) console.error('FAIL', f.reason);
if (failed.length) process.exitCode = 1;
