// Emberforge in a real browser, played from an ordinary Era II save by its own
// buttons. The only help is time: `skip` runs the game's own loop faster.
//   vite on RB_BASE_URL (default http://127.0.0.1:4193), Chrome on CDP_PORT (default 9224)
//   SHOTS=<folder> also saves pictures; ONLY=desktop,phone picks widths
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
const E = 'pr_emberforge_';

const widths = [['desktop', 1440, 900], ['tablet', 768, 1024], ['phone', 390, 844], ['small', 320, 640], ['landscape', 844, 390]].filter(([n]) => !process.env.ONLY || process.env.ONLY.split(',').includes(n));
await Promise.all(widths.map(async ([name, width, height]) => {
  const { result: { browserContextId } } = await send('Target.createBrowserContext');
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => send(m, p, sessionId);
  await s('Page.enable'); await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 600 || height < 500 });
  const ev = async e => { const r = await s('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true });
    if (r.result.exceptionDetails) throw new Error(`${name}: ${r.result.exceptionDetails.exception?.description}\n${e.slice(0, 200)}`); return r.result.result?.value; };
  const open = async () => { await s('Page.navigate', { url: `${base}/runebound.html` }); await sleep(3500); await ev(`(async()=>{window.h=await import('/test/runebound-reimagined.harness.mjs')})()`); };
  const click = async (sel, wait = 120) => { ok(await ev(`(()=>{const b=document.querySelector(${JSON.stringify(sel)});if(!b||b.disabled)return false;b.scrollIntoView({block:'center'});b.click();return true})()`), `${name}: can press ${sel}`); await sleep(wait); };
  const act = (a, more = {}) => `[data-act="${a}"]` + Object.entries(more).map(([k, v]) => `[data-${k}="${v}"]`).join('');
  const nav = async (hub, view) => { await click(`#hub-nav ${act('nav', { view: hub })}`); if (view && view !== hub) await click(`#sidebar ${act('nav', { view })}`); };
  const site = place => click(`.rb-site-tabs ${act('realm-site', { site: place })}`);
  const from = Date.now(), until = async (test, minutes, what) => { if (process.env.TIMES) console.log(name, ((Date.now() - from) / 1000).toFixed(1), what); ok(await ev(`(()=>{const s=h.state,p=s.portalRealms;h.skip(${minutes * 60000},()=>${test});return !!(${test})})()`), `${name}: ${what} within ${minutes} minutes: ${await ev(`JSON.stringify([h.state.activity,h.state.combat.playerHp,h.state.portalRealms.tally])`)}`); };
  const done = q => `s.quests.completed.${q}`;
  const look = async (label, sel = '#main-panel') => {
    await sleep(350); await ev('h.dismiss()'); await sleep(60);
    const l = await ev('h.layout()');
    ok(!l.pageOverflow && !l.panelOverflow, `${name} ${label}: sideways scroll ${JSON.stringify(l)}`);
    ok(!l.brokenImages.length, `${name} ${label}: ${l.brokenImages}`); ok(!l.duplicateIds.length, `${name} ${label}: ids ${l.duplicateIds}`);
    const small = await ev(`!['atlas','emberforge','cargo'].includes(h.renderer.ui.view)?[]:[...document.querySelectorAll('#main-panel button:not(.rb-standing):not(.rb-hotspot):not(.rb-node)')].filter(b=>b.offsetParent&&(b.offsetHeight<44||b.scrollWidth>b.clientWidth+1)).map(b=>b.textContent.trim().slice(0,40)+" "+b.offsetHeight+"h "+b.scrollWidth+">"+b.clientWidth)`);
    ok(!small.length, `${name} ${label}: cramped buttons ${small}`);
    if (!shots) return;
    await ev(`document.getElementById('popup-container').replaceChildren();document.getElementById('main-panel').scrollTop=0;${sel === '#main-panel' ? '' : `(document.querySelector(${JSON.stringify(sel)})||document.body).scrollIntoView({block:'start'})`}`); await sleep(500);
    fs.writeFileSync(`${shots}/${label}-${name}.jpg`, Buffer.from((await s('Page.captureScreenshot', { format: 'jpeg', quality: 84 })).result.data, 'base64'));
  };

  const look0 = async label => { if (shots) fs.writeFileSync(`${shots}/${label}-${name}.jpg`, Buffer.from((await s('Page.captureScreenshot', { format: 'jpeg', quality: 84 })).result.data, 'base64')); };

  await open();
  // Era I hears nothing about it, even at level 99.
  await ev(`h.eligibleSave({level:99});h.state.era=1;h.state.ending=null;h.settleRealms();h.go('journal')`); await sleep(150);
  ok(!await ev(`/Atlas|Emberforge|Beyond the Door/.test(document.getElementById('app').textContent)`), `${name}: Era I is told nothing`);
  await ev(`location.hash='#atlas'`); await sleep(150); ok(await ev(`h.renderer.ui.view!=='atlas'`), `${name}: nor by address`);

  await ev(`h.eligibleSave()`); await sleep(200); await look('town-before', '.rb-town-diorama');
  // The Door That Stayed.
  await click('.rb-town-door'); await look('atlas-dormant');
  ok(!await ev(`document.querySelector('.rb-node.later').matches('button')||!!document.querySelector('[data-act="realm-travel"]')`), `${name}: unreached realms are not buttons and there is no way through yet`);
  await click(act('door-look')); await click(act('door-ask')); await click(act('realm-give', { quest: 'pr_q001' }));
  await look('atlas-open');
  await click(act('realm-travel', { realm: 'emberforge' }), 150);
  if (shots) fs.writeFileSync(`${shots}/arrival-${name}.jpg`, Buffer.from((await s('Page.captureScreenshot', { format: 'jpeg', quality: 84 })).result.data, 'base64'));
  ok(await ev(`h.renderer.ui.view==='emberforge'&&h.state.portalRealms.at==='emberforge'&&!!document.getElementById('rb-arrival')`), `${name}: arrives at once`);
  await sleep(1300); ok(!await ev(`!!document.getElementById('rb-arrival')`), `${name}: and the curtain goes`);
  await click(act('realm-meet', { person: 'guide' })); ok(await ev(`!!document.querySelector('.rb-speech')`), `${name}: he answers`);
  await look('foundry');
  // Home and back, from the bar on every screen.
  await nav('skills'); await click('.rb-away ' + act('realm-travel', { realm: 'hearthwick' })); ok(await ev(`h.state.portalRealms.at==='hearthwick'&&!document.querySelector('.rb-away')`), `${name}: home from anywhere`);
  await nav('atlas'); await click(act('realm-select', { realm: 'emberforge' })); await click(act('realm-travel', { realm: 'emberforge' }));

  await site('survey'); await click(act('start-action', { action: 'pr_basalt' })); await sleep(200); ok(await ev(`!!document.querySelector('.rb-fxloop.mining_impact')`), `${name}: work shows`);
  await until(done('pr_q011'), 20, 'the Forge Beyond the Gate'); await look('survey');
  await click(act('start-action', { action: 'pr_cinder_iron' })); await until(`(s.inventory.${E}cinder_iron||0)>=130`, 90, 'iron');
  // The first cargo, while the furnace runs.
  await nav('atlas', 'cargo'); await click(act('cargo-pack', { item: 'iron_ore', qty: 50 })); await look('cargo-pack'); await click(act('cargo-send'));
  ok(await ev(`Object.keys(h.state.portalRealms.shipments).length===1`), `${name}: one shipment`);
  await click(act('cargo-cancel')); ok(await ev(`!Object.keys(h.state.portalRealms.shipments).length&&h.state.inventory.iron_ore===4000`), `${name}: called off, all back`);
  await click(act('cargo-pack', { item: 'iron_ore', qty: 50 })); await click(act('cargo-send')); await look('cargo-road');
  await nav('atlas', 'emberforge'); await site('halls'); await click(act('start-action', { action: 'pr_flux' })); await until(`(s.inventory.${E}smelter_flux||0)>=60`, 20, 'flux');
  await until(done('pr_q005'), 10, 'the first cargo arrives while the furnace runs');
  await click(act('start-action', { action: 'pr_ember_steel' })); await sleep(200); ok(await ev(`!!document.querySelector('.rb-fxloop.forge_sparks')`), `${name}: sparks`);
  await until(done('pr_q012'), 30, 'Iron Under Ash'); await until(`(s.inventory.${E}ember_steel||0)>=60`, 30, 'steel'); await look('halls');
  await click(act('realm-give', { quest: 'pr_q013' })); ok(await ev(`!!h.state.quests.completed.pr_q013`), `${name}: fuel handed over`);
  await site('survey'); await click(act('start-action', { action: 'pr_heatstone' })); await until(`(s.inventory.${E}heatstone||0)>=12`, 20, 'heatstone');
  await site('halls'); await click(act('start-action', { action: E + 'riveted_gloves' })); await until(`(s.inventory.${E}riveted_gloves||0)>=1`, 5, 'gloves');
  await nav('character', 'inventory'); await click(act('item-menu', { item: E + 'riveted_gloves' })); ok(await ev(`/12% of heat|Turns aside/.test(document.getElementById('modal-window').textContent)`), `${name}: the bag says what gloves are for`); await click(act('equip-item'));

  // Four creatures, watched and not.
  await nav('atlas', 'emberforge'); await site('depths'); await look('depths');
  for (const [m, q] of [['cinder_mite', 40], ['basalt_shell', 40], ['forge_wraith', 40], ['brass_jackal', 50]]) {
    await click(act('fight', { monster: E + m })); await sleep(1600); ok(await ev(`h.state.activity?.type==='combat'&&!!document.querySelector('.rb-foe.drawn')&&document.querySelector('.rb-foe-line')?.textContent.length>5`), `${name}: ${m} is drawn and described ${await ev(`JSON.stringify([h.state.activity,h.state.combat.playerHp,document.querySelector('.rb-foe')?.className,document.querySelector('.rb-foe-line')?.textContent,h.renderer.ui.view])`)}`);
    await look(`fight-${m}`, '.rb-stage');
    await until(`(p.tally['slew.${E}${m}']||0)>=${q}`, 90, `${q} of ${m}`);
  }
  await until(done('pr_q015'), 90, 'the Brass Trail'); ok(await ev(`!!h.state.quests.completed.pr_q016`), `${name}: Smoke and Stone`);
  await site('halls'); await click(act('start-action', { action: 'pr_coolant' })); await until(done('pr_q014'), 5, 'Cooling the Crucible');

  // License, crew, supplies.
  await site('survey'); await click(act('start-action', { action: 'pr_cinder_iron' })); await until(`(s.inventory.${E}cinder_iron||0)>=160`, 90, 'iron for the crew');
  await site('halls'); await click(act('start-action', { action: 'pr_flux' })); await until(`(s.inventory.${E}smelter_flux||0)>=90`, 20, 'flux for the crew');
  await site('outpost'); await look('outpost-unlicensed'); await click(act('outpost-improve')); await click(act('outpost-hire')); ok(await ev(`/provisions/i.test(document.querySelector('.rb-outpost-status').textContent)`), `${name}: it says it is hungry`);
  await click(act('outpost-job', { job: 'smelt' })); await click('.rb-outpost-status ' + act('nav', { view: 'cargo' })); await click(act('cargo-suggest')); await click(act('cargo-send'));

  // The Warden.
  await nav('atlas', 'emberforge'); await site('sanctum'); await click(act('realm-drink', { item: E + 'crucible_coolant' })); await look('sanctum');
  await click(act('fight', { monster: E + 'crucible_warden' })); await sleep(1600); await look('fight-warden', '.rb-stage');
  await ev(`(()=>{const s=h.state;h.skip(300000,()=>(s.combat.tactic?.cool||0)>2000)})()`); await sleep(500); await look('fight-warden-cooling', '.rb-stage');
  ok(await ev(`!h.state.portalRealms.firstClears['${E}crucible_warden']`), `${name}: no trophy yet`);
  await until(done('pr_q018'), 60, 'the Crucible Warden');
  const cores = await ev(`h.state.inventory.${E}warden_core`);
  await until(`(p.tally['slew.${E}crucible_warden']||0)>=3`, 60, 'and again'); ok(await ev(`h.state.quests.completed.pr_q018&&h.state.inventory.${E}warden_core`) <= cores + 4, `${name}: the quest pays once`);
  await click(act('stop-combat'));

  // Steel made by the crew, shipped home, counted by the Hall.
  await site('outpost'); await until(`(p.depots.emberforge.stock.${E}ember_steel||0)>=6`, 90, 'the crew pours'); await look('outpost-working');
  for (let round = 0; round < 12 && !await ev(`(h.state.portalRealms.depots.emberforge.stock.${E}ember_steel||0)>=20`); round++) {
    await nav('atlas', 'cargo'); await click(act('cargo-route', { from: 'hearthwick' })); await click(act('cargo-suggest')); if (await ev(`!document.querySelector('[data-act="cargo-send"]').disabled`)) await click(act('cargo-send'));
    await until(`(p.depots.emberforge.stock.${E}ember_steel||0)>=20||false`, 40, 'x').catch(() => {});
  }
  await nav('atlas', 'cargo'); await click(act('cargo-route', { from: 'emberforge' })); await click(act('cargo-suggest')); await click(act('cargo-send'));
  await until(done('pr_q017'), 15, 'A Kiln of Our Own'); await look('cargo-home');
  await nav('journal'); await look('journal');
  await nav('character', 'achievements'); await look('achievements'); await nav('combat', 'abilities'); await look('abilities'); await nav('combat'); await look('combat');
  await click('.rb-away ' + act('realm-travel', { realm: 'hearthwick' })); await nav('town'); await look('town-after', '.rb-town-diorama'); ok(await ev(`(()=>{const t=document.querySelector('.rb-town-trophy').getBoundingClientRect();return ![...document.querySelectorAll('.rb-town-diorama .rb-map-door')].some(e=>{const r=e.getBoundingClientRect();return r.left<t.right&&r.right>t.left&&r.top<t.bottom&&r.bottom>t.top})})()`), `${name}: the trophy covers no sign`); await look('district', '.rb-business-district');
  ok(await ev(`!!document.querySelector('.rb-town-trophy')`), `${name}: the trophy stands`);

  // A reload changes nothing.
  const before = await ev(`(()=>{h.save();const p=h.state.portalRealms;return JSON.stringify([p.tally,p.firstClears,p.paid,p.depots,h.state.quests.completed,h.state.look])})()`);
  await open(); const after = await ev(`(()=>{const p=h.state.portalRealms;return JSON.stringify([p.tally,p.firstClears,p.paid,p.depots,h.state.quests.completed,h.state.look])})()`);
  ok(before === after, `${name}: a reload keeps it all`);

  // Ascending with goods on the road: called back once, reset with the rest, and nothing arrives later.
  await ev(`h.dismiss();h.state.gold=1e6;h.state.inventory.coal=100`); await nav('atlas', 'cargo'); await click(act('cargo-route', { from: 'hearthwick' })); await click(act('cargo-suggest')); await click(act('cargo-send'));
  const sent = await ev(`JSON.stringify(Object.values(h.state.portalRealms.shipments))`); ok(JSON.parse(sent).length > 0, `${name}: something is on the road`);
  await ev(`h.go('ascension')`); await click(act('ascend')); await look0('ascend-warning');
  ok(await ev(`/called back first/.test(document.getElementById('app').parentElement.textContent)`), `${name}: the warning says what happens to cargo`);
  await click(act('confirm-ascend'), 500);
  ok(await ev(`(()=>{const s=h.state,p=s.portalRealms;return !Object.keys(p.shipments).length&&p.history[0].outcome==='recalled'&&!s.inventory.coal&&s.gold<1e5&&!Object.keys(p.depots.emberforge.stock).length&&!!p.firstClears['${E}crucible_warden']})()`), `${name}: called back, then reset`);
  const calm = await ev(`JSON.stringify([h.state.inventory.coal||0,h.state.portalRealms.depots])`); await ev(`h.skip(3600000,()=>false)`);
  ok(await ev(`JSON.stringify([h.state.inventory.coal||0,h.state.portalRealms.depots])`) === calm, `${name}: and nothing arrives afterwards`);
  await send('Target.closeTarget', { targetId });
}));
assert.deepEqual(problems, []);
console.log(`${checks} checks passed at ${widths.map(w => w[0]).join(', ')}`);
process.exit(0);
