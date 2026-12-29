import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {fastClock} from './ale-clock.mjs';
import {reconcile} from './ale-player.mjs';


const chrome = process.env.ALE_CHROME ?? 'http://127.0.0.1:9342';
const origin = process.env.ALE_URL ?? 'http://127.0.0.1:4196';
const directory = process.env.ALE_SCREENSHOTS;
const {webSocketDebuggerUrl} = await fetch(chrome+'/json/version').then(r=>r.json());
const ws = new WebSocket(webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});
let request=0;
const requests = new Map(), errors=[];
ws.addEventListener('message',({data})=>{
  const packet=JSON.parse(data);
  if(packet.method==='Runtime.exceptionThrown')errors.push(packet.params.exceptionDetails.exception?.description ?? packet.params.exceptionDetails.text);
  const entry=requests.get(packet.id);
  if(!entry)return;
  requests.delete(packet.id);
  clearTimeout(entry.timeout);
  if(packet.error)entry.reject(new Error(packet.error.message));
  else entry.resolve(packet.result);
});
function send(method,params={},sessionId){
  const id=++request;
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>{requests.delete(id);reject(new Error('CDP timeout: '+method));},12000);
    requests.set(id,{resolve,reject,timeout});
    ws.send(JSON.stringify({id,method,params,sessionId}));
  });
}
/** Runs in the page: serves, collects, walks to the cart, restocks and buys the counter and the Tiki Bar. With "amber" as goal, goes on to brew until somebody drinks an amber ale. */
function owner(goal){
  const log=window.ownerLog={presses:0,at:{},highestQueue:0,seconds:0},q=x=>document.querySelector(x),start=performance.now();
  const first=JSON.parse(localStorage.getItem('idle-realms:ale-to-empire:v1')).lifetime.served;
  const keys={},key=(code,on)=>{if(Boolean(keys[code])===on)return;keys[code]=on;window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))};
  const free=()=>['KeyW','KeyA','KeyS','KeyD'].forEach(code=>key(code,false));
  let route=null,ready=0,legStart=0;
  const press=selector=>{const b=q(selector);if(!b||b.disabled)return false;b.click();return true};
  const step=()=>{
    if(log.stop)return free();
    requestAnimationFrame(step);
    const brew=goal==='amber',now=performance.now(),s=JSON.parse(localStorage.getItem('idle-realms:ale-to-empire:v1')),{position}=aleDebug();
    log.seconds=(now-start)/1000;log.served=s.lifetime.served-first;
    log.highestQueue=Math.max(log.highestQueue,aleDebug().guests.filter(g=>g.mode==='queue').length);
    if(goal==='tiki'&&s.stage==='tiki')return free();
    const mark=(name,yes)=>{if(yes)log.at[name]??=+(log.seconds/60).toFixed(1)};
    mark('station',s.upgrades.includes('brewery'));mark('brewing',s.batches.length);mark('batch',s.lifetime.brewed);
    if(aleDebug().guests.some(g=>g.mode==='drinking'&&g.lines.amber)){mark('amber',true);return free()}
    if(now<ready)return;
    if(route){
      if(now-legStart>15000){log.failed='stuck at '+JSON.stringify(position)+' '+JSON.stringify(route);return}
      const leg=route[0];
      if(leg==='bench'){
        free();
        if(q('#panel').hidden){
          if(!/^(Collect|Open the brewing)/.test(q('#interact').textContent)){if(now-legStart<3000)return;log.failed='no station at '+JSON.stringify(position);return}
          log.presses++;q('#interact').click();ready=now+400;return;
        }
        if(press('[data-command="brew:amber"]')||press('[data-command="brew:pale"]'))log.presses++;
        q('#close').click();route.shift();legStart=now;ready=now+400;return;
      }
      if(leg==='trade'){
        free();
        if(q('#panel').hidden){q('#interact').click();ready=now+400;return}
        for(const [id,least] of [['ale',12],['pretzel',3],['rolls',3]])if(s.stock[id].units<=least&&JSON.parse(localStorage.getItem('idle-realms:ale-to-empire:v1')).gold>=(id==='ale'?15:8))press('[data-command="buy:'+id+'"]');
        if(brew&&(press('[data-command="provision:amber"]')||press('[data-command="provision:pale"]')))log.presses++;
        q('#close').click();route.shift();legStart=now;ready=now+400;return;
      }
      if(!q('#panel').hidden){free();q('#close').click();return}
      const [axis,to]=leg,off=to-position[axis],[less,more]=axis==='x'?['KeyA','KeyD']:['KeyW','KeyS'];
      if(Math.abs(off)<4){free();route.shift();legStart=now;if(!route.length)route=null;return}
      key(off<0?more:less,false);key(off<0?less:more,true);
      return;
    }
    ready=now+1000;
    if(!q('#panel').hidden){q('#close').click();return}
    const text=q('#interact').disabled?'':q('#interact').textContent;
    if(/^(Serve|Collect)/.test(text)){log.presses++;q('#interact').click();return}
    const buy=!s.upgrades.includes('counter')&&s.gold>=14&&s.reputation>=1?'upgrade:counter':s.gold>=85&&s.stage==='stand'&&s.reputation>=20?'expand':brew&&s.stage==='tiki'&&!s.upgrades.includes('brewery')&&s.gold>=50&&s.reputation>=25?'upgrade:brewery':'';
    if(buy){q('[data-panel=build]').click();press('[data-command="'+buy+'"]');q('#close').click();return}
    const waiting=aleDebug().guests.some(g=>g.mode==='queue'),low=s.stock.ale.units<=6&&s.gold>=15,snack=s.gold>=20&&(s.stock.rolls.units===0||s.stock.pretzel.units===0);
    if(brew&&!waiting&&s.upgrades.includes('brewery')){
      const has=(malt,hops)=>s.pantry.malt.units>=malt&&s.pantry.hops.units>=hops&&s.pantry.water.units>=10&&s.pantry.yeast.units>=2,done=s.batches[0]?.left===0;
      if(done||(!s.batches.length&&(s.xp.Brewing>=105?has(14,6):has(10,4)))){route=[['x',274],'bench',['x',400]];legStart=now;return}
      if(!s.batches.length&&s.gold>=25){route=[['x',s.stage==='tiki'?271:292],['y',350],'trade',['y',197],['x',400]];legStart=now;return}
    }
    if(!waiting&&(low||snack)){route=[['x',s.stage==='tiki'?271:292],['y',350],'trade',['y',197],['x',400]];legStart=now}
  };
  requestAnimationFrame(step);
}
const {browserContextId}=await send('Target.createBrowserContext');
try{
  const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
  const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
  const cdp=(method,params)=>send(method,params,sessionId);
  await cdp('Page.enable');
  await cdp('Runtime.enable');
  const evalPage=async expression=>{
    const result=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);
    return result.result.value;
  };
  const stored="JSON.parse(localStorage.getItem('idle-realms:ale-to-empire:v1'))";
  const wait=async (expression,ms=10000)=>{
    const end=Date.now()+ms;
    while(Date.now()<end){
      if(await evalPage(expression))return;
      await delay(60);
    }
    throw new Error(expression+'\n'+await evalPage('document.body.innerText.slice(-1800)')+'\n'+errors.join('\n'));
  };
  const go=async path=>{
    await cdp('Page.navigate',{url:origin+path});
    await wait('document.readyState==="complete"');
  };
  const click=selector=>evalPage(`(()=>{const button=document.querySelector(${JSON.stringify(selector)});if(!button||button.disabled)throw new Error('Unavailable click: '+${JSON.stringify(selector)});button.click();})()`);
  const screenshot=async name=>{
    if(!directory)return;
    await mkdir(directory,{recursive:true});
    const {data}=await cdp('Page.captureScreenshot',{format:'png'});
    await writeFile(directory+'/'+name+'.png',Buffer.from(data,'base64'));
  };
  // A walk ends where it should, however busy the machine is.
  async function hold(letter,until){
    const input={key:letter.toLowerCase(),code:'Key'+letter,windowsVirtualKeyCode:letter.charCodeAt(0)};
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',...input});
    if(typeof until==='string')await evalPage(`new Promise((done,fail)=>{const end=performance.now()+15000;(function look(){const {x,y}=aleDebug().position;if(${until})done();else if(performance.now()>end)fail(new Error('stuck at '+x+','+y));else requestAnimationFrame(look)})()})`);
    else if(until)await delay(until);
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',...input});
  }
  const read=()=>evalPage(stored);
  const action=()=>evalPage('(()=>{const b=document.querySelector("#interact");return b.disabled?"":b.textContent})()');
  const at=prefix=>wait(`!document.querySelector("#interact").disabled&&document.querySelector("#interact").textContent.startsWith(${JSON.stringify(prefix)})`);
  const close=async()=>{await click('#close');await wait('document.querySelector("#panel").hidden');};
  const desktop=()=>cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await desktop();
  await go('/index.html');
  await wait('document.querySelectorAll(".game-card").length===6');
  assert.deepEqual(await evalPage('[...document.querySelectorAll(".game-card .primary")].map(a=>a.getAttribute("href"))'),
    ['./runebound.html','./lifesim.html','./adventurersguild.html','./orcvillage.html','./godspit.html','./ale-to-empire.html']);
  await click('.game-card a[href="./ale-to-empire.html"]');
  await wait('document.querySelector("#intro")?.open');
  await screenshot('opening');
  // Same untouched save, now with the read-only position report.
  await go('/ale-to-empire.html?ale-debug');
  await wait('window.aleDebug&&document.querySelector("#loading").hidden&&document.querySelector("#intro").open');
  await click('#skip');
  assert.equal((await read()).gold,25);
  await hold('D','x>=390');
  await at('Serve');
  await screenshot('first-order-desktop');
  await hold('E',35);
  await at('Collect');
  const receipt=await read();
  assert.equal(receipt.gold,25);
  assert.ok(receipt.till>=2);
  await hold('E',35);
  await wait(`${stored}.till===0&&${stored}.lifetime.served===1`);
  assert.equal((await read()).gold,25+receipt.till);
  console.log('PASS hub launch, opening, walking, one press to serve and one to collect through ordinary controls');

  await hold('A','x<=294');await hold('S','y>=345');
  await at('Trade');
  await hold('E',35);
  await wait('!document.querySelector("#panel").hidden');
  const before=await read();
  await click('[data-command="buy:ale"]');
  const after=await read();
  assert.equal(after.gold,before.gold-15);
  assert.equal(after.stock.ale.units,before.stock.ale.units+20);
  await close();
  await hold('W','y<=200');await hold('D','x>=390');
  await wait('!/Approach|Step/.test(document.querySelector("#interact").textContent)');
  assert.deepEqual(reconcile(await read()),{cash:0,stock:0});
  console.log('PASS restock trip on foot at normal speed');

  // The same game, continued from that save on a faster clock, played by an owner who uses the page's own keys and buttons.
  const speed=12;
  const {identifier}=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:fastClock(speed)});
  await cdp('Page.reload');
  await wait('window.aleDebug&&document.querySelector("#loading").hidden');
  await evalPage(`(${owner})('tiki')`);
  const started=Date.now();
  await wait(`window.ownerLog.failed||${stored}.stage==='tiki'`,200000);
  const played=await evalPage('window.ownerLog');
  assert.equal(played.failed,undefined);
  const {highestQueue}=played;
  const tiki=await read();
  assert.equal(tiki.stage,'tiki','normal play did not reach the Tiki Bar');
  assert.ok(highestQueue<=4,'queue of '+highestQueue);
  assert.ok(tiki.stock.rolls.value>=0&&tiki.lifetime.purchases>1500);
  assert.deepEqual(reconcile(tiki),{cash:0,stock:0});
  await evalPage('ownerLog.stop=true');
  // On into brewing, still through the page: build the station, buy ingredients, brew, collect and pour.
  await evalPage(`(${owner})('amber')`);
  await wait("window.ownerLog.failed||window.ownerLog.at.amber",240000);
  const brewer=await evalPage('window.ownerLog'),beer=await read();
  assert.equal(brewer.failed,undefined);
  assert.ok(beer.lifetime.brewed>=20&&beer.upgrades.includes('brewery'));
  assert.deepEqual(reconcile(beer),{cash:0,stock:0});
  await screenshot('amber-served-desktop');
  await evalPage('ownerLog.stop=true');
  console.log('PASS natural brewing, from the Tiki Bar to the first amber ale drunk',JSON.stringify({minutesAfterTiki:brewer.at,pressesPerMinute:+(brewer.presses/brewer.seconds*60).toFixed(1),day:beer.day,brewed:beer.lifetime.brewed}));
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  await cdp('Page.reload');
  await wait('document.querySelector("#location")?.textContent==="Tiki Bar"');
  const resumed=await read();
  assert.deepEqual(reconcile(resumed),{cash:0,stock:0});
  await screenshot('tiki-desktop');
  await click('[data-panel=books]');
  await wait('document.querySelector("#panel-content").innerText.includes("Operating profit")');
  await close();
  console.log('PASS natural Tiki Bar purchase, financial reconciliation and reload',JSON.stringify({gameMinutes:+(played.seconds/60).toFixed(1),realSeconds:Math.round((Date.now()-started)/1000),pressesPerOrder:+(played.presses/played.served).toFixed(2),highestQueue,day:tiki.day,served:tiki.lifetime.served}));

  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  for(const [width,height] of [[390,844],[844,390],[768,1024]]){
    await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});
    await wait('innerWidth==='+width+' && Math.abs(document.querySelector("#world canvas").getBoundingClientRect().width-document.querySelector("#world").clientWidth)<=2');
    assert.ok(await evalPage('document.documentElement.scrollWidth<=innerWidth'));
    assert.ok(await evalPage('document.querySelector("#interact").getBoundingClientRect().height>=44'));
    assert.ok(await evalPage('document.querySelector("[data-move=south]").getBoundingClientRect().height>=44'));
    if(width===844)await screenshot('tiki-landscape');
    if(width===390){
      await screenshot('tiki-mobile');
      const pos=(await read()).position;
      const target=await evalPage('(()=>{const r=document.querySelector("[data-move=west]").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
      await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[target]});
      await delay(320);
      await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await wait(`${stored}.position.x<${pos.x-12}`,6000);
      await click('[data-panel=settings]');
      const time=(await read()).time;
      await delay(900);
      assert.ok(Math.abs((await read()).time-time)<.01);
      await close();
    }
  }
  await go('/index.html');
  await wait('document.querySelector(".continue-card[href*=ale-to-empire]")?.innerText.includes("Tiki Bar")');
  // An accelerated clock checkpoint tests rollover independently of the natural milestone run.
  await evalPage(`(()=>{const s=${stored};s.time=179.8;localStorage.setItem('idle-realms:ale-to-empire:v1',JSON.stringify(s));
    localStorage.setItem('orc-village-v1','g6-reset-isolation-fixture')})()`);
  await go('/ale-to-empire.html');
  await wait('document.querySelector("#panel")?.hidden===false && document.querySelector("#panel-title").textContent==="End of day"');
  assert.equal((await read()).history.length,resumed.history.length+1);
  assert.ok((await read()).day>resumed.day);
  await close();
  await click('[data-panel=settings]');await click('[data-command=reset]');
  assert.equal((await read()).stage,'tiki');
  await click('#keep');await close();
  await click('[data-panel=settings]');await click('[data-command=reset]');await click('#confirm-reset');
  await wait('document.querySelector("#intro")?.open');
  assert.equal(await read(),null);
  assert.equal(await evalPage("localStorage.getItem('orc-village-v1')"),'g6-reset-isolation-fixture');
  assert.deepEqual(errors,[]);
  console.log('PASS accelerated daily rollover and confirmed Game 6-only reset');
  console.log('PASS portrait touch movement, landscape and tablet layout, paused menu, and hub continue card');
} finally {
  await send('Target.disposeBrowserContext',{browserContextId});
  ws.close();
}
