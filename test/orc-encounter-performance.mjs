// Measures frame times, enemy thinking and leftovers for groups of 1 to 20. Needs a bench build and Chrome.
// SCENARIOS picks groups, SECONDS the time measured for each.
//   BLACKROOT_BENCH_URL=http://127.0.0.1:4174 BLACKROOT_CHROME=http://127.0.0.1:9224 node test/orc-encounter-performance.mjs
// One page at a time, so that measurements do not disturb each other. CPU throttling imitates slower hardware; it is not a phone.
import {setTimeout as delay} from 'node:timers/promises';
import os from 'node:os';
const chrome=process.env.BLACKROOT_CHROME??'http://127.0.0.1:9224',origin=new URL(process.env.BLACKROOT_BENCH_URL??'http://127.0.0.1:4174').origin,seconds=Number(process.env.SECONDS??4);
const version=await fetch(chrome+'/json/version').then(r=>r.json()),socket=new WebSocket(version.webSocketDebuggerUrl);await new Promise(r=>socket.addEventListener('open',r,{once:true}));
let request=0;const pending=new Map();socket.addEventListener('message',({data})=>{const {id,result,error}=JSON.parse(data),entry=pending.get(id);if(entry){pending.delete(id);if(error)entry[1](new Error(error.message));else entry[0](result);}});
const send=(method,params={},sessionId)=>new Promise((...done)=>{const id=++request;pending.set(id,done);socket.send(JSON.stringify({id,method,params,sessionId}));});
// A context of its own starts without a save.
const {browserContextId}=await send('Target.createBrowserContext'),{targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}),cdp=(m,p)=>send(m,p,sessionId);
await cdp('Page.enable');await cdp('Runtime.enable');await cdp('Emulation.setFocusEmulationEnabled',{enabled:true});
const run=async expression=>{const {result,exceptionDetails}=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(exceptionDetails)throw new Error(exceptionDetails.exception?.description);return result.value;};
const until=async(expression,limit=25000)=>{for(const end=Date.now()+limit;Date.now()<end;await delay(50))if(await run(expression).catch(()=>0))return;throw new Error('Timed out: '+expression);};
await cdp('Page.navigate',{url:origin+'/orcvillage.html'});await until("[...document.querySelectorAll('button')].some(b=>b.textContent.trim()==='Skip intro')");
await run("[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='Skip intro').click()");await until("JSON.parse(localStorage.getItem('orc-village-v1'))?.story.introSeen");
const save=await run("JSON.parse(localStorage.getItem('orc-village-v1'))");Object.assign(save,{x:180,y:290});const quiet=Date.now()+3600e3;
Object.assign(save.wild,{region:8,quest:10,tipsOff:true,discovered:[0,1,2,3,4,5,6,7,8,9,10],respawns:{'enemy:8':quiet,'wilds:8':quiet},campaignDone:[0,1,2,3,4,5,6,7,8,9,10]});save.wild.narrativeEvents.pending=[];
await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('orc-village-v1',${JSON.stringify(JSON.stringify(save))})`});
const visibleGear=process.env.BLACKROOT_BENCH_EQUIPMENT==='1';
if(visibleGear){
 const p=save.wild.progression;
 p.owned.push('sword','shield','hood');p.equipped={weapon:'sword',offhand:'shield',head:'hood'};
 await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`localStorage.setItem('orc-village-v1',${JSON.stringify(JSON.stringify(save))})`});
}
const rows=[];
for(const [label,mobile,throttle] of [['desktop 1366x768',false,1],['phone 390x844, CPU 4x slower',true,4]]){
 await cdp('Emulation.setDeviceMetricsOverride',{width:mobile?390:1366,height:mobile?844:768,deviceScaleFactor:mobile?2:1,mobile});await cdp('Emulation.setTouchEmulationEnabled',{enabled:mobile});
 for(const scenario of (process.env.SCENARIOS??'one,melee3,mixed5,crowd8,crowd12,crowd20').split(',')){
  await cdp('Emulation.setCPUThrottlingRate',{rate:1});await cdp('Page.navigate',{url:origin+'/orcvillage.html?orc-motion'});await until('window.orcBench&&window.orcCombat&&orcCombat().encounters.length');
  await cdp('Emulation.setCPUThrottlingRate',{rate:throttle});
  await run(`orcBench.start('${scenario}',{immortal:true})`);await delay(1500);
  if(visibleGear){
   await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'4',code:'Digit4',windowsVirtualKeyCode:52});
   await until("orcMotion().actors.find(a=>a.id==='gruk')?.equipment.some(l=>l.slot==='shield')",5000);
  }
  const row=await run(`(async()=>{const a=orcCombat(),frames=[];let peak=0,gearFrames=0,last=performance.now();const end=last+${seconds*1000};
   await new Promise(done=>{const step=now=>{frames.push(now-last);last=now;if(${visibleGear}&&orcMotion().actors.find(a=>a.id==='gruk')?.equipment.length)gearFrames++;const s=orcBench.shots();peak=Math.max(peak,s);if(now<end)requestAnimationFrame(step);else done();};requestAnimationFrame(step);});
   const b=orcCombat();frames.shift();frames.sort((x,y)=>x-y);const at=p=>frames[Math.min(frames.length-1,Math.floor(frames.length*p))],total=frames.reduce((x,y)=>x+y,0);
   const cost=orcBench.cost();
   return {gearFrames,fps:+(frames.length*1000/total).toFixed(1),median:+at(.5).toFixed(1),p95:+at(.95).toFixed(1),p99:+at(.99).toFixed(1),longest:+frames.at(-1).toFixed(0),aiPerFrame:cost.mean,aiWorst:cost.worst,thoughtsPerS:Math.round((b.work.thoughts-a.work.thoughts)*1000/total),searchesPerS:+((b.work.searches-a.work.searches)*1000/total).toFixed(1),pairsPerS:Math.round((b.work.pairs-a.work.pairs)*1000/total),peakShots:peak,objects:b.objects,heapMB:performance.memory&&Math.round(performance.memory.usedJSHeapSize/1048576)};})()`);
  if(visibleGear)await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'4',code:'Digit4',windowsVirtualKeyCode:52});
  rows.push({view:label,scenario,...row});
 }
}
await cdp('Emulation.setCPUThrottlingRate',{rate:1});
// Entity cleanup: start and drop the largest group again and again, then compare what is left.
await run("orcBench.start('one')");await delay(700);const before=await run('orcCombat().objects');
for(let i=0;i<8;i++){await run("orcBench.start('crowd20')");await delay(350);}
await run("orcBench.start('one')");await delay(1500);const after=await run('orcCombat().objects');
const gpu=await run("(()=>{const g=document.createElement('canvas').getContext('webgl'),e=g?.getExtension('WEBGL_debug_renderer_info');return e?g.getParameter(e.UNMASKED_RENDERER_WEBGL):'none'})()");
console.log(JSON.stringify({cpu:os.cpus()[0].model,threads:os.cpus().length,memoryGB:Math.round(os.totalmem()/2**30),os:os.version(),browser:version.Browser,headless:/Headless/.test(version['User-Agent']),gpu}));
console.table(rows);console.log(`objects after eight twenty-enemy groups came and went: ${before} before, ${after} after`);
await send('Target.disposeBrowserContext',{browserContextId});socket.close();
