import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

export async function verifyVillage({cdp,evaluate,waitFor,walk,space,escape,click,clickElement,clickLabel,resize,screenshot,readSave,saveKey,gameUrl,errors}){
  const started=Date.now();
  const panel='.orc-management';
  const prompt=text=>waitFor(`document.querySelector('.orc-desktop-prompt')?.textContent.includes(${JSON.stringify(text)})`);
  const shows=text=>waitFor(`document.querySelector('${panel}')?.innerText.includes(${JSON.stringify(text)})`);
  const close=async()=>{await escape();await waitFor(`!document.querySelector('${panel}')`);};
  const workers=async()=>{
    await click('.orc-desktop-dock [data-destination="village"]');
    await clickLabel(`${panel} nav button`,'Workers');
  };
  const row=name=>clickElement(`[...document.querySelectorAll('${panel} article')].find(row=>row.innerText.includes(${JSON.stringify(name)}))?.querySelector('button')`);
  const current=()=>readSave('save=>save');
  let page=0;
  const reload=async (save, mobile=false)=>{
    const token=++page;
    // The dev server adds a reward dialog to every new skill level. It would take the keys meant for the world.
    const events=save?.wild?.narrativeEvents;
    if(events){
      events.pending=events.pending.filter(id=>id!=='dev.reward-fixture');
      events.lastShown={...events.lastShown,'dev.reward-fixture':Date.now()+600000};
    }
    const script=await cdp('Page.addScriptToEvaluateOnNewDocument',{source:
      `${save?`localStorage.setItem(${JSON.stringify(saveKey)},${JSON.stringify(JSON.stringify(save))});`:''}window.villageFixturePage=${token};`});
    await cdp('Page.reload');
    await waitFor(`window.villageFixturePage===${token} && document.querySelector('#game canvas') && ${mobile?"document.body.classList.contains('orc-mobile')":"document.querySelector('.orc-desktop-dock')"}`);
    await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:script.identifier});
  };
  await cdp('Page.navigate',{url:gameUrl});
  await waitFor("document.body.innerText.includes('Skip intro')");
  await resize(1366,768);
  await clickLabel('button','Skip intro');
  await walk('S',560);await walk('A',1060);await walk('W',190);
  await prompt('CHOP');
  for(let strike=0;strike<6;strike++){await space();await delay(1050);}
  const fresh=await current();
  assert.equal(fresh.inventory.wood,3);
  assert.match(await evaluate("document.querySelector('.orc-desktop-quest')?.textContent"),/stockpile/i);
  await screenshot('01-first-wood');

  // Skip repetitive gathering and start at the stockpile with enough carried wood.
  await reload({...fresh,x:415,y:386,inventory:{...fresh.inventory,wood:10}});
  await prompt('DEPOSIT');await space();
  assert.equal(await readSave('save=>save.inventory.wood'),0);
  assert.equal(await readSave('save=>save.storage.wood'),10);
  await walk('A',620);await walk('S',180);
  await prompt('CAMPFIRE');await space();
  await clickLabel(`${panel} article button`,'Restore');
  assert.equal(await readSave('save=>save.story.fire'),true);
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).wild.quest===1`);
  assert.equal(await readSave('save=>save.storage.wood'),10); // First objective awards ten wood after the ten-wood purchase.
  await shows('Quest complete: A Flicker in the Ashes');
  await screenshot('02-hearth-restored');
  console.log('PASS fresh wood gathering, stockpile deposit and campfire restoration');

  // Urga, huts and workplaces are staged at their ordinary early village values.
  const village=await current();
  Object.assign(village,{x:437,y:393,built:['hut','chest','yard','farm']});
  Object.assign(village.story,{urga:true,huts:3,hall:0,elapsed:0});
  Object.assign(village.wild,{clock:520,health:100,stamina:100,hunger:100,thirst:100,quest:10,huts:[1,1,1],campaignDone:Array.from({length:11},(_,i)=>i)});
  village.wild.narrativeEvents.pending=[];
  Object.assign(village.storage,{food:50,wood:0});
  village.inventory.food=9;
  await reload(village);
  await workers();await row('Lumber Yard');await clickLabel(`${panel} article button`,'Hire: 50 food');
  const hired=await current();
  const resident=hired.wild.progression.recruits.at(-1);
  assert.equal(resident.workplace,'yard');
  await row(resident.name);await shows('Lumber tools provided at work');
  await clickLabel(`${panel} article button`,'Unassign');
  assert.equal(await readSave('save=>save.wild.progression.recruits.at(-1).workplace'),undefined);
  await clickLabel(`${panel} article button`,'Assign');
  assert.equal(await readSave('save=>save.wild.progression.recruits.at(-1).workplace'),'yard');
  assert.equal(await readSave('save=>save.wild.progression.xp.Stewardship'),hired.wild.progression.xp.Stewardship);
  await shows('Needs stored food');await shows('Deposit carried food');
  await screenshot('03-resident-upkeep');
  await close();
  await prompt('STORAGE');await space();
  await clickLabel(`${panel} article button`,'Deposit');
  assert.equal(await readSave('save=>save.storage.food'),9);
  await close();

  // Move the checkpoint to the end of the existing production interval.
  const funded=await current();funded.story.elapsed=3596000;
  await reload(funded);
  await workers();await shows('Traveling to work');await close();await screenshot('04-travel');
  await waitFor(`JSON.parse(localStorage.getItem('${saveKey}')).storage.wood===30`);
  await walk('W',350);await walk('D',340);await walk('W',180);
  await workers();await shows('Working');await screenshot('05-funded-work');await close();
  await screenshot('05a-workplace-in-world');
  const earned=await current();
  assert.equal(earned.storage.food,8);
  assert.equal(earned.storage.wood,30);
  await reload();
  const reloaded=await current();
  assert.deepEqual(reloaded.wild.progression.recruits.find(person=>person.id===resident.id),{...resident,workplace:'yard'});
  assert.deepEqual(reloaded.storage,earned.storage);

  // Start shortly before this resident's staggered evening transition.
  const evening=await current();evening.wild.clock=1234;await reload(evening);
  await delay(4000);
  await workers();await shows('Resting');await screenshot('06-evening-rest');await close();
  console.log('PASS recruitment, assignment, travel, work, food recovery, single hourly award, rest and persistence');

  await click('.orc-desktop-dock [data-destination="village"]');
  await clickLabel(`${panel} nav button`,'Skills');
  const order=`[...document.querySelectorAll('${panel} article')].find(row=>row.textContent.includes('Provision the village'))`;
  await waitFor(`${order}?.innerText.includes('Gruk and Urga')`);
  await clickElement(`${order}?.querySelector('button')`);
  assert.equal(await readSave('save=>save.storage.wood'),25);
  assert.equal(await readSave('save=>save.storage.food'),0);
  assert.ok(await readSave('save=>save.wild.progression.xp.Stewardship')>hired.wild.progression.xp.Stewardship);
  await waitFor(`${order}?.innerText.includes('Deposit the listed supplies') && ${order}?.querySelector('button').disabled`);
  await close();
  console.log('PASS work-order ownership, input consumption, Stewardship XP and unavailable feedback');

  const performance=[];
  for(const count of [5,10,25,50]){
    const populated=await current();
    populated.story.huts=13;populated.wild.huts=Array(13).fill(1);populated.wild.clock=520;
    populated.wild.yardLevel=10;populated.wild.millLevel=10;
    populated.built=['hut','chest','yard','mill','farm','quarry','smith'];
    const sites=['yard','mill','farm','quarry','smith'];
    const jobs=['wood','wood','food','stone','iron'];
    populated.wild.progression.recruits=Array.from({length:count},(_,index)=>({
      id:-index-1,name:`Fixture Resident ${index+1}`,rarity:'Common',trait:'Steady',relationship:0,
      job:jobs[index%5],workplace:sites[index%5],origin:'local',joinedDay:1,
    }));
    await reload(populated);
    assert.equal(await readSave('save=>save.wild.progression.recruits.length'),count);
    const stats=await evaluate(`new Promise(resolve=>{
      const frames=[];const start=performance.now(), heapStart=performance.memory?.usedJSHeapSize;
      let previous=start;
      const frame=now=>{
        if(now>previous)frames.push(now-previous);
        previous=now;
        if(now-start<4500){requestAnimationFrame(frame);return;}
        frames.sort((a,b)=>a-b);
        resolve({ms:Math.round(now-start),frames:frames.length,p95:frames[Math.floor(frames.length*.95)],
          max:frames.at(-1),heapStart,heapEnd:performance.memory?.usedJSHeapSize});
      };requestAnimationFrame(frame);
    })`);
    performance.push({count,...stats});
  }
  console.log('Resident browser frame sample',JSON.stringify(performance));
  await resize(390,844,true);
  await screenshot('07-mobile-village');
  await clickElement("[...document.querySelectorAll('.orc-readable-hud button')].find(button=>button.textContent.trim()==='Village')",true);
  await clickElement(`[...document.querySelectorAll('${panel} nav button')].find(button=>button.textContent.trim()==='Workers')`,true);
  await shows('Fixture Resident 1');
  await screenshot('08-mobile-workers');
  await resize(844,390,true);
  await shows('Fixture Resident 1');
  assert.ok(await evaluate(`document.querySelector('${panel}').getBoundingClientRect().right<=innerWidth`));
  assert.deepEqual(errors,[]);
  console.log('Village integration elapsed seconds',((Date.now()-started)/1000).toFixed(1));
}
