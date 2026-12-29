// The Age of Dominion in a real browser, by its own buttons, then again after a reload.
//   vite on RB_BASE_URL (default http://127.0.0.1:4193), Chrome on CDP_PORT (default 9224)
import assert from 'node:assert/strict';
const base = process.env.RB_BASE_URL || 'http://127.0.0.1:4193', port = process.env.CDP_PORT || 9224;
const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const ws = new WebSocket(webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
let id = 0; const waiting = new Map(), problems = [];
ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); } else if (d.method === 'Runtime.exceptionThrown') problems.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const send = (method, params = {}, sessionId) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const sleep = t => new Promise(r => setTimeout(r, t));
let checks = 0; const ok = (v, text) => { checks++; assert.ok(v, text); };

async function run(name, width, height) {
  const { result: { browserContextId } } = await send('Target.createBrowserContext');
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable'); await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  const open = async () => { await s('Page.navigate', { url: `${base}/runebound.html` }); await sleep(1800); };
  const ev = async e => { const r = await s('Runtime.evaluate', { expression: `(async()=>{${e}})()`, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(`${name}: ${r.result.exceptionDetails.exception?.description}`); return r.result.result.value; };
  const click = sel => ev(`const b=document.querySelector(${JSON.stringify(sel)});if(!b||b.disabled)return false;b.click();return true;`);
  const layout = async where => { const r = await ev(`const m=document.getElementById('main-panel');const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);return{over:m.scrollWidth-m.clientWidth,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src),twice:ids.filter((x,i)=>ids.indexOf(x)!==i)}`); ok(r.over <= 1 && !r.broken.length && !r.twice.length, `${name} ${where} ${JSON.stringify(r)}`); };
  await open();
  await ev(`window.d=await import('/test/runebound-dominion.harness.mjs');d.dominionSave();`);
  // A specialist, by the buttons and the lists.
  await ev(`d.go('workforce')`); ok(await click('[data-act=spec-sign][data-skill=mining]'), 'sign');
  await ev(`const l=document.querySelector('select[data-change=spec-assign][data-skill=mining]');l.value=l.options[1].value;l.dispatchEvent(new Event('change',{bubbles:true}))`);
  ok(await click('[data-act=spec-pause][data-skill=mining]'), 'start work');
  ok(await ev(`const s=d.state.dominion.specialists.mining;return !s.paused&&s.action===document.querySelector('select[data-change=spec-assign][data-skill=mining]').options[1].value`), 'assigned and working');
  await layout('workforce');
  // A stage of a Great Work.
  await ev(`for(const [k,n] of Object.entries((await import('/src/data/dominion.js')).getWork('library').stages[0].needs))if(k!=='gold')d.state.inventory[k]=n;`);
  await click('[data-act=nav][data-view=greatworks]'); ok(await click('.dom-skyline [data-work=library]'), 'choose'); ok(await click('[data-act=project-give-all]'), 'give');
  ok(await ev(`return !!d.state.town.projects.gw_library_1?.doneAt`), 'stage finished'); await layout('greatworks');
  // A batch, an order, a party.
  await click('[data-act=nav][data-view=works]'); ok(await click('[data-act=batch-start][data-recipe=crate]'), 'batch'); await layout('works');
  await click('[data-act=nav][data-view=orders]'); ok(await click('[data-act=order-deliver]:not(:disabled)'), 'order'); await layout('orders');
  await click('[data-act=nav][data-view=guild]'); await click('[data-tab=people]');
  for (let i = 0; i < 3; i++) ok(await click('[data-act=guild-recruit]'), 'recruit'); await layout('people');
  await click('[data-tab=missions]'); ok(await click('[data-act=guild-mission][data-id=m_boarrun]'), 'mission');
  for (let i = 0; i < 3; i++) ok(await click('[data-act=guild-pick][aria-pressed=false]:not(:disabled)'), 'pick'); await layout('planner');
  ok(await click('[data-act=guild-send]'), 'send'); await layout('away');
  for (const v of ['finance', 'town', 'character', 'journal']) { await ev(`d.go('${v}')`); await layout(v); }
  const before = await ev(`(await import('/test/runebound-reimagined.harness.mjs')).save();const x=d.state.dominion;return{plots:d.state.town.plots.length,built:d.state.town.plots.map(p=>p.building).join(),people:Object.keys(x.guild.people),m:JSON.stringify(Object.values(x.guild.missions)[0].outcome),batch:Object.keys(x.batches),skill:x.specialists.mining.action}`);
  await open();
  const after = await ev(`const {state}=await import('/test/runebound-dominion.harness.mjs');window.st=state;const x=state.dominion;return{plots:state.town.plots.length,built:state.town.plots.map(p=>p.building).join(),people:Object.keys(x.guild.people),m:JSON.stringify(Object.values(x.guild.missions)[0].outcome),batch:Object.keys(x.batches),skill:x.specialists.mining.action}`);
  assert.deepEqual(after, before, 'the same after a reload'); checks++;
  // They come home; the report is heard once.
  await ev(`document.querySelector('[data-act=close-modal]')?.click();Object.values(st.dominion.guild.missions)[0].readyAt=1;location.hash='#guild'`); await sleep(1500);
  await ev(`document.querySelector('[data-act=close-modal]')?.click()`);
  ok(await click('[data-act=guild-collect]'), 'collect'); ok(!(await click('[data-act=guild-collect]')), 'only once');
  ok(await ev(`return st.dominion.guild.reports.length===1&&!Object.keys(st.dominion.guild.missions).length&&!!document.querySelector('.dom-report')`), 'report'); await layout('report');
  await send('Target.closeTarget', { targetId });
}
await Promise.all([run('desktop', 1440, 900), run('phone', 390, 844)]);
assert.deepEqual(problems, []);
console.log(`Age of Dominion browser run: ${checks} checks passed`); process.exit(0);
