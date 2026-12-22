import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';

const debuggerUrl=process.env.BLACKROOT_CHROME??'http://127.0.0.1:9344';
const gameUrl=process.env.BLACKROOT_URL??'http://127.0.0.1:4186/orcvillage.html';
const output=process.env.BLACKROOT_ADVENTURE_SHOTS;
const stage=process.env.BLACKROOT_ADVENTURE_STAGE??'after';
const browser=await fetch(debuggerUrl+'/json/version').then(response=>response.json());
const ws=new WebSocket(browser.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
let id=0;
const pending=new Map();
const errors=[];
ws.onmessage=({data})=>{
 const packet=JSON.parse(data);
 if(packet.method==='Runtime.exceptionThrown')errors.push(packet.params.exceptionDetails.text);
 pending.get(packet.id)?.(packet);
};
function send(method,params={},sessionId){
 const key=++id;
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{pending.delete(key);reject(new Error(method+' timed out'));},18000);
  pending.set(key,packet=>{
   pending.delete(key);clearTimeout(timer);
   if(packet.error)reject(new Error(packet.error.message));else resolve(packet.result);
  });
  ws.send(JSON.stringify({id:key,method,params,sessionId}));
 });
}
const {browserContextId}=await send('Target.createBrowserContext');
try{
 const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true});
 const cdp=(method,params)=>send(method,params,sessionId);
 await cdp('Page.enable');
 await cdp('Runtime.enable');
 async function evaluate(expression){
  const result=await cdp('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});
  if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);
  return result.result.value;
 }
 async function wait(expression){
  const until=Date.now()+12000;
  while(Date.now()<until){
   if(await evaluate(expression))return;
   await delay(85);
  }
  throw new Error('Timed out: '+expression);
 }
 async function key(code,type){
  const char=code.startsWith('Key')?code.at(-1):' ';
  await cdp('Input.dispatchKeyEvent',{type,key:code==='Escape'?'Escape':char.toLowerCase(),code,windowsVirtualKeyCode:code==='Escape'?27:char.charCodeAt(0)});
 }
 const press=async code=>{await key(code,'keyDown');await key(code,'keyUp');};
 const walk=async (code,ms)=>{
  await key(code,'keyDown');
  try{
   await evaluate(`new Promise(resolve=>{
    let last,elapsed=0;
    function step(time){if(last!==undefined)elapsed+=Math.min(30,time-last);last=time;
     if(elapsed>=${ms})resolve(true);else requestAnimationFrame(step);
    }requestAnimationFrame(step);
   })`);
  }finally{await key(code,'keyUp');}
 };
 const prompt=label=>wait(`document.querySelector('.orc-desktop-prompt')?.textContent.includes(${JSON.stringify(label)})`);
 const shot=async name=>{
  if(!output)return;
  const capture=await cdp('Page.captureScreenshot',{format:'png'});
  await writeFile(output+'/'+stage+'-'+name+'.png',Buffer.from(capture.data,'base64'));
 };
 async function load(region,x,y,name,fortified=false){
  const stock={wood:500,stone:300,iron:100,food:150};
  const fixture={version:2,storage:stock,inventory:{wood:12,stone:8,iron:0,food:9},x,y,axeLevel:5,pickaxeLevel:3,
   built:['hut','hall','chest','yard','quarry','smith',...(fortified?['fortress']:[])],workers:{wood:1},story:{introSeen:true,fire:true,huts:2,hall:1,urga:true},
   wild:{villageLayoutVersion:1,region,health:100,stamina:100,hunger:91,thirst:90,clock:520,day:12,water:8,quest:9,
    tipsOff:true,campaignDone:Array.from({length:11},(_,i)=>i),progression:{xp:{Woodcutting:6200,Mining:5000}},
    discovered:[1,2,4,7],gateState:{south:false},factions:{version:1},villageRaid:{version:1,phase:'inactive'}}};
  const marker=region+'-'+x+'-'+y;
  const {identifier}=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`
   localStorage.setItem('orc-village-v1',${JSON.stringify(JSON.stringify(fixture))});
   window.adventureFixture=${JSON.stringify(marker)};
  `});
  const transition=await cdp('Page.navigate',{url:gameUrl});
  assert.ok(!transition.errorText,transition.errorText);
  await wait(`window.adventureFixture===${JSON.stringify(marker)} && document.querySelector('#game canvas')?.width>0 &&
   document.querySelector('.orc-desktop-dock') && !document.querySelector('dialog[open]')`);
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  await delay(450);
  if(name)await shot(name);
 }
 if(output)await mkdir(output,{recursive:true});
 await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
 await load(4,360,318,'commons');
 await prompt('ENTER BUILDING');
 await press('Space');
 await prompt('LEAVE BUILDING');
 await delay(250);
 await shot('hall');

 // Approach the Great Hall stove using short presses and stop when its prompt appears.
 await walk('KeyD',830);
 let stove=false;
 for(let i=0;i<24;i++){
  await walk('KeyW',140);
  stove=await evaluate("document.querySelector('.orc-desktop-prompt')?.textContent.includes('COOKBOOK')");
  if(stove)break;
 }
 assert.ok(stove,'Expected to reach the cookbook using the hall aisle');
 await press('Space');
 await wait("document.querySelector('.orc-management h2')?.textContent==='Blackroot Cookbook'");
 assert.equal(await evaluate("JSON.parse(localStorage.getItem('orc-village-v1')).y"),318);
 await press('Escape');
 await wait("!document.querySelector('.orc-management')");
 await walk('KeyS',1700);
 for(let i=0;i<14&&!await evaluate("document.querySelector('.orc-desktop-prompt')?.textContent.includes('LEAVE BUILDING')");i++)await walk('KeyA',125);
 await prompt('LEAVE BUILDING');
 await press('Space');
 await prompt('ENTER BUILDING');
 console.log('PASS Great Hall entry, movement, cookbook and return to exterior with save position');

 await load(7,176,236,'woodland');
 const timings=await evaluate(`new Promise(resolve=>{
  const frames=[];let last;
  function sample(time){if(last)frames.push(time-last);last=time;
   if(frames.length<90)requestAnimationFrame(sample);
   else {frames.sort((a,b)=>a-b); resolve({frames:frames.length,median:frames[44],p95:frames[85]});}
  }requestAnimationFrame(sample);
 })`);
 console.log(stage+' woodland RAF sample '+JSON.stringify(timings));
 await load(2,176,243,'hostile');
 await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
 await wait("innerWidth===390 && document.body.classList.contains('orc-mobile')");
 await shot('mobile');
 assert.ok(await evaluate("document.querySelector('.orc-game-nav').getBoundingClientRect().bottom <= innerHeight + 1"));
 if(stage==='after'){
  await cdp('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:false});
  await load(4,490,395);
  await prompt('ENTER BUILDING');
  await press('Space');
  await prompt('LEAVE BUILDING');
  await walk('KeyA',435);
  for(let i=0;i<24&&!await evaluate("document.querySelector('.orc-desktop-prompt')?.textContent.includes('WORK STATION')");i++)await walk('KeyW',140);
  await prompt('WORK STATION');
  await press('Space');
  await wait("document.querySelector('.orc-management h2')?.textContent==='SMITHY'");
  console.log('PASS physical Smithy work station and crafting menu');
  await load(4,360,910,undefined,true);
  await walk('KeyS',700);
  await wait("document.querySelector('#orc-region')?.textContent==='Briarwood Forest'");
  assert.equal(await evaluate("JSON.parse(localStorage.getItem('orc-village-v1')).wild.region"),7);
  console.log('PASS travel through the open south gate to Briarwood Forest');
  await load(4,225,371);
  await prompt('CHOP');
  assert.match(await evaluate("document.querySelector('.orc-desktop-prompt-detail').textContent"),/Hold to repeat/);
  const saved=field=>evaluate(`JSON.parse(localStorage.getItem('orc-village-v1')).${field}`);
  await press('Space');
  await walk('KeyD',85);
  await delay(1500);
  await prompt('CHOP');
  for(let i=0;i<2;i++){await press('Space');await delay(1470);}
  assert.equal(await saved('inventory.wood'),12,'Movement must cancel the first pending strike');
  await press('Space');
  await wait("JSON.parse(localStorage.getItem('orc-village-v1')).inventory.wood>12");
  const wood=await saved('inventory.wood');
  const xp=await saved('wild.progression.xp.Woodcutting');
  assert.ok(xp>6200);
  await press('Space');
  await delay(450);
  assert.equal(await saved('inventory.wood'),wood);
  await cdp('Page.reload');
  await wait("document.querySelector('.orc-desktop-dock')");
  assert.equal(await saved('inventory.wood'),wood);
  assert.equal(await saved('wild.progression.xp.Woodcutting'),xp);
  assert.equal(await saved('wild.villageRaid.phase'),'inactive');
  assert.ok((await saved('built')).includes('hall'));
  await evaluate("const zoom=document.querySelector('#orc-adventure-zoom');zoom.value='wide';zoom.dispatchEvent(new Event('change'))");
  await cdp('Page.reload');
  await wait("document.querySelector('#orc-adventure-zoom')?.value==='wide'");
  assert.equal(await evaluate("localStorage.getItem('orc-adventure-zoom')"),'wide');
  await load(4,215,424);
  await cdp('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:2});
  await wait("document.body.classList.contains('orc-mobile') && getComputedStyle(document.querySelector('.orc-joystick')).display!=='none'");
  const joystick=await evaluate("(()=>{const r=document.querySelector('.orc-joystick').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[joystick]});
  await cdp('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:joystick.x+28,y:joystick.y}]});
  await delay(350);
  await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await wait("JSON.parse(localStorage.getItem('orc-village-v1')).x>225");
  await load(4,360,425);
  await wait("document.querySelector('.orc-action')?.textContent.includes('CAMPFIRE')");
  const action=await evaluate("(()=>{const r=document.querySelector('.orc-action').getBoundingClientRect();return{x:r.x+r.width/2,y:r.y+r.height/2}})()");
  await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[action]});
  await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await wait("document.querySelector('.orc-management h2')?.textContent==='Campfire'");
  await evaluate("document.querySelector('.orc-management-close').click()");
  await cdp('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:1,mobile:true});
  await wait("innerWidth===844 && document.body.classList.contains('orc-mobile')");
  assert.ok(await evaluate("document.querySelector('.orc-game-nav').getBoundingClientRect().bottom <= innerHeight + 1"));
  console.log('PASS interrupted and repeated gathering, one-time XP, save/reload, persistent zoom, joystick and touch interaction across orientations');
 }
 assert.deepEqual(errors,[]);
}finally{
 await send('Target.disposeBrowserContext',{browserContextId});
 ws.close();
}
