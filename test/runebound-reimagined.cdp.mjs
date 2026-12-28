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
  // RB-MOBILE-001: exercise the shell across narrow phones, large phones,
  // landscape, tablets and desktop. This remains a fresh disposable save.
  const shellChecks=[];
  for(const [width,height] of [[320,740],[375,667],[390,844],[402,874],[430,932],[440,956],[768,1024],[844,390],[1024,768],[1440,1000]]) {
    const mobile=width<768||(width<1024&&height<=560);
    await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile,screenOrientation:{type:width>height?'landscapePrimary':'portraitPrimary',angle:width>height?90:0}});
    await command('Emulation.setTouchEmulationEnabled',{enabled:mobile});
    const errors=await evaluate(`(async()=>{
      const h=await import('/test/runebound-reimagined.harness.mjs');h.fixture();h.dismiss();
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const el=id=>document.getElementById(id),visible=e=>!!e.getClientRects().length;
      const mobile=${mobile}, errors=[], assert=(ok,label)=>{if(!ok)errors.push(label)};
      const sidebar=el('sidebar'), picker=el('mobile-destination'), activity=el('mobile-activity'), nav=el('hub-nav'), panel=el('main-panel');
      assert(visible(sidebar)!==mobile,'desktop sidebar visibility');
      assert(visible(picker)===mobile,'destination picker visibility');
      assert(visible(activity)===mobile,'activity visibility');
      assert(nav.querySelectorAll('.hub-tab').length===5,'five hub buttons');
      if(mobile){
        assert(nav.getBoundingClientRect().top>=panel.getBoundingClientRect().bottom-1,'nav must be below content');
        assert(nav.getBoundingClientRect().bottom<=innerHeight+1,'nav must fit viewport');
        assert(activity.getBoundingClientRect().bottom<=nav.getBoundingClientRect().top+1,'activity above nav');
        assert([...nav.querySelectorAll('.hub-tab')].every(e=>e.offsetHeight>=44&&e.offsetWidth>=44),'hub touch targets');
        assert(picker.offsetHeight>=44,'destination touch target');
        assert(!visible(el('system-log')),'log starts closed');
      }
      assert(!h.layout().pageOverflow,'page overflow');
      assert(!h.layout().panelOverflow,'panel overflow');
      return errors;
    })()`);
    shellChecks.push({width,height,mobile,errors});
  }
  await command('Emulation.setDeviceMetricsOverride',{width:430,height:932,deviceScaleFactor:1,mobile:true});
  await command('Emulation.setTouchEmulationEnabled',{enabled:true});
  const shellFlow=await evaluate(`(async()=>{
    const h=await import('/test/runebound-reimagined.harness.mjs');h.fixture();h.go('skills');h.dismiss();
    const el=id=>document.getElementById(id), errors=[], assert=(ok,label)=>{if(!ok)errors.push(label)};
    const picker=el('mobile-destination');
    assert([...picker.options].some(o=>o.value==='skill:woodcutting'&&o.textContent.includes('/')),'skill options include level');
    picker.value='skill:woodcutting';picker.dispatchEvent(new Event('change',{bubbles:true}));
    assert(h.renderer.ui.view==='skill:woodcutting','picker routes');
    document.querySelector('[data-act="start-action"]').click();h.dismiss();
    assert(h.state.activity?.type==='skill','training started');
    h.go('journal');
    await new Promise(resolve=>setTimeout(resolve,180));
    assert(el('mobile-activity').dataset.activity==='skill','activity persists across hubs');
    assert(!el('mobile-activity-stop').hidden,'stop available');
    el('mobile-activity-open').click();
    assert(h.renderer.ui.view==='skill:woodcutting','activity opens correct skill');
    el('mobile-activity-stop').click();h.dismiss();
    assert(!h.state.activity,'stop uses game engine');
    const saved=h.state.settings.logCollapsed;
    el('mobile-log-toggle').click();
    assert(el('system-log').classList.contains('mobile-log-open'),'log opens');
    el('mobile-log-toggle').click();
    assert(!el('system-log').classList.contains('mobile-log-open'),'log closes');
    assert(h.state.settings.logCollapsed===saved,'mobile log does not alter desktop save setting');
    return errors;
  })()`);
  const shellFailures=shellChecks.filter(c=>c.errors.length);
  const failures=checks.filter(r=>r.pageOverflow||r.panelOverflow||r.brokenImages.length||r.duplicateIds.length);
  const report={browser:(await command('Browser.getVersion')).product,checks:checks.length,captures,touchView,shellChecks,shellFlow,failures,errors};
  await writeFile(resolve('docs/runebound-art/browser-validation.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({checks:checks.length,screenshots:captures.length,touchView,shellFailures,shellFlow,failures,errors}));
  if(failures.length||errors.length||shellFailures.length||shellFlow.length||touchView!=='skills')process.exitCode=1;
  await command('Browser.close').catch(()=>{});
} finally {
  socket?.close();for(const p of pending.values())clearTimeout(p.timeout);
  browser.kill();
}
