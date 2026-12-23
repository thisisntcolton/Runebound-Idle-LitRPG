// Playwright-compatible flow suite. Run on a fresh, isolated BrowserContext.
// No external package dependency: the host can supply its existing Page.
export async function runReimaginedFlows(page) {
  const results = [];
  page.setDefaultTimeout(4000);
  const check = (condition, message) => { if (!condition) throw Error(message); };
  const run = async (name, test) => {
    try { await test(); results.push({name, passed:true}); }
    catch (error) { results.push({name, passed:false, error:String(error)}); }
  };
  const setup = async (view = 'town', advanced = true) => page.evaluate(async ({view,advanced}) => {
    const h = await import('/test/runebound-reimagined.harness.mjs');
    h.fixture({advanced}); h.go(view);
  }, {view,advanced});
  const go = async view => page.evaluate(async view => {
    const h = await import('/test/runebound-reimagined.harness.mjs'); h.dismiss(); h.go(view);
  }, view);
  const click = async selector => page.locator(selector).first().click();

  await run('town: purchase, build, upgrade, hire and assign staff', async () => {
    await setup('town', false);
    await click('[data-act="buy-plot"][data-plot="0"]');
    await click('[data-act="select-plot"][data-plot="0"]');
    await click('[data-act="build"][data-building="lumber_yard"]');
    await click('[data-act="upgrade-building"]');
    await click('[data-act="reroll-applicants"]');
    await click('[data-act="hire"]');
    await click('[data-act="town-tab"][data-tab="staff"]');
    await click('[data-act="assign-staff"]');
    const actual = await page.evaluate(async () => {
      const {state} = await import('/test/runebound-reimagined.harness.mjs');
      return {plot:state.town.plots[0],staff:Object.values(state.town.staff)};
    });
    check(actual.plot.building === 'lumber_yard' && actual.plot.level === 2, 'business progression');
    check(actual.staff.some(s => s.assigned === 0), 'staff assignment');
  });

  await run('house and square: buy, place, put away and extend', async () => {
    await setup('square');
    await click('[data-act="home-buy"][data-furniture="welcome_mat"]');
    await go('home');
    await click('[data-act="home-place"][data-furniture="welcome_mat"]');
    check(await page.locator('[data-act="home-unplace"]').count() === 1, 'placed furniture');
    await click('[data-act="home-unplace"]');
    await click('[data-act="home-extend"]');
    const level = await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).state.home.level);
    check(level === 2, 'house extension');
  });

  await run('hero: keyboard item dialog, equip, enchant, unequip and sell', async () => {
    await setup('character');
    await page.locator('.inv-slot[data-item="bronze_weapon"]').focus();
    await page.keyboard.press('Enter');
    check((await page.locator('#modal-window').innerText()).includes('ATK'), 'item stats');
    await click('#modal-window [data-act="equip-item"]');
    await click('[data-act="enchant"][data-item="bronze_weapon"]');
    const rank = await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).state.enchants.bronze_weapon);
    check(rank === 1, 'enchant rank');
    await click('[data-act="unequip"][data-slot="weapon"]');
    await click('.inv-slot[data-item="oak_log"]');
    await click('#modal-window [data-act="sell-one"]');
    const qty = await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).state.inventory.oak_log);
    check(qty === 499, 'single-item sale');
    await page.keyboard.press('Escape');
  });

  await run('appearance and allocated statistics remain live', async () => {
    await setup('look');
    await page.locator('#hero-name-input').fill('Realm QA');
    await click('[data-act="look-name"]');
    await click('[data-act="look-set"][data-key="hair"][data-index="3"]');
    await go('character');
    await click('[data-act="alloc-stat"][data-stat="STR"]');
    const actual = await page.evaluate(async () => {
      const {state} = await import('/test/runebound-reimagined.harness.mjs');
      return {name:state.look.name,hair:state.look.hair,str:state.charStats.STR};
    });
    check(actual.name === 'Realm QA' && actual.hair === 3 && actual.str === 1, 'appearance/stat changes');
  });

  await run('all nine skills: start through UI and resolve an engine action', async () => {
    await setup('skills');
    const checks = await page.evaluate(async () => {
      const h = await import('/test/runebound-reimagined.harness.mjs');
      const {ITEMS} = await import('/src/data/items.js');
      const {actionTime} = await import('/src/core/state.js');
      const {tickActiveSkill,stopActivity} = await import('/src/systems/skills.js');
      for (const id of Object.keys(ITEMS)) h.state.inventory[id] = 5000;
      const random = Math.random;
      const checks = [];
      // Deterministic skill regression, not a claim about elapsed wall-clock time.
      Math.random = () => 0.99;
      try {
        for (const id of h.TRAINABLE_SKILLS) {
          h.dismiss(); h.go('skill:' + id);
          const control = document.querySelector('[data-act="start-action"]');
          const action = h.SKILLS[id].actions.find(a => a.id === control.dataset.action);
          const before = h.state.skills[id].xp;
          control.click();
          tickActiveSkill(actionTime(id,action)+1);
          checks.push({id, gained:h.state.skills[id].xp > before});
          stopActivity();
        }
      } finally { Math.random = random; }
      return checks;
    });
    check(checks.length === 9 && checks.every(c => c.gained), JSON.stringify(checks));
  });

  await run('skills: improvement, hireling and task picker', async () => {
    await setup('skill:woodcutting');
    await click('[data-act="buy-upgrade"]');
    await click('[data-act="buy-hireling"]');
    await page.locator('.hireling-task').selectOption({index:1});
    const actual = await page.evaluate(async () => {
      const {state} = await import('/test/runebound-reimagined.harness.mjs');
      return {rank:state.upgrades.axe,hireling:state.hirelings.h_wood,task:state.hirelingTasks?.woodcutting};
    });
    check(actual.rank === 1 && actual.hireling === 1, 'improvement/hireling');
  });
  await run('Master Ledger: XP refreshes while training continues elsewhere', async () => {
    await setup('skill:woodcutting',false);
    await click('[data-act="start-action"]');await go('skills');
    await page.waitForTimeout(3250);
    check((await page.locator('.rb-ledger-entry[data-view="skill:woodcutting"]').innerText()).includes('10 XP'),'live ledger XP');
  });

  await run('Path: choose class and learn a talent', async () => {
    await setup('class');
    await click('[data-act="choose-class"][data-class="beastmaster"]');
    await click('[data-act="buy-talent"]');
    const actual = await page.evaluate(async () => {
      const {state} = await import('/test/runebound-reimagined.harness.mjs');
      return {classId:state.classId,points:state.classProgress.beastmaster.pointsUsed};
    });
    check(actual.classId === 'beastmaster' && actual.points > 0, 'class/talent');
  });

  await run('combat: live timer kill, retreat, tome, Road and Rift', async () => {
    await setup('combat');
    await click('[data-act="fight"][data-monster="slime"]');
    await page.waitForFunction(async () => (await import('/test/runebound-reimagined.harness.mjs')).state.stats.kills > 0, null, {timeout:6000});
    await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).dismiss());
    await click('[data-act="stop-combat"]');
    await go('abilities');
    await click('[data-act="learn-tome"][data-item="tome_heavy_blow"]');
    check(await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).state.abilities.equipped.strike === 'heavy_blow'), 'tome auto-equip');
    await go('road'); await click('[data-act="adventure-out"]');
    check(await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).state.activity?.type === 'adventure'), 'Road departure');
    await click('[data-act="adventure-home"]');
    await go('rifts'); await click('[data-act="enter-rift"]');
    check(await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).state.combat.dungeonId === 'warrens'), 'Rift entry');
  });

  await run('Menagerie: incubate, hatch, activate, feed and play', async () => {
    await setup('pets');
    await click('[data-act="incubate"][data-item="egg_dog"]');
    await page.evaluate(async () => {
      const h = await import('/test/runebound-reimagined.harness.mjs');
      h.state.pets.incubator[0].readyAt = Date.now()-1000;
      h.renderer.renderView();
    });
    await click('[data-act="hatch-egg"]');
    await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).dismiss());
    await click('[data-act="select-pet"]');
    if (await page.locator('[data-act="pet-active"]').count()) await click('[data-act="pet-active"]');
    await click('[data-act="pet-feed"]'); await click('[data-act="pet-play"]');
    const actual = await page.evaluate(async () => {
      const {state} = await import('/test/runebound-reimagined.harness.mjs');
      return {active:state.pets.active,pet:Object.values(state.pets.owned)[0]};
    });
    check(actual.active === actual.pet.id && actual.pet.xp > 0, 'pet care');
  });

  await run('Journal context and Codex keyboard discovery', async () => {
    await setup('journal', false);
    await click('.rb-quest-links [data-view="skill:woodcutting"]');
    check(await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).renderer.ui.view === 'skill:woodcutting'), 'quest destination');
    await go('codex');
    const before = await page.locator('.codex-entry-toggle').count();
    if (before) {
      await page.locator('.codex-entry-toggle').first().focus(); await page.keyboard.press('Enter');
      check(await page.locator('.codex-card.open').count() === 1, 'Codex keyboard open');
    }
    check(await page.locator('.codex-card.locked [data-act]').count() === 0, 'undiscovered entry exposure');
  });

  await run('deep links, back/forward and modal keyboard containment', async () => {
    await setup('town');
    await page.evaluate(()=>history.replaceState(null,'',location.pathname));
    await go('skills');await page.goBack();
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).renderer.ui.view==='town'),'Back to initial no-fragment town');
    await setup('inventory'); await go('skills'); await go('journal');
    await page.goBack();
    check(await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).renderer.ui.view === 'skills'), 'Back');
    await page.goForward();
    check(await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).renderer.ui.view === 'journal'), 'Forward');
    await go('inventory'); await click('.inv-slot[data-item="bronze_weapon"]');
    await page.locator('#modal-window button').last().focus(); await page.keyboard.press('Tab');
    check(await page.evaluate(() => document.getElementById('modal-window').contains(document.activeElement)), 'modal focus trap');
    await page.keyboard.press('Escape');
    check(await page.locator('#modal-overlay.hidden').count() === 1, 'Escape');
  });

  await run('Ascension: confirmation cancels, reset preserves existing permanence rules', async () => {
    await setup('ascension');
    await click('[data-act="ascend"]');
    check(await page.locator('#modal-window [data-act="confirm-ascend"]').count() === 1, 'explicit confirmation');
    await page.keyboard.press('Escape');
    check(await page.evaluate(async () => (await import('/test/runebound-reimagined.harness.mjs')).state.ascensions === 2), 'cancel changed progress');
    await click('[data-act="ascend"]'); await click('[data-act="confirm-ascend"]');
    const actual = await page.evaluate(async () => {
      const {state} = await import('/test/runebound-reimagined.harness.mjs');
      return {cycles:state.ascensions,xp:state.skills.woodcutting.xp,chair:state.home.owned.plain_chair};
    });
    check(actual.cycles === 3 && actual.xp === 0 && actual.chair === 1, 'Ascension persistence');
  });
  await run('Gate: expedition departure and stored outcome collection', async () => {
    await page.evaluate(async()=>{const h=await import('/test/runebound-reimagined.harness.mjs');h.richFixture();h.go('gate')});
    await click('[data-act="exp-dest"]');
    await click('[data-act="exp-party"]');
    await click('[data-act="exp-send"]');
    check(await page.evaluate(async()=>!!(await import('/test/runebound-reimagined.harness.mjs')).state.expedition.active?.outcome),'pre-rolled expedition outcome');
    await page.evaluate(async()=>{const h=await import('/test/runebound-reimagined.harness.mjs');h.state.expedition.active.readyAt=Date.now()-1;h.renderer.renderView()});
    // The existing engine auto-collects a returning party on its next tick.
    await page.waitForTimeout(350);
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).state.expedition.completed===1),'expedition collection');
  });

  await run('Menagerie: adult breeding and hatchery purchase', async () => {
    await page.evaluate(async()=>{const h=await import('/test/runebound-reimagined.harness.mjs');h.richFixture();h.state.pets.owned.qa_pet2={...h.state.pets.owned.qa_pet,id:'qa_pet2',name:'Clover'};h.go('pets')});
    await click('[data-act="pets-tab"][data-tab="breed"]');
    await click('[data-act="breed-select"][data-pet="qa_pet"][data-slot="a"]');
    await click('[data-act="breed-select"][data-pet="qa_pet2"][data-slot="b"]');
    await click('[data-act="breed-go"]');
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).state.pets.bred===1),'breeding');
    await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).dismiss());
    await click('[data-act="pets-tab"][data-tab="shop"]');
    await click('[data-act="buy-egg"]');
  });

  await run('Gilded Snake: wager, deal and settle a blackjack hand', async () => {
    await page.evaluate(async()=>{const h=await import('/test/runebound-reimagined.harness.mjs');h.richFixture();h.go('casino')});
    await page.locator('#casino-bet').fill('500');
    await click('[data-act="casino-deal"]');
    if(await page.locator('[data-act="casino-stand"]').count())await click('[data-act="casino-stand"]');
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).state.casino.hands===1),'blackjack settlement');
  });

  await run('Wastes: Ledger payment, Descent and Vigil engagement', async () => {
    await page.evaluate(async()=>{const h=await import('/test/runebound-reimagined.harness.mjs');h.richFixture();Object.assign(h.state.ledger,{assessed:5000,balance:5000,openedAt:Date.now()});h.go('wastes')});
    await click('[data-act="ledger-pay"]');
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).state.ledger.settled),'Ledger settled');
    await go('wastes');await click('[data-act="start-descent"]');
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).state.combat.deep),'Descent starts');
    await page.evaluate(async()=>{const h=await import('/test/runebound-reimagined.harness.mjs');h.state.worldBoss.nextAt=1;h.state.worldBoss.playMs=1;(await import('/src/systems/worldboss.js')).tickBoss(2);h.dismiss();h.go('wastes')});
    await click('[data-act="fight-boss"]');
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).state.combat.worldBoss),'Vigil engagement');
  });

  await run('Unstable Rift: enter, live countdown and abandon', async () => {
    await setup('rifts');
    await page.evaluate(async()=>{const h=await import('/test/runebound-reimagined.harness.mjs');h.state.unstable.offer={id:'qa-rift',name:'a tear at the edge',expiresAt:Date.now()+60000};h.renderer.renderView()});
    await click('[data-act="enter-unstable"]');
    await go('rifts');
    const before=await page.locator('#unstable-time-left').innerText();
    await page.waitForTimeout(1100);
    check((await page.locator('#unstable-time-left').innerText())!==before,'live countdown text');
    await click('[data-act="flee-unstable"]');
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).state.unstable.run===null),'Rift abandonment');
  });
  await run('Long Table: resident conversation and gift', async () => {
    await page.evaluate(async()=>{
      globalThis.__qaGetHours=Date.prototype.getHours;Date.prototype.getHours=()=>18;
      const h=await import('/test/runebound-reimagined.harness.mjs');h.richFixture();h.go('table');
    });
    await click('[data-act="visit-person"]');
    const who=await page.locator('[data-act="give-gift"]').first().getAttribute('data-who');
    await click('[data-act="give-gift"]');
    check(await page.evaluate(async who=>(await import('/test/runebound-reimagined.harness.mjs')).state.lives[who].gifts===1,who),'resident gift');
    await page.evaluate(()=>{Date.prototype.getHours=globalThis.__qaGetHours;delete globalThis.__qaGetHours});
  });
  await run('Wastes: salvage start/cancel and repossession settlement', async () => {
    await page.evaluate(async()=>{
      const h=await import('/test/runebound-reimagined.harness.mjs');h.richFixture();
      h.state.salvage.sites=[{uid:'qa-site',site:'drift',foundAt:Date.now(),expiresAt:Date.now()+60000}];
      h.go('wastes');
    });
    await click('[data-act="start-dig"]');
    check(await page.evaluate(async()=>!!(await import('/test/runebound-reimagined.harness.mjs')).state.salvage.active),'dig starts');
    await click('[data-act="cancel-dig"]');
    await page.evaluate(async()=>{
      const h=await import('/test/runebound-reimagined.harness.mjs');
      h.state.repo.nextAt=Date.now()-1;(await import('/src/systems/repo.js')).tickRepo();h.dismiss();h.go('wastes');
    });
    await click('[data-act="repo-settle"]');
    check(await page.evaluate(async()=>(await import('/test/runebound-reimagined.harness.mjs')).state.repo.notice===null),'claim settlement');
  });
  return results;
}
