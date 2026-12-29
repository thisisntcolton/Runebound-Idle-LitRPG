// A development town far enough along to show everything the Age of Dominion adds.
// Never a player's save: the state is built here and thrown away with the page.
import { eligibleSave, go } from './runebound-reimagined.harness.mjs';
import { state } from '../src/core/state.js';
import { emit } from '../src/core/events.js';
import { HIRELINGS } from '../src/data/upgrades.js';
import { PROJECTS } from '../src/data/districts.js';
import { DOMINION_ITEMS, GREAT_WORKS, RECIPES, ORDER_KINDS } from '../src/data/dominion.js';
import { grantLand } from '../src/systems/projects.js';
import { settleDominion } from '../src/systems/dominion.js';
import * as workforce from '../src/systems/workforce.js';
import * as works from '../src/systems/works.js';
import * as guild from '../src/systems/guild.js';
import * as projects from '../src/systems/projects.js';
export { workforce, works, guild, projects, state, go };

export function dominionSave({ stages = 0 } = {}) {
  eligibleSave();
  state.gold = 900_000_000;
  for (const h of HIRELINGS) state.hirelings[h.id] = 3;
  const done = PROJECTS.filter(p => !p.work).map(p => p.id).concat(GREAT_WORKS.flatMap((w, i) => w.stages.slice(0, Math.max(0, stages - i)).map(s => s.id)));
  for (const id of done) state.town.projects[id] = { given: {}, doneAt: Date.now() };
  grantLand();
  ['pr_expedition_hall', 'pr_weapons_foundry', 'pr_artificers_workshop', 'pr_arcane_academy', 'pr_trade_guild', 'pr_caravan_depot'].forEach((id, i) => Object.assign(state.town.plots[12 + i], { building: id, level: 1 }));
  Object.assign(state.town.plots[9], { building: 'pr_town_hall', level: 1 });
  Object.assign(state.town.plots[10], { building: 'pr_warehouse', level: 1 });
  for (const r of RECIPES) for (const id in r.input) state.inventory[id] = Math.max(state.inventory[id] || 0, 2000);
  for (const k of ORDER_KINDS) for (const id in k.goods) state.inventory[id] = Math.max(state.inventory[id] || 0, 5000);
  for (const it of DOMINION_ITEMS) if (it.type !== 'equipment') state.inventory[it.id] = 60;
  for (const id of ['bread', 'root_stew', 'gourd_pie', 'healing_salve']) state.inventory[id] = 500;
  settleDominion();
  emit('state-changed');
}
/** Sign the first few people who ask, whoever they are. */
export function recruitParty(n = 3) {
  const g = guild.guild();
  while (guild.signed().length < n) { if (!g.board.length) { g.boardAt = 0; guild.refreshBoard(); } if (!guild.recruit(g.board[0].id)) break; }
  return guild.signed().map(p => p.id);
}
