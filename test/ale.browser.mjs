import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';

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
  async function hold(letter,ms){
    const input={key:letter.toLowerCase(),code:'Key'+letter,windowsVirtualKeyCode:letter.charCodeAt(0)};
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',...input});
    if(ms)await delay(ms);
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',...input});
  }
  const read=()=>evalPage(stored);
  const action=()=>evalPage('(()=>{const b=document.querySelector("#interact");return b.disabled?"":b.textContent})()');
  const at=prefix=>wait(`!document.querySelector("#interact").disabled&&document.querySelector("#interact").textContent.startsWith(${JSON.stringify(prefix)})`);
  const close=async()=>{await click('#close');await wait('!document.querySelector("#panel").open');};
  const desktop=()=>cdp('Emulation.setDeviceMetricsOverride',{width:1440,height:900,deviceScaleFactor:1,mobile:false});
  await desktop();
  await go('/index.html');
  await wait('document.querySelectorAll(".game-card").length===6');
  assert.deepEqual(await evalPage('[...document.querySelectorAll(".game-card .primary")].map(a=>a.getAttribute("href"))'),
    ['./runebound.html','./lifesim.html','./adventurersguild.html','./orcvillage.html','./godspit.html','./ale-to-empire.html']);
  await click('.game-card a[href="./ale-to-empire.html"]');
  await wait('document.querySelector("#intro")?.open');
  await screenshot('opening');
  await click('#skip');
  assert.equal((await read()).gold,25);
  await hold('D',650);
  await at('Pour');
  await hold('E',35);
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
  console.log('PASS hub launch, opening, walking, pour, serve and collect through ordinary controls');

  async function supply(){
    await hold('A',795);await hold('S',1190);
    await at('Trade');
    await hold('E',35);
    await wait('document.querySelector("#panel").open');
    const before=await read();
    await click('[data-command=buy]');
    const after=await read();
    assert.equal(after.gold,before.gold-15);
    assert.equal(after.beer,before.beer+20);
    await close();
    await hold('W',1190);await hold('D',795);
    await wait('!/Approach|Step/.test(document.querySelector("#interact").textContent)');
  }
  await supply();
  assert.equal((await read()).tutorial,5);
  await wait('Number(document.querySelector("#queue").textContent.match(/^([0-9]+) in line$/)?.[1]??0)>=2',26000);
  const until=Date.now()+280000;
  let upgraded=false, highestQueue=0, iterations=0;
  while(Date.now()<until){
    iterations++;
    const s=await read();
    highestQueue=Math.max(highestQueue,await evalPage('Number(document.querySelector("#queue").textContent.match(/^([0-9]+) in line$/)?.[1]??0)'));
    if(!upgraded&&s.gold>=14&&s.reputation>=1){
      await click('[data-panel=build]');
      await click('[data-command="upgrade:counter"]');
      assert.ok((await read()).upgrades.includes('counter'));
      upgraded=true;
      await close();
      console.log('PASS counter upgrade after normal first trade and restock');
    }
    if(upgraded&&s.gold>=85&&s.reputation>=20){
      await click('[data-panel=build]');
      await click('[data-command=tiki]');
      assert.equal((await read()).stage,'tiki');
      await close();
      break;
    }
    const text=await action();
    if(/^(Pour|Serve|Collect)/.test(text)){
      await click('#interact');
      await delay(text.startsWith('Pour')?740:130);
    }else if(s.beer===0&&s.gold>=15){
      await supply();
    }else if(await evalPage('document.querySelector("#panel").open')){
      await close();
    }else await delay(160);
  }
  const tiki=await read();
  assert.equal(tiki.stage,'tiki','normal play did not reach the Tiki Bar');
  assert.ok(highestQueue>=2,'expected at least two queued customers');
  assert.equal(tiki.lifetime.revenue/100,tiki.gold+tiki.till-25+15*Math.round((tiki.beer+tiki.mugs.length+(tiki.lifetime.goods/75)-20)/20)+99);
  await wait('document.querySelector("#location").textContent==="Tiki Bar"');
  await screenshot('tiki-desktop');
  await click('[data-panel=books]');
  await wait('document.querySelector("#panel-content").innerText.includes("Net profit")');
  await screenshot('ledger-desktop');
  await close();
  await cdp('Page.reload');
  await wait('document.querySelector("#location")?.textContent==="Tiki Bar"');
  assert.deepEqual((await read()).lifetime,tiki.lifetime);
  assert.equal((await read()).gold,tiki.gold);
  console.log('PASS natural Tiki Bar purchase, queues, financial reconciliation and reload',JSON.stringify({iterations,highestQueue,day:tiki.day,served:tiki.lifetime.served,revenue:tiki.lifetime.revenue,expenses:tiki.lifetime.expenses}));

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
  await wait('document.querySelector("#panel")?.open && document.querySelector("#panel-title").textContent==="End of day"');
  assert.equal((await read()).history.length,tiki.history.length+1);
  assert.ok((await read()).day>tiki.day);
  await close();
  await click('[data-panel=settings]');await click('[data-command=reset]');
  assert.equal((await read()).stage,'tiki');
  await click('[data-command=keep]');await close();
  await click('[data-panel=settings]');await click('[data-command=reset]');await click('[data-command=confirm-reset]');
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
