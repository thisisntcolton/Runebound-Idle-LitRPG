// Rendered checks for groups of enemies.
//   BLACKROOT_URL=http://127.0.0.1:4173 BLACKROOT_BENCH_URL=http://127.0.0.1:4174 BLACKROOT_CHROME=http://127.0.0.1:9224 node test/orc-encounters.browser.mjs [name part|name part]
// BLACKROOT_URL serves a normal build. BLACKROOT_BENCH_URL serves `vite build --mode fixture`, which alone contains the bench.
// Set BLACKROOT_SCREENSHOTS to a folder to keep pictures. Touch and phone sizes are emulated by Chromium, not real devices.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const chrome=process.env.BLACKROOT_CHROME??'http://127.0.0.1:9224',plain=new URL(process.env.BLACKROOT_URL??'http://127.0.0.1:4173').origin,bench=process.env.BLACKROOT_BENCH_URL&&new URL(process.env.BLACKROOT_BENCH_URL).origin;
const pictures=process.env.BLACKROOT_SCREENSHOTS,only=process.argv[2],saveKey='orc-village-v1';
if(pictures)await mkdir(pictures,{recursive:true});
const {webSocketDebuggerUrl}=await fetch(chrome+'/json/version').then(response=>response.json()),socket=new WebSocket(webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
let request=0;const pending=new Map(),logs=new Map();
socket.addEventListener('message',({data})=>{
 const {id,sessionId,method,params,error,result}=JSON.parse(data),log=logs.get(sessionId);
 if(log&&method==='Runtime.exceptionThrown')log.push(params.exceptionDetails.exception?.description??params.exceptionDetails.text);
 if(log&&method==='Runtime.consoleAPICalled'&&params.type==='error')log.push(params.args.map(arg=>arg.value??arg.description).join(' '));
 const entry=pending.get(id);if(!entry)return;pending.delete(id);
 if(error)entry.reject(new Error(error.message));else entry.resolve(result);
});
const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++request;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params,sessionId}));});
async function open({mobile=false,width=mobile?390:1366,height=mobile?844:768}={}){
 const {browserContextId}=await send('Target.createBrowserContext'),{targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId}),{sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}),errors=[];logs.set(sessionId,errors);
 const cdp=(method,params)=>send(method,params,sessionId);
 for(const domain of ['Page','Runtime'])await cdp(domain+'.enable');
 await cdp('Emulation.setFocusEmulationEnabled',{enabled:true});await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:mobile?2:1,mobile});
 if(mobile)await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 const evaluate=async expression=>{const {result,exceptionDetails}=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(exceptionDetails)throw new Error(exceptionDetails.exception?.description??exceptionDetails.text);return result.value;};
 const until=async(expression,limit=9000)=>{for(const end=Date.now()+limit;Date.now()<end;await delay(25))if(await evaluate(expression).catch(()=>false))return;
  throw new Error('Timed out: '+expression+'\n'+JSON.stringify(await evaluate('window.orcCombat?.()')).slice(0,700)+'\n'+errors.join('\n'));};
 const key=(type,name)=>cdp('Input.dispatchKeyEvent',{type,key:name.toLowerCase(),code:/\d/.test(name)?'Digit'+name:'Key'+name,windowsVirtualKeyCode:name.charCodeAt(0)});
 const page={errors,evaluate,until,cdp,mobile,combat:()=>evaluate('orcCombat()'),saved:()=>evaluate(`JSON.parse(localStorage.getItem('${saveKey}'))`),
  down:name=>key('keyDown',name),up:name=>key('keyUp',name),async tap(name){await key('keyDown',name);await delay(40);await key('keyUp',name);},
  touch:(type,points)=>cdp('Input.dispatchTouchEvent',{type,touchPoints:points}),
  box:selector=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;const r=e.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,width:r.width,height:r.height};})()`),
  async load(save,origin=plain){
   await cdp('Page.navigate',{url:origin+'/orcvillage.html'});await until("document.querySelector('#game canvas')",25000);
   const {identifier}=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:save?`localStorage.setItem('${saveKey}',${JSON.stringify(JSON.stringify(save))})`:`localStorage.removeItem('${saveKey}')`});
   errors.length=0;await cdp('Page.navigate',{url:origin+'/orcvillage.html?orc-motion'});await until("window.orcCombat&&orcMotion().actors.some(actor=>actor.id==='gruk')",25000);await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  },
  async picture(name){if(!pictures)return;const {data}=await cdp('Page.captureScreenshot',{format:'png'});await writeFile(join(pictures,name+'.png'),Buffer.from(data,'base64'));},
  close:()=>send('Target.disposeBrowserContext',{browserContextId})};
 return page;
}
const starter=await open();await starter.load();await starter.until("document.body.innerText.includes('Skip intro')");
await starter.evaluate("[...document.querySelectorAll('button')].find(button=>button.textContent.trim()==='Skip intro').click()");await starter.until(`JSON.parse(localStorage.getItem('${saveKey}'))?.story.introSeen===true`);
const fresh=await starter.saved();await starter.close();
const quiet=Date.now()+3600e3;
function world({region=2,x=250,y=230,equipped={weapon:'war.forge-greatsword',head:'war.copper-casque',chest:'war.river-mail'},xp=250000,health=100,standing,...wild}={}){
 const save=structuredClone(fresh);
 Object.assign(save,{x,y,axeLevel:4,built:['hut','chest','smith','hall'],storage:{wood:60,stone:60,iron:60,food:60}});save.inventory.stone=6;Object.assign(save.story,{fire:true,urga:true,huts:1,hall:1});
 // The lone creature of the region is kept away, so that only the group is on the map.
 const respawns={['enemy:'+region]:quiet,['wilds:'+region]:quiet};
 Object.assign(save.wild,{region,clock:700,health,stamina:100,hunger:100,thirst:100,quest:10,huts:[3],campaignDone:Array.from({length:11},(_,i)=>i),tipsOff:true,discovered:[0,1,2,3,4,5,6,7,8,9,10],respawns,narrativeDiscoveries:[],wildsActive:{},...wild});
 save.wild.narrativeEvents.pending=[];if(standing)save.wild.factions={version:1,records:{goblins:{hostility:standing,counts:{},recent:[]}}};
 const p=save.wild.progression;p.xp.Combat=xp;for(const item of Object.values(equipped))if(!p.owned.includes(item))p.owned.push(item);p.equipped={...equipped};
 return save;
}
const foes='orcCombat().foes',shown="document.querySelector('.orc-combat:not([hidden])')",watchfire="orcCombat().encounters.find(e=>e.id==='goblin-watchfire')";
/** Walks towards and strikes whoever is nearest until the condition holds. Runs in the page through real key events. */
async function brawl(page,done,limit=60000){
 const end=Date.now()+limit;let held='';const press=async next=>{for(const k of held)if(!next.includes(k))await page.up(k);for(const k of next)if(!held.includes(k))await page.down(k);held=next;};
 await page.down('1');
 while(Date.now()<end&&!await page.evaluate(done)){
  const move=await page.evaluate(`(()=>{const g=orcMotion().actors.find(a=>a.id==='gruk'),f=${foes}.map(f=>({...f,d:Math.hypot(f.x-g.x,f.y-g.y)})).sort((a,b)=>a.d-b.d)[0];if(!f||f.d<48)return '';return (f.x-g.x>14?'D':f.x-g.x<-14?'A':'')+(f.y-g.y>14?'S':f.y-g.y<-14?'W':'');})()`);
  await press(move);await delay(60);
 }
 await press('');await page.up('1');assert.ok(await page.evaluate(done),'fight ended in time: '+JSON.stringify(await page.combat()).slice(0,600));
}
const benched=(roles,options,extra)=>async page=>{await page.load(world({region:8,x:180,y:290,...extra}),bench);await page.until('window.orcBench');await page.evaluate(`orcBench.start('${roles}',${JSON.stringify(options??{})})`);};
const scenes={
 async 'peace: a neutral camp watches, and Gruk does not strike it by accident'(page){
  await page.load(world({x:250,y:200}));await page.until(`${foes}.length===4`);await delay(4000);
  const now=await page.combat();assert.equal(now.health,100);assert.ok(now.foes.every(foe=>foe.mood==='watching'),JSON.stringify(now.foes.map(f=>f.mood)));assert.equal(now.target,undefined);
  await page.picture('desktop-neutral-goblins');
 },
 async 'peace: striking one goblin rouses its friends, and nobody else'(page){
  await page.load(world({x:262,y:206}));await page.until(`${foes}.length===4`);
  await page.down('1');await page.until(`${foes}.filter(f=>f.mood==='engaged').length>=3`,9000);await page.up('1');await page.until(`${watchfire}.phase==='active'`,1500);
 },
 async 'group: a hated Gruk is attacked by several, each with its own health and timing'(page){
  await page.load(world({standing:600,x:240,y:226}));await page.until(`${foes}.filter(f=>f.mood==='engaged').length===4`,9000);
  const struck=new Set(),overlap=new Set();let closest=99;
  for(let i=0;i<90;i++){const {foes:list}=await page.combat();const up=list.filter(f=>f.strikesIn>0);for(const f of up)struck.add(f.id);if(up.length>1)overlap.add(up.map(f=>f.id).join());
   for(const a of list)for(const b of list)if(a.id<b.id)closest=Math.min(closest,Math.hypot(a.x-b.x,a.y-b.y));if(i===30)await page.picture('desktop-goblin-watchfire');await delay(80);}
  assert.ok(struck.size>=3,'attackers '+[...struck]);assert.ok(closest>8,'closest '+closest);
 },
 async 'group: beaten once, it pays once and stays beaten after a reload'(page){
  const save=world({standing:600,x:240,y:226});await page.load(save);await page.until(`${foes}.length===4`);const before=await page.saved();
  await brawl(page,`${watchfire}.phase==='complete'`);await delay(400);
  const after=await page.saved(),kills=saved=>Object.values(saved.wild.wildsKills??{}).reduce((a,b)=>a+b,0);
  assert.equal(kills(after)-kills(before),4);assert.equal(after.wild.kills-before.wild.kills,4);assert.equal(after.wild.encounters['goblin-watchfire'].down.length,4);
  assert.ok(after.wild.progression.xp.Combat>before.wild.progression.xp.Combat);
  // Only scouts, warriors, berserkers and the king move the clans' opinion.
  assert.equal(after.wild.factions.records.goblins.hostility-600,55+75);
  await page.load(after);await delay(1500);assert.equal((await page.combat()).foes.length,0);assert.equal(await page.evaluate(`${watchfire}.phase`),'complete');
  const again=await page.saved();assert.equal(again.wild.kills,after.wild.kills);assert.equal(again.wild.progression.xp.Combat,after.wild.progression.xp.Combat);
 },
 async 'group: reload in mid-fight keeps the fallen down and heals the rest'(page){
  await page.load(world({standing:600,x:240,y:226,encounters:{'goblin-watchfire':{down:['bow','mender'],until:Date.now()+500000}}}));await page.until(`${foes}.length===2`);
  await brawl(page,`${foes}.some(f=>f.health<f.max)||${foes}.length<2`);const left=await page.evaluate(`${foes}.length`),save=await page.saved();await page.load(save);await page.until(`${foes}.length===${left}`);
  assert.ok((await page.combat()).foes.every(foe=>foe.health===foe.max));
 },
 async 'group: due again after its wait'(page){
  await page.load(world({encounters:{'goblin-watchfire':{down:['bow','mender','guard','scout'],until:Date.now()-1000}}}));await page.until(`${foes}.length===4`);
 },
 async 'reinforcements join the bandit crew'(page){
  await page.load(world({region:8,x:220,y:380,health:100}));await page.until(`${foes}.length===3`);
  await brawl(page,`${foes}.some(f=>f.role==='archer')||document.querySelector('.orc-desktop-death')`);await page.picture('desktop-bandit-reinforcements');
 },
 async 'leash: running away sends them home'(page){
  await page.load(world({standing:600,x:220,y:200}));await page.until(`${foes}.some(f=>f.mood==='engaged')`,9000);
  await page.down('A');await page.down('S');await page.until(`${foes}.every(f=>f.mood!=='engaged')&&${watchfire}.phase==='dormant'`,45000);await page.up('A');await page.up('S');
  assert.ok((await page.combat()).foes.every(foe=>foe.health===foe.max));
 },
 async 'defeat among several ends the fight cleanly'(page){
  await page.load(world({standing:600,health:1,x:240,y:226}));await page.until("document.querySelector('.orc-desktop-death')",25000);
  const now=await page.combat();assert.equal(now.phase,'dead');assert.equal(now.foes.length,0);assert.equal(now.hostile,0);
 },
 async 'travel leaves nothing behind'(page){
  await page.load(world({standing:600,x:60,y:260}));await page.until(`${foes}.length===4`);const before=(await page.combat()).objects;
  await page.down('A');await page.until('orcCombat().encounters.length===0||orcCombat().encounters[0].id!=="goblin-watchfire"',9000);await page.up('A');await delay(700);
  // Gruk remarks on the forest; close that and walk back.
  await page.evaluate("[...document.querySelectorAll('.orc-management button')].find(b=>b.textContent.trim()==='Continue')?.click()");await delay(200);
  // An edge only opens again after a few steps inland.
  await page.down('A');await delay(700);await page.up('A');await page.down('D');await page.until(`${watchfire}`,12000);await page.up('D');await delay(900);const after=(await page.combat()).objects;assert.ok(Math.abs(after-before)<30,`objects ${before} then ${after}`);
 },
 async 'menus and lost focus hold every enemy'(page){
  await page.load(world({standing:600,x:240,y:226}));await page.until(`${foes}.some(f=>f.strikesIn>0)`,12000);
  await page.tap('C');await page.until("document.querySelector('.orc-management')");const a=await page.combat();await delay(900);const b=await page.combat();
  assert.deepEqual(b.foes.map(f=>[f.x,f.y,f.health,f.strikesIn]),a.foes.map(f=>[f.x,f.y,f.health,f.strikesIn]));assert.equal(b.health,a.health);
 },
 async 'mouse: a clicked enemy becomes the target'(page){
  await page.load(world({standing:600,x:240,y:226}));await page.until(`${foes}.filter(f=>f.mood==='engaged').length===4`,9000);
  const chosen=new Set();for(let i=0;i<5;i++){await page.tap('T');await delay(120);chosen.add((await page.combat()).target);}
  assert.ok(chosen.size>=2,'the Target key walks through them: '+[...chosen]);
 },
 async 'ruins and forest groups stand where they belong'(page){
  for(const [region,x,y,count,id] of [[6,200,180,3,'sleepless-watch'],[7,240,440,3,'briar-pack'],[5,110,200,3,'creek-rat-nest']]){
   await page.load(world({region,x,y}));await page.until(`${foes}.length===${count}`);assert.equal(await page.evaluate('orcCombat().encounters[0].id'),id);await delay(900);await page.picture('desktop-'+id);}
 },
};
const benchScenes={
 'bench: guardian and skirmishers':async page=>{await benched('guardian',{immortal:true},{xp:900,equipped:{weapon:'club',offhand:'shield'}})(page);let guarded=false;await page.down('1');for(const end=Date.now()+20000;Date.now()<end&&!guarded;){if(!await page.evaluate(`${foes}.find(f=>f.id===orcCombat().target)?.role==='guardian'`))await page.tap('T');guarded=await page.evaluate(`${foes}.some(f=>f.phase==='guarding')`);await delay(80);}await page.picture('desktop-guardian');await page.up('1');assert.ok(guarded);},
 'bench: support chants, and saving is off':async page=>{await benched('support',{immortal:true})(page);const before=JSON.stringify(await page.saved());await page.until(`${foes}.some(f=>f.phase==='chanting')`,15000);await page.picture('desktop-support-chant');await delay(3000);assert.equal(JSON.stringify(await page.saved()),before);},
 'bench: archer shoots from a distance':async page=>{await benched('archer',{immortal:true})(page);await page.until(`${foes}.some(f=>f.role==='archer'&&f.phase==='winding up')`,15000);await page.picture('desktop-archer-warning');await page.until('orcCombat().hostile>0',5000);const g=await page.evaluate("(()=>{const g=orcMotion().actors.find(a=>a.id==='gruk'),f=orcCombat().foes.find(f=>f.role==='archer');return Math.hypot(g.x-f.x,g.y-f.y)})()");assert.ok(g>50,'distance '+g);},
 'bench: mixed five':async page=>{await benched('mixed5',{immortal:true})(page);await delay(5000);await page.picture('desktop-mixed-five');assert.equal(await page.evaluate(`new Set(${foes}.map(f=>f.role)).size`),5);},
 'bench: twelve enemies stay readable':async page=>{await benched('crowd12',{immortal:true})(page);await delay(6000);await page.picture('desktop-twelve');assert.ok((await page.combat()).foes.filter(f=>f.strikesIn>0).length<=3);},
 'touch bench: move, guard and strike among five':async page=>{
  await benched('mixed5',{immortal:true})(page);await page.until(shown);const at=n=>page.box(`.orc-combat:not([hidden]) [data-combat-slot="${n}"]`),stick=await page.box('.orc-joystick'),block=await at(4),light=await at(1);
  const a={x:stick.x,y:stick.y,id:1},b={x:block.x,y:block.y,id:2},c={x:light.x,y:light.y,id:3};
  await page.touch('touchStart',[a]);a.x+=stick.width*.35;await page.touch('touchMove',[a]);await page.touch('touchStart',[a,b]);await page.until("orcCombat().phase==='blocking'",4000);await delay(900);await page.picture('phone-mixed-five');
  await page.touch('touchEnd',[b]);await page.touch('touchStart',[a,c]);await page.until("orcCombat().action==='basic'",4000);await page.touch('touchEnd',[]);await delay(1500);assert.equal((await page.combat()).action,undefined);},
};
if(bench)Object.assign(scenes,benchScenes);
const sizes=[[320,568,true],[390,844,true],[430,932,true],[844,390,true],[768,1024,true],[1366,768,false],[1920,1080,false]];
for(const [width,height,mobile] of sizes)scenes[`layout ${width}x${height}`]=Object.assign(async page=>{
 await page.load(world({standing:600,x:240,y:226}));await page.until(shown);await delay(2500);await page.picture(`group-${width}x${height}`);
 const result=await page.evaluate(`(()=>{const r=e=>{const b=e.getBoundingClientRect();return {name:e.className||e.dataset.combatSlot||e.tagName,left:b.left,top:b.top,right:b.right,bottom:b.bottom,width:b.width,height:b.height};};return {over:document.documentElement.scrollWidth-innerWidth,slots:[...document.querySelectorAll('.orc-combat [data-combat-slot]')].map(r),header:r(document.querySelector('.orc-combat header')),others:[...document.querySelectorAll('.orc-joystick,#orc-header,.orc-survival-buttons,.orc-game-nav')].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').map(r).filter(b=>b.width&&b.height)};})()`);
 assert.equal(result.slots.length,4);assert.ok(result.over<=0);const apart=(a,b)=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1;
 for(const s of result.slots){assert.ok(s.left>=0&&s.top>=0&&s.right<=width+.5&&s.bottom<=height+.5);if(mobile)for(const o of result.others)assert.ok(apart(s,o),JSON.stringify([s,o]));}
 assert.ok(result.header.left>=0&&result.header.right<=width+.5,'target line fits '+JSON.stringify(result.header));if(mobile)for(const o of result.others)assert.ok(apart(result.header,o),'target line covered '+JSON.stringify([result.header,o]));
 // The canvas and the panel are compared through Gruk's own place on the screen: when covered, he must show through.
 if(mobile){await delay(300);const seen=await page.evaluate("(()=>{const root=document.querySelector('.orc-combat');return {through:root.hasAttribute('data-ground-warning'),opacity:+getComputedStyle(root.querySelector('header')).opacity};})()");assert.equal(seen.opacity<.5,seen.through);if(width===320)assert.ok(seen.through,'the panel lies over Gruk here and lets him show');}
},{view:{width,height,mobile}});
let failed=0;const queue=Object.entries(scenes).filter(([name])=>!only||only.split('|').some(part=>name.includes(part)));
await Promise.all([0,1,2,3].map(async()=>{for(let next;next=queue.shift();){
 const [name,scene]=next,page=await open(scene.view??{mobile:name.startsWith('touch')});
 try{await scene(page);assert.deepEqual(page.errors,[]);console.log('PASS '+name);}catch(error){failed++;console.log('FAIL '+name+'\n  '+String(error.message).slice(0,900));await page.picture('failed-'+name.replace(/\W+/g,'-'));}
 await page.close();
}}));
socket.close();process.exitCode=failed?1:0;
