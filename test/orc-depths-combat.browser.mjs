// Rendered checks for four-slot combat: keyboard, touch, focus, menus and layout.
//   BLACKROOT_URL=http://127.0.0.1:4173 BLACKROOT_CHROME=http://127.0.0.1:9224 node test/orc-depths-combat.browser.mjs [name part]
// Set BLACKROOT_SCREENSHOTS to a folder to keep pictures. Touch and phone sizes are emulated by Chromium, not real devices.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const chrome=process.env.BLACKROOT_CHROME??'http://127.0.0.1:9224';
const origin=new URL(process.env.BLACKROOT_URL??'http://127.0.0.1:4173').origin;
const pictures=process.env.BLACKROOT_SCREENSHOTS,only=process.argv[2],saveKey='orc-village-v1';
if(pictures)await mkdir(pictures,{recursive:true});
const {webSocketDebuggerUrl}=await fetch(chrome+'/json/version').then(response=>response.json());
const socket=new WebSocket(webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
let request=0;const pending=new Map(),logs=new Map();
socket.addEventListener('message',({data})=>{
 const {id,sessionId,method,params,error,result}=JSON.parse(data),log=logs.get(sessionId);
 if(log&&method==='Runtime.exceptionThrown')log.push(params.exceptionDetails.exception?.description??params.exceptionDetails.text);
 if(log&&method==='Runtime.consoleAPICalled'&&params.type==='error')log.push(params.args.map(arg=>arg.value??arg.description).join(' '));
 if(log&&method==='Network.responseReceived'&&params.response.status>=400&&!params.response.url.endsWith('favicon.ico'))log.push(params.response.status+' '+params.response.url);
 const entry=pending.get(id);if(!entry)return;pending.delete(id);
 if(error)entry.reject(new Error(error.message));else entry.resolve(result);
});
const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{const id=++request;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params,sessionId}));});

async function open({mobile=false,width=mobile?390:1366,height=mobile?844:768}={}){
 const {browserContextId}=await send('Target.createBrowserContext'),{targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}),errors=[];logs.set(sessionId,errors);
 const cdp=(method,params)=>send(method,params,sessionId);
 for(const domain of ['Page','Runtime','Network'])await cdp(domain+'.enable');
 await cdp('Emulation.setFocusEmulationEnabled',{enabled:true});
 await cdp('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:mobile?2:1,mobile});
 if(mobile)await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 const evaluate=async expression=>{
  const {result,exceptionDetails}=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(exceptionDetails)throw new Error(exceptionDetails.exception?.description??exceptionDetails.text);return result.value;
 };
 const until=async(expression,limit=9000)=>{for(const end=Date.now()+limit;Date.now()<end;await delay(25))if(await evaluate(expression).catch(()=>false))return;
  throw new Error('Timed out: '+expression+'\n'+JSON.stringify(await evaluate('window.orcCombat?.()'))+'\n'+errors.join('\n'));};
 const key=(type,name)=>{const digit=/\d/.test(name),code=name===' '?'Space':digit?'Digit'+name:'Key'+name;return cdp('Input.dispatchKeyEvent',{type,key:name.toLowerCase(),code,windowsVirtualKeyCode:name.charCodeAt(0)});};
 const box=selector=>evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)return null;const {left,top,right,bottom,width,height}=e.getBoundingClientRect();return {left,top,right,bottom,width,height,x:left+width/2,y:top+height/2};})()`);
 return {errors,evaluate,until,cdp,box,combat:()=>evaluate('orcCombat()'),saved:()=>evaluate(`JSON.parse(localStorage.getItem('${saveKey}'))`),
  down:name=>key('keyDown',name),up:name=>key('keyUp',name),async tap(name){await key('keyDown',name);await delay(40);await key('keyUp',name);},
  touch:(type,points)=>cdp('Input.dispatchTouchEvent',{type,touchPoints:points.map(({x,y,id})=>({x,y,id}))}),
  async load(save){
   await cdp('Page.navigate',{url:origin+'/orcvillage.html'});await until("document.querySelector('#game canvas')",25000);
   const {identifier}=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:save?`localStorage.setItem('${saveKey}',${JSON.stringify(JSON.stringify(save))})`:`localStorage.removeItem('${saveKey}')`});
   errors.length=0;await cdp('Page.navigate',{url:origin+'/orcvillage.html?orc-motion'});
   await until("window.orcCombat&&orcMotion().actors.some(actor=>actor.id==='gruk')",25000);await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  },
  async picture(name){if(!pictures)return;const {data}=await cdp('Page.captureScreenshot',{format:'png'});await writeFile(join(pictures,name+'.png'),Buffer.from(data,'base64'));},
  close:()=>send('Target.disposeBrowserContext',{browserContextId})};
}
const starter=await open();await starter.load();await starter.until("document.body.innerText.includes('Skip intro')");
await starter.evaluate("[...document.querySelectorAll('button')].find(button=>button.textContent.trim()==='Skip intro').click()");
await starter.until(`JSON.parse(localStorage.getItem('${saveKey}'))?.story.introSeen===true`);
const fresh=await starter.saved();await starter.close();
assert.equal(fresh.inventory.stone,5);

function fight({region=5,x=99,y=347,creature='forest-slime',equipped={weapon:'sword',offhand:'shield'},combat={},xp=900,health=100,stone=6,...wild}={}){
 const save=structuredClone(fresh);
 Object.assign(save,{x,y,axeLevel:4,built:['hut','chest','smith','hall'],storage:{wood:60,stone:60,iron:60,food:60}});save.inventory.stone=stone;
 Object.assign(save.story,{fire:true,urga:true,huts:1,hall:1});
 Object.assign(save.wild,{region,clock:700,health,stamina:100,hunger:100,thirst:100,quest:10,huts:[3],campaignDone:Array.from({length:11},(_,i)=>i),tipsOff:true,
  discovered:[0,1,2,3,4,5,6,7,8,9,10],respawns:{},narrativeDiscoveries:[],wildsActive:creature?{[region]:'wilds.creature.'+creature}:{},...wild});
 save.wild.narrativeEvents.pending=[];const p=save.wild.progression;
 p.xp.Combat=xp;p.owned.push('sword','shield','club');p.equipped={...equipped};p.combat={...p.combat,...combat};
 return save;
}
const slot=(n,extra='')=>`.orc-combat:not([hidden]) [data-combat-slot="${n}"]${extra}`,shown="document.querySelector('.orc-combat:not([hidden])')";
const names=`[...document.querySelectorAll('.orc-combat [data-combat-slot] strong')].map(e=>e.textContent)`;
const scenes={
 async 'equipment: sword, shield and hood follow live frames and saved loadout'(page){
  const gruk="orcMotion().actors.find(a=>a.id==='gruk')";
  const save=fight({equipped:{weapon:'sword',offhand:'shield',head:'hood'}});
  save.wild.progression.owned.push('hood');
  await page.load(save);await page.until(shown);
  assert.equal((await page.evaluate(gruk)).equipment.length,0,'idle keeps the canonical body');
  const check=(body,slot,hood)=>`${gruk}.texture.endsWith('${body}-body-only')&&${gruk}.equipment.some(l=>l.slot==='${slot}')&&${gruk}.equipment.some(l=>l.slot==='helmet')===${hood}`;
  const aligned=async(slot)=>{
   const actor=await page.evaluate(gruk),layer=actor.equipment.find(l=>l.slot===slot);
   for(const item of actor.equipment)assert.deepEqual([item.frame,item.x,item.y],[actor.frame,actor.x,actor.y]);
   assert.equal(layer.depth<actor.depth,actor.facing==='north');
  };
  await page.down('4');await page.until(check('guard','shield',true));await aligned('shield');await page.picture('equipment-guard-after');await page.up('4');
  await page.until("orcCombat().phase==='idle'");await page.tap('2');await page.until(check('sword','weapon',true));await aligned('weapon');await page.picture('equipment-sword-after');
  const reloaded=await page.saved();
  assert.equal(reloaded.wild.progression.equipped.head,'hood');
  await page.load(reloaded);await page.down('4');await page.until(check('guard','shield',true));await page.up('4');
  delete reloaded.wild.progression.equipped.head;
  await page.load(reloaded);await page.down('4');await page.until(check('guard','shield',false));await page.up('4');
  reloaded.wild.progression.equipped.weapon='club';
  await page.load(reloaded);await page.tap('2');await page.until("orcCombat().action==='heavy'");
  assert.equal((await page.evaluate(gruk)).equipment.length,0,'unsupported club retains original art');
 },
 async 'equipment: four directions preserve guard layering'(page){
  const gruk="orcMotion().actors.find(a=>a.id==='gruk')";
  const save=fight({equipped:{weapon:'sword',offhand:'shield',head:'hood'},health:100});
  save.wild.progression.owned.push('hood');
  await page.load(save);await page.until(shown);await page.tap('Y');
  for(const [key,facing,row] of [['S','south',0],['A','west',1],['D','east',2],['W','north',3]]){
   await page.down(key);await page.until(`${gruk}.facing==='${facing}'`,2000);await page.up(key);
   await page.down('4');
   await page.until(`${gruk}.facing==='${facing}'&&${gruk}.equipment.some(l=>l.slot==='shield')`,2500);
   const actor=await page.evaluate(gruk),shield=actor.equipment.find(l=>l.slot==='shield');
   assert.equal(Math.floor(Number(actor.frame)/4),row);
   assert.equal(shield.depth<actor.depth,facing==='north');
   await page.up('4');await page.until("orcCombat().phase==='idle'");
  }
 },
 async 'keyboard: 1 to 4 drive the four slots'(page){
  await page.load(fight());await page.until(shown);
  assert.deepEqual(await page.evaluate(names),['Light Attack','Heavy Attack','Throw Rock','Block']);
  assert.deepEqual(await page.evaluate(`[...document.querySelectorAll('.orc-combat [data-combat-slot] kbd')].map(e=>e.textContent)`),['1','2','3','4']);
  await page.picture('desktop-combat-1366x768');
  for(const [key,action] of [['1','basic'],['2','heavy']]){
   await page.tap(key);await page.until(`orcCombat().action==='${action}'`,700);
   if(key==='2')await page.picture('desktop-heavy-windup');
   await page.until("orcCombat().phase==='idle'",3000);
  }
  // A blow landing on Gruk may rightly interrupt a throw, which then keeps its stone.
  for(let i=0;i<5&&(await page.combat()).stones===6;i++){await page.tap('3');await delay(1300);}
  assert.equal((await page.combat()).stones,5);
  await page.down('4');await page.until("orcCombat().phase==='blocking'",900);await delay(300);
  assert.equal((await page.combat()).phase,'blocking');assert.ok((await page.combat()).pace<.5);
  await page.picture('desktop-blocking');
  await page.up('4');await page.until("orcCombat().phase==='idle'",600);
 },
 async 'moving, attacking and blocking work together'(page){
  await page.load(fight({creature:'wild-boar',region:7,x:194,y:205}));await page.until(shown);
  const start=await page.evaluate("orcMotion().actors.find(a=>a.id==='gruk').x");
  await page.down('A');await page.tap('1');await page.until("orcCombat().action==='basic'",700);await delay(400);
  await page.down('4');await page.until("orcCombat().phase==='blocking'",1500);await delay(500);await page.up('4');await page.up('A');
  assert.ok(start-await page.evaluate("orcMotion().actors.find(a=>a.id==='gruk').x")>15);
 },
 async 'losing focus releases block and forgets held attacks'(page){
  await page.load(fight());await page.until(shown);
  await page.down('4');await page.until("orcCombat().phase==='blocking'");
  await page.evaluate("window.dispatchEvent(new Event('blur'))");await page.until("orcCombat().phase==='idle'",800);await delay(300);
  assert.equal((await page.combat()).phase,'idle');await page.up('4');
  await page.down('1');await page.until("orcCombat().action==='basic'");
  await page.evaluate("window.dispatchEvent(new Event('blur'))");await delay(900);
  assert.equal((await page.combat()).phase,'idle');await page.up('1');
 },
 async 'menus stop fighting, keep enemy blows waiting, and typing never attacks'(page){
  await page.load(fight());await page.until('orcCombat().enemy?.strikesIn>0',12000);
  await page.down('4');await page.down('C');await page.until("document.querySelector('.orc-management')");
  await page.until("orcCombat().phase==='idle'");
  const before=await page.combat();assert.equal(before.paused,true);
  await page.tap('1');await page.tap('2');await delay(900);
  const after=await page.combat();
  assert.equal(after.phase,'idle');assert.equal(after.health,before.health);assert.equal(after.stamina,before.stamina);
  if(before.enemy.strikesIn>0)assert.ok(Math.abs(after.enemy.strikesIn-before.enemy.strikesIn)<60,'the blow waits: '+before.enemy.strikesIn+' '+after.enemy.strikesIn);
  assert.equal(await page.evaluate(`!!${shown}`),false);
  await page.up('4');await page.up('C');
  await page.evaluate("(()=>{const i=document.createElement('input');i.id='typing';document.body.append(i);i.focus();})()");
  await page.evaluate("document.querySelector('.orc-management [aria-label^=Close],.orc-management .orc-close')?.click()");
  await page.evaluate("document.querySelector('#typing').focus()");await page.tap('1');await delay(80);
  assert.equal((await page.combat()).phase,'idle');
 },
 async 'loadout: old saves gain the slots, and a slot can hold another ability'(page){
  const save=fight({xp:65000});save.wild.progression.combat={mastery:{sword:900},loadout:['cleave','stance','wind'],arrows:7,cooldowns:{},statuses:{},variants:{},bestiary:{}};
  save.wild.combatUntil=0;save.wild.region=4;save.x=360;save.y=560;save.wild.wildsActive={};
  await page.load(save);await page.tap('C');await page.until("[...document.querySelectorAll('.orc-management button')].some(b=>b.textContent.trim()==='Open abilities')");
  await page.evaluate("[...document.querySelectorAll('.orc-management button')].find(b=>b.textContent.trim()==='Open abilities').click()");
  await page.until("document.querySelectorAll('[data-book-slot]').length===4");
  await page.picture('desktop-loadout');
  await page.evaluate("document.querySelector('[data-ability=cleave]').click();document.querySelector('[data-assign=\"3\"]').click()");
  await page.until(`JSON.parse(localStorage.getItem('${saveKey}')).wild.progression.combat.slots[2]==='cleave'`);
  const {combat,owned}=(await page.saved()).wild.progression;
  assert.deepEqual(combat.slots,['basic','heavy','cleave','block']);assert.deepEqual(combat.loadout,['cleave','stance','wind']);
  assert.equal(combat.arrows,7);assert.equal(combat.mastery.sword,900);assert.equal(new Set(owned).size,owned.length);
 },
 async 'broken equipment is repaired, not lost'(page){
  const save=fight({region:4,creature:''});save.x=360;save.y=560;save.wild.progression.combat.wear={sword:1,shield:.8};
  await page.load(save);await page.tap('C');await page.until("[...document.querySelectorAll('.orc-management button')].some(b=>b.textContent.trim()==='Open loadout')");
  await page.evaluate("[...document.querySelectorAll('.orc-management button')].find(b=>b.textContent.trim()==='Open loadout').click()");
  await page.until("document.querySelector('.orc-management').innerText.includes('Broken')");await page.picture('desktop-repairs');
  const wood=(await page.saved()).storage.wood;
  await page.evaluate("[...document.querySelectorAll('.orc-management button')].find(b=>b.textContent.trim()==='Repair').click()");
  await page.until(`JSON.parse(localStorage.getItem('${saveKey}')).wild.progression.combat.wear.sword===undefined`);
  const now=await page.saved();assert.ok(now.storage.wood<wood);assert.ok(now.wild.progression.owned.includes('sword'));
 },
 async 'enemies wind up, and a guard takes most of the blow'(page){
  await page.load(fight({creature:'forest-wolf',region:7,x:230,y:171}));await page.until('orcCombat().enemy?.pattern',12000);
  await page.picture('desktop-telegraph');await page.down('4');
  const taken=[];
  for(let i=0;i<3;i++){const {health}=await page.combat();await page.until('orcCombat().enemy?.strikesIn>0',9000);await page.until('!orcCombat().enemy?.strikesIn',3000);taken.push(health-(await page.combat()).health);}
  await page.up('4');assert.ok(Math.max(...taken)<=4,'guarded damage '+taken);
  const wear=(await page.saved()).wild.progression.combat.wear;assert.ok(wear.shield>0,'the shield wears');assert.equal(wear.sword,undefined);
 },
 async 'a kill still pays experience and loot once'(page){
  await page.load(fight({enemyHealth:{'frontier:5:wilds.creature.forest-slime':3}}));await page.until(shown);const before=await page.saved();
  await page.down('1');await page.until(`JSON.parse(localStorage.getItem('${saveKey}')).wild.wildsKills?.['wilds.creature.forest-slime']===1`);await page.up('1');await delay(500);
  const after=await page.saved();assert.ok(after.wild.progression.xp.Combat>before.wild.progression.xp.Combat);assert.ok(after.wild.progression.combat.mastery.sword>0);
  assert.equal(after.wild.wildsKills['wilds.creature.forest-slime'],1);assert.ok(Object.keys(after.wild.wildsLoot??{}).length>0);
 },
 async 'defeat and travel end every action'(page){
  await page.load(fight({creature:'forest-wolf',region:7,x:230,y:171,health:1}));await page.down('1');
  await page.until("document.querySelector('.orc-desktop-death')",20000);assert.equal((await page.combat()).phase,'dead');
  await page.until("[...document.querySelectorAll('.orc-desktop-death button')].some(b=>b.textContent==='Respawn'&&!b.disabled)",14000);
  await page.evaluate("[...document.querySelectorAll('.orc-desktop-death button')].find(b=>b.textContent==='Respawn').click()");
  await page.until("orcCombat().phase==='idle'");await delay(500);assert.equal((await page.combat()).phase,'idle');await page.up('1');
 },
 async 'touch: move, block and attack with separate fingers'(page){
  await page.load(fight());await page.until(shown);await page.picture('phone-combat-390x844');
  const stick=await page.box('.orc-joystick'),block=await page.box(slot(4)),light=await page.box(slot(1));
  const a={x:stick.x,y:stick.y,id:1},b={x:block.x,y:block.y,id:2},c={x:light.x,y:light.y,id:3};
  const from=await page.evaluate("orcMotion().actors.find(a=>a.id==='gruk').x");
  await page.touch('touchStart',[a]);a.x+=stick.width*.35;await page.touch('touchMove',[a]);
  await page.touch('touchStart',[a,b]);await page.until("orcCombat().phase==='blocking'",1200);await delay(500);
  assert.ok(await page.evaluate("orcMotion().actors.find(a=>a.id==='gruk').x")-from>4,'moves while blocking');
  await page.picture('phone-blocking');
  await page.touch('touchEnd',[b]);await page.until("orcCombat().phase!=='blocking'",800);
  await page.touch('touchStart',[a,c]);await page.until("orcCombat().action==='basic'",900);
  await page.touch('touchEnd',[]);await delay(1200);assert.equal((await page.combat()).phase,'idle');
  await page.touch('touchStart',[b]);await page.until("orcCombat().phase==='blocking'");await page.touch('touchCancel',[]);await page.until("orcCombat().phase==='idle'",900);
 },
};
const sizes=[[320,568,true],[390,844,true],[430,932,true],[844,390,true],[768,1024,true],[1366,768,false],[1920,1080,false]];
for(const [width,height,mobile] of sizes)scenes[`layout ${width}x${height}`]=Object.assign(async page=>{
 await page.load(fight());await page.until(shown);await delay(600);await page.picture(`layout-${width}x${height}`);
 const result=await page.evaluate(`(()=>{const rect=e=>{const r=e.getBoundingClientRect();return {name:e.tagName==='HEADER'&&e.closest('.orc-combat')?'header':e.className||e.id||e.dataset.combatSlot,left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
  return {slots:[...document.querySelectorAll('.orc-combat [data-combat-slot]')].map(rect),mobile:document.body.classList.contains('orc-mobile'),
   others:[...document.querySelectorAll('.orc-joystick,#orc-header,.orc-quest-card,.orc-survival-buttons,.orc-game-nav,.orc-status,.orc-combat header')].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').map(rect).filter(r=>r.width&&r.height),
   overflow:document.documentElement.scrollWidth-innerWidth,scroll:document.documentElement.scrollHeight-innerHeight,fits:[...document.querySelectorAll('.orc-combat [data-combat-slot] strong')].every(e=>e.scrollWidth<=e.clientWidth),icons:[...document.querySelectorAll('.orc-combat img')].every(i=>i.complete&&i.naturalWidth)};})()`);
 assert.equal(result.mobile,mobile);assert.equal(result.slots.length,4);assert.ok(result.overflow<=0&&result.scroll<=1,'no page scrolling '+result.overflow+' '+result.scroll);assert.ok(result.icons);if(!mobile)assert.ok(result.fits,'ability names fit');
 const apart=(a,b)=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1;
 for(const s of result.slots){
  assert.ok(s.left>=0&&s.top>=0&&s.right<=width+.5&&s.bottom<=height+.5,JSON.stringify(s));
  if(mobile){assert.ok(s.width>=44&&s.height>=44);for(const o of result.others)assert.ok(apart(s,o),JSON.stringify([s,o]));}
 }
 if(mobile){
  const banner=result.others.find(o=>o.name==='header');
  assert.ok(banner,'the target banner shows');assert.ok(banner.left>=0&&banner.right<=width);
  for(const o of result.others)if(o!==banner)assert.ok(apart(banner,o),'banner covered '+JSON.stringify([banner,o]));
  // Round buttons: their circles must not meet, and the first is the largest.
  const circle=s=>({x:(s.left+s.right)/2,y:(s.top+s.bottom)/2,r:s.width/2});const c=result.slots.map(circle);
  for(let i=0;i<4;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(c[i].x-c[j].x,c[i].y-c[j].y)>=c[i].r+c[j].r-1,`buttons ${j+1} and ${i+1} touch`);
  assert.ok(c.slice(1).every(o=>o.r<c[0].r*.8));
 }
},{view:{width,height,mobile}});
let failed=0;
const queue=Object.entries(scenes).filter(([name])=>!only||only.split('|').some(part=>name.includes(part)));
await Promise.all([0,1,2].map(async()=>{for(let next;next=queue.shift();){
 const [name,scene]=next,page=await open(scene.view??{mobile:name.startsWith('touch')});
 try{await scene(page);assert.deepEqual(page.errors,[]);console.log('PASS '+name);}
 catch(error){failed++;console.log('FAIL '+name+'\n  '+String(error.message).slice(0,900));await page.picture('failed-'+name.replace(/\W+/g,'-'));}
 await page.close();
}}));
socket.close();process.exitCode=failed?1:0;
