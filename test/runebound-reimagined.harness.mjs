// Browser-only regression harness; served by Vite, never imported by the game.
// Static imports share Vite's actual module URLs (including HMR timestamps).
// Importing a bare renderer URL from evaluate() after HMR can create a second UI.
import { state, defaultState, replaceState } from '../src/core/state.js';
import * as renderer from '../src/ui/render.js';
import { CODEX } from '../src/data/codex.js';
import { TRAINABLE_SKILLS, SKILLS } from '../src/data/skills.js';
import { save, load } from '../src/core/save.js';
import { initTown } from '../src/systems/town.js';
import { NOTABLES } from '../src/data/npcs.js';

export { state, renderer, CODEX, TRAINABLE_SKILLS, SKILLS, save, load };
export function go(view) { renderer.setView(view); }
export function dismiss() { for (let i = 0; i < 30; i++) renderer.closeModal(); }
export function fixture({ advanced = false } = {}) {
  replaceState(defaultState());
  initTown();
  state.gold = 3_000_000;
  state.lifetimeGold = 20_000_000;
  Object.assign(state.inventory, { oak_log: 500, bronze_bar: 500, bronze_weapon: 1, rune_shard: 100, trout: 100, tome_heavy_blow: 1, egg_dog: 1 });
  state.home.owned.plain_chair = 1;
  if (advanced) {
    for (const record of Object.values(state.skills)) record.xp = 300_000;
    state.combat.playerHp = 600;
    state.ascensions = 2;
    state.shards = 12;
  }
  dismiss();
  go('town');
}
export function layout() {
  const panel = document.getElementById('main-panel');
  return {
    view: renderer.ui.view,
    width: innerWidth,
    pageOverflow: document.documentElement.scrollWidth > innerWidth,
    panelOverflow: panel.scrollWidth > panel.clientWidth + 1,
    brokenImages: [...panel.querySelectorAll('img')].filter(i => i.complete && !i.naturalWidth).map(i => i.src),
    duplicateIds: [...panel.querySelectorAll('[id]')].map(e => e.id).filter((id, i, ids) => ids.indexOf(id) !== i),
  };
}
export function richFixture() {
  fixture({advanced:true});
  const s=state, now=Date.now();
  s.look={...s.look,name:'Vesper'};
  s.era=2; s.ending='broken'; s.classId='beastmaster';
  s.classProgress.beastmaster={xp:200000,spent:{},pointsUsed:0};
  s.town.unlocked=true;
  for(const notable of NOTABLES) s.town.metNotables[notable.id]=now;
  s.town.nextVisitorAt=now+86400000;
  s.town.plots.forEach((p,i)=>Object.assign(p,{owned:i<4,building:i<4?['lumber_yard','market_stall','cafe','smithy'][i]:null,level:i<4?3:0,stock:{oak_log:100,iron_bar:100}}));
  s.home.level=2;
  Object.assign(s.home.owned,{straw_bed:1,stone_hearth:1,tall_shelf:1,quiet_chair:1});
  s.home.placed={hearth:['plain_chair','straw_bed','stone_hearth'],study:['tall_shelf','quiet_chair']};
  Object.assign(s.equipment,{weapon:'iron_weapon',helmet:'bronze_helmet',chest:'iron_chest',boots:'bronze_boots'});
  Object.assign(s.inventory,{raw_trout:50,herb_sagewort:80,herb_mooncap:30,iron_ore:120,iron_bar:70,bread:25,wheat:40});
  s.enchants.iron_weapon=3;
  s.pets.owned.qa_pet={id:'qa_pet',species:'dog',name:'Bracken',trait:'greedy',xp:6000,stage:'adult',hunger:92,happy:90,careAt:now,bornAt:now,lastPlayAt:0,lastBredAt:0,parents:null};
  s.pets.active='qa_pet';s.pets.hatched=1;
  for(const entry of CODEX)s.codex.seen[entry.id]=now;
  renderer.applyEra();dismiss();
}
