// Start Vite and a local Chromium with remote debugging and an isolated profile first.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const debuggerUrl = process.env.BLACKROOT_CHROME ?? 'http://127.0.0.1:9224';
const gameUrl = process.env.BLACKROOT_URL ?? 'http://127.0.0.1:5173/orcvillage.html';
const screenshots = process.env.BLACKROOT_SCREENSHOTS;
const combatScreenshots = process.env.BLACKROOT_COMBAT_SCREENSHOTS ?? screenshots;
if (screenshots) await mkdir(screenshots, {recursive: true});
if (combatScreenshots && combatScreenshots !== screenshots) await mkdir(combatScreenshots, {recursive: true});

const version = await fetch(debuggerUrl + '/json/version').then(response => response.json());
const socket = new WebSocket(version.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, {once: true});
  socket.addEventListener('error', reject, {once: true});
});
let id = 0;
const pending = new Map();
const errors = [];
socket.addEventListener('message', ({data}) => {
  const message = JSON.parse(data);
  if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  const request = pending.get(message.id);
  if (!request) return;
  pending.delete(message.id);
  clearTimeout(request.timer);
  if (message.error) request.reject(new Error(message.error.message));
  else request.resolve(message.result);
});
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    const requestId = ++id;
    const timer = setTimeout(() => {
      pending.delete(requestId);
      reject(new Error('Chrome timed out on ' + method));
    }, 15000);
    pending.set(requestId, {resolve, reject, timer});
    socket.send(JSON.stringify({id: requestId, method, params, sessionId}));
  });
}

const {browserContextId} = await send('Target.createBrowserContext');
try {
  const {targetId} = await send('Target.createTarget', {url: 'about:blank', browserContextId});
  const {sessionId} = await send('Target.attachToTarget', {targetId, flatten: true});
  const cdp = (method, params) => send(method, params, sessionId);
  await cdp('Runtime.enable');
  await cdp('Page.enable');
  const evaluate = async expression => {
    const result = await cdp('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    assert.ok(!result.exceptionDetails, result.exceptionDetails?.exception?.description);
    return result.result.value;
  };
  const waitFor = async (expression, timeout = 14000) => {
    const deadline = Date.now() + timeout;
    do {
      try { if (await evaluate(expression)) return; } catch {}
      await delay(80);
    } while (Date.now() < deadline);
    throw new Error('Timed out waiting for ' + expression + '\n' + await evaluate("document.querySelector('.orc-management')?.innerText") + '\n' + errors.join('\n'));
  };
  const inputKey = async (key, code, keyCode) => {
    await cdp('Input.dispatchKeyEvent', {type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode});
    await cdp('Input.dispatchKeyEvent', {type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode});
  };
  const escape = () => inputKey('Escape', 'Escape', 27);
  const space = () => inputKey(' ', 'Space', 32);
  const walk = async (key, milliseconds) => {
    const event={key:key.toLowerCase(),code:'Key'+key,windowsVirtualKeyCode:key.charCodeAt(0)};
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',...event});
    await delay(milliseconds);
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',...event});
  };
  const bounds = selector => evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element?.getClientRects().length) return null;
    const {left, right, top, bottom, width, height} = element.getBoundingClientRect();
    return {left, right, top, bottom, width, height};
  })()`);
  const button = (selector, label) => `[...document.querySelectorAll(${JSON.stringify(selector)})].find(button => button.textContent.trim() === ${JSON.stringify(label)})`;
  const clickElement = async (expression,touch=false) => {
    const rect = await evaluate(`(async () => {
      const element = ${expression};
      if (!element || element.disabled) return null;
      element.scrollIntoView({block:'nearest'});
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      const {x,y,width,height}=element.getBoundingClientRect();
      const hit=document.elementFromPoint(x+width/2,y+height/2);
      return element.contains(hit)?{x:x+width/2,y:y+height/2}:null;
    })()`);
    assert.ok(rect, 'Expected a clickable element: ' + expression);
    if(touch){
      await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[rect]});
      await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      return;
    }
    await cdp('Input.dispatchMouseEvent', {type: 'mousePressed', ...rect, button: 'left', clickCount: 1});
    await cdp('Input.dispatchMouseEvent', {type: 'mouseReleased', ...rect, button: 'left', clickCount: 1});
  };
  const hover = async selector => {
    const box=await bounds(selector);
    assert.ok(box, 'Cannot hover '+selector);
    await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:box.left+box.width/2,y:box.top+box.height/2});
  };
  const type = async (selector,text) => {
    await click(selector);
    await cdp('Input.insertText',{text});
  };
  const click = selector => clickElement(`document.querySelector(${JSON.stringify(selector)})`);
  const loadedIcon = (selector, file) => waitFor(`[...document.querySelectorAll(${JSON.stringify(selector)})].some(img=>
    img.src.endsWith('/beyond/icons/${file}.png')&&img.naturalWidth===32&&getComputedStyle(img).imageRendering==='pixelated')`);
  const clickLabel = (selector, label) => clickElement(button(selector, label));
  const screenshot = async (name, directory=screenshots) => {
    if (!directory) return;
    await waitFor("!document.getAnimations().some(animation => animation.playState === 'running' && animation.effect?.target?.matches('.orc-management,.orc-desktop-toast'))");
    const {data} = await cdp('Page.captureScreenshot', {format: 'png'});
    await writeFile(join(directory, 'shot-' + name + '.png'), Buffer.from(data, 'base64'));
  };
  const resize = async (width, height, mobile = false) => {
    await cdp('Emulation.setDeviceMetricsOverride', {width, height, deviceScaleFactor: 1, mobile});
    await cdp('Emulation.setTouchEmulationEnabled', {enabled: mobile});
    await waitFor(`innerWidth === ${width} && innerHeight === ${height} && Math.abs(document.querySelector('#game canvas')?.getBoundingClientRect().width - ${width}) < 2 && document.body.classList.contains('orc-mobile') === ${mobile}`);
  };
  const saveKey = 'orc-village-v1';
  const readSave = expression => evaluate(`(${expression})(JSON.parse(localStorage.getItem('${saveKey}')))`);
  if (process.env.BLACKROOT_DEFENSE_ONLY === '1') {
    const {verifyDefense} = await import('./orc-village-defense.browser.mjs');
    await verifyDefense({cdp,evaluate,waitFor,space,escape,click,clickElement,clickLabel,resize,screenshot,readSave,saveKey,gameUrl,errors});
  } else if (process.env.BLACKROOT_VILLAGE_ONLY === '1') {
    const {verifyVillage} = await import('./orc-village-residents.browser.mjs');
    await verifyVillage({cdp,evaluate,waitFor,walk,space,escape,click,clickElement,clickLabel,resize,screenshot,readSave,saveKey,gameUrl,errors});
  } else await verifyDesktop();

  async function verifyDesktop(){
  const stock = {wood: 900, stone: 500, iron: 200, food: 120};
  const fixture = {
    version: 1, storage: 900, inventory: 27, x: 151, y: 222, axeLevel: 5, pickaxeLevel: 12,
    built: ['hut', 'hall', 'chest', 'yard', 'quarry', 'smith'], workers: {wood: 1},
    story: {introSeen: true, fire: true, huts: 2, hall: 1, urga: true, entries: ['Gruk returns to the Ironwood.']},
    wild: {
      region: 4, health: 84, stamina: 62, hunger: 20, thirst: 81, clock: 520, day: 12, water: 8, gold: 250,
      quest: 9, narrativeEvents: {occurrences: {'gruk.019':1}}, fishBag: {'001-river-minnow':4},
      campaignDone: Array.from({length:11},(_,i)=>i), tipsOff: true,
      progression: {xp: {Woodcutting: 6200, Fishing: 5000}, owned: ['club','sword','hood','shield'], equipped: {weapon:'club',head:'hood'}, discoveries: ['Ancient Oak Seed'], recruits:[{id:1,name:'Morga',rarity:'Uncommon',job:'wood',trait:'Steady',relationship:15}], era: 1},
    },
  };
  const seedScript = await cdp('Page.addScriptToEvaluateOnNewDocument', {
    source: `if (!sessionStorage.getItem('blackroot-browser-fixture')) {
      sessionStorage.setItem('blackroot-browser-fixture', 'loaded');
      localStorage.setItem('${saveKey}', JSON.stringify(${JSON.stringify(fixture)}));
    }`,
  });
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`{
   window.blackrootAudioStarts=[];
   window.blackrootSpatialPan=[];
   window.blackrootOscillators=[];
   const startOscillator=OscillatorNode.prototype.start;
   OscillatorNode.prototype.start=function(...args){
    window.blackrootOscillators.push(this.frequency.value);
    return startOscillator.apply(this,args);
   };
   const audioFiles=new WeakMap();
   const decode=AudioContext.prototype.decodeAudioData;
   AudioContext.prototype.decodeAudioData=function(data,success,failure){
    const view=new DataView(data);
    const serial=view.byteLength>=18&&view.getUint32(0)===0x4f676753?view.getUint32(14,true):undefined;
    return decode.call(this,data,success&&function(buffer){audioFiles.set(buffer,serial);success(buffer);},failure);
   };
   const start=AudioBufferSourceNode.prototype.start;
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer){
     const voice={duration:this.buffer.duration,loop:this.loop,state:this.context.state,context:this.context,serial:audioFiles.get(this.buffer),ended:false};
     this.addEventListener('ended',()=>{voice.ended=true;},{once:true});
     window.blackrootAudioStarts.push(voice);
    }
    return start.apply(this,args);
   };
   const createPanner=AudioContext.prototype.createStereoPanner;
   AudioContext.prototype.createStereoPanner=function(...args){
    const panner=createPanner.apply(this,args);
    const target=panner.pan.setTargetAtTime;
    panner.pan.setTargetAtTime=function(value,...args){
     window.blackrootSpatialPan.push(value);
     return target.call(this,value,...args);
    };
    return panner;
   };
  }`});
  const heardAsset=async(file,loop=false,folder='audio')=>{
   const wav=await readFile('public/assets/blackroot/beyond/'+folder+'/'+file+'.wav');
   const duration=wav.readUInt32LE(40)/wav.readUInt32LE(28);
   await waitFor(`window.blackrootAudioStarts.some(sound=>Math.abs(sound.duration-${duration})<.002&&sound.loop===${loop}&&sound.state==='running')`);
  };
  const finalVoices=async file=>{
   const ogg=await readFile(`public/assets/blackroot/beyond/audio7/${file}.ogg`);
   return `window.blackrootAudioStarts.filter(voice=>voice.serial===${ogg.readUInt32LE(14)})`;
  };
  const heardFinal=async file=>{
   const voices=await finalVoices(file);
   try{
    await waitFor(`${voices}.some(voice=>voice.state==='running'||!voice.ended&&voice.context.state==='running')`);
   }catch(error){
    const audio=await evaluate(`({
      requested:performance.getEntriesByType('resource').filter(entry=>entry.name.includes('/audio7/')&&entry.name.includes('/${file}.')).map(entry=>[entry.name,entry.responseStatus]),
      voices:${voices}.map(({state,context,ended})=>({state,current:context.state,ended})),
      visibility:document.visibilityState
    })`);
    throw new Error(error.message+'\n'+JSON.stringify(audio));
   }
  };
  await cdp('Page.addScriptToEvaluateOnNewDocument',{source:'performance.setResourceTimingBufferSize(2000)'});
  await cdp('Page.navigate', {url: gameUrl});
  const dock = '.orc-desktop-dock';
  const management = '.orc-management';
  const close = async () => {
    await escape();
    await waitFor(`!document.querySelector('${management}')`);
  };
  const open = async (id, title) => {
    await click(`${dock} [data-destination="${id}"]`);
    await waitFor(`document.querySelector('${management} h2')?.textContent === ${JSON.stringify(title)}`);
  };
  await waitFor(`document.querySelector('${dock}') && !document.querySelector('dialog[open]')`);
  await waitFor("performance.getEntriesByType('resource').filter(entry=>entry.name.includes('/beyond/creatures/')&&entry.name.endsWith('-motion.png')).length===14");
  for(const file of ['manifest.json','meadows-ground-1.png','briarwood-ground-1.png','copper-creek-ground-1.png','forgotten-ruins-ground-1.png','water-flow.png','waterfall.png','fire.png','rune-glow.png'])
   assert.ok(await evaluate(`performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/beyond/environment/${file}')&&entry.responseStatus!==404)`),file);
  for(const file of ['reviewed/goblin-archer.png','reviewed/forest-wolf-combat.png','vfx-slash.png','vfx-impact.png','vfx-dust.png','vfx-rocks.png'])
   assert.ok(await evaluate(`performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/beyond/advanced/${file}')&&entry.responseStatus!==404)`),file);
  for(const file of ['reviewed/town-hall-roof.png','reviewed/town-hall-wall.png','reviewed/quarry-office-roof.png','reviewed/farmstead-wall.png','bed.png','floor-stone.png','floor-wood.png'])
   assert.ok(await evaluate(`performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/beyond/buildings/${file}')&&entry.responseStatus===200)`),file);
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(entry=>/\\/advanced\\/(?:forest-wolf-walk|vfx-web|forgotten-sentinel-special)\\.png$/.test(entry.name))"),false);
  assert.equal(await evaluate("performance.getEntriesByType('resource').some(entry=>/\\/(rabbit|goblin-scout)-motion\\.png$/.test(entry.name))"),false);
  assert.equal(await evaluate("performance.getEntriesByType('resource').filter(entry=>entry.name.includes('/beyond/survivors/')&&entry.name.endsWith('-motion.png')).length"),7);
  assert.equal(await evaluate("performance.getEntriesByType('resource').filter(entry=>entry.name.includes('/beyond/survivors/prop-')).length"),8);
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}'))?.version===2`);
  assert.equal(await readSave('save=>save.inventory.wood'), 27);
  assert.equal(await readSave('save=>save.wild.progression.equipped.weapon'), 'club');
  await resize(1600, 900);
  await screenshot('hud');
  assert.equal(await evaluate('window.blackrootAudioStarts.length'),0);
  await click('.orc-desktop-quest summary');
  await heardFinal('village');
  await heardFinal('village-day');
  const villageVoices=await finalVoices('village');
  await evaluate(`(() => {
   const values={Music:'.3',Ambience:'.25','Sound effects':'.65'};
   for(const label of document.querySelectorAll('.orc-audio-settings label')){
    const range=label.querySelector('input[type=range]');
    if(range){range.value=values[label.textContent.trim().replace(/ volume$/,'')];range.dispatchEvent(new Event('input'));}
   }
  })()`);
  assert.deepEqual(await evaluate("JSON.parse(localStorage.getItem('blackroot-audio'))"),{music:{volume:.3,muted:false},effects:{volume:.65,muted:false}});
  assert.deepEqual(await evaluate("JSON.parse(localStorage.getItem('blackroot-ambience'))"),{volume:.25,muted:false});
  await evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))");
  await waitFor(`${villageVoices}[0].context.state==='suspended'`);
  await evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))");
  await waitFor(`${villageVoices}[0].context.state==='running'`);
  assert.equal(await evaluate(`${villageVoices}.length`),1);
  await waitFor("JSON.parse(localStorage.getItem('orc-desktop-preferences')).questOpen === false");
  await click('.orc-survival-toggle');
  assert.equal(await evaluate("document.querySelector('.orc-survival-toggle').getAttribute('aria-expanded')"),'false');
  await click('.orc-survival-toggle');
  await open('character', 'Gruk');
  await clickLabel(management + ' nav button', 'Equipment');
  await waitFor("document.querySelector('.orc-character-full')");
  await screenshot('character');
  await clickLabel(management + ' article button', 'Unequip');
  assert.equal(await readSave("save=>save.wild.progression.equipped.weapon ?? 'empty'"), 'empty');
  await close();
  assert.equal(await evaluate("document.activeElement===document.querySelector('#game canvas')"),true);
  await open('inventory', 'Inventory');
  await waitFor("[...document.querySelectorAll('.orc-item-art')].some(icon=>icon.style.backgroundImage.includes('/beyond/icons/resources/wood.png')&&getComputedStyle(icon).imageRendering==='pixelated')");
  await screenshot('inventory');
  await type('.orc-inventory-controls input','river minnow');
  assert.equal(await evaluate("document.querySelectorAll('.orc-item-slot').length"),1);
  await hover('.orc-item-slot');
  await waitFor("!document.querySelector('.orc-desktop-tooltip').hidden && document.querySelector('.orc-desktop-tooltip strong').textContent === 'River Minnow'");
  const tip=await bounds('.orc-desktop-tooltip');
  assert.ok(tip.left>=8&&tip.right<=1592&&tip.top>=8&&tip.bottom<=892);
  await screenshot('inventory-tooltip');
  await evaluate("(() => { const search=document.querySelector('.orc-inventory-controls input'); search.value=''; search.dispatchEvent(new Event('input')); })()");
  await evaluate("(() => { const select=document.querySelector('.orc-inventory-controls select'); select.value='Gear'; select.dispatchEvent(new Event('change')); })()");
  assert.equal(await evaluate("document.querySelectorAll('.orc-item-slot').length"), 4);
  await close();
  await open('skills', 'Skills');
  assert.equal(await evaluate("document.querySelectorAll('[data-layout=skill]').length"), 12);
  await screenshot('skills');
  await close();
  await open('crafting', 'Crafting');
  await waitFor("document.querySelector('.orc-catalog-list button')");
  await screenshot('crafting');
  await type('.orc-catalog-search','riverbend fishing');
  assert.equal(await evaluate("document.querySelectorAll('.orc-catalog-list button:not([hidden])').length"),1);
  await clickLabel('.orc-catalog-list button span', 'Fishing Pole');
  await loadedIcon('.orc-catalog-preview','weapons-tools/fishing-rod');
  await clickLabel('.orc-catalog-detail article:not([hidden]) button', 'Craft');
  assert.equal(await readSave('save=>save.wild.fishingPole'), true);
  await waitFor("document.querySelector('.orc-desktop-toast strong')?.textContent==='Fishing pole crafted'");
  await close();
  await open('construction', 'Buildings');
  await waitFor("document.querySelector('.orc-catalog-list button')");
  await clickLabel('.orc-catalog-list button span', 'Quarry');
  await screenshot('construction');
  await close();
  await open('village', 'Village');
  await clickLabel(management + ' nav button', 'Workers');
  await waitFor("document.querySelector('.orc-management h2')?.textContent === 'Workers'");
  assert.match(await evaluate("document.querySelector('.orc-management-content').innerText"), /Population/);
  await screenshot('village');
  await close();
  await open('quests', 'Quest journal');
  await clickLabel(management + ' nav button', 'Story archive');
  assert.match(await evaluate("document.querySelector('.orc-management-content').innerText"), /Gruk returns/);
  await close();
  await open('chronicle', 'Chronicle');
  await screenshot('chronicle');
  await clickLabel('.orc-chronicle-controls nav button','Discoveries');
  await type('.orc-chronicle-controls input','Ancient Oak');
  assert.equal(await evaluate("document.querySelectorAll('[data-layout=chronicle]:not([hidden])').length"),1);
  await close();
  await inputKey('e', 'KeyE', 69);
  await waitFor("document.querySelector('.orc-management h2')?.textContent === 'Chronicle'");
  await close();
  await click('.orc-settings summary');
  await evaluate(`(() => {
    const scale=document.querySelector('.orc-desktop-preferences > label select');
    scale.value='130';scale.dispatchEvent(new Event('change'));
    const shortcuts=[...document.querySelectorAll('.orc-shortcut-settings label')];
    const inventory=shortcuts.find(el=>el.textContent.startsWith('Inventory')).querySelector('select');
    inventory.value='KeyU';inventory.dispatchEvent(new Event('change'));
    inventory.value='KeyE';inventory.dispatchEvent(new Event('change'));
  })()`);
  assert.match(await evaluate("document.querySelector('.orc-preference-status').textContent"),/assigned to Village menu/);
  await click('.orc-desktop-preferences details summary');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.orc-desktop-feedback')).visibility"),'hidden');
  await screenshot('desktop-settings');
  const prior = await readSave('save=>[save.x,save.y]');
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'d',code:'KeyD',windowsVirtualKeyCode:68});
  await delay(300);
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'d',code:'KeyD',windowsVirtualKeyCode:68});
  await delay(2100);
  assert.deepEqual(await readSave('save=>[save.x,save.y]'),prior);
  await escape();
  assert.equal(await evaluate("document.querySelector('.orc-settings').open"),false);
  await inputKey('u','KeyU',85);
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Inventory'");
  assert.equal(await evaluate("document.querySelector('.orc-inventory-controls select').value"),'Gear');
  await close();
  console.log('PASS desktop navigation, equipment, inventory filters, all skills, crafting, village, journals and Escape');

  for (const [width,height] of [[1280,720],[1366,768],[1600,900],[1920,1080],[2560,1440],[3840,2160],[3440,1440]]) {
    await resize(width,height);
    const boxes = await Promise.all(['.orc-desktop-player','.orc-desktop-stock','#orc-header','.orc-desktop-quest',dock].map(bounds));
    for (const box of boxes) assert.ok(box && box.left >= 0 && box.right <= width && box.top >= 0 && box.bottom <= height);
    for (const [i,a] of boxes.entries()) for (const b of boxes.slice(i+1)) {
      assert.ok(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom, `HUD overlap at ${width}×${height}: ${JSON.stringify([a,b])}`);
    }
    await open('skills','Skills');
    const dialog = await bounds(management);
    assert.ok(dialog.left >= 0 && dialog.right <= width && dialog.top >= 0 && dialog.bottom < boxes.at(-1).top, `Clipped dialog at ${width}×${height}`);
    assert.equal(await evaluate("document.querySelector('.orc-management-content').scrollWidth === document.querySelector('.orc-management-content').clientWidth"), true);
    await close();
    console.log(`PASS desktop ${width}×${height}`);
  }

  await cdp('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  await open('skills','Skills');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.orc-management')).animationName"),'none');
  await close();
  await cdp('Emulation.setEmulatedMedia',{features:[]});
  await resize(390,844,true);
  await waitFor("document.body.classList.contains('orc-mobile')");
  assert.equal(await bounds(dock), null);
  assert.ok(await bounds('.orc-game-nav'));
  await click('.orc-game-nav .orc-inventory');
  await waitFor("document.querySelector('.orc-management')");
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.orc-management')).width"), '390px');
  await screenshot('mobile-inventory');
  await click(management + ' header button');
  await resize(844,390,true);
  assert.ok(await bounds('.orc-game-nav'));
  await screenshot('mobile-landscape');
  await resize(1600,900);
  await waitFor("!document.body.classList.contains('orc-mobile')");
  assert.ok(await bounds(dock));
  assert.equal(await readSave("save=>save.wild.fishingPole"), true);
  console.log('PASS mobile portrait and landscape, desktop return and save continuity');

  await cdp('Page.removeScriptToEvaluateOnNewDocument', {identifier: seedScript.identifier});
  // Use a fresh document fixture so the previous document's pagehide autosave cannot replace it.
  const marketScript=await cdp('Page.addScriptToEvaluateOnNewDocument', {
    source: `const marketSave=JSON.parse(localStorage.getItem('${saveKey}'));
      Object.assign(marketSave,{x:176,y:232,inventory:${JSON.stringify(stock)}});
      marketSave.wild.region=9;marketSave.wild.gold=250;
      marketSave.wild.narrativeEvents.occurrences['gruk.041']=1;
      localStorage.setItem('${saveKey}',JSON.stringify(marketSave));`,
  });
  await cdp('Page.reload');
  await waitFor("document.querySelector('#orc-region')?.textContent==='Riverhaven' && document.querySelector('.orc-desktop-prompt')?.innerText.includes('MARKET')");
  await inputKey(' ', 'Space', 32);
  await waitFor("document.querySelector('.orc-management h2')?.textContent === 'Market'");
  assert.equal(await evaluate("document.querySelectorAll('.orc-merchant-card').length"),4);
  await loadedIcon('.orc-merchant-card h3 img','resources/wood');
  await screenshot('merchant');
  await clickLabel('.orc-management article button','Sell 1');
  assert.ok(await readSave('save=>save.wild.gold>250'));
  await waitFor("document.querySelector('.orc-desktop-toast strong')?.textContent.startsWith('Sold')");
  const banked=await readSave('save=>save.wild.gold');
  const quote=".orc-merchant-card:has(h3 img[src*='/wood']) select[aria-label='Sell quantity for wood']";
  await evaluate(`(() => {const el=document.querySelector(${JSON.stringify(quote)});el.value='5';el.dispatchEvent(new Event('change'));})()`);
  await clickLabel('.orc-management article button','Sell 5');
  assert.equal(await readSave('save=>save.wild.gold'),banked+5);
  const buyWood='.orc-trade-row button[aria-label="Buy 1 · wood"]';
  const buyBox=await bounds(buyWood);
  assert.ok(buyBox);
  const buyPoint={x:(buyBox.left+buyBox.right)/2,y:(buyBox.top+buyBox.bottom)/2,button:'left',clickCount:1};
  const heldBuyBefore=await readSave('save=>({wood:save.inventory.wood,gold:save.wild.gold})');
  await cdp('Input.dispatchMouseEvent',{type:'mouseMoved',x:buyPoint.x,y:buyPoint.y});
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...buyPoint});
  await delay(960);
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...buyPoint});
  const heldBuyAfter=await readSave('save=>({wood:save.inventory.wood,gold:save.wild.gold})');
  const purchased=heldBuyAfter.wood-heldBuyBefore.wood;
  assert.ok(purchased>=2&&purchased<=3);
  assert.equal(heldBuyBefore.gold-heldBuyAfter.gold,2*purchased);
  await delay(350);
  assert.equal(await readSave('save=>save.inventory.wood'),heldBuyAfter.wood);
  await screenshot('merchant-transaction');
  await close();
  assert.equal(await evaluate("document.body.style.getPropertyValue('--orc-user-scale')"),'1.3');
  assert.equal(await evaluate("document.querySelector('[data-destination=inventory] kbd').textContent"),'U');
  const foodBefore=await readSave('save=>save.inventory.food');
  await inputKey('f','KeyF',70);
  assert.equal(await readSave('save=>save.inventory.food'),foodBefore-1);
  await waitFor("[...document.querySelectorAll('.orc-desktop-toast strong')].some(el=>el.textContent.startsWith('Cooking · Level'))");
  await screenshot('skill-level-up');
  console.log('PASS Riverhaven merchant and skill feedback, scale and shortcut persistence');
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:marketScript.identifier});
  const deathScript=await cdp('Page.addScriptToEvaluateOnNewDocument',{
    source:`const defeated=JSON.parse(localStorage.getItem('${saveKey}'));
      defeated.wild.pendingDeath={cause:'Goblin',body:'Gruk needs a moment.',lost:'None'};
      localStorage.setItem('${saveKey}',JSON.stringify(defeated));`,
  });
  await cdp('Page.reload');
  await waitFor("document.querySelector('.orc-desktop-death-card button:not(:disabled)')");
  await clickLabel('.orc-desktop-death-card button','Give up forever');
  await waitFor("document.querySelector('dialog[open] h2')?.textContent==='Give up forever?'");
  await screenshot('respawn-confirmation');
  await clickLabel('dialog[open] button','Cancel');
  await waitFor("!document.querySelector('dialog[open]')");
  assert.equal(await readSave('save=>save.wild.pendingDeath.cause'),'Goblin');
  await clickLabel('.orc-desktop-death-card button','Respawn');
  await waitFor("!document.querySelector('.orc-desktop-death-card')");
  assert.equal(await readSave('save=>!!save.wild.pendingDeath'),false);
  assert.deepEqual(errors,[]);
  console.log('PASS desktop confirmation, cancellation and respawn');

  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:deathScript.identifier});
  let kitchenLoad=0;
  const loadKitchen=async source=>{
    const token=++kitchenLoad;
    const script=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:
      `{const saved=JSON.parse(localStorage.getItem('${saveKey}')); ${source}
        localStorage.setItem('${saveKey}',JSON.stringify(saved));window.blackrootKitchenLoad=${token};}`});
    await cdp('Page.reload');
    await waitFor(`window.blackrootKitchenLoad===${token}&&document.querySelector('.orc-desktop-dock')&&!document.querySelector('dialog[open], .orc-desktop-death, .orc-management')`);
    await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:script.identifier});
  };
  const openCookbook=async ()=>{
    await open('character','Gruk');
    await clickLabel('.orc-management article button','Open cookbook');
    await waitFor("document.querySelector('.orc-management h2')?.textContent==='Blackroot Cookbook'");
  };
  const queryRecipe=async name=>{
    await evaluate("document.querySelector('.orc-cookbook-filters input').value=''");
    await type('.orc-cookbook-filters input',name);
    assert.equal(await evaluate("document.querySelectorAll('.orc-cookbook-list button').length"),1);
  };
  await loadKitchen(`
    Object.assign(saved,{x:331,y:442});
    saved.wild.region=4; saved.wild.culinary={produce:{berries:12,herbs:8}};
    saved.wild.narrativeEvents.pending=saved.wild.narrativeEvents.pending.filter(id=>id!=='dev.reward-fixture');
    saved.wild.narrativeEvents.lastShown['dev.reward-fixture']=Date.now()+120000;
    saved.wild.progression.xp.Cooking=0; saved.inventory.food=40;
  `);
  await openCookbook();
  await clickLabel('.orc-cookbook nav button','Recipes');
  assert.equal(await evaluate("document.querySelectorAll('.orc-cookbook-list button').length"),200);
  await screenshot('culinary-cookbook');
  assert.equal(await evaluate(`new Set(['common','uncommon','rare','epic','legendary','mythical'].map(rarity=>{
    const card=document.querySelector('.orc-cookbook-list [data-rarity='+rarity+']');
    return card&&getComputedStyle(card).boxShadow;
  }).filter(style=>style&&style!=='none')).size`),6);
  await queryRecipe('emberside bites');
  await click('.orc-cookbook-details button');
  assert.equal(await readSave("save=>save.wild.culinary.meals['emberside-bites']"),1);
  assert.equal(await readSave("save=>save.inventory.food"),38);
  assert.ok(await readSave("save=>save.wild.progression.xp.Cooking")>0);
  await queryRecipe('berry skillet');
  await loadedIcon('.orc-cookbook-ingredients img','resources/berries');
  await clickLabel('.orc-cookbook-details button','Experiment');
  assert.equal(await readSave("save=>save.wild.culinary.learned.includes('berry-skillet')"),true);
  assert.equal(await readSave("save=>save.wild.culinary.produce.berries"),10);
  await clickLabel('.orc-cookbook nav button','Packed meals');
  await queryRecipe('berry skillet');
  await clickLabel('.orc-cookbook-details button','Eat serving');
  await close();
  await waitFor("document.querySelector('.orc-desktop-effects').textContent.includes('Berry Skillet')");
  assert.equal(await readSave("save=>save.wild.culinary.active.id"),'berry-skillet');
  await screenshot('culinary-hud');
  await loadKitchen('saved.wild.culinary.active.endsAt=Date.now()+1400;');
  await waitFor("document.querySelector('.orc-desktop-effects').textContent.includes('Berry Skillet')");
  await waitFor("!document.querySelector('.orc-desktop-effects').textContent.includes('Berry Skillet')");
  await open('chronicle','Chronicle');
  assert.match(await evaluate("document.querySelector('.orc-management-content').innerText"), /recipes discovered/);
  await clickLabel('.orc-management article button','Browse recipes');
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Blackroot Cookbook'");
  await close();
  await resize(390,844,true);
  await clickElement("document.querySelector('.orc-character-trigger')",true);
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Gruk'");
  await clickElement(button('.orc-management article button','Open cookbook'),true);
  await waitFor("document.querySelector('.orc-cookbook')");
  await screenshot('culinary-mobile');
  assert.equal(await evaluate("document.querySelector('.orc-cookbook').getBoundingClientRect().width>0"),false);
  assert.ok((await bounds('.orc-cookbook-details')).right<=390);
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.orc-cookbook-filters label[hidden]')).display"),'none');
  await click('.orc-management header button');
  await resize(1600,900);
  await loadKitchen(`
    saved.x=130;saved.y=266;saved.wild.region=9;saved.wild.gold=250;
  `);
  await waitFor("document.querySelector('.orc-desktop-prompt')?.innerText.includes('BAKERY')");
  await inputKey(' ','Space',32);
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Bakery'");
  await clickLabel('.orc-management article button','Browse');
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Bakery Recipe Folios'");
  await queryRecipe('barnaby hearth loaf');
  await clickLabel('.orc-cookbook-details button','Buy recipe');
  assert.equal(await readSave("save=>save.wild.gold"),222);
  assert.equal(await readSave("save=>save.wild.culinary.learned.includes('barnaby-hearth')"),true);
  await loadKitchen(`
    saved.x=331;saved.y=442;saved.wild.region=4;
    saved.wild.progression.xp.Cooking=10000000;
    (saved.wild.fishBag??={})['099-abyssal-river-kraken-eel']=2;
    (saved.wild.fishCaught??={})['099-abyssal-river-kraken-eel']=2;
    saved.wild.culinary.produce['crop:pumpkin']=8;
    saved.wild.culinary.produce['crop:wheat']=8;
    saved.wild.culinary.readyAt=0;
  `);
  await openCookbook();
  await clickLabel('.orc-cookbook nav button','Recipes');
  await queryRecipe('feast beneath the river');
  await click('.orc-cookbook-details button');
  await click('.orc-cookbook-details button');
  assert.equal(await readSave("save=>save.wild.culinary.meals['meal-beneath-river']"),2);
  assert.equal(await readSave("save=>save.wild.fishBag['099-abyssal-river-kraken-eel']"),0);
  assert.equal(await readSave("save=>save.wild.fishCaught['099-abyssal-river-kraken-eel']"),2);
  await clickLabel('.orc-cookbook nav button','Packed meals');
  await clickLabel('.orc-cookbook-details button','Eat serving');
  assert.equal(await evaluate("document.querySelector('.orc-cookbook-details button').disabled"),true);
  await waitFor("!document.querySelector('.orc-cookbook-details button').disabled");
  await clickLabel('.orc-cookbook-details button','Eat serving');
  assert.deepEqual(await readSave("save=>save.wild.culinary.legacies"),['meal-beneath-river']);
  await close();
  assert.equal(await evaluate("document.querySelector('[data-vital=health] progress').max"),101);
  assert.deepEqual(errors,[]);
  console.log('PASS mythical cooking, serving cooldown and one-time reward');
  console.log('PASS 200 recipes, cooking, experimentation, meal expiration after reload, Chronicle, mobile cookbook and merchant recipes');

  const prompt = async text => waitFor(`document.querySelector('.orc-desktop-prompt')?.textContent.includes(${JSON.stringify(text)})`);
  const villageFixture = `
    saved.wild.region=4;saved.wild.quest=10;saved.wild.campaignDone=Array.from({length:11},(_,i)=>i);
    saved.wild.narrativeEvents.pending=[];
    saved.wild.culinary.active=undefined;saved.wild.combatUntil=0;
    saved.wild.health=100;saved.wild.stamina=100;saved.wild.hunger=100;
    saved.axeLevel=70;saved.inventory.food=100;
    saved.storage={wood:50000,stone:20000,iron:5000,food:1200};
  `;
  const established = villageFixture+`
    saved.built=['hut','chest','hall','tower','yard','mill','quarry','smith','stockpile','farm','barracks','fortress'];
    saved.story.fire=true;saved.story.hall=3;saved.story.huts=7;saved.story.urga=true;
    saved.wild.huts=[3,2,2,1,1,1,1];saved.wild.well=true;
    saved.workers={wood:2,stone:1,iron:1,food:1};
    delete saved.wild.progression.residentVersion;
    saved.wild.progression.recruits=saved.wild.progression.recruits.filter(resident=>resident.id>0);
  `;
  await loadKitchen(villageFixture+`
    saved.x=360;saved.y=436;saved.built=[];saved.story.fire=false;saved.story.hall=0;saved.story.huts=0;
    saved.story.urga=false;saved.wild.huts=[];saved.wild.well=false;
    saved.wild.farmPlots=[];saved.wild.farmSites=[];
  `);
  await prompt('CAMPFIRE');
  await screenshot('village-ruins');
  await inputKey('Tab', 'Tab', 9);
  const questOpen = await evaluate(`(() => {
    const tracker = document.querySelector('.orc-desktop-quest');
    tracker.querySelector('summary').focus();
    return tracker.open;
  })()`);
  await space();
  await waitFor(`document.querySelector('.orc-desktop-quest').open === ${!questOpen}`);
  assert.equal(await evaluate("document.activeElement === document.querySelector('.orc-desktop-quest summary')"), true);
  await click('.orc-desktop-quest summary');
  await waitFor(`document.querySelector('.orc-desktop-quest').open === ${questOpen}`);
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Campfire'");
  assert.ok(await evaluate("document.querySelector('.orc-management')?.innerText.includes('50000 / 10 stored wood')"));
  await clickLabel('.orc-management article button','Restore');
  assert.equal(await readSave("save=>save.story.fire"),true);
  assert.equal(await readSave("save=>save.storage.wood"),49990);
  await waitFor("document.querySelector('.orc-management')?.innerText.includes('First light in Blackroot.')");
  await clickLabel('.orc-management article button','Continue');
  await waitFor("!document.querySelector('.orc-management')");
  await screenshot('village-encampment');

  const closeByButton=async()=>{
   await click('.orc-management-close');
   await waitFor("!document.querySelector('.orc-management')");
  };
  const moveWithoutClick=async (key='W')=>{
   await evaluate("window.dispatchEvent(new Event('pagehide'))");
   const before=await readSave('save=>[save.x,save.y]');
   await walk(key,90);
   await evaluate("window.dispatchEvent(new Event('pagehide'))");
   const after=await readSave('save=>[save.x,save.y]');
   assert.ok(Math.hypot(after[0]-before[0],after[1]-before[1])>=3, 'Movement did not resume after a menu');
  };
  const assertCampfireRecovery=async()=>{
   const y=await readSave('save=>save.y');
   await moveWithoutClick(y<=424?'S':'W');
   await prompt('CAMPFIRE');
   await space();
   await waitFor("document.querySelector('.orc-management h2')?.textContent==='Campfire'");
   await close();
  };
  await loadKitchen(established+`saved.x=360;saved.y=424;`);
  for(const [destination,title] of [['inventory','Inventory'],['character','Gruk'],['skills','Skills'],['crafting','Crafting'],['construction','Buildings'],['village','Village'],['quests','Quest journal'],['chronicle','Chronicle']]){
   await open(destination,title);
   if(destination==='character')await clickLabel('.orc-management nav button','Equipment');
   if(destination==='inventory'){
    await type('.orc-inventory-controls input','wood');
    const spaceText={key:' ',code:'Space',windowsVirtualKeyCode:32};
    await cdp('Input.dispatchKeyEvent',{type:'keyDown',...spaceText,text:' ',unmodifiedText:' '});
    await cdp('Input.dispatchKeyEvent',{type:'keyUp',...spaceText});
    await cdp('Input.insertText',{text:'stone'});
    assert.equal(await evaluate("document.querySelector('.orc-inventory-controls input').value"),'wood stone');
   }
   if(destination==='crafting'){
    await inputKey('r','KeyR',82);
    await waitFor("!document.querySelector('.orc-management')");
   }else if(destination==='construction'){
    const statuses=await evaluate("[...document.querySelectorAll('.orc-catalog-list button span')].map(el=>el.textContent)");
    assert.ok(statuses.includes('Hut')&&statuses.includes('Great Hall')&&statuses.includes('Fortress')&&statuses.includes('Village well'));
    await evaluate("(() => {const el=document.querySelector('.orc-building-filter');el.value='constructed';el.dispatchEvent(new Event('change'));})()");
    assert.ok(await evaluate("document.querySelectorAll('.orc-catalog-list button:not([hidden])').length")<statuses.length);
    await click('[data-destination=construction]');
    await waitFor("!document.querySelector('.orc-management') && document.activeElement===document.querySelector('#game canvas')");
   }else if(destination==='skills'||destination==='quests')await close();
   else await closeByButton();
   await assertCampfireRecovery();
  }
  await openCookbook();
  await closeByButton();
  await assertCampfireRecovery();
  await click('#orc-header .orc-settings summary');
  await escape();
  await assertCampfireRecovery();
  await click('#orc-header .orc-settings summary');
  await click('#orc-header .orc-settings summary');
  await assertCampfireRecovery();

  const physicalSpace={key:' ',code:'Space',windowsVirtualKeyCode:32};
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',...physicalSpace});
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Campfire'");
  await close();
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',autoRepeat:true,...physicalSpace});
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',...physicalSpace});
  assert.equal(await evaluate("!!document.querySelector('.orc-management')"),false);
  await assertCampfireRecovery();
  await loadKitchen(established+`saved.x=317;saved.y=407;saved.wild.narrative.completed={};`);
  await prompt('TALK TO URGA');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent.includes('Urga')");
  await clickLabel('.orc-management article button','Continue');
  await waitFor("document.querySelector('.orc-management')?.innerText.includes('One beam at a time')");
  await clickLabel('.orc-management article button','Finish');
  assert.ok(await readSave("save=>save.wild.narrative.completed['urga.intro']===true"));
  await waitFor("!document.querySelector('.orc-management')");
  await moveWithoutClick('W');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent.includes('Urga')");
  await close();
  await loadKitchen(established+`saved.story.urga=false;saved.wild.narrative.completed={};
   delete (saved.wild.narrativeReceipts??={})['dialogue:urga.intro'];saved.x=317;saved.y=407;`);
  await prompt('TALK TO URGA');
  await space();
  await waitFor("document.querySelector('.orc-management')?.innerText.includes('Blackroot’s forager')");
  const recruitmentWood=await readSave('save=>save.storage.wood');
  await clickLabel('.orc-management article button','Recruit');
  assert.ok(await readSave('save=>save.story.urga'));
  assert.equal(await readSave('save=>save.storage.wood'),recruitmentWood-50);
  await clickLabel('.orc-management article button','Continue');
  await clickLabel('.orc-management article button','Finish');
  assert.ok(await readSave("save=>save.wild.narrative.completed['urga.intro']"));
  console.log('PASS Urga guidance, recruitment transaction and authored introduction progression');
  await loadKitchen(established+`saved.wild.region=9;saved.x=176;saved.y=232;`);
  await prompt('MARKET');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Market'");
  await closeByButton();
  await moveWithoutClick('S');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Market'");
  await close();
  console.log('PASS gameplay Space and movement recover after desktop menus, shortcuts, settings, dialogue, and trade');

  await loadKitchen(established+`saved.x=360;saved.y=318;`);
  assert.deepEqual(await evaluate("[...document.querySelectorAll('.orc-audio-settings input[type=range]')].map(el=>Number(el.value))"),[.3,.25,.65]);
  await prompt('ENTER BUILDING');
  await screenshot('village-commons');
  await click('#orc-header .orc-settings summary');
  await click('#orc-header .orc-settings summary');
  await evaluate('document.activeElement.blur()');
  await heardFinal('village');
  await space();
  await prompt('LEAVE BUILDING');
  await heardFinal('door-open');
  await screenshot('village-great-hall');
  await walk('D',780);
  for(let step=0;step<24;step++){
   if(await evaluate("document.querySelector('.orc-desktop-prompt')?.textContent.includes('COOKBOOK')"))break;
   await walk('W',140);
  }
  await prompt('COOKBOOK');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Blackroot Cookbook'");
  await queryRecipe('emberside bites');
  const carried=await readSave('save=>save.inventory.food');
  await click('.orc-cookbook-details button');
  assert.ok(await readSave('save=>save.inventory.food')<carried);
  assert.equal(await readSave('save=>save.y'),318);
  await close();
  await walk('S',1400);
  await walk('A',535);
  await prompt('LEAVE BUILDING');
  await space();
  await prompt('ENTER BUILDING');
  await heardFinal('door-close');
  assert.equal(await readSave('save=>save.y'),318);
  console.log('PASS ruin and hearth stages, Great Hall entry, stove cooking and exterior return');

  await loadKitchen(established+`saved.x=490;saved.y=395;`);
  await prompt('ENTER BUILDING');
  await screenshot('village-workshops');
  await click('#orc-header .orc-settings summary');
  await click('#orc-header .orc-settings summary');
  await evaluate('document.activeElement.blur()');
  await space();
  await prompt('LEAVE BUILDING');
  await heardFinal('forge-room');
  await screenshot('village-smithy');
  await walk('A',435);
  for(let step=0;step<24;step++){
   if(await evaluate("document.querySelector('.orc-desktop-prompt')?.textContent.includes('WORK STATION')"))break;
   await walk('W',140);
  }
  await prompt('WORK STATION');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='SMITHY'");
  await clickLabel('.orc-management article button','Select');
  await close();

  await loadKitchen(established+`
    saved.x=441;saved.y=726;
    saved.wild.farmPlots=[Date.now()-1000,Date.now()+60000,0,0];
    saved.wild.farmKinds=['potato','carrot'];saved.wild.farmSites=[{x:450,y:710,width:80,height:30}];
  `);
  await prompt('MANAGE FARM');
  await screenshot('village-farmland');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Agriculture'");
  const growing=await readSave('save=>save.wild.farmPlots[1]');
  const potatoes=await readSave("save=>save.wild.culinary.produce['crop:potato']??0");
  await clickLabel('.orc-management article button','Harvest');
  assert.equal(await readSave('save=>save.wild.farmPlots[0]'),0);
  assert.equal(await readSave('save=>save.wild.farmPlots[1]'),growing);
  assert.equal(await readSave("save=>save.wild.culinary.produce['crop:potato']"),potatoes+1);
  await close();
  await open('village','Village');
  await clickLabel('.orc-management nav button','Workers');
  await clickElement("[...document.querySelectorAll('.orc-management article')].find(article=>article.querySelector('strong')?.textContent==='Farm')?.querySelector('button')");
  await clickLabel('.orc-management article button','Hire: 50 food');
  assert.equal(await readSave('save=>save.workers.food'),2);
  const farmCrew=await readSave("save=>save.wild.progression.recruits.filter(resident=>resident.workplace==='farm').map(resident=>resident.id)");
  assert.equal(new Set(farmCrew).size,2);
  await cdp('Page.reload');
  await waitFor("!!document.querySelector('.orc-desktop-dock')&&!document.querySelector('dialog[open],.orc-management')");
  assert.deepEqual(await readSave("save=>save.wild.progression.recruits.filter(resident=>resident.workplace==='farm').map(resident=>resident.id)"),farmCrew);
  await close();
  console.log('PASS smithy work station, crop harvest, preserved timers and worker assignment');

  await loadKitchen(established+`saved.x=360;saved.y=128;`);
  await prompt('GATE');
  await space();
  await waitFor("document.querySelector('.orc-desktop-notice')?.textContent==='Gate closed.'");
  await walk('W',420);
  assert.equal(await evaluate("document.querySelector('#orc-region').textContent"),'Blackroot');
  await screenshot('village-fortified-gate');
  await space();
  await waitFor("document.querySelector('.orc-desktop-notice')?.textContent==='Gate opened.'");
  await walk('W',520);
  await waitFor("document.querySelector('#orc-region')?.textContent==='Deep Ironwood'");
  await waitFor("document.querySelector('.orc-management')?.innerText.includes('These trees were old')");
  await clickLabel('.orc-management article button','Continue');
  await waitFor("!document.querySelector('.orc-management')");
  await walk('W',250);
  await walk('S',650);
  await waitFor("document.querySelector('#orc-region')?.textContent==='Blackroot'");

  await loadKitchen(established+`saved.x=225;saved.y=371;saved.wild.respawns={};`);
  await prompt('CHOP');
  const wood=await readSave('save=>save.inventory.wood');
  for(let i=0;i<4;i++){await space();await delay(690);}
  assert.ok(await readSave('save=>save.inventory.wood')>wood);
  console.log('PASS fortress gate blocking, two-way regional travel and live tree gathering');

  const gatheringFixture=established+`saved.x=225;saved.y=371;saved.axeLevel=1;saved.wild.respawns={};
   saved.wild.health=100;saved.wild.stamina=100;saved.wild.narrativeEvents={occurrences:{},lastShown:{},pending:[]};`;
  await loadKitchen(gatheringFixture+'saved.wild.progression.xp.Woodcutting=0;');
  await prompt('CHOP');
  const lowWood=await readSave('save=>save.inventory.wood');
  const heldSpace={key:' ',code:'Space',windowsVirtualKeyCode:32};
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',...heldSpace});
  await delay(2200);
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',...heldSpace});
  assert.equal(await readSave('save=>save.inventory.wood'),lowWood);
  await loadKitchen(gatheringFixture+'saved.wild.progression.xp.Woodcutting=1000;');
  await prompt('CHOP');
  const highWood=await readSave('save=>save.inventory.wood');
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',...heldSpace});
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).inventory.wood>${highWood}`);
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',...heldSpace});
  const releasedWood=await readSave('save=>save.inventory.wood');
  await delay(1300);
  assert.equal(await readSave('save=>save.inventory.wood'),releasedWood);
  assert.equal(await evaluate("!!document.querySelector('.orc-management')"),false);
  console.log('PASS level-gated continuous chopping, existing skill XP, release, and non-blocking gathering commentary');

  await loadKitchen(established+`saved.x=360;saved.y=424;saved.wild.health=98;saved.wild.stamina=98;saved.wild.hunger=80;saved.wild.thirst=80;`);
  await prompt('CAMPFIRE');
  await space();
  await clickElement("[...document.querySelectorAll('.orc-management article')].find(row=>row.querySelector('strong')?.textContent==='Rest')?.querySelector('button')");
  await prompt('STOP REST');
  await delay(31_200);
  await prompt('STOP REST');
  for(const vital of ['health','stamina']){
   const cap=await evaluate(`document.querySelector('.orc-desktop-meter[data-vital=${vital}] progress').max`);
   assert.equal(await readSave(`save=>save.wild.${vital}`),cap);
  }
  assert.ok(await readSave('save=>save.wild.thirst<80'));
  await walk('S',110);
  await waitFor("!document.querySelector('.orc-desktop-prompt')?.innerText.includes('STOP REST')");
  console.log('PASS continuous resting past 30 seconds, capped recovery, survival decay and movement cancellation');

  await loadKitchen(established+`saved.x=80;saved.y=355;`);
  await resize(390,844,true);
  const tap=async selector=>{
   const rect=await bounds(selector);
   assert.ok(rect);
   const touchPoints=[{x:(rect.left+rect.right)/2,y:(rect.top+rect.bottom)/2}];
   await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints});
   await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  };
  await waitFor("document.querySelector('.orc-action')?.getAttribute('aria-label')==='Enter'");
  await tap('.orc-action');
  await waitFor("document.querySelector('.orc-action')?.getAttribute('aria-label')==='Leave'");
  await screenshot('village-mobile-hut');
  await tap('.orc-action');
  await waitFor("document.querySelector('.orc-action')?.getAttribute('aria-label')==='Enter'");
  assert.deepEqual(errors,[]);
  console.log('PASS mobile touch entry and exit in the expanded residential district');

  await resize(1600,900);
  const quietFrontier=`saved.wild.respawns={};saved.wild.combatUntil=0;saved.wild.boss=false;
   saved.wild.kills=0;saved.wild.wildsActive={};saved.wild.progression.equipped={};
   saved.wild.pendingDeath=undefined;saved.wild.narrativeEvents.pending=[];`;
  // Stay near a neutral combat roll while giving Phaser enough entropy for texture UUIDs.
  const neutralCombat='const random=Math.random;Math.random=()=>.4875+random()*.025;';
  await loadKitchen(established+quietFrontier+neutralCombat+`saved.wild.region=5;saved.x=147;saved.y=148;
   saved.wild.respawns['wilds:5']=Date.now()+60000;saved.wild.fishingPole=true;saved.wild.fishingNet=true;
   saved.wild.progression.xp.Fishing=1000;saved.wild.fishCaught={};`);
  await prompt('NET');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Copper Creek'");
  assert.ok(await evaluate("[...document.querySelectorAll('.orc-management button')].some(button=>button.textContent==='Use net')"));
  await close();
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',...heldSpace});
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='New Fish Discovered!'");
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',...heldSpace});
  assert.ok(await readSave('save=>Object.values(save.wild.fishCaught).some(count=>count===1)'));
  await close();
  console.log('PASS high-level fishing tap retains net actions and hold casts through the normal bite window');
  await loadKitchen(established+quietFrontier+`saved.x=45;saved.y=510;`);
  await click('#orc-header .orc-settings summary');
  await click('#orc-header .orc-settings summary');
  await heardFinal('village');
  await walk('A',410);
  await waitFor("document.querySelector('#orc-region')?.textContent==='Sun-Dappled Meadows'");
  assert.equal(await readSave('save=>save.wild.region'),3);
  await heardFinal('meadows');
  await waitFor(`${villageVoices}.every(voice=>voice.ended)`);
  await loadKitchen(established+quietFrontier+`saved.wild.region=3;saved.x=180;saved.y=478;`);
  await walk('S',390);
  await waitFor("document.querySelector('#orc-region')?.textContent==='Forgotten Ruins'");
  assert.equal(await readSave('save=>save.wild.region'),6);
  await loadKitchen(established+quietFrontier+`saved.x=680;saved.y=510;saved.wild.clock=520;
   for(const vital of ['health','stamina','hunger','thirst'])saved.wild[vital]=100;`);
  await click('#orc-header .orc-settings summary');
  await click('#orc-header .orc-settings summary');
  await walk('D',440);
  await waitFor("document.querySelector('#orc-region')?.textContent==='Copper Creek'");
  assert.equal(await readSave('save=>save.wild.region'),5);
  await heardAsset('ambience-creek',true);
  assert.ok(await readSave("save=>['health','stamina','hunger','thirst'].every(vital=>save.wild[vital]>=99)"));
  assert.deepEqual(await evaluate('window.blackrootOscillators.filter(frequency=>frequency>=1000)'),[]);
  const waterfall=await readFile('public/assets/blackroot/beyond/environment/waterfall.wav');
  const waterfallSeconds=waterfall.readUInt32LE(40)/waterfall.readUInt32LE(28);
  const waterfallVoices=`window.blackrootAudioStarts.filter(voice=>voice.loop&&Math.abs(voice.duration-${waterfallSeconds})<.002)`;
  assert.equal(await evaluate(waterfallVoices+'.length'),0);
  await loadKitchen(established+quietFrontier+`saved.wild.region=5;saved.x=135;saved.y=260;saved.wild.respawns['wilds:5']=Date.now()+60000;`);
  await click('#orc-header .orc-settings summary');
  await click('#orc-header .orc-settings summary');
  await walk('D',740);
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.ok(await readSave('save=>save.x>205'));
  await walk('A',740);
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.ok(await readSave('save=>save.x<155'),'Gruk can cross the bridge back to the west bank');
  await heardAsset('ambience-creek',true);
  await heardAsset('footstep-grass');
  await screenshot('frontier-copper-creek');
  await loadKitchen(established+quietFrontier+`saved.x=360;saved.y=910;saved.wild.gateState={...saved.wild.gateState,south:false};`);
  for(let step=0;step<5;step++){
   if(await evaluate("document.querySelector('#orc-region')?.textContent==='Briarwood Forest'"))break;
   await walk('S',220);
  }
  await waitFor("document.querySelector('#orc-region')?.textContent==='Briarwood Forest'");
  assert.equal(await readSave('save=>save.wild.region'),7);
  console.log('PASS travel through existing links to all four frontier maps and across the Copper Creek bridge');
  await loadKitchen(established+quietFrontier+`saved.wild.region=5;saved.x=147;saved.y=148;saved.wild.respawns['wilds:5']=Date.now()+60000;`);
  await click('#orc-header .orc-settings summary');
  await click('#orc-header .orc-settings summary');
  await heardAsset('waterfall',true,'environment');
  await waitFor('window.blackrootSpatialPan.some(value=>value>.25)');
  await screenshot('frontier-waterfall');
  await walk('W',310);
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.ok(await readSave('save=>save.y>100&&save.y<122'), 'Headwater approach should remain walkable');
  await walk('D',720);
  await waitFor('window.blackrootSpatialPan.some(value=>value<-.15)');
  assert.equal(await evaluate(waterfallVoices+'.length'),1);
  await walk('D',1040);
  await waitFor(waterfallVoices+'[0]?.ended');
  await evaluate("window.dispatchEvent(new Event('pagehide'))");
  assert.equal(await readSave('save=>save.wild.region'),5);
  await walk('A',870);
  await waitFor(waterfallVoices+'.length===2');
  assert.equal(await evaluate(waterfallVoices+'.filter(voice=>!voice.ended).length'),1);
  await delay(waterfallSeconds*1000+250);
  assert.equal(await evaluate(waterfallVoices+'.filter(voice=>!voice.ended).length'),1);
  assert.equal(await evaluate(waterfallVoices+'.length'),2,'Looping the waterfall must reuse the same voice');
  await walk('D',870);
  await waitFor(waterfallVoices+'[1]?.ended');
  console.log('PASS eastbound ambience has no whine and the waterfall pans, fades out of range, and restarts once on return');

  await loadKitchen(established+quietFrontier+neutralCombat+`saved.wild.region=5;saved.x=134;saved.y=300;
   saved.wild.wildsActive[5]='wilds.creature.marsh-lurker';
   saved.wild.enemyHealth={'wilds.creature.marsh-lurker':50};
   saved.wild.progression.owned.push('club');saved.wild.progression.equipped={weapon:'club'};
   saved.wild.progression.combat={variants:{5:{id:'wilds.creature.marsh-lurker',variant:'named'}}};`);
  await prompt('ATTACK');
  await space();
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).wild.enemyHealth['wilds.creature.marsh-lurker']<50`);
  assert.equal(await readSave('save=>save.wild.progression.combat.variants[5].variant'),'named');
  console.log('PASS Copper Creek’s saved named Marsh Lurker spawns on reachable ground with its remaining health');

  const frontierRow=name=>`[...document.querySelectorAll('.orc-management article')].find(row=>row.querySelector('strong')?.textContent===${JSON.stringify(name)})?.querySelector('button')`;
  await loadKitchen(established+quietFrontier+`saved.x=360;saved.y=442;`);
  await open('chronicle','Chronicle');
  await clickElement(frontierRow('A Basket for the Road'));
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}'))?.wild.sideQuests['frontier.meadow']?.status==='active'`);
  await close();
  await loadKitchen(established+quietFrontier+`saved.wild.region=3;saved.x=239;saved.y=199;`);
  await prompt('GATHER');
  await screenshot('frontier-meadow');
  for(let i=0;i<3;i++){await space();await delay(1100);}
  assert.equal(await readSave("save=>save.wild.wildsLoot['wilds.item.blueberry']"),1);
  await loadedIcon('.orc-desktop-toast img','resources/berries');
  assert.equal(await readSave("save=>save.wild.sideQuests['frontier.meadow'].counts.task"),1);
  assert.ok(await readSave("save=>save.wild.respawns['3:239:222']>Date.now()"));
  await loadKitchen(established+quietFrontier+`saved.wild.region=3;saved.x=303;saved.y=238;`);
  await prompt('EXPLORE');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='The Honey Run'");
  assert.ok(await readSave("save=>save.wild.progression.discoveries.includes('The Honey Run')"));
  assert.equal(await readSave("save=>save.wild.wildsLoot['wilds.item.honey']"),1);
  await close();
  await loadKitchen(established+quietFrontier+`saved.wild.region=3;saved.x=306;saved.y=427;`);
  await prompt('EXPLORE');
  await space();
  await waitFor("document.querySelector('.orc-management')?.innerText.includes('Look for a feather')");
  assert.equal(await readSave("save=>save.wild.progression.discoveries.includes('The Hidden Brambles')"),false);
  await close();
  await loadKitchen(established+quietFrontier+`saved.wild.region=3;saved.x=253;saved.y=270;`);
  await prompt('EXPLORE');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='A Feather on the Fence'");
  await close();
  await loadKitchen(established+quietFrontier+`saved.wild.region=3;saved.x=306;saved.y=427;`);
  await prompt('EXPLORE');
  await space();
  await waitFor("document.querySelector('.orc-management')?.innerText.includes('Recovered Blackberry')");
  assert.ok(await readSave("save=>save.wild.progression.discoveries.includes('The Hidden Brambles')"));
  await close();

  const slimeTraining=established+quietFrontier+neutralCombat+`saved.wild.region=5;saved.x=99;saved.y=347;
   saved.wild.wildsActive[5]='wilds.creature.forest-slime';saved.axeLevel=1;
   saved.wild.health=100;saved.wild.stamina=100;saved.wild.enemyHealth={};saved.wild.progression.xp.Combat=0;
   saved.wild.progression.owned.push('club','shield');saved.wild.progression.equipped={weapon:'club',offhand:'shield'};
   delete (saved.wild.wildsKills??={})['wilds.creature.forest-slime'];`;
  await loadKitchen(slimeTraining);
  await prompt('ATTACK');
  await screenshot('beyond-slime');
  const combatBar='.orc-desktop-combat:not([hidden])';
  const combatAttack=combatBar+' [data-combat=attack]';
  await waitFor(`document.querySelector('${combatAttack}')?.title.includes('2 STA')`);
  const center=await bounds(combatBar);
  const viewport=await bounds('#game canvas');
  assert.ok(Math.abs((center.top+center.bottom)/2-(viewport.top+viewport.height*.70))<2);
  assert.ok(Math.abs((center.left+center.right)/2-(viewport.left+viewport.width/2))<2);
  assert.ok(await evaluate(`document.querySelector('${combatBar} [data-combat=heavy]').disabled`));
  assert.equal(await evaluate(`document.querySelector('${combatAttack} kbd').textContent`),'Space');
  const slimeStarted=Date.now();
  await click(combatAttack);
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).wild.enemyHealth['frontier:5:wilds.creature.forest-slime']===26`,1200);
  await waitFor(`!document.activeElement.closest('.orc-desktop-combat')&&document.querySelector('${combatAttack}').disabled&&parseFloat(document.querySelector('${combatAttack}').style.getPropertyValue('--orc-recovery'))>0`,1000);
  await space();
  assert.equal(await readSave("save=>save.wild.enemyHealth['frontier:5:wilds.creature.forest-slime']"),26);
  const afterStrike=await bounds(combatBar);
  assert.deepEqual({left:afterStrike.left,top:afterStrike.top},{left:center.left,top:center.top});
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',windowsVirtualKeyCode:32});
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).wild.wildsKills['wilds.creature.forest-slime']===1`);
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
  const slimeSeconds=(Date.now()-slimeStarted)/1000;
  assert.ok(slimeSeconds>=6&&slimeSeconds<=10,`Starter club Slime took ${slimeSeconds.toFixed(1)} seconds`);
  await waitFor(`!document.querySelector('${combatBar}')`);
  assert.equal(await readSave("save=>save.wild.wildsLoot['wilds.item.slime-gel']"),1);
  assert.equal(await readSave("save=>save.wild.wildsKills['wilds.creature.forest-slime']"),1);
  console.log(`PASS desktop contextual combat bar, click-to-Space focus, no duplicate strike, and starter Slime (${slimeSeconds.toFixed(1)}s)`);

  await loadKitchen(slimeTraining);
  await prompt('ATTACK');
  await open('character','Gruk');
  await waitFor(`!document.querySelector('${combatBar}')`);
  await close();
  const blockSelector=combatBar+' [data-combat=block]';
  await waitFor(`document.querySelector('${blockSelector}')?.disabled===false`);
  const blockBox=await bounds(blockSelector);
  const blockPoint={x:(blockBox.left+blockBox.right)/2,y:(blockBox.top+blockBox.bottom)/2,button:'left',clickCount:1};
  await cdp('Input.dispatchMouseEvent',{type:'mousePressed',...blockPoint});
  await waitFor(`document.querySelector('${blockSelector}')?.getAttribute('aria-pressed')==='true'`);
  await cdp('Input.dispatchMouseEvent',{type:'mouseReleased',...blockPoint});
  await waitFor(`document.querySelector('${blockSelector}')?.getAttribute('aria-pressed')==='false'`);
  console.log('PASS desktop combat bar hides for menus, restores, and releases a held shield');

  const skilledCombat=slimeTraining+`saved.wild.region=7;saved.x=194;saved.y=205;
   saved.wild.wildsActive[7]='wilds.creature.forest-wolf';saved.wild.progression.xp.Combat=65000;
   saved.wild.progression.combat={loadout:['heavy','stance','cleave']};`;
  for(const [width,height] of [[1280,720],[1920,1080],[2560,1440],[3440,1440]]){
   await resize(width,height);
   await loadKitchen(skilledCombat);
   await prompt('ATTACK');
   await waitFor(`document.querySelectorAll('${combatBar} .orc-desktop-combat-icon').length===6&&
    [...document.querySelectorAll('${combatBar} img')].every(img=>img.complete&&img.naturalWidth>0)`);
   const panel=await bounds(combatBar),world=await bounds('#game canvas');
   assert.ok(Math.abs((panel.left+panel.right)/2-(world.left+world.width/2))<2);
   assert.ok(Math.abs((panel.top+panel.bottom)/2-(world.top+world.height*.70))<2);
   const cards=await evaluate(`[...document.querySelectorAll('${combatBar} .orc-desktop-combat-actions button')].map(button=>{
    const {top,width,height}=button.getBoundingClientRect();const label=button.querySelector('strong');
    return [top,Math.round(width),height,label.scrollWidth<=label.clientWidth];
   })`);
   assert.equal(cards.length,6);
   assert.ok(cards.every(([top,w,h,fits])=>top===cards[0][0]&&Math.abs(w-cards[0][1])<=1&&h===cards[0][2]&&fits),JSON.stringify(cards));
   assert.equal(await evaluate("getComputedStyle(document.querySelector('.orc-desktop-prompt')).display"),'none');
   await click(combatBar+' [data-combat=heavy]');
   await waitFor(`parseFloat(document.querySelector('${combatBar} [data-combat=heavy]')?.style.getPropertyValue('--orc-recovery'))>0`);
   assert.equal(await evaluate("document.activeElement.matches('#game canvas')"),true);
   await walk('W',100);
   const moved=await bounds(combatBar);
   assert.deepEqual([moved.left,moved.top],[panel.left,panel.top]);
   if(combatScreenshots){
    await waitFor(`document.querySelector('${combatBar}')?.getAttribute('data-ground-warning')===null`);
    await screenshot('combat-hud-'+width+'x'+height,combatScreenshots);
   }
  }
  await resize(1600,900);
  console.log('PASS desktop combat HUD stays centered and on one row during combat at all four visual acceptance resolutions');

  await loadKitchen(established+quietFrontier+neutralCombat+`saved.wild.region=6;saved.x=273;saved.y=414;
   saved.wild.progression.owned.push('war.sentinels-greatblade');saved.wild.progression.equipped={weapon:'war.sentinels-greatblade'};
   saved.wild.enemyHealth={};
   saved.wild.respawns['wilds:6']=Date.now()+60000;`);
  await prompt('CHALLENGE');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='The Forgotten Sentinel'");
  await clickLabel('.orc-management article button','Select');
  await prompt('ATTACK');
  await screenshot('beyond-sentinel');
  for(let i=0;i<5&&!await readSave("save=>save.wild.wildsKills?.['wilds.creature.forgotten-sentinel']");i++){await space();await delay(1700);}
  assert.equal(await readSave("save=>save.wild.wildsLoot['wilds.item.sentinel-core']"),1);
  assert.ok(await readSave("save=>save.wild.progression.discoveries.includes('The Forgotten Sentinel defeated')"));

  await loadKitchen(established+quietFrontier+neutralCombat+`saved.wild.region=7;saved.x=230;saved.y=170;saved.axeLevel=11;
   saved.wild.progression.xp.Combat=0;saved.wild.enemyHealth={};
   saved.wild.progression.owned.push('battleaxe');saved.wild.progression.equipped={weapon:'battleaxe'};
   delete (saved.wild.wildsKills??={})['wilds.creature.forest-wolf'];
   delete (saved.wild.wildsLoot??={})['wilds.item.wolf-pelt'];
   saved.wild.wildsActive[7]='wilds.creature.forest-wolf';`);
  await prompt('ATTACK');
  await click('#orc-header .orc-settings summary');
  await click('#orc-header .orc-settings summary');
  await heardAsset('wolf-lunge',false,'advanced');
  await heardFinal('combat');
  const health = () => evaluate("document.querySelector('.orc-desktop-meter[data-vital=health] progress').value");
  const wolfDamage = 100 - await health();
  assert.ok(wolfDamage>0 && wolfDamage%6===0, `Expected six damage per wolf hit, saw ${wolfDamage} total`);
  await evaluate('document.activeElement.blur()');
  await delay(750);
  await space();
  assert.ok([24,25].includes(await readSave("save=>save.wild.enemyHealth['frontier:7:wilds.creature.forest-wolf']")));
  await screenshot('batch5-wolf-hurt');
  await delay(1650);
  await space();
  if(!await readSave("save=>save.wild.wildsKills['wilds.creature.forest-wolf']")){
   await delay(1650);
   await space();
  }
  await screenshot('batch5-wolf-defeat');
  assert.equal(await readSave("save=>save.wild.wildsKills['wilds.creature.forest-wolf']"),1);
  assert.ok([1,2].includes(await readSave("save=>save.wild.wildsLoot['wilds.item.wolf-pelt']")));
  await heardFinal('briarwood');

  await loadKitchen(established+quietFrontier+neutralCombat+`saved.wild.region=7;saved.x=258;saved.y=281;saved.wild.enemyHealth={};
   saved.wild.wildsActive[7]='wilds.creature.goblin-archer';`);
  await prompt('ATTACK');
  await screenshot('batch5-goblin-archer');
  await waitFor("document.querySelector('.orc-desktop-meter[data-vital=health] progress').value<100");
  assert.equal((100-await health())%4,0);

  await loadKitchen(established+quietFrontier+neutralCombat+`saved.wild.region=5;saved.x=279;saved.y=431;saved.wild.enemyHealth={};
   saved.wild.progression.owned.push('war.sentinels-greatblade');saved.wild.progression.equipped={weapon:'war.sentinels-greatblade'};
   saved.wild.respawns['wilds:5']=Date.now()+60000;`);
  await prompt('CHALLENGE');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Copperback Guardian'");
  await clickLabel('.orc-management article button','Select');
  await heardFinal('boss');
  await heardAsset('guardian-slam',false,'advanced');
  await waitFor("document.querySelector('.orc-desktop-meter[data-vital=health] progress').value===88");
  await screenshot('batch5-guardian-impact');
  await prompt('ATTACK');
  // The fist staggers Gruk for up to 220 ms before the next swing.
  await delay(250);
  for(let i=0;i<5&&!await readSave("save=>save.wild.wildsKills?.['wilds.creature.copperback']");i++){
   await space();
   await delay(1750);
  }
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).wild.wildsKills?.['wilds.creature.copperback']===1`);
  await heardFinal('copper-creek');
  await waitFor(`${await finalVoices('boss')}.every(voice=>voice.ended)`);
  console.log('PASS village, wilderness, combat and boss score transitions, audio settings and suspension');
  console.log('PASS wolf and Guardian telegraphs, contact audio, neutral-roll damage, and boss and wolf loot');

  await loadKitchen(established+quietFrontier+`saved.wild.region=7;saved.x=48;saved.y=376;
   saved.wild.respawns['wilds:7']=Date.now()+60000;saved.wild.wildsLoot['wilds.item.resin']=3;`);
  await screenshot('frontier-briarwood');
  await prompt('EXPLORE');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Vasha Pitchbinder'");
  await clickLabel('.orc-management article button','Select');
  assert.ok(await readSave("save=>save.wild.progression.recruits.some(r=>r.name==='Vasha Pitchbinder')"));
  assert.equal(await readSave("save=>save.wild.wildsLoot['wilds.item.resin']"),1);

  await loadKitchen(established+quietFrontier+`saved.wild.region=5;saved.x=265;saved.y=108;
   saved.wild.respawns['wilds:5']=Date.now()+60000;saved.wild.wildsLoot['wilds.item.flint']=2;`);
  await prompt('EXPLORE');
  await screenshot('batch3-brok-world');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Brok Flintthumb'");
  await waitFor("(()=>{const art=document.querySelector('.orc-management .orc-survivor-portrait');return art?.src.endsWith('/miner-portrait.png')&&art.naturalWidth===80&&getComputedStyle(art).imageRendering==='pixelated'})()");
  await screenshot('batch3-brok-dialogue');
  await clickLabel('.orc-management article button','Select');
  assert.ok(await readSave("save=>save.wild.progression.recruits.some(r=>r.id===12003&&r.name==='Brok Flintthumb'&&r.job==='stone')"));
  assert.equal(await readSave("save=>save.wild.wildsLoot['wilds.item.flint']"),0);
  await loadKitchen(established+quietFrontier+`saved.x=648;saved.y=343;`);
  assert.ok(await readSave("save=>save.wild.progression.recruits.some(r=>r.id===12003&&r.job==='stone')"));
  await screenshot('batch3-quarry-worker');
  console.log('PASS survivor assets, named portrait, recruitment and saved worker assignment');

  await loadKitchen(established+quietFrontier+`saved.x=360;saved.y=442;saved.wild.progression.xp.Smithing=500;
   Object.assign(saved.wild.wildsLoot,{'wilds.item.flint':3,'wilds.item.oak-log':2,'wilds.item.fiber':2});`);
  await open('crafting','Crafting');
  await clickLabel('.orc-management nav button','Gear');
  await loadedIcon('[data-layout=crafting] .orc-row-art','weapons-tools/hatchet');
  await clickElement(frontierRow('Flint Hand Axe'));
  assert.ok(await readSave("save=>save.wild.progression.owned.includes('wilds.item.stone-handaxe')"));
  assert.equal(await readSave("save=>save.wild.wildsLoot['wilds.item.flint']"),0);
  await close();
  await open('character','Gruk');
  await clickLabel(management + ' nav button','Equipment');
  await clickElement(frontierRow('Flint Hand Axe [Common]'));
  assert.equal(await readSave("save=>save.wild.progression.equipped.weapon"),'wilds.item.stone-handaxe');
  await loadedIcon('.orc-gear-grid [data-slot=weapon] img','weapons-tools/hatchet');
  await loadKitchen(established+quietFrontier.replace('saved.wild.progression.equipped={};','')+`saved.x=360;saved.y=442;`);
  assert.ok(await readSave("save=>save.wild.progression.owned.includes('wilds.item.stone-handaxe')"));
  assert.equal(await readSave("save=>save.wild.progression.equipped.weapon"),'wilds.item.stone-handaxe');
  assert.ok(await readSave("save=>save.wild.progression.recruits.some(r=>r.name==='Vasha Pitchbinder')"));
  assert.ok(await readSave("save=>save.wild.progression.discoveries.includes('The Honey Run')"));
  assert.equal(await readSave("save=>save.wild.sideQuests['frontier.meadow'].counts.task"),1);
  await open('chronicle','Chronicle');
  await waitFor("document.querySelector('.orc-management')?.innerText.includes('The Forgotten Sentinel')");
  await clickLabel('.orc-management button','Discoveries');
  await evaluate("[...document.querySelectorAll('.orc-item-inline')].find(img=>img.src.endsWith('/honey.png')).scrollIntoView()");
  await loadedIcon('[data-layout=chronicle] .orc-item-inline','resources/honey');
  await clickLabel('.orc-management button','Bestiary');
  await waitFor("[...document.querySelectorAll('.orc-creature-portrait')].some(img=>img.src.endsWith('forgotten-sentinel.png'))");
  await evaluate("[...document.querySelectorAll('.orc-creature-portrait')].find(img=>img.src.endsWith('forgotten-sentinel.png')).scrollIntoView()");
  await waitFor("[...document.querySelectorAll('.orc-creature-portrait')].some(img=>img.src.endsWith('forgotten-sentinel.png')&&img.naturalWidth===96&&getComputedStyle(img).imageRendering==='pixelated')");
  await close();
  console.log('PASS frontier harvesting, contract tracking, discovery, foe and boss loot, recruitment, crafting and reload');

  const beforeWarTests=await readSave('save=>save');
  await loadKitchen(established+quietFrontier+`saved.x=360;saved.y=442;saved.wild.progression.xp.Smithing=6200;
   (saved.wild.materials??={}).leather=30;`);
  await open('crafting','Crafting');
  await clickLabel('.orc-management nav button','Gear');
  const beforeCraft=await readSave('save=>save.wild.materials.leather');
  await clickElement(frontierRow('Willow Shortbow'));
  assert.equal(await readSave('save=>save.wild.materials.leather'),beforeCraft-2);
  assert.equal(await readSave("save=>save.wild.progression.owned.filter(id=>id==='war.willow-shortbow').length"),1);
  await close();
  const beforeCombatKeys=await evaluate("localStorage.getItem('orc-desktop-preferences')");
  const wolfTraining=established+quietFrontier+neutralCombat+`
   saved.wild.region=7;saved.x=230;saved.y=171;saved.axeLevel=1;
   saved.wild.progression.xp.Combat=6200;saved.wild.wildsActive[7]='wilds.creature.forest-wolf';
   saved.wild.enemyHealth={};saved.wild.progression.combat={arrows:4,loadout:['heavy','stance','wind']};
   saved.wild.progression.equipped={weapon:'war.willow-shortbow'};
   const savedKeys=JSON.parse(localStorage.getItem('orc-desktop-preferences')||'{}');
   savedKeys.shortcuts={...savedKeys.shortcuts,interact:'KeyN'};
   localStorage.setItem('orc-desktop-preferences',JSON.stringify(savedKeys));
  `;
  await loadKitchen(wolfTraining);
  await prompt('ATTACK');
  await waitFor(`document.querySelector('${combatBar} .orc-combat-target')?.textContent.includes('Forest Wolf')`);
  assert.equal(await evaluate(`document.querySelector('${combatAttack} kbd').textContent`),'N');
  await cdp('Input.dispatchKeyEvent',{type:'keyDown',key:'n',code:'KeyN',windowsVirtualKeyCode:78});
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).wild.progression.combat.arrows===3`);
  await delay(250);
  assert.equal(await readSave('save=>save.wild.progression.combat.arrows'),3);
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).wild.progression.combat.arrows===2`);
  await cdp('Input.dispatchKeyEvent',{type:'keyUp',key:'n',code:'KeyN',windowsVirtualKeyCode:78});
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).wild.enemyHealth['frontier:7:wilds.creature.forest-wolf']===32`);
  await inputKey('y','KeyY',89);
  await waitFor(`document.querySelector('${combatBar} .orc-combat-target')?.textContent==='Target cleared'`);
  await inputKey('t','KeyT',84);
  await waitFor(`document.querySelector('${combatBar} .orc-combat-target')?.textContent.includes('Forest Wolf')`);
  await resize(390,844,true);
  const dodgeButton="document.querySelector('.orc-combat-hud:not([hidden]) [data-combat=dodge]')";
  await waitFor(`!!${dodgeButton} && !${dodgeButton}.disabled`);
  await clickElement(dodgeButton,true);
  assert.ok(await readSave('save=>save.wild.progression.combat.cooldowns.dodge>Date.now()'));
  assert.ok(await readSave('save=>save.wild.progression.combat.statuses.evade>Date.now()-400'));
  await resize(844,390,true);
  await waitFor("document.querySelector('.orc-combat-hud:not([hidden])')");
  await resize(1366,768);
  await loadKitchen(neutralCombat+`
   ${beforeCombatKeys===null?"localStorage.removeItem('orc-desktop-preferences');":"localStorage.setItem('orc-desktop-preferences',"+JSON.stringify(beforeCombatKeys)+");"}
   saved.wild.region=3;saved.x=180;saved.y=299;
   saved.wild.boss=false;saved.wild.bossKills=1;saved.wild.combatUntil=0;
   saved.wild.respawns={};saved.wild.enemyHealth={};saved.wild.wildsActive={};
  `);
  await prompt('CHALLENGE RABBIT KING');
  await space();
  await waitFor("document.querySelector('.orc-management h2')?.textContent==='Rabbit King'");
  await clickLabel('.orc-management article button','Select');
  await waitFor("document.querySelector('.orc-combat-target')?.textContent.includes('Rabbit King')");
  assert.ok(await readSave('save=>save.wild.boss&&save.wild.bossKills===1'));
  await loadKitchen(`Object.assign(saved,${JSON.stringify(beforeWarTests)});`);
  console.log('PASS Art of War crafting, bow collision, hold cadence, target reset, mobile touch dodge and repeat Rabbit King');

  const setInsets=async (top,right,bottom,left)=>evaluate(`(() => {
   for(const [edge,value] of Object.entries(${JSON.stringify({top,right,bottom,left})}))
    document.documentElement.style.setProperty('--orc-inset-'+edge,value+'px');
   window.dispatchEvent(new Event('orientationchange'));
  })()`);
  const verifyMobileHud=async (safe,viewport)=>{
   const elements=['#orc-header','.orc-quest-card','.orc-status','.orc-character-trigger','[data-consume=eat]','[data-consume=drink]','.orc-joystick','.orc-action','.orc-game-nav'];
   const safeBox={left:Math.max(safe.left,viewport.left),top:Math.max(safe.top,viewport.top),
    right:Math.min(viewport.right,viewport.layoutWidth-safe.right),bottom:Math.min(viewport.bottom,viewport.layoutHeight-safe.bottom)};
   const boxExpected=JSON.stringify(safeBox);
   await waitFor(`(() => {
    const s=${boxExpected}, rects=${JSON.stringify(elements)}.map(selector=>document.querySelector(selector)?.getBoundingClientRect());
    const inside=r=>r && r.width>0 && r.height>0 && r.left>=s.left-1&&r.top>=s.top-1&&r.right<=s.right+1&&r.bottom<=s.bottom+1;
    const separate=(a,b)=>a.right<=b.left+.5||a.left>=b.right-.5||a.bottom<=b.top+.5||a.top>=b.bottom-.5;
    return rects.every(inside)&&rects.every((a,i)=>rects.slice(i+1).every((b,j)=>(i===2&&j===0)||separate(a,b)));
   })()`);
   const canvas=await bounds('#game canvas');
   for (const edge of ['left','top','right','bottom']) assert.ok(Math.abs(canvas[edge]-viewport[edge])<2,'canvas '+edge);
   assert.deepEqual(await evaluate("[...document.querySelectorAll('.orc-game-nav button:not([hidden])')].map(b=>b.textContent)"),['Bag','Skills','Build','Story','Village']);
   assert.equal(await evaluate("getComputedStyle(document.querySelector('.orc-character-trigger')).backgroundImage"),'none');
   assert.equal(await evaluate("getComputedStyle(document.querySelector('[data-consume=eat]')).backgroundImage.includes('icon-eat.png')"),true);
  };
  const fullViewport=(width,height)=>({left:0,top:0,right:width,bottom:height,layoutWidth:width,layoutHeight:height});
  await evaluate(`(() => {
   Object.defineProperty(navigator,'standalone',{configurable:true,value:true});
   const prefs=JSON.parse(localStorage.getItem('orc-display-preferences')||'{}');
   const crowded={joystick:{x:.98,y:.08,size:144},action:{x:.98,y:.08,size:104},opacity:85,hand:'left'};
   localStorage.setItem('orc-display-preferences',JSON.stringify({...prefs,mode:'Auto',joystick:'fixed',layouts:{
    compactPortrait:crowded,expandedPortrait:crowded,expandedLandscape:crowded
   }}));
  })()`);
  const inject=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`{
   Object.defineProperty(navigator,'standalone',{configurable:true,value:true});
   const saved=JSON.parse(localStorage.getItem('${saveKey}'));
   saved.wild.water=3;saved.wild.thirst=40;saved.wild.drinkReadyAt=0;saved.wild.combatUntil=0;
   localStorage.setItem('${saveKey}',JSON.stringify(saved));
  }`});
  await cdp('Page.reload');
  await waitFor("document.documentElement.dataset.orcJoystick==='fixed' && document.querySelector('.orc-game-nav')");
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:inject.identifier});
  const preferences=await evaluate("localStorage.getItem('orc-display-preferences')");
  for(const [w,h,safe] of [
   [390,844,{top:47,right:0,bottom:34,left:0}],
   [844,390,{top:0,right:58,bottom:21,left:58}],
   [667,320,{top:0,right:38,bottom:15,left:38}],
   [280,653,{top:28,right:0,bottom:20,left:0}],
   [720,900,{top:25,right:0,bottom:24,left:0}],
   [1050,940,{top:25,right:0,bottom:24,left:0}],
  ]){
   await resize(w,h,true);
   await setInsets(safe.top,safe.right,safe.bottom,safe.left);
   await verifyMobileHud(safe,fullViewport(w,h));
  }
  assert.equal(await evaluate("localStorage.getItem('orc-display-preferences')"),preferences);
  await resize(844,390,true);
  await cdp('Emulation.setDeviceMetricsOverride',{width:844,height:390,deviceScaleFactor:3,mobile:true});
  await waitFor('devicePixelRatio===3');
  const edge={top:0,right:58,bottom:21,left:58};
  await setInsets(edge.top,edge.right,edge.bottom,edge.left);
  await evaluate(`(() => {
   for(const [key,value] of Object.entries({width:810,offsetLeft:13,offsetTop:4,height:374}))
    Object.defineProperty(visualViewport,key,{value,configurable:true});
   window.dispatchEvent(new Event('pageshow'));
  })()`);
  await waitFor("document.querySelector('#game canvas').getBoundingClientRect().left===13");
  await verifyMobileHud(edge,{left:13,top:4,right:823,bottom:378,layoutWidth:844,layoutHeight:390});
  await evaluate(`(() => {
   for(const key of ['width','offsetLeft','offsetTop','height'])delete visualViewport[key];
   window.dispatchEvent(new Event('pageshow'));
  })()`);
  await waitFor("document.querySelector('#game canvas').getBoundingClientRect().left===0");
  const beforeFood=await readSave('save=>save.inventory.food');
  await tap('[data-consume=eat]');
  assert.equal(await readSave('save=>save.inventory.food'),beforeFood-1);
  await tap('[data-consume=drink]');
  assert.equal(await readSave('save=>save.wild.water'),2);
  const fixedJoy=await bounds('.orc-joystick');
  await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:fixedJoy.left+fixedJoy.width*.7,y:fixedJoy.top+fixedJoy.height/2}]});
  await waitFor("parseFloat(document.querySelector('.orc-joystick').style.getPropertyValue('--jx'))>0");
  await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await waitFor("document.querySelector('.orc-joystick').style.getPropertyValue('--jx')==='0px'");
  await tap('#orc-header .orc-settings summary');
  await evaluate(`(() => {
   const mode=document.querySelector('[aria-label="Joystick mode"]');
   mode.value='floating';mode.dispatchEvent(new Event('change'));
   document.querySelector('.orc-settings').open=false;
  })()`);
  await waitFor("document.documentElement.dataset.orcJoystick==='floating'");
  const joy=await bounds('.orc-joystick');
  await cdp('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:joy.left+joy.width/2,y:joy.top+joy.height/2}]});
  await waitFor("document.querySelector('.orc-joystick').classList.contains('orc-joystick-active')");
  await evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'))");
  await waitFor("!document.querySelector('.orc-joystick').classList.contains('orc-joystick-active')");
  await cdp('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));window.dispatchEvent(new Event('pageshow'))");
  await verifyMobileHud(edge,fullViewport(844,390));
  await tap('#orc-header .orc-settings summary');
  await clickLabel('.orc-display-settings button','Edit Control Layout');
  await waitFor("getComputedStyle(document.querySelector('.orc-joystick')).pointerEvents==='auto'");
  await clickLabel('.orc-layout-toolbar button','Cancel');
  await tap('.orc-game-nav .orc-inventory');
  await waitFor("document.querySelector('.orc-management nav [aria-pressed=true]')?.textContent==='Inventory'");
  assert.deepEqual(errors,[]);
  console.log('PASS simulated iOS standalone, safe-area canvas and HUD, saved controls, rotation, resume and Bag navigation');
  await cdp('Page.reload');
  await waitFor("document.body.classList.contains('orc-mobile')&&document.querySelector('.orc-game-nav .orc-inventory:not([hidden])')");
  assert.equal(await evaluate('window.blackrootAudioStarts.length'),0);
  await tap('.orc-game-nav .orc-inventory');
  await waitFor("document.querySelector('.orc-management nav [aria-pressed=true]')?.textContent==='Inventory'");
  await tap('.orc-management header button');
  await waitFor("!document.querySelector('.orc-management')");
  await heardAsset('ui-click');
  console.log('PASS packed sheets, nearest-neighbor bestiary art and gesture-unlocked audio in desktop and touch flows');

  const fallback=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:`{
   const nativeCanPlay=HTMLMediaElement.prototype.canPlayType;
   HTMLMediaElement.prototype.canPlayType=function(type){return type.includes('ogg')?'':nativeCanPlay.call(this,type);};
  }`});
  await loadKitchen(established+`saved.wild.clock=20;saved.x=360;saved.y=445;`);
  assert.equal(await evaluate('window.blackrootAudioStarts.length'),0);
  await tap('#orc-header .orc-settings summary');
  for(const file of ['village','village-night']){
   await waitFor(`performance.getEntriesByType('resource').some(entry=>entry.name.endsWith('/audio7/aac/${file}.m4a')&&entry.responseStatus!==404)`);
  }
  await waitFor("window.blackrootAudioStarts.some(voice=>voice.loop&&Math.abs(voice.duration-22.857)<.04&&voice.state==='running')");
  await waitFor("window.blackrootAudioStarts.some(voice=>voice.loop&&Math.abs(voice.duration-16)<.04&&voice.state==='running')");
  assert.deepEqual(await evaluate('window.blackrootOscillators.filter(frequency=>frequency>=1000)'),[]);
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:fallback.identifier});
  console.log('PASS mobile gesture unlock with Vorbis disabled and AAC village music and nighttime ambience');
  }

} finally {
  await send('Target.disposeBrowserContext', {browserContextId});
  socket.close();
}
