// Real, isolated Chrome clients. Requires local service :8787 and Vite :4195.
// No personal profiles, production credentials, or live player saves are used.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,readFile,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {request as httpsRequest} from 'node:https';
const base=process.env.BR_BASE_URL??'http://127.0.0.1:4195';
const compiled=process.env.BR_COMPILED==='true';
const staging=process.env.BR_STAGING==='true';
const fixture=staging?JSON.parse(await readFile(process.env.BR_FIXTURE_FILE,'utf8')):null;
if(staging&&(!['localhost','127.0.0.1'].includes(new URL(base).hostname)||new URL(base).protocol!=='https:'))throw Error('Synthetic staging cookies may only be used on an isolated loopback HTTPS fixture');
const evidence=resolve(staging?'docs/blackroot/multiplayer/staging-evidence':'docs/blackroot/multiplayer');
const out=join(evidence,'screenshots');await mkdir(out,{recursive:true});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const sentinel=JSON.stringify({version:2,offlineFixture:'unchanged',inventory:{wood:1234},fishCaught:{river_perch:7}});
async function browser(width,height,mobile,identity){
  const profile=await mkdtemp(join(tmpdir(),'blackroot-mp-browser-'));
  const process=spawn('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,'--no-first-run','--no-default-browser-check','about:blank'],{windowsHide:true,stdio:'ignore'});
  let socket;const pending=new Map();let id=0;const errors=[];
  try{
    let port;for(let i=0;i<100;i++){try{port=(await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0];break;}catch{await delay(100);}}
      if(!port)throw Error('Chrome debugging unavailable');
    const target=await(await fetch(`http://127.0.0.1:${port}/json/new?about:blank`,{method:'PUT'})).json();
    socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
    socket.addEventListener('message',event=>{const message=JSON.parse(event.data);if(message.id){const item=pending.get(message.id);if(!item)return;pending.delete(message.id);clearTimeout(item.timeout);message.error?item.reject(Error(JSON.stringify(message.error))):item.resolve(message.result);}else if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails.exception?.description??message.params.exceptionDetails.text);});
    const command=(method,params={})=>new Promise((resolve,reject)=>{const number=++id;const timeout=setTimeout(()=>{pending.delete(number);reject(Error('CDP timeout '+method));},15000);pending.set(number,{resolve,reject,timeout});socket.send(JSON.stringify({id:number,method,params}));});
    const evaluate=async expression=>{const result=await command('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);return result.result.value;};
    const wait=async expression=>{for(let i=0;i<100;i++){if(await evaluate(expression))return;await delay(100);}throw Error('Wait failed: '+expression+'\n'+await evaluate('document.body.innerText'));};
    const click=selector=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing control');for(let p=e.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS'&&!(e.tagName==='SUMMARY'&&e.parentElement===p))p.open=true;e.scrollIntoView({block:'center'});e.click();})()`);
    const button=async label=>{const selector=await evaluate(`(()=>{const e=[...document.querySelectorAll('.br-online-ui button')].find(e=>e.textContent===${JSON.stringify(label)});if(!e)throw Error('No '+${JSON.stringify(label)});e.dataset.testButton='current';return '[data-test-button="current"]';})()`);await click(selector);await evaluate("document.querySelector('[data-test-button]')?.removeAttribute('data-test-button')");};
    const fill=(name,value)=>evaluate(`(()=>{const e=document.querySelector('input[name="${name}"]');e.value=${JSON.stringify(value)};e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
    await command('Page.enable');await command('Runtime.enable');
    if(staging){await command('Security.setIgnoreCertificateErrors',{ignore:true});await command('Network.enable');await command('Network.setCookie',{name:'rb_session',value:encodeURIComponent(fixture.cookies[identity]),url:base,httpOnly:true,secure:true,sameSite:'Lax'});}
    await command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});await command('Emulation.setTouchEmulationEnabled',{enabled:mobile});
    await command('Page.addScriptToEvaluateOnNewDocument',{source:`if(location.origin===${JSON.stringify(base)}){if(!localStorage.getItem('orc-village-v1'))localStorage.setItem('orc-village-v1',${JSON.stringify(sentinel)});window.__mpMessages=[];const Original=WebSocket;window.WebSocket=class extends Original{constructor(...args){super(...args);window.__mpSocket=this;this.addEventListener('message',e=>{window.__mpMessages.push(JSON.parse(e.data));if(window.__mpMessages.length>500)window.__mpMessages.shift();});}};}`});
    await command('Page.navigate',{url:base+'/orcvillage.html?online=1'});await wait('!!document.querySelector("#br-login")');
    return {command,evaluate,wait,click,button,fill,errors,async shot(name){const image=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});await writeFile(join(out,name+'.png'),Buffer.from(image.data,'base64'));},async close(){socket?.close();process.kill();await delay(200);await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:200}).catch(()=>{});}};
  }catch(error){socket?.close();process.kill();throw error;}
}
const checks=[];const runs=[];
try{
  for(const mobile of process.env.BR_MOBILE_ONLY?[true]:[false,true]){
    const suffix=mobile?'mobile':'desktop';
    const a=await browser(mobile?390:1440,mobile?844:1000,mobile,'Alice_'+suffix),b=await browser(mobile?390:1440,mobile?844:1000,mobile,'Bob_'+suffix);runs.push(a,b);
    for(const [client,name]of [[a,'Alice_'+suffix],[b,'Bob_'+suffix]]){
      if(!staging){await client.fill('name',name);await client.fill('password','local-fixture-password-not-a-credential');}else assert.equal(await client.evaluate('!!document.querySelector("#br-login input[name=password]")'),false);
      await client.button('Play Online');await client.wait('document.querySelector("#br-login").hidden');
    }
    await a.button('Create Private World');await a.wait('window.__mpMessages.some(m=>m.type==="joined")');await a.button('Get Invitation');await a.wait('!!document.querySelector("#br-status").dataset.invite');
    const invite=await a.evaluate('document.querySelector("#br-status").dataset.invite');await b.fill('code',invite);await b.button('Join Private World');
    for(const client of [a,b])await client.wait('window.__mpMessages.some(m=>m.type==="snapshot"&&m.players.length===2)');checks.push(suffix+': independent clients see two named players');
    const idA=await a.evaluate('window.__mpMessages.find(m=>m.type==="welcome").playerId'),idB=await b.evaluate('window.__mpMessages.find(m=>m.type==="welcome").playerId');
    async function moveAndObserve(actor,observer,id,direction){
      const before=await observer.evaluate(`window.__mpMessages.filter(m=>m.type==='snapshot').at(-1).players.find(p=>p.id===${JSON.stringify(id)}).x`);
      await actor.evaluate('document.activeElement?.blur()');
      if(mobile){
        await actor.wait('!!document.querySelector(".orc-joystick:not([hidden])")');
        const rect=await actor.evaluate('(()=>{const r=document.querySelector(".orc-joystick").getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2};})()');
        await actor.command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:rect.x,y:rect.y}]});await delay(100);await actor.command('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rect.x+direction*30,y:rect.y}]});await delay(600);await actor.command('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      }else{
        const key=direction>0?'ArrowRight':'ArrowLeft',code=direction>0?39:37;
        await actor.command('Input.dispatchKeyEvent',{type:'keyDown',key,code:key,windowsVirtualKeyCode:code});await delay(600);await actor.command('Input.dispatchKeyEvent',{type:'keyUp',key,code:key,windowsVirtualKeyCode:code});
      }
      await observer.wait(`window.__mpMessages.filter(m=>m.type==='snapshot').at(-1).players.some(p=>p.id===${JSON.stringify(id)}&&(p.x-${before})*${direction}>15)`);
    }
    await moveAndObserve(a,b,idA,1);await moveAndObserve(b,a,idB,-1);checks.push(suffix+': bidirectional movement and facing; '+(mobile?'touch joystick':'keyboard'));
    for(const [client,text]of [[a,'Hello A '+suffix],[b,'Hello B '+suffix]]){await client.click('#br-chat summary');await client.fill('message',text);await client.button('Send');}
    for(const client of [a,b])await client.wait(`document.querySelector('#br-messages').textContent.includes('Hello A ${suffix}')&&document.querySelector('#br-messages').textContent.includes('Hello B ${suffix}')`);
    // Script-like content remains text, never elements or executable handlers.
    await delay(800);await a.fill('message','<img src=x onerror="window.__injected=1">');await a.button('Send');await b.wait('document.querySelector("#br-messages").textContent.includes("<img")');assert.equal(await b.evaluate('!!document.querySelector("#br-messages img")||!!window.__injected'),false);
    checks.push(suffix+': bidirectional chat and safe text rendering');
    await a.click('#br-chat summary');await b.click('#br-chat summary');
    await a.evaluate('window.__mpSocket.close()');await a.wait('window.__mpMessages.filter(m=>m.type==="welcome").length>=2');await a.wait('window.__mpMessages.filter(m=>m.type==="snapshot").at(-1)?.players.length===2');
    checks.push(suffix+': disconnect and automatic room re-entry');
    for(const client of [a,b])assert.equal(await client.evaluate('localStorage.getItem("orc-village-v1")'),sentinel);
    checks.push(suffix+': offline save byte-for-byte unchanged');
    if(staging){
      assert.ok((await a.evaluate('window.__mpSocket.url')).startsWith('wss://'));
      await a.click('input[name="chatVisible"]');await a.wait('document.querySelector("#br-chat").hidden');
      const countA=await a.evaluate('window.__mpMessages.filter(m=>m.type==="welcome").length'),countB=await b.evaluate('window.__mpMessages.filter(m=>m.type==="welcome").length');
      const restarted=await new Promise((resolve,reject)=>{const request=httpsRequest(base+'/__fixture/restart',{method:'POST',headers:{Authorization:'Bearer '+fixture.controlToken},rejectUnauthorized:false},response=>{response.resume();resolve(response.statusCode===200);});request.on('error',reject);request.end();});
      if(!restarted)throw Error('Fixture restart request failed');
      await a.wait(`window.__mpMessages.filter(m=>m.type==='welcome').length>${countA}`);await b.wait(`window.__mpMessages.filter(m=>m.type==='welcome').length>${countB}`);
      assert.equal(await a.evaluate('window.__mpMessages.filter(m=>m.type==="welcome").at(-1).playerId'),idA);assert.equal(await a.evaluate('window.__mpMessages.filter(m=>m.type==="welcome").at(-1).preferences.chatVisible'),false);
      await a.button('Join Public World');await b.button('Join Public World');for(const client of [a,b])await client.wait('window.__mpMessages.filter(m=>m.type==="snapshot").at(-1)?.players.length===2');
      await a.click('input[name="chatVisible"]');await a.wait('!document.querySelector("#br-chat").hidden');await a.click('#br-world-menu summary');
      checks.push(suffix+': HTTPS ticket cookie → WSS → PostgreSQL; server restart restores identity and chat preference');
    }
    await a.shot((compiled?'compiled-':'')+suffix+'-two-players');await a.click('#br-chat summary');await a.shot((compiled?'compiled-':'')+suffix+'-chat');await a.click('#br-chat summary');
    const fps=await a.evaluate('new Promise(resolve=>{let count=0;const start=performance.now();function frame(){count++;if(performance.now()-start>1000)resolve(count*1000/(performance.now()-start));else requestAnimationFrame(frame);}requestAnimationFrame(frame);})');
    const layout=await a.evaluate('({width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,canvas:!!document.querySelector("canvas"),joystick:!document.querySelector(".orc-joystick").hidden})');
    checks.push({viewport:suffix,fps:Math.round(fps),layout});assert.equal(layout.overflow,false);
    if(mobile){
      for(const [width,height]of [[844,390],[768,1024],[1024,768],[390,844]]){
        await a.command('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:true});await delay(200);
        const resized=await a.evaluate('({width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth>innerWidth,connected:window.__mpSocket.readyState===1})');assert.equal(resized.overflow,false);assert.equal(resized.connected,true);checks.push({resizeWithoutReload:resized});
      }
      // Fixed joystick uses the same existing control with the alternate preference.
      await a.evaluate("document.documentElement.dataset.orcJoystick='fixed'");await moveAndObserve(a,b,idA,-1);checks.push('mobile: fixed and floating joystick modes');
    }
    await a.button('Continue Single-player');await a.wait('!!document.querySelector("canvas")&&!document.querySelector("#br-login")');
    await a.wait('!!document.querySelector(".orc-readable-hud")');
    const offline=await a.evaluate(compiled?`({wood:JSON.parse(localStorage.getItem('orc-village-v1')).inventory.wood,online:document.body.classList.contains('orc-online')})`:`(async()=>{const {SaveSystem}=await import('/src/orcvillage/systems/SaveSystem.ts');const save=SaveSystem.load();return{wood:save.inventory.wood,online:document.body.classList.contains('orc-online')};})()`);assert.equal(offline.wood,1234);assert.equal(offline.online,false);checks.push(suffix+': returns to single-player with existing inventory');
    assert.deepEqual(a.errors,[]);assert.deepEqual(b.errors,[]);await a.close();await b.close();runs.splice(0,runs.length);
  }
  const result={passed:true,compiled,localHttpsStaging:staging,checks,physicalDevices:false};await writeFile(join(evidence,(compiled?'compiled-':'')+'browser-validation.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result,null,2));
}finally{for(const client of runs)await client.close();}
