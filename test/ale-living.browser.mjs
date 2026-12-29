// Rendered checks for the living establishment and the business systems. Independent scenes run side by side in their own browser contexts.
// Needs the preview server and an isolated Chrome, exactly like ale.browser.mjs.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { fresh } from '../src/ale/business.ts';
import { fastClock } from './ale-clock.mjs';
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

async function scene(name, { width = 1440, height = 900, ratio = 1, mobile = false, save, speed = 1 }, run) {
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
      // A real mouse press, so hit testing and event order count.
      mouse: async selector => {
        const box = await page(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
        if (mobile) for (const [type, points] of [['touchStart', [box]], ['touchEnd', []]]) await cdp('Input.dispatchTouchEvent', { type, touchPoints: points });
        else for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, ...box, button: 'left', clickCount: 1 });
        await delay(70);
      },
      key: async (key, code, keyCode) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: keyCode }); await delay(40); },
      menu: () => page(`(()=>{const p=document.querySelector('#panel');return p.hidden?'':document.querySelector('#panel-title').textContent})()`),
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
    if (speed > 1) await cdp('Page.addScriptToEvaluateOnNewDocument', { source: fastClock(speed) });
    if (save) await cdp('Page.addScriptToEvaluateOnNewDocument', { source:
      `if(location.pathname.includes('ale-to-empire')&&!localStorage.getItem('${key}'))localStorage.setItem('${key}',${JSON.stringify(JSON.stringify(save))})` });
    await tools.open();
    await run(tools);
    assert.equal((await tools.look()).missing, 0);
    // The site has no favicon; a new browser asks for one once.
    assert.deepEqual(errors.filter(error => !error.endsWith('/favicon.ico')), [], name);
    console.log('PASS ' + name);
  } finally { await send('Target.disposeBrowserContext', { browserContextId }); }
}

const all = Object.keys(upgrades);
const base = extra => ({ ...fresh(), intro: true, tutorial: 6, position: { x: 400, y: 200 }, time: 5, lifetime: { ...fresh().lifetime, served: 12 }, ...extra });
const shelf = (ale, rolls = 0, pretzel = 0) => ({ ale: { units: ale, value: ale * 75 }, rolls: { units: rolls, value: rolls * 50 }, pretzel: { units: pretzel, value: pretzel * 80 } });
const bartender = { job: 'bartender', rota: true, paidDay: 0 };
const inOrder = (trace, steps) => {
  let index = -1;
  for (const step of steps) {
    const next = trace.findIndex((entry, i) => i > index && entry.startsWith(step));
    assert.ok(next > index, step + ' missing from ' + trace.join(' '));
    index = next;
  }
};
const fits = t => t.page('document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+3');
const menus = { supply: 'Supplier', build: 'Business upgrades', stock: 'Stock', staff: 'Staff', books: 'Business ledger', settings: 'Settings' };
/** Cash and stock explained by the ledger, in hundredths of gold. */
const balanced = (s, start) => {
  const l = s.lifetime, value = [...Object.values(s.pantry), ...s.batches, ...Object.values(s.stock)].reduce((sum, h) => sum + h.value, 0) + s.mugs.reduce((a, b) => a + b.cost, 0);
  assert.equal(s.gold * 100, start.gold * 100 + l.revenue - s.till * 100 - l.purchases - l.wages - l.capital, 'cash');
  assert.equal(value, start.stock + l.purchases - l.goods, 'stock');
};

async function everyMenu(t) {
  for (const [id, title] of Object.entries(menus)) {
    await t.mouse(`[data-panel=${id}]`);
    assert.equal(await t.menu(), title);
    assert.equal(await t.page('document.querySelectorAll("[aria-expanded=true]").length'), 1);
    await t.mouse(`[data-panel=${id}]`);
    assert.equal(await t.menu(), '', title + ' closes from its own button');
    await t.mouse(`[data-panel=${id}]`);
    await t.mouse('#close');
    assert.equal(await t.menu(), '', title + ' closes from the cross');
    await t.mouse(`[data-panel=${id}]`);
    await t.key('Escape', 'Escape', 27);
    assert.equal(await t.menu(), '', title + ' closes on Escape');
    await t.mouse(`[data-panel=${id}]`);
    await delay(380);
    const books = JSON.stringify((await t.read()).lifetime), work = (await t.look()).work.length;
    // On a phone a tall sheet can cover the counter controls, so press the first one still in view.
    const outside = await t.page(`['#hours','#interact','h1'].find(q=>{const r=document.querySelector(q).getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit&&!hit.closest('#panel')})`);
    await t.mouse(outside);
    assert.equal(await t.menu(), '', title + ' closes from outside at ' + outside);
    assert.equal(await t.page('document.querySelector("#hours").textContent'), 'Open', 'the dismissing press does nothing else');
    assert.equal(JSON.stringify((await t.read()).lifetime), books);
    assert.equal((await t.look()).work.length, work);
  }
  await t.mouse('[data-panel=supply]');
  for (const [id, title] of Object.entries(menus).slice(1)) { await t.mouse(`[data-panel=${id}]`); assert.equal(await t.menu(), title, 'switches directly'); }
  // Closed menus give the controls back at once.
  await t.key('Escape', 'Escape', 27);
}

const scenes = [
  scene('menus, mouse: toggle, cross, Escape, outside press, direct switching, controls restored', { save: base({ stock: shelf(20, 10, 10) }) }, async t => {
    await everyMenu(t);
    const { x } = (await t.look()).position;
    await t.hold('A', 'aleDebug().position.x<' + (x - 30));
    await delay(120);
    const rest = (await t.look()).position.x;
    await delay(200);
    assert.equal((await t.look()).position.x, rest, 'no key sticks');
    // A key held while a menu opens does not carry on moving afterwards.
    await t.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'd', code: 'KeyD', windowsVirtualKeyCode: 68 });
    await t.mouse('[data-panel=stock]');
    const paused = (await t.look()).position.x;
    await delay(250);
    assert.equal((await t.look()).position.x, paused);
    await t.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'd', code: 'KeyD', windowsVirtualKeyCode: 68 });
    await t.mouse('[data-panel=settings]');
    await t.click('[data-command=reset]');
    assert.ok(await t.page('document.querySelector("#confirm").open'));
    const saved = await t.read();
    await t.key('Escape', 'Escape', 27);
    await t.wait('!document.querySelector("#confirm").open');
    assert.equal((await t.read()).gold, saved.gold, 'Escape keeps the save');
    assert.equal(await t.menu(), 'Settings');
  }),
  scene('menus, touch: the same on a phone', { width: 390, height: 844, ratio: 2, mobile: true, save: base({ stock: shelf(20, 10, 10) }) }, async t => {
    await everyMenu(t);
    await t.mouse('[data-panel=staff]');
    assert.ok(await t.page('(()=>{const p=document.querySelector("#panel").getBoundingClientRect(),n=document.querySelector(".toolbar").getBoundingClientRect();return p.bottom<=n.top&&p.top>=0&&p.right<=innerWidth})()'), 'the menu bar stays free');
    await t.shot('staff-mobile');
    await t.mouse('[data-panel=staff]');
    assert.ok(await fits(t), 'portrait overflow');
  }),
  scene('new game: one press takes the order, pours, serves and is paid once', {}, async t => {
    await t.wait('document.querySelector("#intro").open');
    await t.click('#start');
    await t.record();
    await t.hold('D', 'aleDebug().position.x>=386');
    await t.ready('Serve');
    await t.shot('first-order-desktop');
    const presses = await t.page('(()=>{const b=document.querySelector("#interact");let n=0;for(let i=0;i<20;i++){if(!b.disabled)n++;b.click()}return n})()');
    assert.equal(presses, 1, 'the button locks after one press');
    await t.wait('aleDebug().pose.clip.startsWith("pour-")');
    await t.shot('pouring-desktop');
    assert.equal((await t.read()).mugs.length, 0, 'stock moves only when the pour completes');
    await t.wait('aleDebug().pose.clip==="serve-south"');
    await t.shot('serving-desktop');
    const key = await t.page('aleDebug().guests.find(g=>g.mode==="serving").key');
    await t.wait(`aleDebug().guests.find(g=>g.key===${key})?.mode==="drinking"`);
    await t.shot('drinking-desktop');
    await t.ready('Collect');
    await t.click('#interact');
    await t.wait(`trace.guests[${key}].at(-1).startsWith("leaving:walk-")`);
    const s = await t.read(), trace = await t.page('trace');
    assert.equal(s.lifetime.served, 1);
    balanced(s, { gold: 25, stock: 1500 });
    inOrder(trace.guests[key], ['road:walk-west', 'joining:walk-', 'queue:order-north', 'serving:pay-north', 'serving:receive-north',
      'stepping:walk', 'drinking:drink-south', 'leaving:walk-']);
    inOrder(trace.merchant, ['walk-east', 'pour-', 'serve-south', 'idle-south']);
  }),
  scene('people use the road both ways while nobody is ordering, and a pause adds no customers', { save: base({ open: false }) }, async t => {
    const ways = await t.page(`new Promise(done=>{const seen=new Set();const end=performance.now()+7000;(function look(){for(const g of aleDebug().guests)if(g.moving)seen.add(g.direction);
      performance.now()<end?requestAnimationFrame(look):done([...seen].sort())})()})`);
    assert.deepEqual(ways, [-1, 1]);
    assert.equal((await t.look()).guests.filter(g => g.role === 'customer').length, 0);
    await t.shot('road-desktop');
    await t.click('[data-panel=stock]');
    const before = await t.look();
    await delay(2500);
    assert.deepEqual((await t.look()).guests, before.guests, 'everything holds still in a menu');
    await t.click('#close');
    await delay(100);
    assert.ok((await t.look()).guests.length <= before.guests.length + 1);
  }),
  scene('walls, stepping away puts an order back, reload restores position and stock', { save: base({ mugs: [{ product: 'ale', cost: 75 }], stock: shelf(45), upgrades: ['storage'] }) }, async t => {
    assert.equal((await t.look()).kegs, 3);
    await t.ready('Fill');
    await t.click('#interact');
    await t.hold('A', 'aleDebug().position.x<=300');
    await t.wait('document.querySelector("#message").textContent.includes("stepped away")');
    assert.equal((await t.read()).mugs.length, 1);
    await t.hold('D', 'aleDebug().position.x>=400');
    await t.hold('S', 'aleDebug().position.y>=199'); // The last step before the counter depends on frame timing.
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
  scene('supplier sells all three goods, the counter shows them, and the menu can drop one', { save: base({ gold: 60, reputation: 0, lifetime: { ...fresh().lifetime, served: 3 }, position: { x: 275, y: 350 } }) }, async t => {
    const plates = p => p.props.filter(id => id.endsWith('empty_wooden_plate')).length;
    assert.equal(plates(await t.look()), 2);
    await t.ready('Trade');
    await t.click('#interact');
    for (const id of ['ale', 'rolls', 'pretzel']) await t.click(`[data-command="buy:${id}"]`);
    const s = await t.read();
    assert.deepEqual([s.gold, s.stock.ale.units, s.stock.rolls, s.stock.pretzel], [60 - 28, 40, { units: 10, value: 500 }, { units: 10, value: 800 }]);
    assert.equal(s.today.purchases, 2800);
    assert.ok(await t.page(`document.querySelector('[data-command="buy:ale"]').disabled`), 'no room for more ale');
    await t.shot('supplier-desktop');
    await t.click('#close');
    await delay(100);
    const stand = await t.look();
    assert.equal(plates(stand), 0);
    assert.ok(stand.props.some(id => id.endsWith('bread_rolls')) && stand.props.some(id => id.endsWith('pretzel')));
    await t.click('[data-panel=stock]');
    await t.click('[data-command="menu:pretzel"]');
    assert.equal((await t.read()).menu.pretzel, false);
    await t.shot('stock-desktop');
  }),
  scene('mixed orders are eaten and drunk, and every book balances', { speed: 6, save: base({ gold: 40, stage: 'tiki', reputation: 30, upgrades: ['counter', 'seating'], stock: shelf(60, 40, 40), lifetime: { ...fresh().lifetime } }) }, async t => {
    let mixed = false, eating = false;
    for (const end = Date.now() + 45000; Date.now() < end && !(mixed && eating && (await t.read()).lifetime.served >= 6); await delay(40)) {
      await t.page('(()=>{const b=document.querySelector("#interact");if(!b.disabled&&!/Fill/.test(b.textContent))b.click();const p=document.querySelector("#panel");if(!p.hidden)document.querySelector("#close").click()})()');
      const { guests } = await t.look();
      mixed ||= guests.some(g => g.order && Object.keys(g.lines).length > 1);
      eating ||= guests.some(g => g.mode === 'drinking' && (g.lines.rolls || g.lines.pretzel) && /^(order|idle)/.test(g.clip));
    }
    assert.ok(mixed, 'a mixed order'); assert.ok(eating, 'food is eaten without a mug');
    balanced(await t.read(), { gold: 40, stock: 60 * 75 + 40 * 50 + 40 * 80 });
    await t.click('[data-panel=books]');
    await t.shot('ledger-desktop');
  }),
  scene('hire a bartender, watch the shift, pay one wage a day, report and rollover', { speed: 5, save: base({ gold: 60, stock: shelf(40, 20, 20), lifetime: { ...fresh().lifetime, served: 12 }, position: { x: 296, y: 196 } }) }, async t => {
    const stock = 40 * 75 + 20 * 50 + 20 * 80;
    await t.click('[data-panel=staff]');
    await t.shot('staff-desktop');
    await t.click('[data-command=hire]');
    assert.equal((await t.read()).gold, 40);
    await t.click('#close');
    await t.wait('aleDebug().staff.duty==="arriving"');
    assert.equal((await t.read()).gold, 35, 'the wage is taken as the shift starts');
    await t.page(`(()=>{window.duties=[];const step=()=>{const d=aleDebug().staff,e=d.duty+':'+d.clip;if(duties.at(-1)!==e)duties.push(e);requestAnimationFrame(step)};step()})()`);
    await t.wait('duties.some(d=>d.startsWith("serving:serve-south"))', 40000);
    await t.shot('bartender-desktop');
    await t.wait('document.querySelector("#panel-title").textContent==="End of day"&&!document.querySelector("#panel").hidden', 60000);
    await t.shot('day-report-desktop');
    const day = await t.read(), duties = await t.page('duties');
    assert.ok(day.lifetime.served > 12, 'served without the owner');
    assert.equal(day.lifetime.wages, 500);
    assert.equal(day.history.at(-1).wages, 500);
    assert.ok(day.history.at(-1).closing.inventory > 0);
    balanced(day, { gold: 60, stock });
    for (const seen of ['arriving:walk-', 'idle:idle-', 'preparing:', 'serving:serve-south', 'leaving:walk-', 'home']) assert.ok(duties.some(d => d.startsWith(seen)), seen + ' in ' + [...new Set(duties)]);
    await t.click('[data-command=rota]');
    await t.click('#close');
    await delay(500);
    assert.equal((await t.read()).lifetime.wages, 500, 'a day off costs nothing');
  }),
  scene('closing the stand keeps the line and lets nobody new join', { save: base({ stock: shelf(40, 10, 10), staff: [{ ...bartender, paidDay: 1 }], position: { x: 296, y: 196 } }) }, async t => {
    await t.wait('aleDebug().guests.some(g=>g.mode==="queue")', 40000);
    const { served } = (await t.read()).lifetime;
    await t.mouse('#hours');
    assert.equal((await t.read()).open, false);
    await t.wait(`JSON.parse(localStorage.getItem('${key}')).lifetime.served>${served}`, 20000);
    await t.wait('!aleDebug().guests.some(g=>["joining","queue"].includes(g.mode))', 20000);
    assert.equal((await t.read()).lifetime.missed, 0);
    await t.mouse('#hours');
    assert.equal((await t.read()).open, true);
  }),
  scene('upgrades and stage change redraw the establishment and keep the merchant in place', { save: base({ gold: 400, reputation: 60, stock: shelf(40, 12, 12) }) }, async t => {
    await t.shot('stand-desktop');
    await t.click('[data-panel=build]');
    for (const id of all.filter(id => id !== 'brewery')) await t.click(`[data-command="upgrade:${id}"]`);
    await t.shot('upgrades-desktop');
    await t.click('#close');
    await delay(300);
    await t.shot('stand-upgraded-desktop');
    await t.click('[data-panel=build]');
    assert.ok(await t.page('document.querySelector("[data-command=\'upgrade:brewery\']").disabled'), 'the station waits for the Tiki Bar');
    await t.click('[data-command=expand]');
    await t.click('#close');
    assert.ok(Math.abs((await t.look()).position.x - 400) < 1);
    const s = await t.read();
    assert.deepEqual([s.stage, s.today.capital], ['tiki', (400 - s.gold) * 100]);
    await delay(300);
    await t.shot('tiki-upgraded-desktop');
  }),
  scene('a v0.2 save opens, migrates once, keeps its books and a copy of the original', { save: {
    version: 1, position: { x: 385, y: 224 }, stage: 'tiki', day: 2, time: 40, open: true, gold: 31, beer: 12, beerValue: 900, mugs: [75, 75], till: 6, reputation: 57,
    xp: { Hospitality: 116, Commerce: 87, Brewing: 70, Management: 44 }, upgrades: ['counter'], lifetime: { revenue: 9100, goods: 3000, expenses: 9900, served: 29 },
    today: { revenue: 0, goods: 0, expenses: 0, served: 0 }, history: [{ day: 1, revenue: 9100, goods: 3000, expenses: 9900, served: 29 }], lastOrder: 41, tutorial: 6, intro: true, reducedMotion: false, lastSeen: 1766300000000 } }, async t => {
    assert.deepEqual((await t.look()).position, { x: 296, y: 196 }, 'a blocked position is freed');
    await t.wait(`JSON.parse(localStorage.getItem('${key}')).version===3`);
    const s = await t.read();
    assert.deepEqual([s.gold, s.reputation, s.stage, s.till, s.stock.ale, s.mugs, s.lifetime.revenue, s.lifetime.capital, s.lastOrder], [31, 57, 'tiki', 6, { units: 12, value: 900 }, [75, 75].map(cost => ({ product: 'ale', cost })), 9100, 9900, 41]);
    assert.equal(await t.page(`JSON.parse(localStorage.getItem('${key}:before-v03')).beer`), 12);
    await t.open();
    assert.equal((await t.read()).lifetime.revenue, 9100);
  }),
  scene('a v0.3 save opens with everything it had, keeps its original, and plays on', { save: {
    version: 2, position: { x: 400, y: 200 }, stage: 'tiki', day: 4, time: 20, open: true, gold: 143, stock: shelf(34, 7, 0), menu: { ale: true, rolls: true, pretzel: false }, mugs: [75, 75, 0], till: 12, reputation: 61,
    xp: { Hospitality: 152, Commerce: 90, Brewing: 118, Management: 86 }, upgrades: ['counter', 'mugs', 'storage'], staff: [{ job: 'bartender', rota: true, paidDay: 4 }],
    lifetime: { revenue: 24300, goods: 7100, wages: 1500, capital: 15300, purchases: 8600, served: 88, missed: 4, short: 3 }, today: { revenue: 2100, goods: 600, wages: 500, capital: 0, purchases: 1500, served: 7, missed: 0, short: 1 },
    history: [{ day: 3, revenue: 6200, goods: 1500, wages: 500, capital: 2000, purchases: 1500, served: 21, missed: 1, short: 0, closing: { inventory: 2200, units: { ale: 24, rolls: 4, pretzel: 0 }, till: 6, gold: 120 } }],
    lastOrder: 92, tutorial: 6, intro: true, reducedMotion: false, lastSeen: 1766300000000 } }, async t => {
    await t.wait(`JSON.parse(localStorage.getItem('${key}')).version===3`);
    const s = await t.read(), old = JSON.parse(await t.page(`localStorage.getItem('${key}:before-v04')`));
    assert.equal(old.version, 2);
    for (const field of ['gold', 'stage', 'day', 'reputation', 'upgrades', 'staff', 'intro', 'tutorial']) assert.deepEqual(s[field], old[field], field);
    assert.deepEqual({ ...old.menu, amber: true }, s.menu);
    assert.deepEqual([s.history[0].revenue, s.history[0].closing.units.ale, s.history[0].brewed], [6200, 24, 0]);
    assert.ok(s.lifetime.revenue >= old.lifetime.revenue && s.mugs.every(mug => mug.product === 'ale'));
    await t.mouse('[data-panel=books]');
    assert.equal(await t.menu(), menus.books);
    await t.mouse('#close');
    await t.wait(`JSON.parse(localStorage.getItem('${key}')).lifetime.served>=90`, 60000);
    assert.equal((await t.read()).lifetime.wages, 1500, 'the wage already paid that day is not paid again');
    await t.shot('v03-save-desktop');
  }),
  // Timed, so it runs once the others are finished.
  () => scene('a busy road stays smooth: nobody jumps, slides or freezes the page', { save: base({ stage: 'tiki', gold: 60, reputation: 200, upgrades: all, time: 60, stock: shelf(80, 40, 40), staff: [{ ...bartender }] }) }, async t => {
    const seen = await t.page(`new Promise(done=>{const out={frames:[],people:0,jump:0,slide:0,paces:{},ways:{},looks:{}},before=new Map();let last=performance.now();const begin=last;
      const step=()=>{const now=performance.now(),dt=(now-last)/1000,d=aleDebug();last=now;out.frames.push(dt*1000);out.people=Math.max(out.people,d.guests.length);
        for(const g of d.guests){const b=before.get(g.key);if(b){const far=Math.hypot(g.x-b.x,g.y-b.y);out.jump=Math.max(out.jump,far/Math.max(dt,1/60));if(far>1.5&&!g.moving&&!b.moving)out.slide++;
          if(g.mode==='road'&&b.mode==='road'&&dt<.05&&far)(out.paces[g.key]??=[]).push(far/dt)}
          if(g.mode==='road')out.ways[g.direction]=1;out.looks[g.kind]=1;before.set(g.key,g)}
        if(now-begin<20000)requestAnimationFrame(step);else done(out)};step()})`);
    const frames = seen.frames.slice(5).sort((a, b) => a - b), at = share => +frames[Math.floor(frames.length * share)].toFixed(1);
    const paces = Object.values(seen.paces).filter(p => p.length > 60).map(p => Math.round(p.sort((a, b) => a - b)[p.length >> 1]));
    console.log('     ' + JSON.stringify({ people: seen.people, frameMs: { median: at(.5), p95: at(.95), worst: at(.999) }, fastestStep: Math.round(seen.jump), paces, looks: Object.keys(seen.looks).length }));
    assert.ok(seen.people >= 4 && at(.5) < 34, 'frame time ' + at(.5));
    assert.ok(seen.jump < 400, 'somebody jumped at ' + seen.jump + ' pixels a second');
    assert.equal(seen.slide, 0, 'moved without walking');
    assert.deepEqual(Object.keys(seen.ways).sort(), ['-1', '1']);
    assert.ok(new Set(paces).size > 1, 'everyone walks at one speed');
    await t.shot('busy-road-desktop');
  }),
  scene('missing artwork stops the game with a message, touches nothing, and a reload recovers', { save: base({ stock: shelf(20, 10, 10) }) }, async t => {
    await t.cdp('Network.setCacheDisabled', { cacheDisabled: true });
    await t.cdp('Network.setBlockedURLs', { urls: ['*/packs/g6-art-005/*'] });
    await t.cdp('Page.navigate', { url: origin + '/ale-to-empire.html?ale-debug' });
    await t.wait('/Artwork could not load. Reload/.test(document.querySelector("#loading")?.textContent)');
    await delay(1500);
    await t.shot('missing-artwork-desktop');
    assert.deepEqual([(await t.read()).stock.ale.units, (await t.read()).lifetime.served], [20, 12]);
    await t.cdp('Network.setBlockedURLs', { urls: [] });
    await t.open();
    t.errors.length = 0;
  }),
  scene('brewing: build the station, buy a batch, brew it, collect it and sell it', { speed: 6, save: base({ gold: 120, stage: 'tiki', reputation: 40, position: { x: 400, y: 198 }, xp: { Hospitality: 0, Commerce: 0, Brewing: 110, Management: 0 }, stock: shelf(30, 10, 10), staff: [{ ...bartender, paidDay: 1 }] }) }, async t => {
    assert.equal(await t.page('document.querySelector("[data-panel=brew]").offsetParent'), null, 'no brewing menu before the station');
    const worth = 30 * 75 + 10 * 50 + 10 * 80;
    await t.click('[data-panel=build]');
    await t.click('[data-command="upgrade:brewery"]');
    await t.click('#close');
    await t.mouse('[data-panel=brew]');
    assert.equal(await t.menu(), 'Brewing station');
    assert.match(await t.page('document.querySelector("#panel-content").innerText'), /Walk to the brewing station[\s\S]*barrel is empty[\s\S]*malt 0 \/ 14/);
    assert.ok(await t.page('document.querySelector("[data-command=\'brew:amber\']").disabled'));
    await t.shot('brewing-empty-desktop');
    await t.click('#close');
    await t.hold('A', 'aleDebug().position.x<=292');
    await t.hold('S', 'aleDebug().position.y>=348');
    await t.ready('Trade');
    await t.click('#interact');
    await t.page('document.querySelector("#panel-content details").open=true');
    await t.click('[data-command="supply:hops"]');
    assert.ok(await t.page('document.querySelector("#panel-content details").open'), 'the section stays open while shopping');
    await t.click('[data-command="provision:amber"]');
    await t.shot('ingredients-desktop');
    await t.click('#close');
    let s = await t.read();
    assert.deepEqual([s.pantry.malt.units, s.pantry.hops.units, s.pantry.water.units, s.pantry.yeast.units], [20, 8, 20, 4]);
    await t.hold('W', 'aleDebug().position.y<=199');
    await t.hold('A', 'aleDebug().position.x<=276');
    await t.ready('Open the brewing station');
    assert.match(await t.page('document.querySelector("#guide").textContent'), /you have ingredients/);
    await t.click('#interact');
    await t.click('[data-command="brew:amber"]');
    assert.ok(await t.page('document.querySelector("[data-command=\'brew:pale\']").disabled'), 'one batch at a time');
    await t.shot('brewing-started-desktop');
    const left = (await t.look()).brewing[0].left;
    await delay(900);
    assert.equal((await t.look()).brewing[0].left, left, 'menus pause the barrel');
    await t.click('#close');
    await t.wait('aleDebug().brewing[0].left<90', 30000);
    await t.shot('station-brewing-desktop');
    await t.open();
    assert.ok((await t.look()).brewing[0].left < 100, 'a reload keeps the batch');
    await t.wait('aleDebug().brewing[0].left===0||!document.querySelector("#panel").hidden', 40000);
    if (await t.menu()) { await t.click('#close'); await t.wait('aleDebug().brewing[0].left===0', 40000); }
    await t.ready('Collect 20 amber ales');
    await t.shot('station-ready-desktop');
    await t.click('#interact');
    assert.match(await t.page('document.querySelector("#message").textContent'), /Collected 20/);
    assert.equal(await t.menu(), 'Brewing station', 'ready to start the next one');
    assert.deepEqual([(await t.read()).stock.amber.units, (await t.read()).batches.length], [20, 0]);
    await t.click('#close');
    await t.hold('D', 'aleDebug().position.x>=398');
    await t.wait(`(()=>{if(!document.querySelector('#panel').hidden)document.querySelector('#close').click();const s=JSON.parse(localStorage.getItem('${key}'));return s.stock.amber.units+s.mugs.filter(m=>m.product==='amber').length<20&&aleDebug().guests.some(g=>g.lines.amber&&g.mode==='drinking')})()`, 60000);
    await t.shot('amber-desktop');
    s = await t.read();
    balanced(s, { gold: 120, stock: worth });
  }),
  scene('brewing on phones: seven menu buttons, the station page and both orientations fit', { width: 360, height: 640, ratio: 2, mobile: true, save: base({ gold: 60, stage: 'tiki', reputation: 120, upgrades: all, position: { x: 275, y: 197 }, xp: { Hospitality: 0, Commerce: 0, Brewing: 220, Management: 0 },
    stock: { ...shelf(70, 30, 30), amber: { units: 78, value: 5700 } }, pantry: { malt: { units: 20, value: 1200 }, hops: { units: 8, value: 500 }, water: { units: 20, value: 200 }, yeast: { units: 4, value: 300 } }, batches: [{ recipe: 'amber', units: 30, value: 2000, left: 0, total: 140 }] }) }, async t => {
    for (const [width, height] of [[360, 640], [390, 844], [844, 390]]) {
      await t.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
      await delay(400);
      assert.ok(await fits(t), width + ' overflows');
      const cramped = await t.page('[...document.querySelectorAll(".toolbar button")].filter(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().height<44||b.getBoundingClientRect().right>innerWidth).map(b=>b.textContent+b.scrollWidth+"/"+b.clientWidth)');
      assert.deepEqual(cramped, [], width + ' menu buttons');
      assert.ok(await t.page('(()=>{const r=document.querySelector(".world-ledger").getBoundingClientRect(),w=document.querySelector("#world").getBoundingClientRect();return r.right<=w.right})()'), width + ' counters run off');
      await t.shot('station-' + width);
      await t.mouse('[data-panel=brew]');
      assert.equal(await t.menu(), 'Brewing station');
      assert.ok(await t.page('document.querySelector("#panel-content").scrollWidth<=document.querySelector("#panel-content").clientWidth'), width + ' brewing page');
      await t.shot('brewing-' + width);
      await t.mouse('[data-panel=brew]');
      assert.equal(await t.menu(), '');
    }
    // Two fit: the rest stays in the barrel.
    await t.ready('Collect 2');
    await t.click('#interact');
    assert.deepEqual([(await t.read()).stock.amber.units, (await t.read()).batches[0].units], [80, 28]);
  }),
  scene('a damaged and a newer save are left alone', { save: { ...base(), version: 4 } }, async t => {
    assert.match(await t.page('document.querySelector("#message").textContent'), /newer version/);
    assert.equal(await t.page('document.querySelector("#intro").open'), false);
    await delay(3300);
    assert.equal((await t.read()).version, 4);
    await t.page(`localStorage.setItem('${key}','{broken')`);
    await t.open();
    await delay(3300);
    assert.equal(await t.page(`localStorage.getItem('${key}')`), '{broken');
    assert.match(await t.page('document.querySelector("#message").textContent'), /damaged/);
  }),
  scene('portrait phone: touch route, crisp scale, no overflow, rotation', { width: 390, height: 844, ratio: 3, mobile: true, save: base({ position: { x: 296, y: 196 }, stage: 'tiki', upgrades: all, stock: shelf(70, 30, 30), staff: [bartender], gold: 60 }) }, async t => {
    assert.ok(Number.isInteger((await t.look()).zoom));
    const box = await t.page('(()=>{const r=document.querySelector("[data-move=east]").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    await t.cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [box] });
    await t.wait('aleDebug().position.x>=370');
    await t.cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await t.wait('!document.querySelector("#patience").hidden', 40000);
    assert.ok(await fits(t), 'portrait overflow');
    await t.shot('tiki-mobile');
    for (const id of Object.keys(menus)) {
      await t.click(`[data-panel=${id}]`);
      assert.ok(await t.page('document.querySelector("#panel-content").scrollWidth<=document.querySelector("#panel-content").clientWidth'), id + ' overflows sideways');
      if (id === 'stock' || id === 'books') await t.shot(id + '-mobile');
    }
    await t.click('#close');
    // Rotate without reloading.
    await t.cdp('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 3, mobile: true });
    await t.wait('Math.abs(document.querySelector("#world canvas").getBoundingClientRect().width-document.querySelector("#world").clientWidth)<=2');
    const turned = { zoom: (await t.look()).zoom, size: await t.page('[innerWidth,innerHeight,document.documentElement.scrollWidth,document.documentElement.scrollHeight].join()') };
    assert.ok(Number.isInteger(turned.zoom) && await fits(t), JSON.stringify(turned));
    // The merchant's head stays clear of the counters at the top once the view has settled.
    await delay(1200);
    assert.ok(await t.page(`(()=>{const v=document.querySelector('#world').getBoundingClientRect(),bar=document.querySelector('.world-ledger').getBoundingClientRect(),d=aleDebug(),k=d.zoom/devicePixelRatio;
      return v.top+(d.position.y-d.view.y-58)*k>=bar.bottom})()`), 'merchant hidden in landscape');
    await t.shot('tiki-landscape');
    // The longest order with a message under it still fits.
    for (const [width, height] of [[844, 390], [390, 844], [360, 640]]) {
      await t.cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
      await delay(200);
      assert.ok(await t.page(`(()=>{const put=(q,x)=>document.querySelector(q).textContent=x;document.querySelector('#patience').hidden=false;
        put('#order','Goblin Merchant: 2 pale ales and 2 pretzels');put('#message',"The bartender started today's shift. Wage paid: 5 gold.");
        return document.documentElement.scrollHeight<=innerHeight+3})()`), width + 'x' + height + ' overflows with a long order');
    }
  }),
  scene('small phone and closed evening', { width: 360, height: 640, ratio: 2, mobile: true, save: base({ time: 164 }) }, async t => {
    await t.wait('document.querySelector("#hours").textContent==="Closed"');
    assert.ok(await fits(t), 'small phone overflow');
    assert.ok(await t.page('[...document.querySelectorAll(".toolbar button:not([hidden])")].every(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().height>=44)'), 'menu buttons fit');
    await t.shot('night-mobile');
  }),
];
const results = await Promise.allSettled(scenes.filter(item => typeof item !== 'function'));
for (const alone of scenes.filter(item => typeof item === 'function')) results.push(...await Promise.allSettled([alone()]));
ws.close();
const failed = results.filter(r => r.status === 'rejected');
for (const f of failed) console.error('FAIL', f.reason);
if (failed.length) process.exitCode = 1;
