// Rendered checks for the battle stage. Start Vite and a Chromium with remote debugging and an isolated profile:
//   RB_BASE_URL=http://127.0.0.1:4188 RB_CHROME=http://127.0.0.1:9224 [RB_SCREENSHOTS=dir] node test/runebound-battle.cdp.mjs [name]
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
const base = process.env.RB_BASE_URL || 'http://127.0.0.1:4188', chrome = process.env.RB_CHROME || 'http://127.0.0.1:9224';
const pictures = process.env.RB_SCREENSHOTS, only = process.argv[2]?.split(',');
if (pictures) await mkdir(pictures, { recursive: true });
const { webSocketDebuggerUrl } = await (await fetch(chrome + '/json/version')).json();
const socket = new WebSocket(webSocketDebuggerUrl);
await new Promise((ok, no) => { socket.addEventListener('open', ok, { once: true }); socket.addEventListener('error', no, { once: true }); });
let id = 0; const pending = new Map(), logs = new Map();
socket.addEventListener('message', ({ data }) => {
  const m = JSON.parse(data), log = logs.get(m.sessionId);
  if (log && m.method === 'Runtime.exceptionThrown') log.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  const p = pending.get(m.id); if (!p) return; pending.delete(m.id);
  m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result);
});
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => { const n = ++id; pending.set(n, { resolve, reject }); socket.send(JSON.stringify({ id: n, method, params, sessionId })); });

async function open({ width = 1440, height = 1000, calm = false, slow = 1 } = {}) {
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }), errors = [];
  logs.set(sessionId, errors);
  const cdp = (method, params) => send(method, params, sessionId);
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Emulation.setFocusEmulationEnabled', { enabled: true });
  const resize = (w, h) => cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await resize(width, height);
  if (calm) await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (slow > 1) await cdp('Emulation.setCPUThrottlingRate', { rate: slow });
  const evaluate = async expression => {
    const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  const until = async (expression, limit = 15000) => {
    for (const end = Date.now() + limit; Date.now() < end; await delay(40)) if (await evaluate(expression).catch(() => false)) return;
    throw new Error('Timed out: ' + expression);
  };
  const load = async () => {
    await cdp('Page.navigate', { url: base + '/runebound.html' });
    await until('document.readyState==="complete"&&!!document.querySelector("#hub-nav .hub-tab")');
    await evaluate(`(async()=>{
      const h=await import('/test/runebound-reimagined.harness.mjs'),c=await import('/src/systems/combat.js'),s=await import('/src/ui/battle-stage.js'),x=await import('/src/core/xp.js'),st=await import('/src/core/state.js');
      window.qa={h,c,s,st,level(n){for(const k of ['attack','strength','defense','hitpoints'])st.state.skills[k].xp=x.xpForLevel(n);},
       fresh(n=40){h.richFixture();this.level(n);const q=st.state;q.classId='rogue';q.inventory.trout=2000;q.abilities.known={heavy_blow:true,parry:true,firebomb:true};Object.assign(q.abilities.equipped,{strike:'heavy_blow',guard:'parry',utility:'firebomb'});q.combat.playerHp=9999;h.go('combat');h.dismiss();}};
    })()`);
  };
  await load();
  return { cdp, evaluate, until, resize, errors, load,
    async press(key) { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: key === 'Enter' ? 13 : 32, text: key === 'Enter' ? '\r' : ' ' }); },
    async picture(name) { if (!pictures) return; const { data } = await cdp('Page.captureScreenshot', { format: 'png' }); await writeFile(join(pictures, name + '.png'), Buffer.from(data, 'base64')); },
    close: () => send('Target.disposeBrowserContext', { browserContextId }) };
}
const layout = `(()=>{const p=document.getElementById('main-panel'),r=document.querySelector('.rb-stage')?.getBoundingClientRect();
  return {over:document.documentElement.scrollWidth>innerWidth,panel:p.scrollWidth>p.clientWidth+1,stage:r&&[r.width,r.height],
  broken:[...p.querySelectorAll('img')].filter(i=>i.complete&&!i.naturalWidth).length,
  fighters:[...document.querySelectorAll('.rb-stage .rb-body')].map(b=>{const q=b.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1&&q.top>=r.top-1&&q.bottom<=r.bottom+1;})}})()`;
const seeing = (who, clip) => `qa.s.stageReport().${who}==='${clip}'`;
const show = page => page.evaluate("document.querySelector('.rb-stage')?.scrollIntoView({block:'center'})");

const scenes = {
  async 'an ordinary fight runs through its poses'(p) {
    await p.evaluate("qa.fresh(9);qa.c.startCombat('meadow','boar')");
    await p.until('qa.s.stageReport().on&&qa.s.stageReport().running');
    await show(p);
    for (const [who, clip] of [['hero', 'windup'], ['hero', 'strike'], ['foe', 'strike'], ['foe', 'defeat'], ['foe', 'enter']]) { await p.until(seeing(who, clip), 30000); if (clip !== 'enter') await p.picture(`meadow-${who}-${clip}`); }
    assert.equal(await p.evaluate("document.querySelectorAll('.rb-stage').length"), 1);
    const l = await p.evaluate(layout);
    assert.deepEqual([l.over, l.panel, l.broken], [false, false, 0]);
  },
  async 'every kind of fight has a stage and keeps its banner'(p) {
    const kinds = [['forest', "qa.c.startCombat('forest','wolf')"], ['dragonspire', "qa.level(99);qa.c.startCombat('dragonspire','aurelion')"],
      ['dungeon', "qa.c.startDungeon('warrens')"], ['descent', 'qa.c.startDescent()'], ['camp', "qa.c.startCombat('repo_camp','repo_auditor')"],
      ['rift', "(await import('/src/systems/unstable.js')).unstableState().offer={id:'u',name:'a tear',openedAt:Date.now(),expiresAt:Date.now()+6e5,level:60};(await import('/src/systems/unstable.js')).enterRift()"],
      ['vigil', "Object.assign((await import('/src/systems/worldboss.js')).boss(),{up:true,expiresAt:Date.now()+6e5});qa.c.startBossFight()"],
      ['guard', "qa.c.startGuardFight({id:'g',name:'Watchman',icon:'💂',hp:400,attack:40,maxHit:9,defense:20,attackSpeed:2600,gold:[1,2],loot:{},line:'Oi.'})"]];
    for (const [name, begin] of kinds) {
      await p.evaluate(`(async()=>{qa.fresh(70);${begin};if(qa.st.state.activity?.type!=='combat')throw Error('${name} did not start');qa.h.go('combat')})()`);
      await p.until('qa.s.stageReport().on&&!!qa.s.stageReport().foeKey'); await show(p); await delay(500); await p.picture('stage-' + name);
      const l = await p.evaluate(layout);
      assert.deepEqual([l.over, l.panel, l.broken], [false, false, 0], name);
      assert.ok(await p.evaluate("!!document.getElementById('monster-hp-bar')&&!!document.getElementById('food-select')&&!!document.querySelector('[data-act=stop-combat]')"), name + ' keeps its controls');
      if (['dungeon', 'descent', 'guard'].includes(name)) assert.ok(await p.evaluate("!!document.querySelector('.stat-points-banner')"), name + ' keeps its banner');
    }
  },
  async 'defeat is seen and then the panel returns'(p) {
    await p.evaluate("qa.fresh(3);qa.st.state.inventory.trout=0;qa.st.state.combat.playerHp=1;qa.st.state.era=2;qa.c.startCombat('meadow','boar');qa.st.state.combat.playerHp=1;qa.st.state.abilities.equipped.guard=null");
    await p.until("qa.st.state.stats.deaths>0", 40000);
    assert.equal(await p.evaluate("qa.st.state.activity"), null);
    assert.ok(await p.evaluate('qa.s.stageReport().lingering&&qa.s.stageReport().hero==="defeat"')); await show(p); await delay(500); await p.picture('defeat');
    await p.until("!document.querySelector('.rb-stage')", 5000);
    assert.equal(await p.evaluate('qa.s.stageReport().running'), false);
  },
  async 'retreat, routes and reload leave nothing behind'(p) {
    await p.evaluate("qa.fresh(30);qa.c.startCombat('forest','wolf')"); await p.until('qa.s.stageReport().running');
    for (let i = 0; i < 12; i++) await p.evaluate(`qa.h.go('${i % 2 ? 'combat' : 'town'}')`);
    await p.until('qa.s.stageReport().running');
    assert.equal(await p.evaluate("document.querySelectorAll('.rb-stage').length"), 1);
    await p.evaluate("qa.h.go('town')"); await delay(300);
    assert.deepEqual(await p.evaluate('(({on,running,effects,nodes})=>({on,running,effects,nodes}))(qa.s.stageReport())'), { on: false, running: false, effects: 0, nodes: 0 });
    await p.evaluate("qa.h.go('combat')"); await delay(200);
    await p.evaluate("document.querySelector('[data-act=stop-combat].btn-danger').click()"); await delay(200);
    assert.equal(await p.evaluate("document.querySelectorAll('.rb-stage').length"), 0);
    await p.evaluate("qa.c.startCombat('forest','wolf');qa.h.save()"); await p.load();
    await p.evaluate("qa.h.dismiss();qa.h.go('combat')"); await delay(500);
    assert.equal(p.errors.length, 0);
  },
  async 'the view switch works by keyboard and is remembered'(p) {
    await p.evaluate("qa.fresh(30);qa.c.startCombat('forest','wolf')"); await p.until('qa.s.stageReport().on');
    const save = await p.evaluate("JSON.stringify(qa.st.state).includes('battle-view')");
    await p.evaluate("document.querySelector('[data-act=battle-view]').focus()"); await p.press('Enter');
    await p.until("!document.querySelector('.rb-stage')");
    assert.ok(await p.evaluate("getComputedStyle(document.querySelector('.combatant-icon')).display!=='none'&&document.activeElement.dataset.act==='battle-view'"));
    await p.until("!!document.querySelector('.hit-splat')"); await show(p); await p.picture('simple-view');
    await p.evaluate("document.querySelector('[data-act=battle-view]').focus()");   // a kill rebuilds the panel and drops focus
    assert.equal(save, false, 'the choice is not in the save');
    await p.press('Enter'); await p.until('qa.s.stageReport().running');
    assert.equal(await p.evaluate("document.querySelectorAll('.hit-splat').length"), 0);
  },
  async 'less motion means the simple cards'(p) {
    await p.evaluate("qa.fresh(30);qa.c.startCombat('forest','wolf')"); await delay(500);
    assert.equal(await p.evaluate('qa.s.stageReport().on'), false);
    assert.ok(await p.evaluate("!!document.querySelector('.combatant-icon')&&!!document.querySelector('[data-act=battle-view]')"));
  },
  async 'it fits every screen'(p) {
    await p.evaluate("qa.fresh(30);qa.c.startCombat('meadow','boar')"); await p.until('qa.s.stageReport().running');
    for (const [w, h] of [[1440, 1000], [1024, 900], [768, 1024], [390, 844], [320, 740], [844, 390]]) {
      await p.resize(w, h); await p.evaluate("qa.h.go('combat')"); await p.until(seeing('foe', 'idle')); await show(p); await delay(150);
      const l = await p.evaluate(layout);
      assert.deepEqual([l.over, l.panel, l.broken], [false, false, 0], w + 'x' + h);
      await p.until(`${layout}.fighters.every(Boolean)`, 6000);
      assert.ok(await p.evaluate("[...document.querySelectorAll('.combat-controls button')].every(b=>b.getBoundingClientRect().right<=innerWidth)"));
      if ([1440, 390, 320, 844].includes(w)) await p.picture(`screen-${w}`);
    }
  },
  async 'the same seed gives the same fight with and without the stage'(p) {
    const run = view => p.evaluate(`(async()=>{
      localStorage.setItem('runebound-battle-view','${view}');
      if(!window.start){qa.fresh(45);window.start=JSON.stringify(qa.st.state);}
      qa.st.replaceState(JSON.parse(window.start));qa.h.go('combat');
      const {emit}=await import('/src/core/events.js'),{tickAbilities}=await import('/src/systems/abilities.js');
      const {cosmeticRandom}=await import('/src/ui/battle-model.js');
      const real=Math.random,now=Date.now,dice=cosmeticRandom(7);let clock=1.9e12,rolls=0;
      Math.random=()=>{rolls++;return dice();};Date.now=()=>clock;
      qa.st.state.pets.owned.qa_pet.careAt=clock;(await import('/src/systems/pets.js')).initPets();qa.st.state.log=[];qa.c.startCombat('caves','skeleton');
      if(qa.st.state.activity?.type!=='combat')throw Error('no fight');
      // Nothing yields here, so the page's own loop cannot add a tick.
      for(let i=0;i<4000;i++){clock+=100;qa.c.tickCombat(100);tickAbilities(100);emit('tick',{dt:100});}
      Math.random=real;Date.now=now;
      const s=JSON.parse(JSON.stringify(qa.st.state));delete s.lastSeen;delete s.log;
      return JSON.stringify({rolls,kills:s.stats.kills,shown:!!document.querySelector('.rb-stage'),s});})()`).then(JSON.parse);
    const off = await run('simple'), onStage = await run('stage');
    assert.deepEqual([off.shown, onStage.shown], [false, true]);
    assert.ok(off.kills > 20, 'kills ' + off.kills);
    assert.equal(onStage.rolls, off.rolls);
    const differ = (a, b, at = '') => { if (a && b && typeof a === 'object' && typeof b === 'object') return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap(k => differ(a[k], b[k], at + '.' + k)); return a === b ? [] : [`${at}: ${a} / ${b}`]; };
    assert.deepEqual(differ(off.s, onStage.s).filter(d => !/At:|At \w*:|\.at:|createdAt|metNotables|\.codex\.seen|expiresAt|nextVisitor|\.graceMs/.test(d)), []);
    console.log(`   ${off.kills} kills, ${off.rolls} rolls, identical`);
  },
  async 'a long fast fight does not grow'(p) {
    await p.evaluate("qa.fresh(99);qa.st.state.charStats.AGI=400;qa.c.startCombat('meadow','slime')"); await p.until('qa.s.stageReport().running');
    const measure = async () => { await p.cdp('HeapProfiler.collectGarbage'); const { metrics } = await p.cdp('Performance.getMetrics'); return Object.fromEntries(metrics.filter(m => ['JSHeapUsedSize', 'JSEventListeners', 'Nodes'].includes(m.name)).map(m => [m.name, m.value])); };
    await p.cdp('Performance.enable'); await delay(3000); const before = await measure();
    const frames = await p.evaluate(`new Promise(d=>{const l=[];let a=performance.now();const s=a;requestAnimationFrame(function f(n){l.push(n-a);a=n;if(n-s<15000)requestAnimationFrame(f);else{l.sort((x,y)=>x-y);d({count:l.length,p95:l[l.length*.95|0],max:l.at(-1)});}});})`);
    // Another twenty minutes of fighting, with the stage mounted throughout.
    await p.evaluate("(async()=>{const {emit}=await import('/src/core/events.js');for(let i=0;i<12000;i++){qa.c.tickCombat(100);emit('tick',{dt:100});if(i%200===0)await new Promise(requestAnimationFrame);}})()");
    await delay(2500); const after = await measure();
    console.log('   ', JSON.stringify({ frames, before, after, kills: await p.evaluate('qa.st.state.stats.kills') }));
    assert.ok(after.JSEventListeners <= before.JSEventListeners + 40 && after.Nodes < before.Nodes + 1500, 'grew');
    assert.ok(after.JSHeapUsedSize < before.JSHeapUsedSize + 6e6);
    assert.ok(frames.p95 < 40, 'slow frames ' + frames.p95);
  },
};
const options = { 'less motion means the simple cards': { calm: true }, 'a long fast fight does not grow': { slow: 4, width: 390, height: 844 } };
const names = Object.keys(scenes).filter(n => !only || only.some(o => n.includes(o))), queue = [...names]; let failed = 0;
await Promise.all(Array.from({ length: 3 }, async () => { for (let name; (name = queue.shift());) {
  let page;
  try { page = await open(options[name]); await scenes[name](page); assert.deepEqual(page.errors, []); console.log('PASS ' + name); }
  catch (error) { failed++; console.log('FAIL ' + name + '\n' + error.message); await page?.picture('failed-' + name.split(' ').slice(0, 3).join('-')).catch(() => {}); }
  await page?.close();
} }));
socket.close(); console.log(`${names.length - failed}/${names.length} battle stage scenes passed`); process.exitCode = failed ? 1 : 0;
