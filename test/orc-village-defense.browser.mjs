import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

export async function verifyDefense({cdp,evaluate,waitFor,space,escape,click,clickElement,clickLabel,resize,screenshot,readSave,saveKey,gameUrl,errors}){
 const panel='.orc-management';
 const current=()=>readSave('save=>save');
 const saved=`JSON.parse(localStorage.getItem(${JSON.stringify(saveKey)}))`;
 const close=async()=>{await escape();await waitFor(`!document.querySelector('${panel}')`);};
 const reload=async save=>{
  const {identifier}=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:
   `localStorage.setItem(${JSON.stringify(saveKey)},${JSON.stringify(JSON.stringify(save))}); window.defenseFixture=true;`});
  await cdp('Page.reload');
  await waitFor("window.defenseFixture && document.querySelector('.orc-desktop-dock')");
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  await delay(350);
  if(await evaluate("!!document.querySelector('.orc-management')"))await close();
 };
 const row=(name,button)=>clickElement(`[...document.querySelectorAll('${panel} article')].find(el=>el.innerText.includes(${JSON.stringify(name)})${button?`&&[...el.querySelectorAll('button')].some(b=>b.innerText===${JSON.stringify(button)})`:''})?.querySelector('button')`);
 const prompt=text=>waitFor(`document.querySelector('.orc-desktop-prompt')?.textContent.includes('${text}')`);
 const phase=value=>waitFor(`${saved}?.wild.villageRaid.phase==='${value}'`,20000);

 await cdp('Page.navigate',{url:gameUrl});
 await waitFor("document.body.innerText.includes('Skip intro')");
 await resize(1366,768);
 await clickLabel('button','Skip intro');
 await waitFor(saved);
 // Staged progression and a weakened, real Goblin Territory enemy. Its final blow
 // must pass through normal combat to cross the Hated threshold.
 const stage=await current();
 stage.story.introSeen=true;
 Object.assign(stage,{x:180,y:318,built:['hut','chest','yard','farm','hall','barracks','tower']});
 Object.assign(stage.story,{fire:true,urga:true,hall:1,huts:4,elapsed:0});
 Object.assign(stage.wild,{region:2,clock:540,huts:[1,1,1,1],health:100,stamina:100,hunger:100,thirst:100,
  combatUntil:0,quest:10,respawns:{},enemyHealth:{'enemy:2':1},campaignDone:Array.from({length:11},(_,i)=>i),
  factions:{version:1,records:{goblins:{hostility:475,counts:{},recent:[]}}}});
 stage.wild.narrativeEvents.pending=[];
 stage.wild.progression.residentVersion=1;
 stage.wild.progression.recruits=[
  {id:-1,name:'Fixture Guard',job:'wood',workplace:'yard',trait:'Steady',rarity:'Common',relationship:0,origin:'local'},
  {id:-2,name:'Fixture Lookout',job:'food',workplace:'farm',trait:'Steady',rarity:'Common',relationship:0,origin:'local'}
 ];
 Object.assign(stage.storage,{wood:50,food:50});
 await reload(stage);
 await prompt('ATTACK');
 for(let attempt=0;attempt<6;attempt++){
  await space();await delay(780);
  if(await readSave('s=>s.wild.factions.records.goblins.hostility')>=500)break;
 }
 await waitFor(`${saved}.wild.factions.records.goblins.hostility>=500`);
 await phase('warning');
 const warning=await current();
 assert.equal(warning.wild.factions.records.goblins.counts.scout,1);
 assert.ok(warning.wild.villageRaid.remaining>45000);
 console.log('PASS normal goblin defeat advances faction and creates a persistent warning');

 // Return to the village and fast-forward the warning with an explicit save fixture.
 warning.x=360;warning.y=230;warning.wild.region=4;warning.wild.combatUntil=0;
 await reload(warning);
 await escape();
 await waitFor(`(() => {
  const button=document.querySelector('.orc-desktop-dock [data-destination="village"]');
  if(!button)return false;
  const r=button.getBoundingClientRect();
  return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
 })()`);
 await click('.orc-desktop-dock [data-destination="village"]');
 await clickLabel(`${panel} nav button`,'Workers');
 await row('Fixture Guard');
 await row('Barracks','Reassign');
 await row('Fixture Lookout');
 await row('Watchtower','Reassign');
 await screenshot('01-defense-assignments');
 const assigned=await current();
 assert.deepEqual(assigned.wild.progression.recruits.map(p=>p.workplace),['barracks','tower']);
 await close();
 assigned.wild.villageRaid.remaining=100;
 await reload(assigned);
 await phase('active');
 await prompt('ATTACK');
 await waitFor(`[...document.querySelectorAll('.orc-desktop-toast')].some(card=>
  card.innerText.includes('Blackroot under attack')&&card.querySelector('img')?.naturalWidth>0)`);
 await screenshot('02-active-raid');
 await waitFor(`${saved}.wild.villageRaid.attackers.every(a=>a.y>96)`);
 const first=await current();
 assert.ok(first.wild.villageRaid.attackers.every(a=>a.y>96));
 // Accelerate enemy health after confirming the live approach. Combat inputs
 // still resolve through the real weapons, health and reward path.
 first.wild.villageRaid.attackers.forEach(a=>{a.hp=1;});
 await reload(first);
 for(let attempt=0;attempt<12;attempt++){
  if(await readSave('s=>s.wild.villageRaid.phase')==='cooldown')break;
  await space();await delay(730);
 }
 await phase('cooldown');
 const victory=await current();
 assert.equal(victory.wild.villageRaid.outcome,'victory');
 assert.equal(victory.storage.wood,assigned.storage.wood+20);
 assert.equal(victory.wild.factions.records.goblins.counts.defense,1);
 await reload(victory);await delay(2200);
 assert.equal(await readSave('s=>s.storage.wood'),victory.storage.wood);
 assert.equal(await readSave('s=>s.wild.factions.records.goblins.counts.defense'),1);
 console.log('PASS real assignments, navigated assault, combat, one-time spoils and cooldown reload');

 // Start a separate active encounter near Gruk with low HP to test ordinary defeat.
 const defeat=await current();
 defeat.wild.health=1;defeat.wild.combatUntil=0;
 defeat.wild.villageRaid={...first.wild.villageRaid,serial:2,wins:1,remaining:120000,
  attackers:first.wild.villageRaid.attackers.map(a=>({...a,x:defeat.x+12,y:defeat.y,hp:42}))};
 await reload(defeat);
 await waitFor(`${saved}.wild.villageRaid.outcome==='defeat'`,20000);
 assert.equal(await readSave('s=>s.storage.wood'),victory.storage.wood-10);
 await screenshot('03-raid-defeat');
 await waitFor("[...document.querySelectorAll('button')].some(b=>b.textContent==='Respawn'&&!b.disabled)",14000);
 await clickLabel('button','Respawn');
 await waitFor(`!${saved}.wild.pendingDeath`);
 const recovered=await current();
 assert.ok(recovered.wild.health>0);
 assert.equal(recovered.wild.villageRaid.phase,'cooldown');
 const sealed=structuredClone(recovered);
 sealed.built.push('fortress');
 sealed.x=360;sealed.y=122;sealed.wild.region=4;sealed.wild.combatUntil=0;
 sealed.wild.villageRaid={...first.wild.villageRaid,serial:3,wins:1,remaining:8500,
  attackers:first.wild.villageRaid.attackers.map((a,index)=>({...a,x:350+index*20,y:96,hp:42,strikeMs:0,winding:false}))};
 await reload(sealed);
 await prompt('GATE');await space();
 await waitFor(`${saved}.wild.gateState?.north===true`);
 const gated=await current();
 await reload(gated);
 await delay(2200);
 assert.equal(await readSave('s=>s.wild.gateState.north'),true);
 assert.ok(await readSave('s=>s.wild.villageRaid.attackers.every(a=>a.y<102)'));
 await waitFor(`${saved}.wild.villageRaid.outcome==='retreat'`);
 assert.equal(await readSave('s=>s.storage.wood'),recovered.storage.wood);
 const frames=[];
 for(const count of [5,10,25,50]){
  const sample=structuredClone(recovered);
  sample.x=360;sample.y=230;sample.wild.region=4;
  sample.wild.villageRaid=structuredClone(defeat.wild.villageRaid);
  sample.wild.villageRaid.attackers.forEach((a,index)=>{a.x=350+index*20;a.y=96;a.hp=42;});
  sample.wild.health=100;sample.wild.combatUntil=0;
  sample.story.huts=13;sample.wild.huts=Array(13).fill(1);
  sample.built.push('mill','quarry','smith');
  const sites=['yard','mill','farm','quarry','smith'],jobs=['wood','wood','food','stone','iron'];
  sample.wild.yardLevel=10;sample.wild.millLevel=10;
  for(let index=2;index<count;index++)sample.wild.progression.recruits.push({
   ...sample.wild.progression.recruits[0],id:-index-1,name:'Fixture Resident '+index,
   workplace:sites[index%5],job:jobs[index%5]
  });
  await reload(sample);
  await phase('active');
  const frameSample=await evaluate(`new Promise(resolve=>{
   const times=[];const heapStart=performance.memory?.usedJSHeapSize;
   let first,previous;
   function record(time){
    if(first===undefined)first=time;
    if(previous!==undefined&&time>previous)times.push(time-previous);
    previous=time;
    if(time-first<4500){requestAnimationFrame(record);return;}
    times.sort((a,b)=>a-b);
    resolve({durationMs:Math.round(time-first),frames:times.length,p95:times[Math.floor(times.length*.95)],max:times.at(-1),heapStart,heapEnd:performance.memory?.usedJSHeapSize});
   }
   requestAnimationFrame(record);
  })`);
  frames.push({count,...frameSample});
 }
 console.log('Active defense browser frame samples',JSON.stringify(frames));
 await resize(390,844,true);
 await clickElement("[...document.querySelectorAll('.orc-readable-hud button')].find(button=>button.textContent.trim()==='Village')",true);
 await clickElement(`[...document.querySelectorAll('${panel} nav button')].find(button=>button.textContent.trim()==='Workers')`,true);
 await waitFor(`document.querySelector('${panel}')?.innerText.includes('Fixture Lookout')`);
 await clickElement(`[...document.querySelectorAll('${panel} article')].find(card=>card.innerText.includes('Watchtower'))?.querySelector('button')`,true);
 await waitFor(`document.querySelector('${panel}')?.innerText.includes('Lookout duty')`);
 await screenshot('04-raid-mobile');
 await resize(844,390,true);
 assert.ok(await evaluate(`document.querySelector('${panel}').getBoundingClientRect().right<=innerWidth`));
 assert.deepEqual(errors,[]);
 console.log('PASS defeat, respawn, closed-gate reload and retreat, and mobile Workers rotation');
}
