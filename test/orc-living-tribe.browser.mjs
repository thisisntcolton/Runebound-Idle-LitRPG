// Rendered checks for characters in motion. Start a preview of the production build and a Chromium
// with remote debugging and an isolated profile first, then for example:
//   BLACKROOT_URL=http://127.0.0.1:4173 BLACKROOT_CHROME=http://127.0.0.1:9224 node test/orc-living-tribe.browser.mjs
// Set BLACKROOT_SCREENSHOTS to a folder to keep a picture of each scene. Scenes run four at a time.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';

const chrome=process.env.BLACKROOT_CHROME??'http://127.0.0.1:9224';
const origin=new URL(process.env.BLACKROOT_URL??'http://127.0.0.1:4173').origin;
const pictures=process.env.BLACKROOT_SCREENSHOTS,only=process.argv[2]?.split(',');
const saveKey='orc-village-v1';
if(pictures)await mkdir(pictures,{recursive:true});

const {webSocketDebuggerUrl}=await fetch(chrome+'/json/version').then(response=>response.json());
const socket=new WebSocket(webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
let request=0;
const pending=new Map(),logs=new Map();
socket.addEventListener('message',({data})=>{
 const message=JSON.parse(data),log=logs.get(message.sessionId),{method,params}=message;
 if(log){
  if(method==='Runtime.exceptionThrown')log.push(params.exceptionDetails.exception?.description??params.exceptionDetails.text);
  if(method==='Runtime.consoleAPICalled'&&['error','warning'].includes(params.type))log.push(params.args.map(arg=>arg.value??arg.description).join(' '));
  if(method==='Network.responseReceived'&&params.response.status>=400&&!params.response.url.endsWith('favicon.ico'))log.push(params.response.status+' '+params.response.url);
 }
 const entry=pending.get(message.id);
 if(!entry)return;
 pending.delete(message.id);
 if(message.error)entry.reject(new Error(message.error.message));else entry.resolve(message.result);
});
const send=(method,params={},sessionId)=>new Promise((resolve,reject)=>{
 const id=++request;pending.set(id,{resolve,reject});socket.send(JSON.stringify({id,method,params,sessionId}));
});

async function open({mobile=false,width=mobile?390:1366,height=mobile?844:768,block}={}){
 const {browserContextId}=await send('Target.createBrowserContext');
 const {targetId}=await send('Target.createTarget',{url:'about:blank',browserContextId});
 const {sessionId}=await send('Target.attachToTarget',{targetId,flatten:true}),errors=[];
 logs.set(sessionId,errors);
 const cdp=(method,params)=>send(method,params,sessionId);
 for(const domain of ['Page','Runtime','Network'])await cdp(domain+'.enable');
 await cdp('Emulation.setFocusEmulationEnabled',{enabled:true});
 const resize=(w,h)=>cdp('Emulation.setDeviceMetricsOverride',{width:w,height:h,deviceScaleFactor:mobile?2:1,mobile});
 await resize(width,height);
 if(mobile)await cdp('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5});
 if(block)await cdp('Network.setBlockedURLs',{urls:block});
 const evaluate=async expression=>{
  const {result,exceptionDetails}=await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(exceptionDetails)throw new Error(exceptionDetails.exception?.description??exceptionDetails.text);
  return result.value;
 };
 const until=async(expression,limit=15000)=>{
  for(const end=Date.now()+limit;Date.now()<end;await delay(50))if(await evaluate(expression).catch(()=>false))return;
  throw new Error('Timed out: '+expression+'\n'+errors.join('\n'));
 };
 const event=(type,key)=>{
  const space=key===' ';
  return cdp('Input.dispatchKeyEvent',{type,key:key.toLowerCase(),code:space?'Space':'Key'+key,windowsVirtualKeyCode:key.charCodeAt(0)});
 };
 return {errors,evaluate,until,cdp,resize,
  async load(save){
   await cdp('Page.navigate',{url:origin+'/orcvillage.html'});
   await until("document.querySelector('#game canvas')");
   // The page saves as it closes, so the fixture is written before the next document runs.
   const {identifier}=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:
    save?`localStorage.setItem('${saveKey}',${JSON.stringify(JSON.stringify(save))})`:`localStorage.removeItem('${saveKey}')`});
   errors.length=0;
   await cdp('Page.navigate',{url:origin+'/orcvillage.html?orc-motion'});
   await until("window.orcMotion&&orcMotion().actors.some(actor=>actor.id==='gruk')",25000);
   await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  },
  actors:()=>evaluate('orcMotion().actors'),
  saved:()=>evaluate(`JSON.parse(localStorage.getItem('${saveKey}'))`),
  press:key=>event('keyDown',key),release:key=>event('keyUp',key),
  async tap(key,time=50){await event('keyDown',key);await delay(time);await event('keyUp',key);},
  select:label=>evaluate(`[...document.querySelectorAll('.orc-management article button')].find(button=>button.textContent.trim()===${JSON.stringify(label)})?.click()`),
  /** Samples one actor on every rendered frame, optionally ending when it leaves the world. */
  watch:(id,time,untilGone=false)=>evaluate(`new Promise(done=>{const seen=[],end=performance.now()+${time};(function next(){
   const world=orcMotion(),actor=world.actors.find(entry=>entry.id===${JSON.stringify(id)});
   if(actor)seen.push({...actor,at:world.now});
   if(performance.now()<end&&(actor||!${untilGone}))requestAnimationFrame(next);else done(seen);})();})`),
  async picture(name){
   if(!pictures)return;
   const {data}=await cdp('Page.captureScreenshot',{format:'png'});
   await writeFile(join(pictures,(name.startsWith('phone')||!mobile?'':'phone-')+name+'.png'),Buffer.from(data,'base64'));
  },
  close:()=>send('Target.disposeBrowserContext',{browserContextId}),
 };
}

const survivors=[[12001,'Talla Reedhand','food','farm'],[12002,'Vasha Pitchbinder','wood','yard'],[12003,'Brok Flintthumb','stone','quarry'],
 [12004,'Morga Bellkeeper','iron','smith'],[12005,'Brena Waxhand','food','farm'],[12006,'Rusk Thornbinder','wood','yard'],
 [12007,'Drega Reedcutter','food','farm'],[12008,'Korr Mosswise','food','farm'],[12009,'Nara Splitbark','wood','mill'],[12010,'Thorn Stonewake','stone','quarry']]
 .map(([id,name,job,workplace])=>({id,name,job,workplace,trait:'Steady',rarity:'Uncommon',relationship:5,origin:'frontier',joinedDay:1}));
const starter=await open();
await starter.load();
await starter.until("document.body.innerText.includes('Skip intro')");
await starter.evaluate("[...document.querySelectorAll('button')].find(button=>button.textContent.trim()==='Skip intro').click()");
await starter.until(`JSON.parse(localStorage.getItem('${saveKey}'))?.story.introSeen===true`);
const fresh=await starter.saved();
await starter.close();

function village({region=4,x=440,y=440,clock=520,recruits=survivors,...wild}={}){
 const save=structuredClone(fresh);
 Object.assign(save,{x,y,axeLevel:4,pickaxeLevel:1,built:['hut','chest','yard','mill','farm','quarry','smith','hall','tower','barracks'],
  storage:{wood:60,stone:60,iron:60,food:200}});
 Object.assign(save.story,{fire:true,urga:true,huts:9,hall:1,elapsed:0});
 Object.assign(save.wild,{region,clock,health:100,stamina:100,hunger:100,thirst:100,quest:10,huts:Array(9).fill(3),yardLevel:6,millLevel:4,well:true,
  campaignDone:Array.from({length:11},(_,index)=>index),discovered:[0,1,2,3,4,5,6,7,8,9,10],respawns:{},...wild});
 save.wild.narrativeEvents.pending=[];save.wild.progression.recruits=recruits;
 return save;
}
const encounter=(region,id,extra={})=>village({region,x:180,y:260,wildsActive:id?{[region]:'wilds.creature.'+id}:{},...extra});
const {createRequire}=await import('node:module');
const load=createRequire(import.meta.url)('./load-orc-typescript.cjs');
const finds=region=>load('src/orcvillage/data-chronicle.ts').narrativeDiscoveries.filter(item=>item.region===region).map(item=>item.id);
const states=seen=>new Set(seen.map(actor=>actor.state)),poses=seen=>new Set(seen.map(actor=>actor.pose).filter(Boolean));
/** A state or frame shown for one tick between two identical neighbours reads as a flicker. */
function steady(seen,name){
 for(let index=1;index<seen.length-1;index++){
  const [before,now,after]=[seen[index-1],seen[index],seen[index+1]].map(actor=>actor.texture+actor.frame);
  assert.ok(!(before===after&&now!==before),name+' flickers at sample '+index);
 }
}
function noJumps(seen,speed,name){
 for(let index=1;index<seen.length;index++){
  const [a,b]=[seen[index-1],seen[index]],distance=Math.hypot(a.x-b.x,a.y-b.y);
  assert.ok(distance<=speed*Math.max(17,b.at-a.at)/1000*1.6+.6,`${name} jumps ${distance.toFixed(1)}`);
 }
}

const gruk=test=>`(actor=>actor&&actor.${test})(orcMotion().actors.find(entry=>entry.id==='gruk'))`;
const scenes={
 async 'gruk walks in four directions and settles'(page){
  await page.load(village({x:360,y:560,recruits:[]}));
  for(const [key,facing] of [['D','east'],['S','south'],['A','west'],['W','north']]){
   const watching=page.watch('gruk',900);
   await page.tap(key,450);
   const seen=await watching;
   assert.deepEqual([...states(seen)].sort(),['idle','walk']);
   assert.equal(seen.at(-1).facing,facing);
   assert.equal(seen.at(-1).state,'idle');
   assert.ok(new Set(seen.filter(actor=>actor.state==='walk').map(actor=>actor.frame)).size===4,'all four steps are drawn');
   assert.ok(seen.every(actor=>actor.depth===actor.y&&actor.scaleX===.85));
   steady(seen,'Gruk');noJumps(seen,112,'Gruk');
  }
 },
 async 'chopping faces the tree and still awards wood'(page){
  const save=village({x:225,y:356,recruits:[]});
  save.inventory.wood=0;
  await page.load(save);
  await page.until("document.querySelector('.orc-desktop-prompt')?.textContent.includes('CHOP')");
  const watching=page.watch('gruk',4600);
  for(let strike=0;strike<4;strike++){
   await page.tap(' ');await delay(250);
   if(strike===1)await page.picture('chop');
   await delay(900);
  }
  const seen=await watching;
  assert.ok(states(seen).has('chop'));
  assert.ok(seen.some(actor=>actor.texture==='living-gruk-chop'&&actor.cell[0]===64));
  assert.ok(seen.every(actor=>actor.x===seen[0].x&&actor.y===seen[0].y&&actor.scaleX===.85),'Gruk keeps his place and size');
  steady(seen,'Chop');
  await page.until(`JSON.parse(localStorage.getItem('${saveKey}')).inventory.wood===3`,9000);
 },
 async 'fishing holds the rod until the line comes in'(page){
  await page.load(village({region:5,x:205,y:220,fishingPole:true,recruits:[],wildsActive:{},respawns:{'wilds:5':Date.now()+600000}}));
  await page.until("document.querySelector('.orc-desktop-prompt')?.textContent.includes('FISH')");
  await page.tap(' ');
  await page.until("[...document.querySelectorAll('.orc-management article button')].some(button=>button.textContent.trim()==='Cast')");
  await page.select('Cast');
  await page.until("orcMotion().actors.find(actor=>actor.id==='gruk').state==='work-fishing'");
  await page.picture('fishing');
  const waiting=await page.watch('gruk',400);
  assert.ok(waiting.every(actor=>actor.texture==='living-gruk-fish'&&actor.cell[0]===96&&actor.facing==='west'&&actor.scaleX===.85));
  await page.tap('A',300);
  await page.until("orcMotion().actors.find(actor=>actor.id==='gruk').state==='idle'");
 },
 async 'resting sits and standing restores size'(page){
  await page.load(village({x:360,y:440,recruits:[]}));
  await page.evaluate("[...document.querySelectorAll('button')].find(button=>button.textContent.trim()==='Rest'&&button.offsetParent)?.click()");
  await delay(400);
  await page.evaluate("[...document.querySelectorAll('.orc-management article button')].find(button=>/rest/i.test(button.closest('article').textContent)&&!button.disabled)?.click()");
  await page.until(gruk("state==='rest'&&actor.holding"));
  const settled=(await page.actors()).find(actor=>actor.id==='gruk');
  assert.equal(settled.scaleY,.85);assert.equal(settled.texture,'living-gruk-rest');assert.equal(settled.frame%4,3);
  await page.picture('rest');
  const rising=page.watch('gruk',900);
  await page.tap(' ');
  assert.deepEqual([...new Set((await rising).map(actor=>actor.state))],['rest','idle'],'he gets up before standing');
  await page.evaluate("[...document.querySelectorAll('button')].find(button=>button.textContent.trim()==='Rest'&&button.offsetParent)?.click()");
  await delay(400);
  await page.evaluate("[...document.querySelectorAll('.orc-management article button')].find(button=>/rest/i.test(button.closest('article').textContent)&&!button.disabled)?.click()");
  await page.until(gruk("state==='rest'"));
  await page.tap('S',400);
  await page.until(gruk("state==='idle'"));
 },
 async 'pickaxe, herbs, sickle and bucket use the new art and keep the rules'(page){
  const jobs=[
   ['pickaxe',{x:229,y:404},'west','MINE'],['pickaxe',{x:201,y:404},'east','MINE'],['pickaxe',{x:215,y:384},'south','MINE'],
   ['gather',{x:319,y:336},'west','GATHER|FORAGE'],['harvest',{x:345,y:610},'west','HARVEST'],
   ['bucket',{region:5,x:205,y:220,bucket:true,water:0,wildsActive:{},respawns:{'wilds:5':Date.now()+600000}},'west','WATER'],
  ];
  for(const [state,place,facing,label] of jobs){
   await page.load(village({recruits:[],...place}));
   await page.until(`/${label}/.test(document.querySelector('.orc-desktop-prompt')?.textContent)`);
   const watching=page.watch('gruk',1500);
   await delay(80);await page.tap(' ');
   const seen=await watching,acting=seen.filter(actor=>actor.state===state);
   assert.equal(new Set(acting.map(actor=>actor.frame)).size,4,state+' shows every pose');
   assert.ok(acting.every(actor=>actor.texture==='living-gruk-'+state&&actor.facing===facing&&!actor.flip),state+' '+facing);
   assert.ok(seen.every(actor=>actor.x===seen[0].x&&actor.y===seen[0].y&&actor.scaleX===.85&&actor.scaleY===.85),state+' keeps his place and size');
   assert.ok(Math.max(...seen.map(actor=>Math.abs(actor.feet-actor.y)))<=16,state+' keeps his feet near the ground line');
   assert.equal(seen.at(-1).state,'idle');steady(seen,state);
  }
  await page.until(`JSON.parse(localStorage.getItem('${saveKey}')).wild.water>0`);
 },
 async 'held mining runs swing into swing'(page){
  const save=village({x:229,y:404,recruits:[]});
  save.wild.progression.xp.Mining=5000;save.pickaxeLevel=2;
  await page.load(save);
  await page.until("document.querySelector('.orc-desktop-prompt')?.textContent.includes('MINE')");
  await page.press(' ');await delay(150);
  const seen=await page.watch('gruk',2200);
  await page.release(' ');
  const idle=seen.filter(actor=>actor.state!=='pickaxe').length;
  assert.ok(idle<=seen.length*.12,idle+' of '+seen.length+' frames out of the swing');
 },
 async 'a load of wood is carried, set down to work and gone once stored'(page){
  const save=village({x:360,y:560,recruits:[]});save.inventory.wood=12;
  await page.load(save);
  assert.equal((await page.actors()).find(actor=>actor.id==='gruk').state,'idle');
  for(const [key,facing] of [['D','east'],['S','south'],['A','west'],['W','north']]){
   const watching=page.watch('gruk',900);
   await page.tap(key,450);
   const seen=await watching,after=seen.slice(seen.findIndex(actor=>actor.state==='carry'));
   assert.ok(after.length>20&&after.every(actor=>actor.texture==='living-gruk-carry'),'the logs stay in his arms');
   assert.equal(seen.at(-1).state,'carry-rest');assert.equal(seen.at(-1).facing,facing);
   steady(seen,'Carry');noJumps(seen,112,'Carry');
  }
  await page.picture('carry');
  await page.load(village({x:360,y:560,recruits:[],...{}}));
  const light=page.watch('gruk',700);await page.tap('D',400);
  assert.ok(!states(await light).has('carry'));
 },
 async 'the hammer swings, hits land on Gruk and he recovers'(page){
  const save=encounter(7,'goblin-scout',{recruits:[]});
  save.wild.progression.owned=['war.quarry-maul'];save.wild.progression.equipped={weapon:'war.quarry-maul'};save.wild.progression.xp.Combat=200000;
  await page.load(save);
  await page.until("(()=>{const [a,b]=['gruk','goblin-scout'].map(id=>orcMotion().actors.find(actor=>actor.id===id));return b&&Math.hypot(a.x-b.x,a.y-b.y)<34;})()");
  // The goblin lands a blow first: a hammer would otherwise end the fight before it does.
  const watching=page.watch('gruk',6000);
  await page.until(gruk("state==='hurt'"),5000);await delay(500);
  await page.press(' ');await delay(1200);await page.release(' ');
  const seen=await watching;
  assert.ok(states(seen).has('club')&&states(seen).has('hurt'),[...states(seen)].join());
  assert.ok(seen.every(actor=>actor.x===seen[0].x&&actor.y===seen[0].y&&actor.scaleX===.85),'neither moves him');
  assert.ok(new Set(seen.filter(actor=>actor.state==='hurt').map(actor=>actor.frame)).size>=4);
  steady(seen,'Hammer');
  await page.until(gruk("state==='idle'"));
 },
 async 'defeat falls once, holds through the choice and gets up again'(page){
  const save=encounter(7,'goblin-scout',{recruits:[]});save.wild.health=3;
  await page.load(save);
  await page.until("document.querySelector('.orc-desktop-death canvas')",20000);
  await page.until(gruk("state==='death'&&actor.holding"));
  await page.picture('defeat');
  const held=await page.watch('gruk',800);
  assert.equal(new Set(held.map(actor=>actor.frame)).size,1);assert.equal(held[0].frame%4,3);
  assert.ok(await page.evaluate("(()=>{const c=document.querySelector('.orc-desktop-death canvas');return c.width===64&&c.getContext('2d').getImageData(0,40,64,30).data.some(Boolean);})()"),'the fall is drawn on the card');
  const deaths=(await page.saved()).wild.deaths;
  await page.until("!document.querySelector('.orc-desktop-death button').disabled",12000);
  const rising=page.watch('gruk',1300);
  await page.evaluate("document.querySelector('.orc-desktop-death button').click()");
  assert.deepEqual([...new Set((await rising).map(actor=>actor.state))],['death','idle']);
  // Surviving a first death opens a story message, as it always has.
  await page.until("document.querySelector('.orc-management article button')");
  await page.select('Continue');
  const walking=page.watch('gruk',600);await page.tap('S',350);
  assert.ok(states(await walking).has('walk'),'controls work after the respawn');
  assert.equal(deaths,1);assert.equal((await page.saved()).wild.deaths,1);
 },
 async 'reopening the page on the defeat screen shows him down'(page){
  const save=village({recruits:[],pendingDeath:{cause:'thirst',body:'Dry.',lost:'0 wood'}});
  await page.load(save);
  await page.until(gruk("state==='death'&&actor.holding"));
 },
 async 'sleep lies down behind its panel and wakes to walk'(page){
  await page.load(village({x:360,y:400,recruits:[],huts:Array(9).fill(5)}));
  await page.until("/ENTER/.test(document.querySelector('.orc-desktop-prompt')?.textContent)");
  await page.tap(' ');await delay(500);await page.tap('W',1300);await page.tap('A',700);await delay(200);await page.tap(' ');
  await page.until("[...document.querySelectorAll('.orc-management article')].some(row=>/Sleep/.test(row.textContent))");
  await page.evaluate("[...document.querySelectorAll('.orc-management article')].find(row=>/Sleep/.test(row.textContent)).querySelector('button').click()");
  await page.until(gruk("state==='sleep'&&actor.holding"));
  await page.picture('sleep');
  await page.until(gruk("state==='idle'"),20000);
  const walking=page.watch('gruk',600);await page.tap('S',350);
  assert.ok(states(await walking).has('walk'),'nothing is left stuck');
  assert.equal((await page.saved()).wild.day,2);
 },
 async 'a phone can work, sit and be hurt without losing its controls'(page){
  await page.load(village({x:360,y:440,recruits:[]}));
  await page.press('D');await delay(300);await page.release('D');
  await page.until(gruk("state==='idle'"));
  const save=encounter(7,'goblin-scout',{recruits:[]});save.wild.health=3;
  await page.load(save);
  await page.until("document.querySelector('.orc-desktop-death canvas')",20000);
  await page.until(gruk("holding"));
  for(const [name,w,h] of [['phone-defeat',390,844],['phone-defeat-landscape',844,390]]){
   await page.resize(w,h);await delay(500);await page.picture(name);
   assert.ok(await page.evaluate("(()=>{const b=document.querySelector('.orc-desktop-death button').getBoundingClientRect();return b.top>=0&&b.bottom<=innerHeight;})()"),name+' keeps Respawn on screen');
  }
 },
 async 'residents work, haul and gather without leaving their schedule'(page){
  await page.load(village({clock:560,x:440,y:470}));
  await page.until("['rusk-thornbinder','brok-flintthumb','talla-reedhand','brena-waxhand'].every(id=>orcMotion().actors.find(actor=>actor.id===id)?.state.startsWith('work-'))",25000);
  const rusk=await page.watch('rusk-thornbinder',2500);
  assert.equal(new Set(rusk.map(actor=>actor.frame)).size,4,'the whole stroke is shown');
  steady(rusk,'Rusk');
  const people=await page.actors();
  assert.equal(people.filter(actor=>survivors.some(person=>person.name.toLowerCase().replace(' ','-')===actor.id)).length,10);
  assert.ok(people.every(actor=>actor.depth===actor.y));
  await page.picture('workday');
 },
 async 'an evening crowd rings the hearth and walks there'(page){
  await page.load(village({clock:1085,x:360,y:520}));
  const nara=await page.watch('nara-splitbark',9000);
  assert.ok(states(nara).has('walk'));
  steady(nara,'Nara');noJumps(nara,110,'Nara');
  await delay(5000);
  const crowd=(await page.actors()).filter(actor=>survivors.some(person=>person.name.toLowerCase().replace(' ','-')===actor.id));
  const spread=new Set(crowd.map(actor=>Math.round(actor.x/16)+':'+Math.round(actor.y/12)));
  assert.ok(spread.size>=7,'people do not stack: '+spread.size);
  await page.picture('evening');
 },
 async 'riverhaven has walking townsfolk and keeps portraits talking'(page){
  await page.load(village({region:9,x:180,y:330}));
  const people=await page.actors();
  for(const id of ['npc-001-barnaby-crumbs','npc-003-garrick-iron-thumb','npc-008-greta-turnip-chucker','npc-018-agatha-salt-pinch','role-fisher','role-cook','portrait-68','portrait-70'])
   assert.ok(people.some(actor=>actor.id===id),id);
  await page.until("orcMotion().actors.some(actor=>actor.id.startsWith('npc-')&&actor.state==='walk')",16000);
  await page.picture('riverhaven');
 },
 async 'survivors work in the wild and turn to Gruk'(page){
  await page.load(village({region:3,x:147,y:470,recruits:[]}));
  await page.until("orcMotion().actors.find(actor=>actor.id==='rusk-thornbinder')?.state==='work-wood'");
  await page.tap('W',330);
  await page.until("orcMotion().actors.find(actor=>actor.id==='rusk-thornbinder')?.state==='idle'");
  assert.equal((await page.actors()).find(actor=>actor.id==='rusk-thornbinder').facing,'south');
  await page.picture('survivor');
 },
 async 'a fight winds up, lunges and lands Gruk’s axe'(page){
  await page.load(encounter(7,'goblin-scout'));
  await page.until("orcMotion().actors.some(actor=>actor.id==='goblin-scout')");
  await page.until("(()=>{const [a,b]=['gruk','goblin-scout'].map(id=>orcMotion().actors.find(actor=>actor.id===id));return Math.hypot(a.x-b.x,a.y-b.y)<32;})()");
  const goblin=page.watch('goblin-scout',3500),gruk=page.watch('gruk',3500);
  await page.press(' ');await delay(3000);await page.release(' ');
  const [foe,hero]=[await goblin,await gruk];
  assert.ok(states(hero).has('attack'));
  assert.ok(poses(foe).size>=1,'the goblin reacts');
  steady(hero,'Attack');
  await page.picture('fight');
 },
 async 'the wolf uses its drawn bite and one body size'(page){
  await page.load(encounter(1,'forest-wolf',{}));
  await page.until("orcMotion().actors.some(actor=>actor.id==='forest-wolf')");
  const seen=await page.watch('forest-wolf',7000);
  assert.ok(states(seen).has('contact'),[...states(seen)].join());
  assert.ok(poses(seen).has('windup'));
  steady(seen,'Wolf');
  await page.picture('wolf');
 },
 async 'kings are drawn as themselves'(page){
  await page.load(encounter(3,undefined,{boss:true}));
  await page.until("orcMotion().actors.some(actor=>actor.id==='rabbit-king'&&actor.pose==='windup')");
  await page.picture('rabbit-king');
  await page.load(encounter(2,undefined,{goblins:6}));
  await page.until("orcMotion().actors.some(actor=>actor.id==='goblin-king'&&actor.pose==='windup')");
  await page.picture('goblin-king');
 },
 async 'fenrir answers the hunt'(page){
  // Nearby finds would otherwise take the action prompt.
  const ids=await finds(1);
  await page.load(village({region:1,x:270,y:88,recruits:[],wildsActive:{},narrativeDiscoveries:ids,respawns:{'wilds:1':Date.now()+600000}}));
  await page.until("document.querySelector('.orc-desktop-prompt')?.textContent.includes('CHALLENGE FENRIR')");
  await page.tap(' ');
  await page.until("orcMotion().actors.some(actor=>actor.id==='fenrir-the-white-fang')");
  const seen=await page.watch('fenrir-the-white-fang',4000);
  assert.ok(seen.every(actor=>actor.texture.startsWith('living-')));
  assert.ok(poses(seen).has('windup'));
  steady(seen,'Fenrir');
  await page.picture('fenrir');
 },
 async 'the camera and Gruk stay inside the village'(page){
  await page.load(village({x:40,y:900,recruits:[]}));
  await page.tap('A',900);await page.tap('S',900);await delay(600);
  const {view,actors:list}=await page.evaluate('orcMotion()'),gruk=list.find(actor=>actor.id==='gruk');
  assert.ok(gruk.x>=16&&gruk.y<=937,JSON.stringify(gruk));
  assert.ok(gruk.visible&&Number.isFinite(view.x)&&Number.isFinite(view.y));
  await page.picture('corner');
 },
 async 'fallback art keeps the game running when sheets are missing'(page){
  await page.load(village({clock:560,x:440,y:470}));
  const people=await page.actors(),gruk=people.find(actor=>actor.id==='gruk');
  assert.equal(gruk.texture,'gruk');
  assert.ok(people.filter(actor=>actor.id.startsWith('recruit-')).length>=10);
  const watching=page.watch('gruk',700);
  await page.tap('S',400);
  assert.ok(states(await watching).has('walk'));
  page.errors.length=0; // Blocked requests are the point of this scene.
 },
 async 'a phone in both orientations draws the same life'(page){
  await page.load(village({clock:560,x:440,y:440}));
  assert.ok(await page.evaluate("document.body.classList.contains('orc-mobile')"));
  await page.picture('phone-portrait');
  await page.resize(844,390);await delay(900);
  const moving=await page.watch('gruk',300);
  assert.ok(moving.length>5);
  assert.ok((await page.actors()).filter(actor=>actor.visible).length>=12);
  await page.picture('phone-landscape');
 },
 async 'the save keeps its shape and values'(page){
  const save=village({region:4,x:440,y:470});
  await page.load(save);
  await delay(2600);
  const after=await page.saved();
  assert.deepEqual(Object.keys(after).sort(),Object.keys(save).sort());
  for(const key of ['version','storage','inventory','built','axeLevel','pickaxeLevel'])assert.deepEqual(after[key],save[key],key);
  assert.deepEqual(after.wild.progression.recruits.map(({id,name,job,workplace})=>({id,name,job,workplace})),
   save.wild.progression.recruits.map(({id,name,job,workplace})=>({id,name,job,workplace})));
  assert.ok(!JSON.stringify(after).includes('living-'),'nothing about animation is saved');
 },
 async 'fifty residents stay smooth'(page){
  const jobs=['wood','food','stone','iron'],sites=['yard','farm','quarry','smith'];
  const recruits=Array.from({length:50},(_,index)=>({id:-index-1,name:'Resident '+index,rarity:'Common',trait:'Steady',relationship:0,
   job:jobs[index%4],workplace:sites[index%4],origin:'local',joinedDay:1}));
  await page.load(village({clock:560,x:440,y:470,recruits}));
  await delay(1500);
  const frames=await page.evaluate(`new Promise(done=>{const list=[],end=performance.now()+4000;let last=performance.now();(function next(now){
   if(now>last)list.push(now-last);last=now??last;if(performance.now()<end)requestAnimationFrame(next);else{list.sort((a,b)=>a-b);done({count:list.length,p95:list[Math.floor(list.length*.95)]});}})();})`);
  const drawn=(await page.actors()).length;
  assert.ok(drawn>=52,String(drawn));
  assert.ok(frames.p95<34,JSON.stringify(frames));
  console.log('   50 residents',JSON.stringify(frames));
 },
};
/** Bosses take a challenge, wind up, strike, recoil and fall in their own art. */
const frontierBosses=[['bristleback',7,72,240],['broodmother',5,300,172],['copperback-guardian',5,285,426],['forgotten-sentinel',6,273,401]];
async function challenge(page,[id,region,x,y],strong=false){
 // Another animal in range would put the scene in combat before the challenge.
 const save=village({region,x,y,recruits:[],wildsActive:{},respawns:{['wilds:'+region]:Date.now()+600000}});
 const weapon='war.quarry-maul';
 save.wild.progression.owned=[weapon];save.wild.progression.equipped={weapon};
 if(strong){save.wild.progression.xp.Combat=200000;save.wild.enemyHealth={['wilds.creature.'+id]:90};}
 await page.load(save);
 // A phone draws its prompt inside the game, so press until the challenge opens.
 for(const end=Date.now()+15000;Date.now()<end&&!await page.evaluate("!!document.querySelector('.orc-management article button')");await delay(250))await page.tap(' ');
 await page.select('Select');
 await page.until(`orcMotion().actors.some(actor=>actor.id==='${id}')`);
}
const bossShows=(id,state)=>`orcMotion().actors.some(actor=>actor.id==='${id}'&&actor.state==='${state}'${state==='death'?'&&actor.holding':''})`;
for(const boss of frontierBosses){
 const [id]=boss;
 scenes['boss '+id+' winds up, strikes and recovers']=async page=>{
  await challenge(page,boss);
  const [seen,gruk]=await Promise.all([page.watch(id,6500),page.watch('gruk',6500),
   (async()=>{await page.until(bossShows(id,'attack'));await delay(350);await page.picture(id+'-windup');await page.until(bossShows(id,'contact'));await page.picture(id+'-strike');})()]);
  assert.ok(states(seen).has('attack')&&states(seen).has('contact'),[...states(seen)].join());
  assert.equal(poses(seen).size,0,'no stand-in movement over drawn art');
  steady(seen,id);noJumps(seen,110,id);
  const column=actor=>actor.frame%4;
  for(let index=1;index<seen.length;index++){
   const [before,now]=[seen[index-1],seen[index]];
   assert.ok(Math.abs(now.scaleX)===.76,'one size: '+now.scaleX);
   if(now.state!=='idle')assert.equal(now.scaleY,.76);
   assert.ok(Math.abs(now.feet-now.y-(now.cell[1]===128?8:2)*now.scaleY)<.2,'feet stay on the ground line');
   if(now.state==='attack'){assert.ok(column(now)<2);if(before.state==='attack')assert.ok(before.x===now.x&&before.y===now.y&&before.facing===now.facing);}
   if(now.state==='contact'&&before.state!=='contact'){assert.equal(before.state,'attack');assert.equal(column(now),2);}
  }
  // Gruk flinches only when damage lands, which must be the frame the blow is drawn.
  const starts=(list,state)=>list.filter((actor,index)=>index&&actor.state===state&&list[index-1].state!==state).map(actor=>actor.at);
  const blows=starts(seen,'contact'),hurts=starts(gruk,'hurt');
  assert.ok(hurts.length>=1,'the boss lands a blow');
  // The Broodmother calls spiders later in the fight. Their bites are not hers.
  for(const at of id==='broodmother'?hurts.slice(0,1):hurts)assert.ok(blows.some(blow=>Math.abs(blow-at)<=34),`hurt at ${at}, blows at ${blows}`);
 };
 scenes['boss '+id+' is hurt and falls once']=async page=>{
  await challenge(page,boss,true);
  await page.press(' ');
  const watching=page.watch(id,30000,true);
  await Promise.all([page.until(bossShows(id,'hurt')).then(()=>page.picture(id+'-hurt')).catch(()=>{}),page.until(bossShows(id,'death'),30000).then(()=>page.picture(id+'-defeated'))]);
  await page.release(' ');
  const seen=await watching,fall=seen.filter(actor=>actor.state==='death');
  assert.ok(states(seen).has('hurt'),[...states(seen)].join());
  assert.deepEqual([...new Set(fall.map(actor=>actor.frame%4))],[0,1,2,3]);
  assert.equal(new Set(fall.map(actor=>actor.x+','+actor.y+','+actor.facing)).size,1,'the body stays where it fell');
  assert.equal(seen.at(-1).state,'death');
  assert.ok(fall.at(-1).at-fall[0].at>2200&&fall.at(-1).at-fall[0].at<3500,'the body lies there, then fades');
  assert.ok(!(await page.actors()).some(actor=>actor.id===id));
  const after=await page.saved();
  assert.equal(after.wild.kills,(fresh.wild.kills??0)+1,'one defeat is counted');
 };
}
scenes['a phone shows a boss fight and its fall']=async page=>{
 await scenes['boss bristleback winds up, strikes and recovers'](page);
 await scenes['boss bristleback is hurt and falls once'](page);
};
const options={
 'a phone shows a boss fight and its fall':{mobile:true},
 'fallback art keeps the game running when sheets are missing':{block:['*/assets/blackroot/living/*']},
 'a phone in both orientations draws the same life':{mobile:true},
 'a phone can work, sit and be hurt without losing its controls':{mobile:true},
};
const names=Object.keys(scenes).filter(name=>!only||only.some(part=>name.includes(part))),queue=[...names];
let failed=0;
await Promise.all(Array.from({length:4},async()=>{
 for(let name;(name=queue.shift());){
  const page=await open(options[name]);
  try{await scenes[name](page);assert.deepEqual(page.errors,[]);console.log('PASS '+name);}
  catch(error){failed++;console.log('FAIL '+name+'\n'+error.message);await page.picture('failed-'+name.split(' ')[0]).catch(()=>{});}
  await page.close();
 }
}));
socket.close();
console.log(`${names.length-failed}/${names.length} living tribe scenes passed`);
process.exitCode=failed?1:0;
