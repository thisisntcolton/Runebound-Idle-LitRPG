import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';

export async function verifyFactions({cdp,evaluate,waitFor,walk,space,escape,click,clickElement,clickLabel,resize,screenshot,readSave,saveKey,gameUrl,errors}){
 const start=Date.now(),panel='.orc-management',saved=`JSON.parse(localStorage.getItem('${saveKey}'))`;
 const stock={wood:100,food:100,stone:50,iron:50};
 const fixture={version:2,x:123,y:288,storage:stock,inventory:stock,axeLevel:10,pickaxeLevel:12,
  workers:{},built:['hut','chest','yard'],story:{introSeen:true,fire:true,huts:3,urga:true,hall:1},
  wild:{region:9,villageLayoutVersion:1,clock:620,day:3,health:100,stamina:100,hunger:100,thirst:100,gold:100,
   quest:10,campaignDone:Array.from({length:11},(_,i)=>i),tipsOff:true,respawns:{},
   progression:{xp:{Combat:300000,Stewardship:120},owned:['war.hollow-oath','shield','hood','chest','legs','boots','gloves'],
    equipped:{weapon:'war.hollow-oath',offhand:'shield',head:'hood',chest:'chest',legs:'legs',feet:'boots',hands:'gloves'},
    residentVersion:1,recruits:[{id:-1,name:'Barka Ashhand',job:'wood',rarity:'Common',trait:'Steady',relationship:0,workplace:'yard',origin:'local'}]},
  }};
 let page=0;
 const load=async(change='',first=false)=>{
  const token=++page;
  const source=`{const s=${first?JSON.stringify(fixture):saved};${change};localStorage.setItem('${saveKey}',JSON.stringify(s));window.factionTestPage=${token};}`;
  const script=await cdp('Page.addScriptToEvaluateOnNewDocument',{source});
  if(first)await cdp('Page.navigate',{url:gameUrl});else await cdp('Page.reload');
  await waitFor(`window.factionTestPage===${token}&&document.querySelector('#game canvas')&&document.querySelector('.orc-desktop-dock')`);
  await cdp('Page.removeScriptToEvaluateOnNewDocument',{identifier:script.identifier});
 };
 const title=label=>waitFor(`document.querySelector('${panel} h2')?.textContent===${JSON.stringify(label)}`);
 const prompt=label=>waitFor(`document.querySelector('.orc-desktop-prompt')?.textContent.includes(${JSON.stringify(label)})`);
 const close=async()=>{await escape();await waitFor(`!document.querySelector('${panel}')`);};
 const choose=label=>clickLabel(`${panel} article button`,label);
 const openSite=async label=>{
  await prompt('SETTLEMENT');
  for(let attempt=0;attempt<3;attempt++){
   await space();await delay(160);
   if(await evaluate(`!!document.querySelector('${panel}')`))break;
  }
  try{await title(label);}catch(error){
   const info=await evaluate(`({prompt:document.querySelector('.orc-desktop-prompt')?.innerText,active:document.activeElement?.tagName,save:${saved}})`);
   throw new Error(`${error.message}\n${JSON.stringify({prompt:info.prompt,active:info.active,region:info.save.wild.region,x:info.save.x,y:info.save.y,combatUntil:info.save.wild.combatUntil})}`);
  }
 };
 const untilFallen=async id=>{
  for(let strike=0;strike<19;strike++){
   if(await readSave(`s=>s.wild.factions.sites['red-knot'].inhabitants['${id}']?.hp===0`))return;
   await space();await delay(860);
  }
  if(await readSave(`s=>s.wild.factions.sites['red-knot'].inhabitants['${id}']?.hp===0`))return;
  throw new Error(`${id} was not defeated: ${JSON.stringify(await readSave("s=>({x:s.x,y:s.y,health:s.wild.health,site:s.wild.factions.sites['red-knot']})"))}`);
 };

 await load('',true);await resize(1366,768);
 await openSite('Riverhaven');
 await choose('Deliver');
 assert.equal(await readSave('s=>s.inventory.wood'),94);
 assert.equal(await readSave('s=>s.wild.factions.reputation.humans.score'),18);
 await waitFor(`document.querySelector('${panel}')?.innerText.includes('Delivered')`);
 await choose('Faction journal');await title('Human Kingdom');
 await waitFor(`document.querySelector('${panel}')?.innerText.includes('Friendly (18)')`);
 await screenshot('01-human-standing');
 await choose('Details');await title('Riverhaven');
 await close();
 await load('s.x=123;s.y=288;s.wild.day=4;');
 await openSite('Riverhaven');await choose('View requests');await title('Faction requests');
 const requestButton=`[...document.querySelectorAll('${panel} article')].find(row=>row.textContent.includes('reinforce public paths'))?.querySelector('button')`;
 await clickElement(requestButton);
 assert.equal(await readSave('s=>s.inventory.stone'),40);
 assert.equal(await readSave('s=>s.wild.factions.deliveryDay.humans'),4);
 assert.equal(await readSave('s=>s.wild.factions.reputation.humans.score'),22);
 await screenshot('07-paid-request');
 await load('s.x=123;s.y=288;');await openSite('Riverhaven');await choose('View requests');
 await waitFor(`${requestButton}?.disabled===true`);
 assert.equal(await readSave('s=>s.wild.progression.recruits[0].workplace'),'yard');
 console.log('PASS exploration discovery, peaceful tribute, one-time receipt, faction journal and resident compatibility');

 await load(`s.wild.region=8;s.x=120;s.y=370;s.wild.respawns['enemy:8']=Date.now()+180000;s.wild.respawns['wilds:8']=Date.now()+180000;
  s.wild.progression.combat.variants[8]={id:'wilds.creature.bandit-cutthroat',variant:'named'};`);
 await waitFor(`${saved}.wild.factions.sites['red-knot']?.knownAt>0`);
 await waitFor("document.querySelector('.orc-desktop-combat:not([hidden]) .orc-combat-target')?.textContent.includes('Ford Cutpurse')");
 await screenshot('02-red-knot-garrison');
 await untilFallen('guard-1');
 assert.ok(await readSave("s=>s.wild.factions.sites['red-knot'].inhabitants['guard-1'].returnsDay>s.wild.day"));
 const losses=await readSave('s=>s.wild.factions.reputation.bandits.members');
 await load('s.x=120;s.y=370;s.wild.combatUntil=0;s.wild.health=100;s.wild.stamina=100;');
 assert.equal(await readSave("s=>s.wild.factions.sites['red-knot'].inhabitants['guard-1'].hp"),0);
 assert.equal(await readSave('s=>s.wild.factions.reputation.bandits.members'),losses);
 assert.equal(await readSave('s=>s.wild.progression.combat.variants[8].variant'),'named');
 await untilFallen('guard-2');await untilFallen('guard-3');await untilFallen('guard-4');
 assert.equal(await readSave("s=>s.wild.factions.sites['red-knot'].victories"),0);
 await load('s.x=120;s.y=370;s.wild.combatUntil=0;s.wild.health=100;s.wild.stamina=100;');
 await waitFor("document.querySelector('.orc-desktop-combat:not([hidden]) .orc-combat-target')?.textContent.includes('Vessa Crow')");
 await screenshot('03-commander');
 await untilFallen('commander');
 assert.equal(await readSave("s=>s.wild.factions.sites['red-knot'].victories"),1);
 assert.equal(await readSave("s=>s.wild.wildsLoot['faction.trophy.red-knot']"),1);
 await load('s.x=120;s.y=353;s.wild.combatUntil=0;');
 await openSite('Red Knot Hideout');await choose('Claim');
 assert.equal(await readSave("s=>s.wild.wildsLoot['faction.cache.red-knot']"),1);
 assert.ok(await readSave("s=>s.wild.progression.owned.includes('war.red-knot-charm')"));
 await choose('Recover supplies');
 assert.equal(await readSave("s=>s.wild.factions.sites['red-knot'].spoilsVictory"),1);
 await waitFor(`document.querySelector('${panel}')?.innerText.includes('Claimed')`);
 await screenshot('04-recovered-cache');
 await load('s.x=120;s.y=367;s.wild.combatUntil=0;s.wild.day+=10;');
 await waitFor(`${saved}.wild.factions.sites['red-knot'].inhabitants['guard-1'].hp>0`);
 assert.equal(await readSave("s=>s.wild.factions.sites['red-knot'].inhabitants['guard-2'].hp"),0);
 assert.equal(await readSave("s=>s.wild.factions.sites['red-knot'].cacheClaimed"),true);
 assert.equal(await readSave("s=>s.wild.wildsLoot['faction.trophy.red-knot']"),1);
 console.log('PASS garrison combat, reload, commander defeat, unique equipment/cache and reinforcement');

 await load(`s.wild.region=2;s.x=180;s.y=325;s.wild.goblins=6;s.wild.combatUntil=0;s.wild.enemyHealth={'goblin-king':1};s.wild.health=100;`);
 await waitFor("document.querySelector('.orc-desktop-combat:not([hidden]) .orc-combat-target')?.textContent.includes('Goblin King')");
 for(let swing=0;swing<5&&!await readSave('s=>s.wild.goblinKingDefeated');swing++){await space();await delay(800);}
 assert.equal(await readSave('s=>s.wild.goblinKingDefeated'),true);
 assert.equal(await readSave("s=>s.wild.factions.sites['crown-clearing'].inhabitants.commander.hp"),0);
 assert.equal(await readSave("s=>s.wild.factions.sites['crown-clearing'].victories"),0);
 assert.equal(await readSave("s=>s.wild.wildsLoot['faction.trophy.crown-clearing']"),1);
 console.log('PASS existing Goblin King encounter and faction history integration');

 await load(`s.wild.region=7;s.x=260;s.y=218;s.wild.combatUntil=0;s.wild.relic=true;
  s.wild.factions.reputation.ironfang.score=50;s.wild.gold=100;s.inventory.food=100;
  s.wild.respawns['wilds:7']=Date.now()+180000;`);
 await openSite('Oathwood Village');
 await choose('Buy lot');
 assert.equal(await readSave("s=>s.wild.factions.sites['oath-wood'].marketSold"),1);
 assert.equal(await readSave("s=>s.wild.factions.reputation.ironfang.score"),50);
 await choose('Recruit');
 assert.equal(await readSave("s=>s.wild.progression.recruits.find(person=>person.name==='Hedra Ironweft')?.origin"),'local');
 assert.equal(await readSave('s=>s.inventory.food'),75);
 await load('s.x=260;s.y=218;s.wild.combatUntil=0;');
 await openSite('Oathwood Village');await choose('Buy lot');
 assert.equal(await readSave("s=>s.wild.factions.reputation.ironfang.score"),50);
 assert.equal(await readSave("s=>s.wild.factions.sites['oath-wood'].marketSold"),2);
 assert.equal(await readSave("s=>s.wild.progression.recruits.filter(person=>person.name==='Hedra Ironweft').length"),1);
 await screenshot('06-ironfang-quartermaster');
 console.log('PASS quartermaster supply, no standing awarded by purchases, and persistent Ironfang recruit');

 await load(`s.wild.region=4;s.x=360;s.y=450;s.wild.combatUntil=0;s.wild.narrativeEvents.pending=[];
  s.built.push('smith');s.wild.progression.xp.Smithing=5000;`);
 await click('.orc-desktop-dock [data-destination="village"]');await clickLabel(`${panel} nav button`,'Gear');
 await choose('View commissions');await title('Faction commissions');
 const commission=`[...document.querySelectorAll('${panel} article')].find(row=>row.textContent.includes('Roadwarden Blade'))?.querySelector('button')`;
 await clickElement(commission);
 assert.ok(await readSave("s=>s.wild.progression.owned.includes('war.roadwarden-blade')"));
 assert.equal(await readSave('s=>s.storage.wood'),93);
 assert.equal(await readSave('s=>s.storage.iron'),45);
 await waitFor(`${commission}?.disabled===true`);
 await evaluate(`${commission}.scrollIntoView({block:'center'})`);
 await screenshot('08-commission-crafted');
 await close();
 await resize(390,844,true);
 if(await evaluate(`!!document.querySelector('${panel}')`))await close();
 await waitFor("document.querySelector('.orc-readable-hud:not([hidden]) .orc-game-nav')?.getClientRects().length>0");
 await clickElement("[...document.querySelectorAll('.orc-readable-hud button')].find(button=>button.textContent.trim()==='Story')",true);
 await clickElement(`[...document.querySelectorAll('${panel} article button')].find(button=>button.textContent.trim()==='Open factions')`,true);
 await title('Factions');await screenshot('05-mobile-factions');
 await resize(844,390,true);await title('Factions');
 assert.deepEqual(errors,[]);
 console.log('PASS touch faction journal and rotation, elapsed seconds '+((Date.now()-start)/1000).toFixed(1));
}
