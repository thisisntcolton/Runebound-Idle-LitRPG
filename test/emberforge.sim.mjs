// ============================================================
// EMBERFORGE, MEASURED
//
// The production combat tick, action times, outpost and cargo, played out
// for every class and four ways of being dressed. Changes nothing.
//
//   node test/emberforge.sim.mjs            fights
//   node test/emberforge.sim.mjs economy    making, moving, how long it all takes
//   add --json for JSON; LEVEL=90 for fighters of another level
//
// Fighters are plain: class, level and gear. No talents, pets, enchants
// or abilities unless the profile says so, so real players do better.
// ============================================================
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.setTimeout = () => 0;
const core = await import('../src/core/state.js');
const { xpForLevel } = await import('../src/core/xp.js');
const { SKILL_IDS, SKILLS } = await import('../src/data/skills.js');
const { MASTERIES } = await import('../src/data/talents.js');
const { UPGRADES } = await import('../src/data/upgrades.js');
const { getItem } = await import('../src/data/items.js');
const { ALL_QUESTS } = await import('../src/data/quests.js');
const { PROJECTS } = await import('../src/data/districts.js');
const ef = await import('../src/data/emberforge.js');
const { OUTPOSTS } = await import('../src/data/realms.js');
const classes = await import('../src/systems/classes.js');
const abilities = await import('../src/systems/abilities.js');
const town = await import('../src/systems/town.js');
const combat = await import('../src/systems/combat.js');
const cargo = await import('../src/systems/cargo.js');
const outposts = await import('../src/systems/outpost.js');
const { playRealms } = await import('../src/systems/realmclock.js');
core.registerClassBonus(classes.classBonus); core.registerTownBuff(town.townBuff); core.registerAbilityBonus(abilities.abilityBonus);

const JSON_OUT = process.argv.includes('--json'), report = {}, E = 'pr_emberforge_';
const out = (...a) => { if (!JSON_OUT) console.log(...a); };
const pad = (v, n = 9) => String(v).padStart(n), med = xs => [...xs].sort((a, b) => a - b)[xs.length >> 1];
const big = n => Math.abs(n) >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : Math.abs(n) >= 1e3 ? `${(n / 1e3).toFixed(1)}k` : Number(n).toFixed(0);
function seed(n) { Math.random = () => { n |= 0; n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const RUNITE = { weapon: 'wyrmslayer_blade', helmet: 'runite_helmet', chest: 'runite_chest', legs: 'runite_legs', boots: 'runite_boots' };
const GEAR = {
  'Runite only': { gear: RUNITE },
  'Runite, gloves, coolant': { gear: { ...RUNITE, ring: E + 'riveted_gloves' }, heat: .25 },
  'Forged at the Halls': { gear: { weapon: E + 'cindersteel_sword', helmet: E + 'crucible_helm', chest: E + 'smelter_coat', legs: E + 'basalt_legguards', boots: E + 'ashstep_boots', ring: E + 'riveted_gloves' }, heat: .25 },
  'Everything Emberforge has': { gear: { weapon: E + 'furnace_staff', helmet: E + 'crucible_helm', chest: E + 'smelter_coat', legs: E + 'basalt_legguards', boots: E + 'ashstep_boots', ring: E + 'ember_loop', amulet: E + 'coalheart_pendant' }, heat: .35, enchant: 5,
    abilities: { strike: 'furnace_strike', guard: 'heat_ward', utility: 'tempered_resolve' } },
};
const LEVEL = Number(process.env.LEVEL) || 99;
function player({ classId = null, level = LEVEL, shards = 60, gear = {}, heat = 0, enchant = 0, abilities: ab } = {}) {
  const s = core.defaultState();
  Object.assign(s, { era: 2, ending: 'broken', ascensions: 4, shards, classId, gold: 1e9 });
  for (const id of SKILL_IDS) s.skills[id].xp = xpForLevel(level);
  for (const u of UPGRADES) s.upgrades[u.id] = Math.min(u.maxLevel, 6);
  for (const q of ALL_QUESTS) s.quests.completed[q.id] = true;
  Object.assign(s.portalRealms, { since: 1, seen: { emberforge: 1 }, at: 'emberforge' });
  Object.assign(s.equipment, gear); for (const id of Object.values(gear)) { if (!getItem(id)) throw Error(id); if (enchant) s.enchants[id] = enchant; }
  if (heat) s.buffs.drink = { expiresAt: Date.now() + 1e9, effects: { heat } };
  if (ab) { Object.assign(s.abilities.equipped, ab); for (const id of Object.values(ab)) s.abilities.known[id] = 1; }
  s.inventory.leviathan_steak = 1e6;
  core.replaceState(s); town.initTown(); s.combat.playerHp = core.maxHp();
  return s;
}
/** Kills, deaths and meals an hour. A death costs a minute's walk back. */
function fight(zone, monster, profile, hours, k) {
  seed(97 * k + 11); const s = player(profile); let deaths = 0, t = 0;
  const end = hours * 36000;
  while (t < end) {
    if (s.activity?.type !== 'combat') { if (t) { deaths++; t += 600; } delete s.buffs.wounded; s.inventory.leviathan_steak = 1e6 - (s.eaten || 0); if (!combat.startCombat(zone, monster)) throw Error(monster); }
    const food = s.inventory.leviathan_steak; combat.tickCombat(100); abilities.tickAbilities(100); s.eaten = (s.eaten || 0) + (s.activity ? food - s.inventory.leviathan_steak : 0); t++;
  }
  return { kills: s.stats.kills / hours, deaths: deaths / hours, food: s.eaten / hours, gold: s.lifetimeGold / hours };
}
const hour = (zone, m, p, hours = 1, runs = 3) => { const r = Array.from({ length: runs }, (_, k) => fight(zone, m, p, hours, k)); return Object.fromEntries(Object.keys(r[0]).map(k => [k, med(r.map(x => x[k]))])); };

if (!process.argv.includes('economy')) {
  report.fights = {};
  out('=== AN HOUR AGAINST EACH CREATURE: kills / deaths / steaks eaten (level ' + LEVEL + ', median of 3) ===');
  for (const [name, p] of Object.entries(GEAR)) {
    out(`\n  ${name}`); out('  ' + 'class'.padEnd(13) + ef.EMBERFORGE_ZONE.monsters.map(m => pad(m.name, 19)).join(''));
    report.fights[name] = {};
    for (const classId of Object.keys(MASTERIES)) {
      const row = ef.EMBERFORGE_ZONE.monsters.map(m => hour('emberforge', m.id, { ...p, classId }));
      report.fights[name][classId] = row;
      out('  ' + classId.padEnd(13) + row.map(r => pad(`${r.kills.toFixed(0)}/${r.deaths.toFixed(0)}/${r.food.toFixed(0)}`, 19)).join(''));
    }
  }
  out('\n=== FOR SCALE: AURELION, SAME FIGHTERS ===');
  for (const [name, p] of Object.entries(GEAR)) out('  ' + name.padEnd(28) + ['mage', 'warden', 'priest'].filter(c => MASTERIES[c]).map(c => { const r = hour('dragonspire', 'aurelion', { ...p, classId: c }); return pad(`${c} ${r.kills.toFixed(0)}/${r.deaths.toFixed(0)}/${r.food.toFixed(0)}`, 24); }).join(''));
  out('\n=== GOLD AN HOUR FROM PURSES, PRIEST, FORGED GEAR, BY SHARDS ===');
  report.shards = {};
  for (const shards of [0, 60, 100, 300, 1000]) { const row = ef.EMBERFORGE_ZONE.monsters.map(m => hour('emberforge', m.id, { ...GEAR['Forged at the Halls'], classId: 'priest', shards }, 1, 1).gold); const a = hour('dragonspire', 'aurelion', { ...GEAR['Forged at the Halls'], classId: 'priest', shards }, 1, 1).gold; report.shards[shards] = row; out(`  ${pad(shards, 5)}` + row.map(v => pad(big(v))).join('') + `   Aurelion ${big(a)}`); }
} else {
  // ---------- Making ----------
  player({}); core.state.town.projects = Object.fromEntries(PROJECTS.map(p => [p.id, { given: {}, doneAt: 1 }]));
  const makers = Object.entries(SKILLS).flatMap(([skill, d]) => (d.actions || []).map(a => ({ skill, a })));
  /** Milliseconds of the hero's own time for one, everything in it included, by the fastest way open at 99. */
  const ways = id => makers.filter(m => m.a.output?.[id] && m.a.level <= 99 && core.actionOpen(m.a));
  const dropMs = {}; // what only creatures carry, from the fights above
  const ms = (id, seen = []) => { if (dropMs[id]) return dropMs[id]; if (seen.includes(id)) return Infinity; const w = ways(id); return w.length ? Math.min(...w.map(m => (core.actionTime(m.skill, m.a) + Object.entries(m.a.input || {}).reduce((n, [i, q]) => n + q * ms(i, [...seen, id]), 0)) / m.a.output[id])) : 0; };
  const FIGHTER = { ...GEAR['Runite, gloves, coolant'], classId: 'artisan' };
  const loot = {};
  for (const m of ef.EMBERFORGE_ZONE.monsters) { seed(5); const s = player(FIGHTER); let deaths = 0; for (let t = 0; t < 3 * 36000; t++) { if (s.activity?.type !== 'combat') { deaths++; combat.startCombat('emberforge', m.id); } combat.tickCombat(100); }
    loot[m.id] = Object.fromEntries(Object.entries(s.inventory).filter(([id]) => id.startsWith('pr_')).map(([id, n]) => [id, n / 3])); loot[m.id].kills = s.stats.kills / 3; }
  report.loot = loot;
  out('=== WHAT AN HOUR OF EACH CREATURE LEAVES BEHIND (artisan, Runite, gloves, coolant) ===');
  for (const [id, l] of Object.entries(loot)) out(`  ${getItem(id)?.name || ef.EMBERFORGE_ZONE.monsters.find(m => m.id === id).name}`.padEnd(20) + Object.entries(l).map(([i, n]) => `${i === 'kills' ? 'kills' : i.replace(E, '')} ${n.toFixed(1)}`).join(', '));
  const best = id => Math.max(...Object.values(loot).map(l => l[id] || 0));
  player({}); core.state.town.projects = Object.fromEntries(PROJECTS.map(p => [p.id, { given: {}, doneAt: 1 }]));
  for (const id of [E + 'slag_pearl', E + 'warden_core', E + 'cinderwake_insignia']) dropMs[id] = 3.6e6 / best(id);
  const hrs = goods => Object.entries(goods).reduce((n, [id, q]) => id === 'gold' ? n : n + q * ms(id), 0) / 3.6e6;
  out('\n=== THE HERO\'S TIME FOR ONE, GATHERING INCLUDED (level 99, minutes) ===');
  report.minutes = {};
  for (const id of [...ef.EMBERFORGE_30.shipped, ...ef.EMBERFORGE_30.added, 'pr_bridge_caravan_frame']) { const v = ms(id) / 6e4; report.minutes[id] = v; if (v) out('  ' + getItem(id).name.padEnd(26) + pad(v.toFixed(1), 8)); }

  // ---------- The outpost ----------
  out('\n=== THE OUTPOST FOR EIGHT HOURS, EVERYTHING SUPPLIED AND THE SHED EMPTIED (skill 3 crew, 45 a day each) ===');
  report.outpost = {};
  for (const job of OUTPOSTS.emberforge.jobs) for (const level of [1, 2, 3]) {
    seed(3); const s = player({}), def = OUTPOSTS.emberforge.levels[level - 1], id = Object.keys(job.makes)[0]; let made = 0;
    s.portalRealms.outposts.emberforge = { licensedAt: 1, level, crew: Array.from({ length: def.crew }, (_, i) => ({ id: i + '', name: 'x', trait: 'nobody', skill: 3, wage: 45 })), applicants: [], job: job.id, progress: 0, shifts: 0 };
    const gold = s.gold; let sent = 0, trips = 0;
    for (let t = 0; t < 8 * 60; t++) { const stock = cargo.depot('emberforge').stock; stock.bread = 5; for (const i of Object.keys(job.inputs)) stock[i] = 60; for (const k of Object.keys(job.makes)) { made += k === id ? stock[k] || 0 : 0; sent += stock[k] || 0; delete stock[k]; } playRealms(60_000); }
    const o = s.portalRealms.outposts.emberforge, plan = outposts.shiftPlan('emberforge');
    const hand = 3.6e6 / ms(id);
    report.outpost[`${job.id} ${level}`] = { made: made / 8, wages: (gold - s.gold) / 8, inputs: plan.inputs, hand };
    out('  ' + `${job.name}, stage ${level}`.padEnd(30) + `${pad((made / 8).toFixed(1), 7)} an hour for ${pad(big((gold - s.gold) / 8), 7)} gold   (by hand, all in: ${hand.toFixed(0)} an hour)   moves ${((sent + 96 * Object.values(plan.inputs).reduce((a, b) => a + b, 0)) / 8).toFixed(0)} goods an hour`);
  }
  out('\n=== WHAT THE ROAD CAN CARRY, GOODS AN HOUR EACH WAY COMBINED ===');
  const { PORTAL_TIERS, ROAD, CARGO } = await import('../src/data/realms.js');
  report.road = {};
  for (const [n, t] of [...PORTAL_TIERS.slice(1).map(t => [t.name, t]), ['Licensed + Foundry Road', { slots: 3, hold: PORTAL_TIERS[3].hold + ROAD.hold, transitMs: ROAD.transitMs }]]) { report.road[n] = t.slots * t.hold * 3.6e6 / (t.transitMs + CARGO.LOADING_MS); out('  ' + n.padEnd(26) + pad(report.road[n].toFixed(0), 7) + `   a full crate costs ${CARGO.BASE_FEE + t.hold * CARGO.FEE_PER_UNIT}`); }

  // ---------- How long ----------
  out('\n=== FROM THE DOOR TO THE WARDEN, AND ON (hours of the hero\'s own time, level 99) ===');
  const slay = (id, n) => n / loot[E + id].kills, M = 1 / 60;
  const quests = {
    'The Door That Stayed': hrs({ coal: 200, rune_shard: 10 }), 'The Forge Beyond the Gate': hrs({ [E + 'basalt_plate']: 25 }), 'The First Cargo': 6 * M,
    'Iron Under Ash': hrs({ [E + 'cinder_iron']: 40, [E + 'ember_steel']: 20 }), 'A Furnace Needs Fuel': hrs({ maple_log: 150, coal: 300, trout: 40 }),
    'Cooling the Crucible': hrs({ [E + 'riveted_gloves']: 1, [E + 'crucible_coolant']: 5 }), 'The Brass Trail': Math.max(slay('brass_jackal', 50), 40 / (loot[E + 'brass_jackal'][E + 'brass_cog'] || 1)),
    'Smoke and Stone': slay('cinder_mite', 40) + slay('basalt_shell', 40) + slay('forge_wraith', 40), 'The Crucible Warden': slay('crucible_warden', 1),
    'A Kiln of Our Own': hrs({ elder_log: 40, steel_bar: 40, [E + 'basalt_plate']: 20 }) + .75,
  };
  report.quests = quests; for (const [n, h] of Object.entries(quests)) out('  ' + n.padEnd(28) + pad(h.toFixed(2)));
  out('  ' + 'All ten'.padEnd(28) + pad(Object.values(quests).reduce((a, b) => a + b).toFixed(2)));
  const after = { 'One full set of forged gear': Object.fromEntries(['cindersteel_sword', 'crucible_helm', 'smelter_coat', 'basalt_legguards', 'ashstep_boots'].map(i => [E + i, 1])), 'Outpost to stage 3 (goods)': OUTPOSTS.emberforge.levels.slice(1).reduce((n, l) => { for (const [i, q] of Object.entries(l.cost.items)) n[i] = (n[i] || 0) + q; return n; }, {}), 'The Foundry Road (goods)': PROJECTS.find(p => p.id === 'foundry_road').needs, '100 Ember Steel': { [E + 'ember_steel']: 100 } };
  // Above 99 by the time anybody makes these, so look past the level here.
  const at = ms; report.after = {}; for (const id of SKILL_IDS) core.state.skills[id].xp = xpForLevel(110);
  const ways110 = id => makers.filter(m => m.a.output?.[id] && m.a.level <= 110 && core.actionOpen(m.a));
  const ms110 = (id, seen = []) => { if (dropMs[id]) return dropMs[id]; if (seen.includes(id)) return Infinity; const w = ways110(id); return w.length ? Math.min(...w.map(m => (core.actionTime(m.skill, m.a) + Object.entries(m.a.input || {}).reduce((n, [i, q]) => n + q * ms110(i, [...seen, id]), 0)) / m.a.output[id])) : 0; };
  for (const [n, g] of Object.entries(after)) { report.after[n] = Object.entries(g).reduce((s, [i, q]) => i === 'gold' ? s : s + q * ms110(i), 0) / 3.6e6; out('  ' + n.padEnd(28) + pad(report.after[n].toFixed(1))); }
  out('\n=== GOLD, AGAINST WHAT A TOWN EARNS (one of each business at level 3), BY SHARDS HELD ===');
  const { BUILDINGS } = await import('../src/data/town.js'), BINS = { any_resource: 'iron_ore', any_food: 'salmon', any_herb: 'herb_mooncap', any_bar: 'steel_bar' };
  const costs = { License: OUTPOSTS.emberforge.levels[0].cost.gold, 'Stage 2': OUTPOSTS.emberforge.levels[1].cost.gold, 'Stage 3': OUTPOSTS.emberforge.levels[2].cost.gold, 'Foundry Road': PROJECTS.find(p => p.id === 'foundry_road').needs.gold };
  report.gold = {};
  for (const shards of [0, 60, 100, 300, 1000]) {
    seed(4); const s = player({ shards }); s.town.unlocked = true; let n = 0;
    Object.keys(BUILDINGS).slice(0, 9).forEach((id, i) => { const def = BUILDINGS[id]; Object.assign(s.town.plots[i], { owned: true, building: id, level: 3, stock: Object.fromEntries(Object.keys(def.inputs).map(c => [BINS[c], 1e9])) }); for (let k = 0; k < town.staffSlotsFor(def); k++) s.town.staff['s' + n] = { id: 's' + n++, name: 'x', trait: 'diligent', skill: 4, wage: 58, assigned: i }; });
    const g = s.gold; for (let t = 0; t < 1800; t++) town.tickTown(1000); const net = (s.gold - g) * 2;
    const reward = ef.REALM_QUESTS.reduce((a, q) => a + q.reward.gold, 0) * core.goldMultiplier(), board = ef.CONTRACTS.reduce((a, c) => a + c.gold, 0) * core.goldMultiplier();
    report.gold[shards] = { net, reward, board, hours: Object.fromEntries(Object.entries(costs).map(([k, v]) => [k, core.buyPrice(v) / net])) };
    out(`  ${pad(shards, 5)} shards: town ${big(net)}/h   ` + Object.entries(costs).map(([k, v]) => `${k} ${(core.buyPrice(v) / net).toFixed(1)}h`).join(', ') + `   all quests pay ${big(reward)}, all contracts ${big(board)}`);
  }
}
if (JSON_OUT) console.log(JSON.stringify(report));
