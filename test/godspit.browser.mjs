import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { resumeDuel } from '../src/godspit/versioned-duel.ts';
import { begin, beginStrategic, fresh, prepareSave, settle } from '../src/godspit/progression.ts';
import { tacticsFor } from '../src/godspit/strategy.ts';

const chrome = process.env.GODSPIT_CHROME || 'http://127.0.0.1:9336';
const url = process.env.GODSPIT_URL || 'http://127.0.0.1:4185/godspit.html';
const screenshotDir = process.env.GODSPIT_SCREENSHOTS;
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
  const response = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  assert.ok(!response.exceptionDetails, response.exceptionDetails?.exception?.description);
  return response.result.value;
};
async function waitFor(expression) {
  for (let i = 0; i < 100; i++) {
    if (await evaluate(expression)) return;
    await delay(60);
  }
  throw new Error('Timed out: ' + expression + '\n' + errors.map(e=>e.exception?.description ?? e.text).join('\n'));
}

const preview = process.env.GODSPIT_FOUNDATION === '1';
const key = 'idle-realms:gods-pit:v1';
const state = "JSON.parse(localStorage.getItem('" + key + "'))";
const visible = id => 'document.getElementById(' + JSON.stringify(id) + ').getBoundingClientRect()';
async function screenshot(name) {
  if (!screenshotDir) return;
  await mkdir(screenshotDir, { recursive: true });
  const { data } = await cdp('Page.captureScreenshot', { format: 'png' });
  await writeFile(screenshotDir + '/' + name + '.png', Buffer.from(data, 'base64'));
}
const { browserContextId } = await send('Target.createBrowserContext');
try {
  const { targetId } = await send('Target.createTarget', { browserContextId, url: 'about:blank' });
  ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  async function open(path) {
    await cdp('Page.navigate', { url: new URL(path, url).href });
    await waitFor('document.readyState === "complete" && location.href === ' + JSON.stringify(new URL(path, url).href));
  }
  async function verifyDuel() {
    if (!preview) {
      await cdp('Page.addScriptToEvaluateOnNewDocument', {
        source: `window.indexedDraws = 0;
          window.combatCues = 0;
          const startAudio = AudioBufferSourceNode.prototype.start;
          AudioBufferSourceNode.prototype.start = function (...args) {
            window.combatCues++;
            return startAudio.apply(this, args);
          };
          window.bufferAllocations = 0;
          const createBuffer = WebGLRenderingContext.prototype.createBuffer;
          WebGLRenderingContext.prototype.createBuffer = function () {
            window.bufferAllocations++;
            return createBuffer.call(this);
          };
          const draw = WebGLRenderingContext.prototype.drawElements;
          WebGLRenderingContext.prototype.drawElements = function (...args) {
            window.indexedDraws++;
            return draw.apply(this, args);
          };`
      });
      await open('/index.html');
      await waitFor('document.querySelectorAll(".game-card").length === 6');
      const links = await evaluate('[...document.querySelectorAll(".game-card .primary")].map(a => a.getAttribute("href"))');
      assert.deepEqual(links, ['./runebound.html', './lifesim.html', './adventurersguild.html', './orcvillage.html', './godspit.html', './ale-to-empire.html']);
      for (const [index, root] of ['#sidebar', '#ls-stage', '#app', '#game'].entries()) {
        await open(links[index]);
        await waitFor('Boolean(document.querySelector(' + JSON.stringify(root) + ')?.firstElementChild)');
      }
      await open(links[5]);
      await waitFor('document.querySelector("#world")?.childElementCount > 0');
    }
    await open(url);
    await waitFor('Boolean(document.querySelector("#playerName")?.textContent)');
    const gl = await evaluate('Boolean(document.querySelector("canvas").getContext("webgl"))');
    assert.ok(gl, await evaluate('document.querySelector("#notice").textContent'));
    if (!preview) {
      await waitFor('indexedDraws > 20');
      assert.equal(await evaluate('getComputedStyle(document.querySelector("#effects")).backgroundColor'), 'rgba(0, 0, 0, 0)');
    }
    const allocated = await evaluate('window.bufferAllocations ?? 0');
    for (const [width, height] of [[320, 640], [390, 844], [430, 932], [768, 1024], [844, 390], [1024, 768], [1440, 900], [1920, 1080]]) {
      await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 900 });
      await waitFor('innerWidth === ' + width);
      assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Overflow at ' + width);
      await evaluate("document.querySelector('#quarters').open = true");
      assert.ok(await evaluate("[...document.querySelectorAll('#quarters input,#quarters select,#quarters button')].filter(e=>e.offsetHeight).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height>=44})"),'Preparation control clipped at '+width);
      await waitFor('document.querySelector("canvas").width === Math.round(document.querySelector("canvas").clientWidth)');
      assert.ok(await evaluate(visible('arena') + '.height >= 120'));
      if ([390, 1440].includes(width)) await screenshot('arena-' + width);
    }
    if (!preview) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await waitFor('innerWidth === 390');
      assert.ok(await evaluate(visible('fight') + '.height >= 44'));
    }
    await evaluate(`document.querySelector('#class').value = 'knight';
      document.querySelector('#class').dispatchEvent(new Event('change'));
      document.querySelector('#name').value = 'Aster';
      document.querySelector('#name').dispatchEvent(new Event('change'));
      document.querySelector('#create')?.click();`);
    await evaluate(`document.querySelector('#prepare').click();
      const set = (id, value) => {
        const el = document.getElementById(id);
        el.value = value;
        el.dispatchEvent(new Event('change'));
      };
      set('stance','counter'); set('weaponProfile','spear'); set('armorProfile','light');
      set('conservation','.68'); set('rival','sentinel');`);
    const prepared = await evaluate(state);
    assert.equal(prepared.kit.weaponId, 'spear');
    assert.equal(prepared.kit.armorId, 'light');
    assert.equal(prepared.kit.tactics.conservation, .68);
    assert.equal(prepared.kit.tactics.stance, 'counter');
    assert.equal(prepared.selectedRival, 'sentinel');
    await evaluate("document.querySelector('#rival').scrollIntoView({block:'center'})");
    await screenshot('gp003-opponent-mobile');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.reload');
    await waitFor("document.querySelector('#stance').value === 'counter' && !document.querySelector('#fight').disabled");
    assert.equal(await evaluate("document.querySelector('#rival').value"), 'sentinel');
    await evaluate("document.querySelector('#tacticalPreferences').open = true; document.querySelector('#quarters').scrollIntoView({block:'start'})");
    await screenshot('gp003-preparation-desktop');
    await evaluate("document.querySelector('#engage').click(); document.querySelector('#arena').scrollIntoView({block:'center'});");

    const pending = await evaluate(state + '.pending');
    assert.equal(pending.player.name, 'Aster');
    assert.equal(pending.player.classId, 'knight');
    if (!preview) {
      assert.equal(pending.engineVersion, 3);
      assert.equal(pending.enemy.name, 'Ser Caldus');
      assert.equal(await evaluate('document.querySelector("#sound").getAttribute("aria-pressed")'), 'false');
      await evaluate('document.querySelector("#sound").click()');
      await waitFor('document.querySelector("#sound").getAttribute("aria-pressed") === "true"');
      await waitFor('performance.getEntriesByType("resource").filter(entry => entry.name.endsWith(".wav")).length === 8');
      await waitFor('document.querySelector("#playerAbility").textContent.includes("windup")');
      await screenshot('arena-windup');
      await waitFor('document.querySelector("#log").textContent.includes("damage")');
      await screenshot('arena-impact');

      await waitFor('combatCues > 0');
      await evaluate('document.querySelector("#sound").click()');
      assert.equal(await evaluate('document.querySelector("#sound").getAttribute("aria-pressed")'), 'false');
    }
    await waitFor('document.querySelector("#log").childElementCount > 0');
    assert.equal(await evaluate('window.bufferAllocations ?? 0'), allocated);
    await screenshot('arena-combat');
    if (!preview) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
      await waitFor('innerWidth === 844 && document.querySelector("canvas").width === document.querySelector("canvas").clientWidth');
      assert.equal(await evaluate('document.querySelector("#phase").textContent'), 'Combat in progress');
      await screenshot('arena-rotated-combat');
      const frameMs = await evaluate(`new Promise(resolve => {
        let previous;
        const intervals = [];
        function measure(now) {
          if (previous !== undefined) intervals.push(now - previous);
          previous = now;
          if (intervals.length < 30) requestAnimationFrame(measure);
          else resolve(intervals.sort((a, b) => a - b)[15]);
        }
        requestAnimationFrame(measure);
      })`);
      console.log('Headless Chrome landscape combat median frame interval: ' + frameMs.toFixed(1) + ' ms');
    }
    await cdp('Page.reload');
    await waitFor('document.querySelector("#phase")?.textContent === "Combat in progress"');
    assert.deepEqual(await evaluate(state + '.pending'), pending);
    await evaluate('document.querySelector("#speed").value = "4"');
    await waitFor(state + '?.pending === null');
    const paid = await evaluate(state);
    assert.equal(paid.nextMatch, 2);
    assert.equal(paid.wins + paid.losses + paid.draws, 1);
    const match = resumeDuel(pending).run();
    assert.equal(paid.report.outcome, match.outcome);
    assert.deepEqual(paid.report.stats, match.stats);
    assert.equal(paid.gold, pending.rewards[match.outcome].gold);
    assert.equal(paid.xp, pending.rewards[match.outcome].xp);
    if (!preview) {
      assert.equal(await evaluate('document.querySelectorAll("#battleStats tbody tr").length'), 14);
      await evaluate('document.querySelector("#battleReport").open = true');
      await delay(600);
    }
    await screenshot('arena-result');
    if (!preview) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await evaluate('document.querySelector("#battleReport").scrollIntoView({ block: "start", behavior: "instant" })');
      await screenshot('arena-battle-report');
    }
    await cdp('Page.reload');
    await waitFor('document.querySelector("#phase")?.textContent === "Ready for battle"');
    assert.deepEqual(await evaluate(state), paid);
    if (!preview) {
      for (const [classId, enemyClass, speed] of [
        ['berserker', 'knight', 2], ['berserker', 'berserker', 4], ['knight', 'knight', 4]
      ]) {
        const profile = fresh(classId);
        profile.champion.weapon = 8;
        profile.champion.armor = 3;
        const fixture = begin(profile);
        fixture.pending.enemy = { ...fresh(enemyClass).champion, weapon: 2, armor: 1 };
        if (classId === 'knight') delete fixture.pending.engineVersion;
        const expected = settle(fixture, fixture.pending.seed, resumeDuel(fixture.pending).run().outcome);
        await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(fixture))})`);
        await cdp('Page.reload');
        await waitFor('indexedDraws > 20 && document.querySelector("#phase")?.textContent === "Combat in progress"');
        await evaluate(`document.querySelector('#speed').value = '${speed}'`);
        await waitFor(state + '.pending === null');
        const completed = await evaluate(state);
        delete completed.lastSeen;
        assert.deepEqual(completed, expected);
        await screenshot(`arena-${classId}-vs-${enemyClass}`);
      }
      const lossFixture = beginStrategic({ ...fresh('knight'), wins: 1, gold: 37 }, 'elite');
      Object.assign(lossFixture.pending.enemy, { level: 30, weapon: 12, armor: 12 });
      assert.equal(resumeDuel(lossFixture.pending).run().outcome, 'enemy');
      await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(lossFixture))})`);
      await cdp('Page.reload');
      await waitFor('document.querySelector("#phase")?.textContent === "Combat in progress"');
      await evaluate('document.querySelector("#speed").value = "4"');
      await waitFor(state + '.report?.outcome === "enemy"');
      const defeated = await evaluate(state);
      assert.equal(defeated.losses, 1);
      assert.equal(defeated.gold, 37);
      assert.equal(defeated.pending, null);
      await cdp('Page.reload');
      await waitFor('document.querySelector("#battleTime")?.textContent.startsWith("Defeat")');
      assert.deepEqual(await evaluate(state), defeated);
      const upgraded = { ...paid, gold: 100, champion: { ...paid.champion, weapon: 0, armor: 0 } };
      await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(upgraded))})`);
      await cdp('Page.reload');
      await waitFor('indexedDraws > 20 && !document.querySelector("#weapon").disabled');
      await evaluate(`document.querySelector('#weapon').click(); document.querySelector('#armor').click()`);
      const equipped = await evaluate(state);
      assert.equal(equipped.champion.weapon, 1);
      assert.equal(equipped.champion.armor, 1);
      assert.equal(equipped.gold, 50);
      await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))');
      await screenshot('arena-upgraded-knight');
      await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(paid))})`);
      await open('/index.html');
      await waitFor('document.querySelector(".continue-card[href*=godspit]")?.textContent.includes("Aster")');
      await open(url);
      // Fixture exercises UI wiring; the pure road test separately earns all currency and ranks from fresh.
      const trialProfile = prepareSave(fresh('knight'));
      Object.assign(trialProfile, { wins: 3, gold: 100 });
      Object.assign(trialProfile.champion, { level: 2, weapon: 4, armor: 4 });
      trialProfile.kit.tactics = tacticsFor('defensive');
      trialProfile.road.owned = ['victor-sword'];
      await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(trialProfile))})`);
      await cdp('Page.reload');
      await waitFor('document.querySelector("#owned-weapon") && !document.querySelector("#fight").disabled');
      await evaluate(`document.querySelector('#road details').open = true;
        const owned = document.querySelector('#owned-weapon');
        owned.value = 'victor-sword'; owned.dispatchEvent(new Event('change'));
        const rival = document.querySelector('#rival');
        rival.value = 'mortalTrial'; rival.dispatchEvent(new Event('change'));`);
      assert.equal(await evaluate(state + '.road.equipped.weapon'), 'victor-sword');
      assert.equal(await evaluate('document.querySelector("#ascend").disabled'), true);
      await evaluate('document.querySelector("#road").scrollIntoView({block:"start",behavior:"instant"})');
      await screenshot('road-equipment-desktop');
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await waitFor('innerWidth === 390');
      assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth'), true);
      assert.equal(await evaluate('[...document.querySelectorAll("#road select,#road button")].every(e=>e.getBoundingClientRect().height>=44)'), true);
      await evaluate('document.querySelector("#road").scrollIntoView({block:"start",behavior:"instant"})');
      await screenshot('road-equipment-mobile');
      await evaluate('document.querySelector("#speed").value="4"; document.querySelector("#fight").click()');
      const trialPending = await evaluate(state + '.pending');
      assert.equal(trialPending.player.weapon, 6);
      assert.equal(trialPending.award.trial, 'mortalTrial');
      assert.equal(await evaluate('document.querySelector("#owned-weapon").disabled'), true);
      await cdp('Page.reload');
      await waitFor('document.querySelector("#phase")?.textContent === "Combat in progress"');
      await evaluate('document.querySelector("#speed").value="4"');
      await waitFor(state + '.pending === null');
      assert.equal(await evaluate(state + '.road.divinity'), 1);
      assert.equal(await evaluate(state + '.road.completed[0]'), 'mortalTrial');
      const beforeAscension = await evaluate(state);
      await evaluate('document.querySelector("#prepare").click(); document.querySelector("#ascend").click()');
      const ascended = await evaluate(state);
      assert.equal(ascended.road.rank, 1);
      assert.deepEqual(ascended.champion, beforeAscension.champion);
      assert.equal(ascended.gold, beforeAscension.gold);
      assert.equal(ascended.road.divinity, 1);
      await evaluate('document.querySelector("#road").scrollIntoView({block:"start",behavior:"instant"})');
      await screenshot('road-gladiator-mobile');
      await cdp('Page.reload');
      await waitFor('document.querySelector("#road")?.textContent.includes("Gladiator · 1 Divinity")');
      assert.deepEqual(await evaluate(state), ascended);
      const replay = beginStrategic(ascended, 'mortalTrial');
      assert.equal(replay.pending.award.trial, null);
      await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(replay))})`);
      await cdp('Page.reload');
      await waitFor('document.querySelector("#phase")?.textContent === "Combat in progress"');
      await evaluate('document.querySelector("#speed").value="4"');
      await waitFor(state + '.pending === null');
      assert.equal(await evaluate(state + '.road.divinity'), 1);
      assert.equal(await evaluate(state + '.road.completed.length'), 1);
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      const unsupported = JSON.stringify({ ...paid, pending: { ...pending, engineVersion: 99 } });
      await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(unsupported)})`);
      await cdp('Page.reload');
      await waitFor('document.querySelector("#phase")?.textContent === "Champion save unavailable"');
      assert.equal(await evaluate('document.querySelector("#fight").disabled && document.querySelector("#create").hidden'), true);
      assert.equal(await evaluate(`localStorage.getItem(${JSON.stringify(key)})`), unsupported);
      await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(paid))})`);
      const failAssets = await cdp('Page.addScriptToEvaluateOnNewDocument', {
        source: `const fetchAsset = window.fetch;
          window.fetch = (url, options) => String(url).endsWith('/human-knight.json')
            ? Promise.resolve(new Response('', { status: 404 }))
            : fetchAsset(url, options);`
      });
      await open(url);
      await waitFor('document.querySelector("#notice")?.textContent.includes("backup models")');
      assert.equal(await evaluate('indexedDraws'), 0);
      assert.equal(await evaluate('document.querySelector("#fight").disabled'), false);
      await evaluate('document.querySelector("#speed").value = "2"; document.querySelector("#fight").click()');
      await waitFor('document.querySelector("#log").childElementCount > 0');
      await cdp('Page.removeScriptToEvaluateOnNewDocument', failAssets);
      await evaluate(`localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(JSON.stringify(paid))})`);
      await cdp('Page.addScriptToEvaluateOnNewDocument', {
        source: `const original = HTMLCanvasElement.prototype.getContext;
          HTMLCanvasElement.prototype.getContext = function (type, ...args) {
            return type === 'webgl' ? null : original.call(this, type, ...args);
          };`
      });
      await open(url);
      await waitFor('document.querySelector("#notice")?.textContent.includes("requires WebGL")');
      assert.equal(await evaluate('document.querySelector("#fight").disabled'), true);
      assert.deepEqual(await evaluate(state), paid);
    }
    assert.deepEqual(errors, []);
    console.log('Passed arena WebGL, eight viewports, strategy, gear upgrades, acquired equipment, championship reload/replay, no-reset ascension, fallback and exactly-once payout.');
  }
  await verifyDuel();
} finally {
  await send('Target.disposeBrowserContext', { browserContextId });
  socket.close();
}
