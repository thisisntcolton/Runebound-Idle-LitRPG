// Milestone 1 in a real browser: the whole chain by clicking, at four widths.
//   vite on RB_BASE_URL (default http://127.0.0.1:4193), Chrome on CDP_PORT (default 9224)
//   SHOTS=<folder> also saves pictures
import fs from 'node:fs';
import assert from 'node:assert/strict';
const base = process.env.RB_BASE_URL || 'http://127.0.0.1:4193', port = process.env.CDP_PORT || 9224, shots = process.env.SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
const { webSocketDebuggerUrl } = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
const ws = new WebSocket(webSocketDebuggerUrl); await new Promise(r => { ws.onopen = r; });
let id = 0; const waiting = new Map(), problems = [];
ws.onmessage = m => { const d = JSON.parse(m.data);
  if (d.id) { waiting.get(d.id)?.(d); waiting.delete(d.id); }
  else if (d.method === 'Runtime.exceptionThrown') problems.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text); };
const send = (method, params = {}, sessionId) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });
const sleep = t => new Promise(r => setTimeout(r, t));
let checks = 0; const ok = (v, text) => { checks++; assert.ok(v, text); };

// Each width is its own browser profile, so they can run side by side.
await Promise.all([['desktop', 1440, 900], ['tablet', 768, 1024], ['phone', 390, 844], ['small', 320, 640]].map(async ([name, width, height]) => {
  const { result: { browserContextId } } = await send('Target.createBrowserContext');
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 });
  await s('Page.navigate', { url: `${base}/runebound.html` }); await sleep(3000);
  const ev = async e => { const r = await s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(`${name}: ${r.result.exceptionDetails.exception?.description}`); return r.result.result?.value; };
  const click = async sel => { ok(await ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)});if(!b||b.disabled)return false;b.scrollIntoView({block:'center'});b.click();return true})()`), `${name}: can press ${sel}`); await sleep(250); };
  const look = async (label, sel) => {
    await sleep(500); await ev('h.dismiss()'); await sleep(200);
    const l = await ev('h.layout()');
    ok(!l.pageOverflow && !l.panelOverflow, `${name} ${label}: sideways scroll ${JSON.stringify(l)}`);
    ok(!l.brokenImages.length, `${name} ${label}: ${l.brokenImages}`); ok(!l.duplicateIds.length, `${name} ${label}: ids ${l.duplicateIds}`);
    const small = await ev(`[...document.querySelectorAll('.rb-district-tabs button,.rb-project button,.rb-row-buttons button,.rb-hall-row')].filter(b=>b.offsetHeight<44||b.scrollWidth>b.clientWidth+1).map(b=>b.textContent.trim()+" "+b.offsetHeight+"h "+b.scrollWidth+">"+b.clientWidth)`);
    ok(!small.length, `${name} ${label}: cramped buttons ${small}`);
    if (!shots) return;
    await ev('h.dismiss()'); await sleep(300); await ev('h.dismiss()');
    await ev(`(document.querySelector(${JSON.stringify(sel)})||document.body).scrollIntoView({block:'start'})`); await sleep(200);
    fs.writeFileSync(`${shots}/${label}-${name}.jpg`, Buffer.from((await s('Page.captureScreenshot', { format: 'jpeg', quality: 82 })).result.data, 'base64'));
  };
  const plots = () => ev('h.state.town.plots.length');

  // Era I shows no districts.
  await ev(`(async()=>{window.h=await import('/test/runebound-reimagined.harness.mjs');h.fixture({advanced:true});h.state.town.unlocked=true;h.go('town')})()`); await sleep(400);
  ok(!await ev(`!!document.querySelector('.rb-district-tabs')`), `${name}: Era I has no district tabs`);

  // Era II: charter, by its own button.
  await ev(`(()=>{const s=h.state;s.era=2;s.ending='broken';s.ascensions=5;s.gold=2e7;s.ledger&&(s.ledger.settled=true);for(const k in s.skills)s.skills[k].xp=2e8;
    Object.assign(s.inventory,{yew_log:900,elder_log:900,steel_bar:400,runite_bar:200,coal:3000,iron_ore:9000,iron_bar:300,mythril_bar:300,bronze_bar:300,willow_log:300,maple_log:300,rune_shard:50,trout:800,pr_emberforge_ember_steel:300});
    const kinds=['smithy','market_stall','cafe','inn','quarry','lumber_yard'];kinds.forEach((b,i)=>{Object.assign(s.town.plots[i],{owned:true,building:b,level:2,stock:{},progress:0});s.town.staff['w'+i]={id:'w'+i,name:'Worker '+i,icon:'🧑‍🌾',trait:'charming',skill:3,wage:20,assigned:i}});
    h.dismiss();h.go('town')})()`); await sleep(300);
  await click('[data-act="district-tab"][data-district="craftsmens_ward"]');
  ok(!await ev(`!!document.querySelector('.rb-business-district [data-act="buy-plot"], .rb-business-district [data-act="project-give"]:not(:disabled)')`), `${name}: a district whose turn has not come takes nothing`);
  await click('[data-act="district-tab"][data-district="merchant_quarter"]'); await look('charter', '.rb-district-tabs');
  await click('[data-act="project-give"][data-key="gold"]'); ok(await plots() === 9, 'part paid opens nothing');
  await click('[data-act="project-give-all"][data-project="freehold_charter"]'); ok(await plots() === 12, `${name}: twelve plots`);

  const offered = () => ev(`[...document.querySelectorAll('[data-act="build"]')].map(b=>b.dataset.building).join()`);
  for (const [i, kept] of [[9, 'pr_town_hall'], [10, 'pr_warehouse']]) {
    await click(`[data-act="select-plot"][data-plot="${i}"]`); ok(await offered() === kept, `${name}: parcel ${i + 1} offers only ${kept}`);
    ok(/Kept for the/.test(await ev(`document.querySelector('.rb-parcel[data-plot="${i}"]').textContent`)), `${name}: and says so`);
  }
  ok(!/required/.test(await ev(`document.querySelector('.rb-parcel-grid').textContent`)), `${name}: owned land asks for no town level`);
  await look('kept-parcels', '.rb-parcel-grid');
  await click('[data-act="select-plot"][data-plot="11"]'); ok(!/pr_/.test(await offered()) && (await offered()).includes('smithy'), `${name}: the third is for a business`);
  await click('[data-act="select-plot"][data-plot="9"]'); await click('[data-act="build"][data-building="pr_town_hall"]');
  await click('[data-act="select-plot"][data-plot="10"]'); await click('[data-act="build"][data-building="pr_warehouse"]');
  await click('[data-act="select-plot"][data-plot="11"]'); await click('[data-act="build"][data-building="smithy"]');
  ok(!await ev(`!!document.querySelector('[data-act="build"][data-building="pr_town_hall"]')`), 'one Town Hall');
  await ev(`h.state.town.plots[1].haltedUntil=Date.now()+36e5`);
  await click('[data-act="select-plot"][data-plot="9"]'); await look('quarter', '.rb-district-tabs'); await look('town-hall', '.rb-hall-list');
  ok(/Raided/.test(await ev(`document.querySelector('.rb-hall-row.trouble[data-plot="1"]').textContent`)), `${name}: the Hall shows a raid`);
  await click('[data-act="project-give-all"][data-project="cinderworks_gate"]');

  await click('[data-act="district-tab"][data-district="old_hearthwick"]');
  ok(/Raided/.test(await ev(`document.querySelector('.rb-parcel[data-plot="1"]').textContent`)), `${name}: so does the parcel`);
  await click('.rb-parcel[data-plot="0"]'); await click('[data-act="smithy-order"][data-order="caravan_frame"]'); await look('work-order', '.rb-business-district ~ *');
  ok(await ev(`h.state.town.plots[0].order`) === 'caravan_frame', 'order set');
  await ev(`(async()=>{const t=await import('/src/systems/town.js');t.stockBuilding(0,'pr_emberforge_ember_steel',100);t.stockBuilding(0,'elder_log',150);for(let i=0;i<40;i++)t.tickTown(60000);h.state.inventory.elder_log=400})()`);
  ok(await ev(`h.state.inventory.pr_bridge_caravan_frame>=20`), `${name}: frames made`);

  await click('[data-act="district-tab"][data-district="merchant_quarter"]'); await click('[data-act="select-plot"][data-plot="9"]');
  await click('[data-act="project-give-all"][data-project="great_warehouse"]');
  await click('[data-act="select-plot"][data-plot="10"]');
  await click('[data-act="wh-deposit"][data-item="iron_ore"][data-qty="all"]'); await click('[data-act="wh-deposit"][data-item="trout"][data-qty="100"]');
  await click('[data-act="wh-keep"][data-item="iron_ore"][data-qty="100"]'); await click('[data-act="wh-collect"]'); await look('warehouse', '.town-detail, .rb-district-tabs');
  ok(await ev(`h.state.town.warehouse.stock.iron_ore>0&&h.state.town.warehouse.keep.iron_ore===100&&h.state.town.warehouse.collect===true`), `${name}: Warehouse settings`);
  await click('[data-act="wh-withdraw"][data-item="trout"]');
  await click('[data-act="district-tab"][data-district="old_hearthwick"]'); await click('.rb-parcel[data-plot="1"]');
  if (await ev(`!!document.querySelector('[data-act="town-tab"][data-tab="stock"]')`)) await click('[data-act="town-tab"][data-tab="stock"]');
  await click('[data-act="wh-route"][data-shifts="100"]'); await click('[data-act="wh-send"][data-plot="1"]'); await look('stock-tab', '[data-act="town-tab"]');
  ok(await ev(`h.state.town.plots[1].stock.iron_ore>0`), `${name}: goods sent`);
  const before = await ev(`JSON.stringify([h.state.town.projects,h.state.town.warehouse.keep,h.state.town.plots.map(p=>p.building)])`);
  await ev('h.save()'); await s('Page.reload'); await sleep(3000);
  await ev(`(async()=>{window.h=await import('/test/runebound-reimagined.harness.mjs')})()`);
  ok(await ev(`JSON.stringify([h.state.town.projects,h.state.town.warehouse.keep,h.state.town.plots.map(p=>p.building)])`) === before, `${name}: the same after a reload`);
  await send('Target.disposeBrowserContext', { browserContextId });
  console.log(`  ✓ ${name} ${width}px`);
}));
ws.close(); assert.deepEqual(problems, []); console.log(`${checks} checks, 0 failures, no page errors`);
