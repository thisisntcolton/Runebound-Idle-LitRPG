import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';

const debuggerUrl = process.env.CW_CHROME || 'http://127.0.0.1:9343';
const origin = process.env.CW_GUEST_URL || 'http://localhost:4188';
const { webSocketDebuggerUrl } = await fetch(debuggerUrl + '/json/version').then(response => response.json());
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
const pending = new Map();
let id = 0;
ws.onmessage = ({ data }) => {
  const reply = JSON.parse(data);
  const callback = pending.get(reply.id);
  if (callback) {
    pending.delete(reply.id);
    callback(reply);
  }
};
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const request = ++id;
  const timeout = setTimeout(() => { pending.delete(request); reject(new Error('Chrome timed out for ' + method)); }, 15000);
  pending.set(request, reply => {
    clearTimeout(timeout);
    if (reply.error) reject(new Error(reply.error.message));
    else resolve(reply.result);
  });
  ws.send(JSON.stringify({ id: request, method, params, sessionId }));
});
const { browserContextId } = await send('Target.createBrowserContext');
try {
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const cdp = (method, params) => send(method, params, sessionId);
  const evaluate = async expression => {
    const value = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (value.exceptionDetails) throw new Error(value.exceptionDetails.exception?.description || value.exceptionDetails.text);
    return value.result.value;
  };
  const click = selector => evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
  async function wait(expression) {
    const end = Date.now() + 15000;
    while (Date.now() < end) {
      if (await evaluate(expression)) return;
      await delay(100);
    }
    throw new Error('Timed out: ' + expression);
  }
  async function navigate(path) {
    const url = origin + path;
    const result = await cdp('Page.navigate', { url });
    assert.ok(!result.errorText, result.errorText);
    await wait(`location.href.startsWith(${JSON.stringify(url.split('#')[0])}) && document.readyState === 'complete'`);
  }

  const localSamples = {
    'runebound-save-v1': { skills: { wood: { xp: 0 } }, look: { name: 'Guest' } },
    'lifesim-save-v1': { character: { firstName: 'Guest', age: 20 } },
    'adventurersguild-save-v1': { version: 1, heroes: [{ type: 'Fighter' }], party: [] },
    'orc-village-v1': { version: 2, axeLevel: 5 },
    'idle-realms:gods-pit:v1': { fixture: 'God’s Pit' },
    'idle-realms:ale-to-empire:v1': { fixture: 'Ale' },
  };
  await navigate('/');
  await evaluate(`for(const [key,value] of Object.entries(${JSON.stringify(localSamples)})) localStorage.setItem(key, JSON.stringify(value))`);

  for (const [width, height] of [[1440, 900], [390, 844], [320, 600]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await cdp('Page.reload');
    await wait("document.querySelectorAll('#game-grid article').length === 6 && document.querySelectorAll('.continue-card').length === 4");
    await click('#hub-account-button');
    await wait("document.querySelector('#account-status').textContent.includes('play as a guest')");
    assert.ok(await evaluate(`(() => {
      const dialog = document.querySelector('#account-dialog');
      const rect = dialog.getBoundingClientRect();
      return innerWidth === ${width} && rect.left >= 0 && rect.right <= innerWidth &&
        rect.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth &&
        document.querySelector('#hub-account-button').getBoundingClientRect().height >= 44;
    })()`), 'Account dialog and launch control fit ' + width + '×' + height);
    await click('[data-account="register"]');
    assert.equal(await evaluate("document.querySelector('#account-title').textContent"), 'Create an account');
    assert.equal(await evaluate("document.activeElement.autocomplete"), 'email');
    await click('[data-account="recover"]');
    assert.equal(await evaluate("document.querySelector('#account-submit').textContent"), 'Send reset link');
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await wait("!document.querySelector('#account-dialog').open && document.activeElement.id === 'hub-account-button'");
    for (const [key, value] of Object.entries(localSamples)) {
      assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(key)})`), JSON.stringify(value));
    }
    console.log(`PASS guest Hub, account forms and saves at ${width}×${height}`);
  }
  await navigate('/#account-email=signup&token_hash=proof_fixture_aaaaaaaaaaaaaaaa');
  await wait("document.querySelector('#account-dialog').open && location.hash === ''");
  assert.equal(await evaluate("document.querySelector('#account-title').textContent"), 'Confirm your email link');
  await click('[data-account-close]');
  await evaluate('localStorage.clear()');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  for (const [file, ready, interact] of [
    ['runebound.html', "document.querySelector('#sidebar [data-act]')"],
    ['lifesim.html', "document.querySelector('[data-act=begin-life]')", '[data-act=begin-life]'],
    ['adventurersguild.html', "document.querySelector('#founder-name')", '[data-action=originroll]'],
    ['orcvillage.html', "document.querySelector('#game canvas')?.width > 0"],
    ['godspit.html', "!document.querySelector('#game')?.hidden && document.querySelector('#playerName')?.textContent"],
    ['ale-to-empire.html', "document.querySelector('#loading')?.hidden && document.querySelector('#world canvas')"],
  ]) {
    await navigate('/' + file);
    await wait(ready);
    if (interact) await click(interact);
    assert.ok(await evaluate("!document.querySelector('#account-dialog')"));
    console.log('PASS guest game ' + file);
  }
} finally {
  await send('Target.disposeBrowserContext', { browserContextId });
  ws.close();
}
