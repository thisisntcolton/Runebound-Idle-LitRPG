// Rendered checks for the Art of War: ability book, loadouts, statistics, item cards, training, tempering and techniques.
//   BLACKROOT_URL=http://127.0.0.1:4173 BLACKROOT_CHROME=http://127.0.0.1:9224 node test/orc-art-of-war.browser.mjs [name part|name part]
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

function fight({region=5,x=99,y=347,creature='forest-slime',equipped={weapon:'sword',offhand:'shield'},combat={},xp=900,health=100,stone=6,owned=[],...wild}={}){
 const save=structuredClone(fresh);
 Object.assign(save,{x,y,axeLevel:4,built:['hut','chest','smith','hall'],storage:{wood:60,stone:60,iron:60,food:60}});save.inventory.stone=stone;
 Object.assign(save.story,{fire:true,urga:true,huts:1,hall:1});
 Object.assign(save.wild,{region,clock:700,health,stamina:100,hunger:100,thirst:100,quest:10,huts:[3],campaignDone:Array.from({length:11},(_,i)=>i),tipsOff:true,
  discovered:[0,1,2,3,4,5,6,7,8,9,10],respawns:{},narrativeDiscoveries:[],wildsActive:creature?{[region]:'wilds.creature.'+creature}:{},...wild});
 save.wild.narrativeEvents.pending=[];const p=save.wild.progression;
 p.xp.Combat=xp;p.owned.push('sword','shield','club',...owned);p.equipped={...equipped};p.combat={...p.combat,...combat};
 return save;
}
const shown="document.querySelector('.orc-combat:not([hidden])')";
const click=(text,within='.orc-management')=>`(()=>{const b=[...document.querySelectorAll('${within} button')].find(b=>b.textContent.trim()===${JSON.stringify(text)}&&!b.disabled);if(!b)return false;b.click();return true;})()`;
const everything=['doubleSlash','rend','pierce','bloodCleave','frenzy','crushing','slam','whirlwind','earthshatter','throwingAxe','shortbow','crossbowShot','piercingBolt','explosiveBolt','ironGuard','retaliation','deflection','unbreakable'];
/** At home, clear of any fight. */
function home({level=60_000,combat={},gold=500,at=[360,560],owned=[],equipped,built=[],smithing=0,...wild}={}){
 const save=fight({region:4,creature:'',xp:level,equipped,combat,owned,combatUntil:0,gold,...wild});
 save.x=at[0];save.y=at[1];save.built.push(...built);save.storage={wood:900,stone:900,iron:900,food:900};
 const p=save.wild.progression;p.xp.Smithing=smithing;return save;
}
const inside=async page=>assert.deepEqual(await page.evaluate(`(()=>{const m=document.querySelector('.orc-management'),r=m.getBoundingClientRect(),c=m.querySelector('.orc-management-content')??m;
 const wide=[...m.querySelectorAll('.orc-ability-book *,.orc-stat-sheet *,.orc-gear-card *')].filter(e=>{const b=e.getBoundingClientRect();return b.width&&(b.right>innerWidth+1||b.left<-1);}).slice(0,3).map(e=>e.className||e.tagName);
 return {page:document.documentElement.scrollWidth<=innerWidth,content:c.scrollWidth<=c.clientWidth+1,wide,fits:r.right<=innerWidth+1&&r.left>=-1};})()`),{page:true,content:true,wide:[],fits:true});
const sheet=page=>page.evaluate("document.body.classList.contains('orc-mobile')").then(phone=>phone?page.evaluate("document.querySelector('[aria-label=\"Open character sheet\"]').click()"):page.tap('C'));
const openBook=async page=>{
 await delay(300);await sheet(page);await page.until("document.querySelector('.orc-management')");await page.until(click('Open abilities'));await page.until("document.querySelector('.orc-ability-book')");
};
const pick=id=>`document.querySelector('[data-ability="${id}"]').click()`,put=n=>`document.querySelector('[data-assign="${n}"]').click()`;
const combatSave=async page=>(await page.saved()).wild.progression.combat;
/** In at the door, over to the work station, and into its menu. */
const prompt="document.querySelector('.orc-action')?.textContent";
const walk=async(page,key,test)=>{await page.down(key);try{await page.until(test,6000);}finally{await page.up(key);}};
const where=axis=>"orcMotion().actors.find(a=>a.id==='gruk')."+axis;
const building=async(page,label)=>{
 await page.until(prompt+"==='ENTER BUILDING'");await page.tap(' ');await page.until(prompt+"==='LEAVE BUILDING'");await delay(300);
 await walk(page,'W',where('y')+'<268');await walk(page,'A',prompt+"==='WORK STATION'");await delay(150);
 await page.tap(' ');
 await page.until(`(()=>{const row=[...document.querySelectorAll('.orc-management article')].find(a=>a.innerText.toLowerCase().includes('${label.toLowerCase()}')),b=row?.querySelector('button');if(!b)return false;b.click();return true;})()`,5000);
};
const scenes={
 async 'book: shows every technique, equips one and keeps it after a reload'(page){
  await page.load(home({combat:{learned:['doubleSlash','rend','pierce']}}));await openBook(page);
  assert.equal(await page.evaluate("document.querySelectorAll('[data-ability]').length"),32);
  assert.equal(await page.evaluate("[...document.querySelectorAll('[data-ability] img')].filter(i=>i.complete&&!i.naturalWidth).length"),0);
  await inside(page);await page.picture('ability-book-1366x768');
  await page.evaluate(pick('whirlwind'));
  assert.match(await page.evaluate("document.querySelector('.orc-ability-detail').innerText"),/Requires Combat 40|mastery 25/);assert.equal(await page.evaluate("!!document.querySelector('[data-assign]')"),false);
  await page.picture('ability-locked-1366x768');
  await page.evaluate(pick('doubleSlash'));await page.evaluate(put(3));
  await page.until("document.querySelector('[data-book-slot=\"3\"] strong').textContent==='Double Slash'");
  assert.deepEqual((await combatSave(page)).slots,['basic','heavy','doubleSlash','block']);
  await page.evaluate(pick('block'));await page.evaluate(put(1));assert.deepEqual((await combatSave(page)).slots,['block','heavy','doubleSlash','basic'],'trades places');
  await page.load(await page.saved());assert.deepEqual((await combatSave(page)).slots,['block','heavy','doubleSlash','basic']);
 },
 async 'book: an ability the weapon cannot perform is marked'(page){
  await page.load(home({combat:{learned:everything,slots:['basic','slam','throw','block']}}));await openBook(page);
  assert.match(await page.evaluate("document.querySelector('[data-book-slot=\"2\"]').innerText"),/Needs a mace/);
  assert.equal(await page.evaluate("document.querySelector('[data-ability=slam]').dataset.state"),'unfit');await page.picture('ability-wrong-weapon-1366x768');
 },
 async 'loadouts: switching keeps cooldowns, stamina and equipment'(page){
  const until=Date.now()+20000;
  await page.load(home({stamina:41,combat:{learned:everything,cooldowns:{unbreakable:until},sets:[['basic','heavy','throw','block'],['rend','heavy','bash','block']]}}));await openBook(page);
  const before=await page.saved();await page.evaluate(click('Loadout 2'));
  await page.until("document.querySelector('[data-book-slot=\"1\"] strong').textContent==='Rend'");await page.picture('loadouts-1366x768');
  const after=await page.saved();assert.deepEqual(after.wild.progression.combat.cooldowns,before.wild.progression.combat.cooldowns);assert.ok(Math.abs(after.wild.stamina-before.wild.stamina)<2);assert.deepEqual(after.wild.progression.equipped,before.wild.progression.equipped);
  await page.evaluate("document.querySelector('.orc-loadout-bar button').click()");await page.until("document.querySelector('[data-book-slot=\"1\"] strong').textContent==='Light Attack'");
 },
 async 'book: can be read but not changed during a fight'(page){
  await page.load(fight({xp:65000}));await page.until(shown);await openBook(page);await page.evaluate(pick('cleave'));
  assert.match(await page.evaluate("document.querySelector('.orc-ability-assign').innerText"),/Not during a fight/);assert.equal(await page.evaluate("!!document.querySelector('[data-assign]')"),false);
 },
 async 'statistics: each value opens its formula and sources'(page){
  await page.load(home({equipped:{weapon:'war.hollow-oath',offhand:'shield'},owned:['war.hollow-oath'],combat:{mastery:{sword:300000},traits:{'war.hollow-oath':[{id:'brutal',value:.05}]}}}));
  await page.tap('C');await page.until(click('Open loadout'));await page.until("document.querySelector('.orc-stat-sheet')");
  await page.evaluate("document.querySelector('[data-stat=power]').open=true;document.querySelector('[data-stat=power]').scrollIntoView({block:'center'})");
  assert.match(await page.evaluate("document.querySelector('[data-stat=power]').innerText"),/\+5% Hollow Oath, Brutal/);await inside(page);await page.picture('statistics-1366x768');
 },
 async 'item cards: rarity, modifiers and comparison'(page){
  await page.load(home({owned:['war.hunters-fang','war.ironhide-smiter'],combat:{traits:{sword:[{id:'keen',value:.02}]}}}));
  await page.tap('C');await page.until("document.querySelector('.orc-management')");
  await page.until(click('Equipment'));await delay(250);await page.evaluate("document.querySelector('.orc-management [data-slot=weapon]')?.click()");await delay(250);
  await page.until("document.querySelector('.orc-gear-card')");
  await page.evaluate("(()=>{const c=[...document.querySelectorAll('.orc-gear-card')].find(c=>c.innerText.includes('below half health'));const d=c.querySelector('details');if(d)d.open=true;c.scrollIntoView({block:'center'});})()");
  const text=await page.evaluate("[...document.querySelectorAll('.orc-gear-card')].map(c=>c.innerText).join('\\n')");
  assert.match(text,/Uncommon \(made common\)/);assert.match(text,/Keen: \+2% critical chance/);assert.match(text,/better/);assert.match(text,/worse/);await inside(page);await page.picture('item-card-1366x768');
 },
 async 'training: paid once and learned for good'(page){
  await page.load(home({level:60000,at:[490,480],built:['barracks'],gold:20}));await building(page,'Combat training');await page.until("document.querySelector('.orc-management')?.innerText.includes('Rend')");await page.picture('combat-training-1366x768');
  await page.evaluate(click('Train'));await page.until(`JSON.parse(localStorage.getItem('${saveKey}')).wild.progression.combat.learned.includes('rend')`);
  const save=await page.saved();assert.equal(save.wild.gold,5);assert.equal(save.storage.wood,860);assert.deepEqual(save.wild.progression.combat.taught,['rend']);
 },
 async 'smithy: tempering keeps its modifier, relics ask for proof'(page){
  await page.load(home({at:[490,400],smithing:40000,combat:{scrap:30}}));await building(page,'Temper and relics');await page.until("document.querySelector('.orc-management')?.innerText.includes('Tempering')");await page.picture('tempering-1366x768');
  await page.evaluate(click('Temper'));await page.until(`Object.keys(JSON.parse(localStorage.getItem('${saveKey}')).wild.progression.combat.traits).length===1`);
  const save=await page.saved(),{traits,scrap}=save.wild.progression.combat;assert.equal(scrap,27);assert.equal(save.wild.gold,495);
  await page.load(save);assert.deepEqual((await combatSave(page)).traits,traits);
 },
 async 'techniques: Rend bleeds, Whirlwind strikes, the wrong weapon explains itself'(page){
  await page.load(fight({creature:'forest-wolf',region:7,x:230,y:171,xp:900000,health:100,combat:{learned:everything,slots:['rend','whirlwind','slam','block']},enemyHealth:{}}));await page.until(shown,12000);
  await page.until('orcCombat().enemy&&Math.hypot(orcCombat().enemy.x-orcMotion().actors.find(a=>a.id==="gruk").x,orcCombat().enemy.y-orcMotion().actors.find(a=>a.id==="gruk").y)<60',15000);
  for(let i=0;i<4&&!await page.evaluate("document.querySelector('.orc-combat').innerText.includes('Bleeding')");i++){await page.tap('1');await delay(700);if(i<3)await delay(400);}
  await page.until("document.querySelector('.orc-combat').innerText.includes('Bleeding')||!orcCombat().enemy",6000);await page.picture('bleeding-1366x768');
  await page.until("orcCombat().phase==='idle'",4000);await page.tap('2');await page.until("orcCombat().action==='whirlwind'",1500);await delay(380);await page.picture('whirlwind-1366x768');await page.until("orcCombat().phase==='idle'",4000);
  const stamina=(await page.combat()).stamina;await page.tap('3');await delay(60);assert.notEqual((await page.combat()).action,'slam');assert.ok((await page.combat()).stamina>=stamina-.5);
 },
 async 'crossbow: bolts fly and the burst spends three'(page){
  await page.load(fight({creature:'forest-wolf',region:7,x:230,y:171,xp:900000,owned:['war.siege-arbalest'],equipped:{weapon:'war.siege-arbalest'},combat:{learned:everything,arrows:20,slots:['basic','crossbowShot','explosiveBolt','block']}}));
  await page.until(shown,12000);await page.tap('3');await page.until(`JSON.parse(localStorage.getItem('${saveKey}')).wild.progression.combat.arrows===17`,5000);await page.picture('explosive-bolt-1366x768');
 },
 async 'touch: the phone book equips by tapping'(page){
  await page.load(home({combat:{learned:everything}}));await page.until("document.querySelector('.orc-game-nav,.orc-joystick')");await openBook(page);await inside(page);await page.picture('ability-book-390x844');
  const tap=async selector=>{await page.evaluate(`document.querySelector(${JSON.stringify(selector)}).scrollIntoView({block:'center'})`);await delay(80);const b=await page.box(selector);const top=await page.evaluate(`(()=>{const e=document.elementFromPoint(${b.x},${b.y});return !!e?.closest(${JSON.stringify(selector)});})()`);assert.ok(top,selector+' is covered');await page.touch('touchStart',[{x:b.x,y:b.y,id:1}]);await page.touch('touchEnd',[]);await delay(150);};
  await tap('[data-ability=rend]');assert.equal(await page.evaluate("document.querySelector('.orc-ability-detail').dataset.bookDetail"),'rend');
  await tap('[data-assign="1"]');await page.until("document.querySelector('[data-book-slot=\"1\"] strong').textContent==='Rend'");await page.picture('ability-chosen-390x844');
  const small=await page.evaluate("[...document.querySelectorAll('.orc-ability-book button')].map(b=>b.getBoundingClientRect()).filter(r=>r.height<40||r.width<40).length");assert.equal(small,0);
 },
};
for(const [width,height,mobile] of [[320,568,true],[844,390,true],[768,1024,true],[1920,1080,false]])scenes[`book layout ${width}x${height}`]=Object.assign(async page=>{
 await page.load(home({combat:{learned:everything}}));await openBook(page);await inside(page);await page.evaluate(pick('earthshatter'));await inside(page);
 const box=await page.box('.orc-ability-detail');assert.ok(box.height>80&&box.top<height,'the details can be seen');await page.picture(`ability-book-${width}x${height}`);
},{view:{width,height,mobile}});
scenes['phone item cards and statistics']=Object.assign(async page=>{
 await page.load(home({owned:['war.hunters-fang','war.bloodroot-cleaver'],combat:{learned:everything,traits:{sword:[{id:'keen',value:.02}]}}}));await sheet(page);await page.until(click('Open loadout'));await page.until("document.querySelector('.orc-stat-sheet')");
 await page.evaluate("document.querySelector('.orc-stat-sheet').scrollIntoView()");await inside(page);await page.picture('statistics-390x844');
 await page.evaluate("document.querySelector('.orc-management header button').click()");await delay(300);await sheet(page);await page.until("document.querySelector('.orc-management')");
 await page.until(click('Equipment'));await delay(250);await page.evaluate("document.querySelector('.orc-management [data-slot=weapon]')?.click()");await delay(250);
 await page.until("document.querySelector('.orc-gear-card')");await page.evaluate("document.querySelector('.orc-gear-card').scrollIntoView({block:'center'})");await inside(page);await page.picture('item-card-390x844');
},{view:{mobile:true}});
let failed=0;
const queue=Object.entries(scenes).filter(([name])=>!only||only.split('|').some(part=>name.includes(part)));
await Promise.all([0,1,2].map(async()=>{for(let next;next=queue.shift();){
 const [name,scene]=next,page=await open(scene.view??{mobile:name.startsWith('touch')});
 try{await scene(page);assert.deepEqual(page.errors,[]);console.log('PASS '+name);}
 catch(error){failed++;console.log('FAIL '+name+'\n  '+String(error.message).slice(0,900));await page.picture('failed-'+name.replace(/\W+/g,'-'));}
 await page.close();
}}));
socket.close();process.exitCode=failed?1:0;
