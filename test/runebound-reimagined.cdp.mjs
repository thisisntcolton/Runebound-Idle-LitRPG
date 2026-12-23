// Dependency-free Chromium viewport/screenshot regression (Node >= 22).
// Start Vite first. Uses a new temporary browser profile, never a player profile.
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
const base = process.env.RB_BASE_URL || 'http://127.0.0.1:4188';
const executable = process.env.RB_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const profile = await mkdtemp(join(tmpdir(),'runebound-ui-qa-'));
const browser = spawn(executable,['--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--no-first-run','--no-default-browser-check','about:blank'],{windowsHide:true,stdio:'ignore'});
const delay = ms => new Promise(resolve=>setTimeout(resolve,ms));
let socket;
const pending = new Map();
let id=0;
try {
  let port;
  for(let attempt=0;attempt<100;attempt++) {
    try { port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]; break; }
    catch { await delay(100); }
  }
  if(!port) throw Error('Browser did not expose its isolated debugging port');
  const target=await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
  socket=new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true})});
  const errors=[];
  socket.addEventListener('message',event=>{
    const message=JSON.parse(event.data);
    if(message.id) {
      const p=pending.get(message.id);if(!p)return;
      pending.delete(message.id);clearTimeout(p.timeout);
      message.error?p.reject(Error(JSON.stringify(message.error))):p.resolve(message.result);
    } else if(message.method==='Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
  });
  const command=(method,params={})=>new Promise((resolve,reject)=>{
    const number=++id;
    const timeout=setTimeout(()=>{pending.delete(number);reject(Error(`CDP timeout: ${method}`))},15000);
    pending.set(number,{resolve,reject,timeout});socket.send(JSON.stringify({id:number,method,params}));
  });
  const evaluate=async expression=>{
    const result=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
    if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  };
  await command('Page.enable');await command('Runtime.enable');
  await command('Page.navigate',{url:base+'/runebound.html'});
  for(let attempt=0;attempt<100;attempt++) {
    if(await evaluate('document.readyState === "complete" && !!document.querySelector("#hub-nav .hub-tab")'))break;
    await delay(100);
  }
  await evaluate('(async()=>{const h=await import("/test/runebound-reimagined.harness.mjs");h.richFixture()})()');
  const views=['town','home','square','table','gate','pets','casino','visit','character','equipment','inventory','look','achievements','skills','class','ascension','combat','rifts','road','abilities','wastes','journal','codex','leaderboard','settings',
    ...['woodcutting','mining','fishing','smithing','cooking','alchemy','farming','thieving','runecrafting'].map(id=>'skill:'+id)];
  const directory=resolve('docs/runebound-art/screenshots');await mkdir(directory,{recursive:true});
  const checks=[],captures=[];
  for(const [width,height] of [[1440,1000],[1024,900],[768,1024],[430,900],[390,844],[360,800],[320,740],[844,390]]) {
    await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600,screenOrientation:{type:width>height?'landscapePrimary':'portraitPrimary',angle:width>height?90:0}});
    await command('Emulation.setTouchEmulationEnabled',{enabled:width<600});
    for(const view of views) {
      const layout=await evaluate(`(async()=>{
        const h=await import('/test/runebound-reimagined.harness.mjs');h.dismiss();h.go(${JSON.stringify(view)});
        document.getElementById('popup-container').replaceChildren();
        const images=[...document.querySelectorAll('#main-panel img')];for(const image of images)image.loading='eager';
        await Promise.all(images.map(i=>i.decode().catch(()=>{})));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return h.layout();
      })()`);
      checks.push(layout);
      if(width===1440||width===390||(width===768&&['town','character','skills','combat','journal'].includes(view))) {
        const filename=`${view.replace(':','-')}-${width}.png`;
        const screenshot=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
        await writeFile(join(directory,filename),Buffer.from(screenshot.data,'base64'));captures.push(filename);
      }
    }
    console.log(`Checked ${views.length} routes at ${width}x${height}`);
  }
  const details=[
    ['town-stock',`h.go('town');document.querySelector('[data-act="select-plot"][data-plot="0"]').click();document.querySelector('[data-act="town-tab"][data-tab="stock"]').click();document.querySelector('[data-act="town-tab"]').scrollIntoView({block:'start'})`],
    ['enchanting',`h.go('equipment');[...document.querySelectorAll('.section-title')].find(e=>e.textContent.includes('Enchanting')).scrollIntoView({block:'start'})`],
    ['hireling-task',`h.state.hirelings.h_wood=1;h.go('skill:woodcutting');document.querySelector('.hireling-task').scrollIntoView({block:'center'})`],
    ['combat-active',`h.go('combat');document.querySelector('[data-act="fight"][data-monster="boar"]').click()`],
    ['monster-cards',`h.go('combat');document.querySelector('.rb-monster-card').scrollIntoView({block:'start'})`],
    ['pet-detail',`h.go('pets');document.querySelector('[data-act="select-pet"]').click()`],
    ['pet-hatchery',`h.go('pets');document.querySelector('[data-act="pets-tab"][data-tab="shop"]').click()`],
    ['codex-reading',`h.go('codex');document.querySelector('.codex-entry-toggle').click()`],
    ['talents',`h.go('class');document.querySelector('.talent-banner').scrollIntoView({block:'start'})`],
    ['house-study',`h.go('home');document.querySelector('[data-act="home-room"][data-room="study"]').click()`],
  ];
  for(const [width,height] of [[1440,1000],[390,844]]) {
    await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<600});
    for(const [name,prepare] of details) {
      const layout=await evaluate(`(async()=>{
        const h=await import('/test/runebound-reimagined.harness.mjs');h.richFixture();${prepare};
        h.dismiss();document.getElementById('popup-container').replaceChildren();
        const images=[...document.querySelectorAll('#main-panel img')];for(const image of images)image.loading='eager';
        await Promise.all(images.map(i=>i.decode().catch(()=>{})));
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
        return {...h.layout(),subview:${JSON.stringify(name)}};
      })()`);
      checks.push(layout);
      const filename=`${name}-${width}.png`;
      const screenshot=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
      await writeFile(join(directory,filename),Buffer.from(screenshot.data,'base64'));captures.push(filename);
    }
    console.log(`Captured ${details.length} active subviews at ${width}x${height}`);
  }
  // Real touch dispatch, not just a DOM click, after portrait/landscape resizing.
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await command('Emulation.setTouchEmulationEnabled',{enabled:true});
  const point=await evaluate(`(()=>{const r=document.querySelector('#hub-nav [data-view="skills"]').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()`);
  await command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...point,radiusX:2,radiusY:2,force:1}]});
  await command('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await delay(150);
  const touchView=await evaluate('(async()=>(await import("/test/runebound-reimagined.harness.mjs")).renderer.ui.view)()');
  const failures=checks.filter(r=>r.pageOverflow||r.panelOverflow||r.brokenImages.length||r.duplicateIds.length);
  const report={browser:(await command('Browser.getVersion')).product,checks:checks.length,captures,touchView,failures,errors};
  await writeFile(resolve('docs/runebound-art/browser-validation.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({checks:checks.length,screenshots:captures.length,touchView,failures,errors}));
  if(failures.length||errors.length||touchView!=='skills')process.exitCode=1;
  await command('Browser.close').catch(()=>{});
} finally {
  socket?.close();for(const p of pending.values())clearTimeout(p.timeout);
  browser.kill();
}
