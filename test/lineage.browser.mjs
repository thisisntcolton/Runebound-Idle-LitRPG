import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const chrome = process.env.LINEAGE_CHROME || 'http://127.0.0.1:9237';
const url = process.env.LINEAGE_URL || 'http://127.0.0.1:4178/lifesim.html';
const screenshotDir = process.env.LINEAGE_SCREENSHOTS;
const version = await fetch(chrome + '/json/version').then(response => response.json());
const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
let sessionId;
const pending = new Map();
const errors = [];
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data);
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails);
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  clearTimeout(request.timer);
  if (message.error) request.reject(new Error(message.error.message));
  else request.resolve(message.result);
});
function send(method, params = {}, session) {
  return new Promise((resolve, reject) => {
    const id = ++nextId;
    const timer = setTimeout(() => reject(new Error('Timed out on ' + method)), 12000);
    pending.set(id, { resolve, reject, timer });
    socket.send(JSON.stringify({ id, method, params, sessionId: session }));
  });
}
const cdp = (method, params) => send(method, params, sessionId);
const evaluate = async expression => {
  const response = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  assert.ok(!response.exceptionDetails, response.exceptionDetails?.exception?.description);
  return response.result.value;
};
async function waitFor(expression) {
  for (let i = 0; i < 100; i++) {
    if (await evaluate(expression)) return;
    await delay(60);
  }
  throw new Error('Timed out: ' + expression);
}
async function click(selector) {
  const query = 'document.querySelector(' + JSON.stringify(selector) + ')';
  assert.ok(await evaluate('Boolean(' + query + ')'), 'Missing ' + selector + '\n' + errors.map(item => item.exception?.description).join('\n'));
  await evaluate(query + '.click()');
}
const local = "JSON.parse(localStorage.getItem('lifesim-save-v1'))";
const character = field => evaluate(local + '.character.' + field);
const action = (name, id) => '[data-act="' + name + '"]' + (id ? '[data-id="' + id + '"]' : '');
async function screenshot(name) {
  if (!screenshotDir) return;
  await mkdir(screenshotDir, { recursive: true });
  const result = await cdp('Page.captureScreenshot', { format: 'png' });
  await writeFile(screenshotDir + '/' + name + '.png', Buffer.from(result.data, 'base64'));
}
async function advance() {
  await click(action('age-up'));
  if (await evaluate("Boolean(document.querySelector('[data-act=choose]'))")) await click(action('choose'));
}
async function loadViewport(width, height, mobile) {
  await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: mobile });
}

const { browserContextId } = await send('Target.createBrowserContext');
try {
  const { targetId } = await send('Target.createTarget', { browserContextId, url: 'about:blank' });
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'Math.random = () => 0.5;' });
  await loadViewport(1440, 900, false);
  await cdp('Page.navigate', { url });
  await waitFor("Boolean(document.querySelector('[data-act=begin-life]'))");
  await click(action('begin-life'));
  assert.equal(await character('activityPoints'), 3);
  assert.equal(await character('season'), 0);
  await click(action('life-tab', 'activities'));
  await click(action('spend-activity', 'baby_explore'));
  assert.equal(await character('activityPoints'), 2);
  for (const season of [1, 2, 3, 0]) {
    await advance();
    assert.equal(await character('season'), season);
  }
  assert.equal(await character('age'), 1);
  assert.equal(await character('activityPoints'), 3);

  await evaluate(`
    (() => {
      const save = ${local};
      const c = save.character;
      Object.assign(c, { age: 28, year: c.birthYear + 28, stage: 'Adult', money: 32000, energy: 8, energyMax: 10 });
      c.life.home = 'affordable';
      c.life.education.credentials = ['highschool'];
      c.life.job = { id: 'office', name: 'Office Assistant', salary: 36000, years: 3, performance: 60 };
      for (const key of ['season', 'seasonTick', 'activityPoints', 'seasonActions', 'commitments', 'routines', 'eventHistory', 'scheduledEvents']) delete c[key];
      save.version = 4;
      localStorage.setItem('lifesim-save-v1', JSON.stringify(save));
    })()
  `);
  await cdp('Page.reload');
  await waitFor(local + '?.version === 6');
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('lifesim-save-v1-before-v5')).version"), 4);
  assert.equal(await character('age'), 28);
  await click(action('life-tab', 'activities'));
  await evaluate("document.querySelector('#ls-expanded-category').value = 'Finance'; document.querySelector('#ls-expanded-category').dispatchEvent(new Event('change', {bubbles:true}));");
  await click(action('expanded-action', 'save'));
  assert.equal(await character('expansion.savings'), 100);
  assert.equal(await evaluate("document.querySelector('[data-act=expanded-action][data-id=save]').disabled"), true);
  await click('.season-plans summary');
  await click(action('commitment-start', 'writing-workshop'));
  await click(action('commitment-invest', 'writing-workshop'));
  await evaluate("document.querySelector('#ls-routine-choice').value = 'exercise'");
  await click(action('routine-add'));
  await advance();
  assert.equal(await character('commitments[0].progress'), 2);
  assert.equal(await character('routines[0].status'), 'Completed this season');
  assert.equal(await character('life.lastFinance.salary'), 9000);
  assert.equal(await character('activityPoints'), 2);
  await click(action('routine-pause', 'exercise'));
  await click(action('routine-cancel', 'exercise'));
  assert.equal(await character('routines.length'), 0);
  await click(action('life-tab', 'life'));
  await click(action('player-event', 'lwl_0038'));
  await click(action('choose'));
  assert.equal(await character('activityPoints'), 1);
  await delay(1900);
  await screenshot('desktop');

  await loadViewport(390, 844, true);
  await cdp('Page.reload');
  await waitFor("Boolean(document.querySelector('#ls-year-dock button'))");
  assert.equal(await character('season'), 1);
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
  await screenshot('mobile');
  const { x, y, height } = await evaluate(`(() => {
    const button = document.querySelector('#ls-year-dock button');
    button.scrollIntoView({block:'nearest'});
    const r = button.getBoundingClientRect();
    return {x: r.x+r.width/2, y:r.y+r.height/2, height:r.height};
  })()`);
  assert.ok(height >= 44);
  await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await waitFor(local + '.character.season === 2');
  await advance();
  assert.equal(await character('commitments.length'), 0);
  await loadViewport(844, 390, true);
  assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'));
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: ' ', code: 'Space', windowsVirtualKeyCode: 32 });
  await waitFor(local + '.character.season === 0');
  assert.equal(await character('age'), 29);
  await evaluate(`
    (() => {
      const save = ${local};
      save.pendingEvents = ['a06_1'];
      save.character.expansion.arcs.a06 = { beat: 0, status: 'active', roll: 0.5, receipts: [] };
      localStorage.setItem('lifesim-save-v1', JSON.stringify(save));
    })()
  `);
  await cdp('Page.reload');
  await waitFor("Boolean(document.querySelector('[data-act=choose]'))");
  const quotedCost = await evaluate("document.querySelector('[data-act=choose]').textContent");
  assert.match(quotedCost, /1 AP/);
  await click(action('choose'));
  assert.equal(await character('activityPoints'), 2);
  assert.equal(await character('expansion.arcs.a06.receipts.length'), 1);
  assert.deepEqual(errors, []);
  console.log('Lineage desktop and mobile emulation passed: creation, seasonal clock, migration, routines, commitments, finance, opportunity, reload, touch, keyboard, and resize.');
} finally {
  await send('Target.disposeBrowserContext', { browserContextId });
  socket.close();
}
